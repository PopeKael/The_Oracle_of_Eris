"""Small standard-library static server for The Oracle of Eris."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import unquote, urlsplit
import mimetypes
import os
from secrets import compare_digest, token_urlsafe
from threading import Thread

ROOT = Path(__file__).resolve().parent
PID_FILE = ROOT / ".oracle-server.pid"
TOKEN_FILE = ROOT / ".oracle-server.token"
SERVER = None

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Oracle-Of-Eris", "0.1.0")
        super().end_headers()

    def do_GET(self):
        relative = unquote(urlsplit(self.path).path.lstrip("/")) or "index.html"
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
        if urlsplit(self.path).path != "/__oracle_shutdown" or self.client_address[0] != "127.0.0.1":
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
