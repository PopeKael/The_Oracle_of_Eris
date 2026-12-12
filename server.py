"""Loopback web server and server-side Groq gateway for The Oracle of Eris."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen
from time import monotonic
import json
import mimetypes
import os
from secrets import compare_digest, token_urlsafe
from threading import Thread

ROOT = Path(__file__).resolve().parent
PID_FILE = ROOT / ".oracle-server.pid"
TOKEN_FILE = ROOT / ".oracle-server.token"
CONFIG_FILE = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming")) / "Oracle of Eris" / "private" / "groq.json"
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "openai/gpt-oss-120b"
GROQ_SETTINGS = {"temperature": 0.8, "max_completion_tokens": 1200, "reasoning_effort": "low", "include_reasoning": False}
SERVER = None


class GatewayError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status


def read_config():
    try:
        value = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
        key = value.get("api_key", "") if isinstance(value, dict) else ""
        return key.strip() if isinstance(key, str) else ""
    except (OSError, ValueError):
        return ""


def groq_messages(payload):
    if payload.get("connection_test") is True:
        return [{"role": "system", "content": "Reply with the exact words: Groq connection is working."},
                {"role": "user", "content": "Connection test."}]
    name = payload.get("name", "")
    question = payload.get("question", "")
    followup = payload.get("followup", "")
    history = payload.get("history", [])
    cards = payload.get("cards", [])
    if not isinstance(cards, list) or len(cards) != 3:
        raise GatewayError("The reading needs exactly three locally drawn cards.", 400)
    for value in (name, question, followup):
        if not isinstance(value, str) or len(value) > 2000:
            raise GatewayError("One of the reading fields is invalid or too long.", 400)
    if not isinstance(history, list) or len(history) > 10 or not all(isinstance(item, str) and len(item) <= 2000 for item in history):
        raise GatewayError("The follow-up context is invalid or too long.", 400)
    if not all(isinstance(card, dict) and all(isinstance(card.get(k, ""), str) for k in ("position", "name", "orientation", "keywords", "meaning")) for card in cards):
        raise GatewayError("The supplied card details are invalid.", 400)
    instructions_path = ROOT / "prompts" / "eris-interpretation.md"
    personality_path = ROOT / "prompts" / "eris-personality.md"
    system = personality_path.read_text(encoding="utf-8") + "\n\n" + instructions_path.read_text(encoding="utf-8")
    content = (f"Querent: {name or 'anonymous'}\nQuestion: {question or 'general reading'}\n"
               f"Earlier follow-up context: {' | '.join(history) or 'none'}\n"
               f"Clarification question: {followup or 'none'}\nCards drawn locally: {json.dumps(cards, ensure_ascii=False)}")
    return [{"role": "system", "content": system}, {"role": "user", "content": content}]


def groq_request(payload, api_key, opener=urlopen):
    if not api_key:
        raise GatewayError("Groq is not configured. Add your key with configure_groq_key.py, then restart the server.", 409)
    body = {"model": GROQ_MODEL, **GROQ_SETTINGS, "messages": groq_messages(payload)}
    request = Request(GROQ_URL, data=json.dumps(body).encode("utf-8"), headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, method="POST")
    started = monotonic()
    try:
        with opener(request, timeout=60) as response:
            data = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        if error.code in (401, 403):
            raise GatewayError("Groq rejected the configured key. Check it with configure_groq_key.py.", 502) from None
        if error.code == 429:
            raise GatewayError("Groq rate limit or quota reached. Check your Groq account and try later.", 502) from None
        if error.code >= 500:
            raise GatewayError("Groq is temporarily unavailable. Try again shortly.", 502) from None
        raise GatewayError(f"Groq could not accept this request (HTTP {error.code}). Check the model and account settings.", 502) from None
    except (URLError, TimeoutError, OSError):
        raise GatewayError("Could not reach Groq. Check this computer's internet connection and try again.", 502) from None
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise GatewayError("Groq returned a response the Oracle could not read.", 502) from None
    if not isinstance(data, dict):
        raise GatewayError("Groq returned a response the Oracle could not read.", 502)
    elapsed = round((monotonic() - started) * 1000)
    try:
        choice = data["choices"][0]
        answer = choice["message"]["content"]
    except (KeyError, IndexError, TypeError):
        answer = ""
    if not isinstance(answer, str) or not answer.strip():
        raise GatewayError("Groq connected but returned no reading text. Try again.", 502)
    usage = data.get("usage") if isinstance(data, dict) else None
    if not isinstance(usage, dict):
        usage = None
    return {"answer": answer.strip(), "provider": "Groq", "model": GROQ_MODEL, "duration_ms": elapsed, "usage": usage}


def test_groq(api_key, opener=urlopen):
    return groq_request({"connection_test": True}, api_key, opener)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        # Request bodies and credentials must never be written to server logs.
        return

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Oracle-Of-Eris", "0.2.0")
        super().end_headers()

    def send_json(self, status, value):
        data = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def read_json(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > 20000:
                raise ValueError
            value = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(value, dict):
                raise ValueError
            return value
        except (ValueError, UnicodeDecodeError, json.JSONDecodeError):
            raise GatewayError("The request was empty or invalid.", 400)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/status":
            configured = bool(read_config())
            self.send_json(200, {"external_configured": configured, "provider": "Groq", "model": GROQ_MODEL,
                                 "endpoint": GROQ_URL, "message": "Groq key configured." if configured else "Groq is disabled until a private key is configured."})
            return
        relative = unquote(path.lstrip("/")) or "index.html"
        target = (ROOT / relative).resolve()
        if not target.is_relative_to(ROOT) or not target.is_file():
            self.send_error(404)
            return
        content = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(target.name)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_POST(self):
        path = urlsplit(self.path).path
        if path == "/__oracle_shutdown":
            self.shutdown_project_server()
            return
        if path not in ("/api/groq/test", "/api/interpret"):
            self.send_error(404)
            return
        try:
            payload = self.read_json()
            key = read_config()
            if path == "/api/groq/test":
                result = test_groq(key)
            elif payload.get("mode") != "external":
                raise GatewayError("External inference is not selected.", 400)
            else:
                result = groq_request(payload, key)
            self.send_json(200, result)
        except GatewayError as error:
            self.send_json(error.status, {"error": str(error)})

    def shutdown_project_server(self):
        if self.client_address[0] != "127.0.0.1":
            self.send_error(404)
            return
        try:
            expected = TOKEN_FILE.read_text(encoding="ascii").strip()
        except OSError:
            self.send_error(503)
            return
        supplied = self.headers.get("X-Oracle-Shutdown-Token", "")
        if not expected or not compare_digest(supplied, expected):
            self.send_error(403)
            return
        self.send_response(202)
        self.send_header("Content-Length", "0")
        self.end_headers()
        Thread(target=SERVER.shutdown, daemon=True).start()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8755), Handler)
    SERVER = server
    token = token_urlsafe(32)
    TOKEN_FILE.write_text(token, encoding="ascii")
    PID_FILE.write_text(str(os.getpid()), encoding="ascii")
    print("The Oracle of Eris is at http://127.0.0.1:8755/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        try:
            if PID_FILE.read_text(encoding="ascii").strip() == str(os.getpid()):
                PID_FILE.unlink()
        except FileNotFoundError:
            pass
        try:
            if TOKEN_FILE.read_text(encoding="ascii").strip() == token:
                TOKEN_FILE.unlink()
        except FileNotFoundError:
            pass
