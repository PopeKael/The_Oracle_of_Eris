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
import sys
from secrets import compare_digest, token_urlsafe
from threading import Thread
from version import APP_VERSION

ROOT = Path(__file__).resolve().parent
PID_FILE = ROOT / ".oracle-server.pid"
TOKEN_FILE = ROOT / ".oracle-server.token"
OWNER_FILE = ROOT / ".oracle-server-owner"
CONFIG_FILE = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming")) / "Oracle of Eris" / "private" / "groq.json"
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models"
GROQ_MODEL = "openai/gpt-oss-120b"
GROQ_SETTINGS = {"temperature": 0.8, "max_completion_tokens": 1200, "reasoning_effort": "low", "include_reasoning": False}
USER_AGENT = f"TheOracleOfEris/{APP_VERSION} (+https://github.com/PopeKael/The_Oracle_of_Eris)"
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
    name = payload.get("name", "")
    question = payload.get("question", "")
    history = payload.get("history", [])
    cards = payload.get("cards", [])
    influences = payload.get("influences", {})
    if not isinstance(cards, list) or len(cards) != 3:
        raise GatewayError("The reading needs exactly three locally drawn cards.", 400)
    for value in (name, question):
        if not isinstance(value, str) or len(value) > 2000:
            raise GatewayError("One of the reading fields is invalid or too long.", 400)
    if not isinstance(history, list) or len(history) > 10:
        raise GatewayError("The conversation history is invalid or too long.", 400)
    normalized = []
    legacy_history = []
    for item in history:
        if isinstance(item, str) and len(item) <= 2000:  # compatibility for the 0.2 client
            legacy_history.append(item)
        elif isinstance(item, dict) and item.get("role") in ("user", "assistant") and isinstance(item.get("content"), str) and len(item["content"]) <= 6000:
            normalized.append({"role": item["role"], "content": item["content"]})
        else:
            raise GatewayError("The conversation history is invalid or too long.", 400)
    if not all(isinstance(card, dict) and all(isinstance(card.get(k, ""), str) for k in ("position", "name", "orientation", "keywords", "meaning")) for card in cards):
        raise GatewayError("The supplied card details are invalid.", 400)
    prompt_names = ("eris-identity.md", "eris-personality.md", "eris-interpretation.md", "eris-conversation.md", "eris-examples.md")
    system = "\n\n".join((ROOT / "prompts" / filename).read_text(encoding="utf-8") for filename in prompt_names)
    if legacy_history or not normalized:
        content = (f"Original visitor name: {name or 'anonymous'}\nOriginal question: {question or 'general reading'}\n"
                   f"Cards drawn locally (immutable): {json.dumps(cards, ensure_ascii=False)}\n"
                   f"Earlier follow-up context: {' | '.join(legacy_history) or 'none'}\n"
                   f"Derived symbolic influences: {json.dumps(influences, ensure_ascii=False)}\nTiming values remain private.")
        normalized.append({"role": "user", "content": content})
    # The browser sends only the derived influence object; raw timing never leaves it.
    if not isinstance(influences, dict) or len(json.dumps(influences)) > 6000:
        raise GatewayError("The symbolic influences are invalid or too long.", 400)
    return [{"role": "system", "content": system}, *normalized]


def groq_request(payload, api_key, opener=urlopen):
    if not api_key:
        raise GatewayError("Groq is not configured. Add your key with configure_groq_key.py, then restart the server.", 409)
    body = {"model": GROQ_MODEL, **GROQ_SETTINGS, "messages": groq_messages(payload)}
    seed = payload.get("influences", {}).get("seed") if isinstance(payload.get("influences"), dict) else None
    if isinstance(seed, int) and 0 <= seed <= 0x7fffffff:
        body["seed"] = seed
    request = Request(GROQ_URL, data=json.dumps(body).encode("utf-8"), headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json", "User-Agent": USER_AGENT}, method="POST")
    started = monotonic()
    try:
        with opener(request, timeout=60) as response:
            data = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        raise GatewayError(groq_error_message(error), 502) from None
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


def groq_error_message(error):
    """Map provider errors to safe guidance without returning their raw bodies."""
    details, body = {}, None
    try:
        body = json.loads(error.read(8192).decode("utf-8", "replace"))
        if isinstance(body, dict):
            nested = body.get("error", {})
            details = nested if isinstance(nested, dict) else body
    except (ValueError, OSError):
        pass
    code = details.get("code") or (body.get("error_code") if isinstance(body, dict) else None)
    if error.code == 401:
        return "Groq returned 401 invalid credentials. Check that the saved key is active and belongs to Groq, or replace it with a fresh key using configure_groq_key.py. The Oracle does not store a second key."
    if error.code == 403:
        if code == 1010 or (isinstance(body, dict) and body.get("cloudflare_error") is True):
            return "Groq's Cloudflare security edge blocked this API client (error 1010). The key was not validated. Contact Groq support or try again later."
        if code in ("model_permission_blocked_org", "model_permission_blocked_project"):
            return "Groq accepted the key but this model is blocked by organization or project permissions. Enable openai/gpt-oss-120b in the Groq project limits."
        return "Groq returned 403 Forbidden. This is an access-permission response, not proof that the key is invalid. Check Groq project access and model permissions."
    if error.code == 429:
        return "Groq rate limit or quota reached. Check your Groq account and try later."
    if error.code >= 500:
        return "Groq is temporarily unavailable. Try again shortly."
    return f"Groq could not accept this request (HTTP {error.code}). Check the model and account settings."


def test_groq(api_key, opener=urlopen):
    """Check key and model access through the models catalog; generate no completion."""
    if not api_key:
        raise GatewayError("Groq is not configured. Add your key with configure_groq_key.py, then restart the server.", 409)
    request = Request(GROQ_MODELS_URL, headers={"Authorization": f"Bearer {api_key}", "Accept": "application/json", "User-Agent": USER_AGENT})
    started = monotonic()
    try:
        with opener(request, timeout=15) as response:
            data = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        raise GatewayError(groq_error_message(error), 502) from None
    except (URLError, TimeoutError, OSError):
        raise GatewayError("Could not reach Groq. Check this computer's internet connection and try again.", 502) from None
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise GatewayError("Groq returned a response the Oracle could not read.", 502) from None
    if not isinstance(data, dict) or not isinstance(data.get("data"), list):
        raise GatewayError("Groq returned a model list the Oracle could not read.", 502)
    available = any(isinstance(item, dict) and item.get("id") == GROQ_MODEL for item in data["data"])
    return {"provider": "Groq", "model": GROQ_MODEL, "duration_ms": round((monotonic() - started) * 1000),
            "usage": None, "model_available": available}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        # Request bodies and credentials must never be written to server logs.
        return

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Oracle-Of-Eris", APP_VERSION)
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
            if length < 1 or length > 70000:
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
    standalone = "--standalone" in sys.argv[1:]
    try:
        OWNER_FILE.unlink()
    except FileNotFoundError:
        pass
    token = token_urlsafe(32)
    TOKEN_FILE.write_text(token, encoding="ascii")
    PID_FILE.write_text(str(os.getpid()), encoding="ascii")
    if standalone:
        OWNER_FILE.write_text(str(os.getpid()), encoding="ascii")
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
        try:
            if OWNER_FILE.read_text(encoding="ascii").strip() == str(os.getpid()):
                OWNER_FILE.unlink()
        except FileNotFoundError:
            pass
