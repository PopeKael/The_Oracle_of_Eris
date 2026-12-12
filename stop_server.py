"""Request shutdown only from this project's loopback server instance."""
from pathlib import Path
from time import monotonic, sleep
from urllib.error import URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
PID_FILE = ROOT / ".oracle-server.pid"
TOKEN_FILE = ROOT / ".oracle-server.token"
URL = "http://127.0.0.1:8755/__oracle_shutdown"

try:
    pid = PID_FILE.read_text(encoding="ascii").strip()
    token = TOKEN_FILE.read_text(encoding="ascii").strip()
except OSError:
    print("No Oracle server started from this project is recorded.")
    raise SystemExit(0)

request = Request(URL, data=b"", method="POST", headers={"X-Oracle-Shutdown-Token": token})
try:
    with urlopen(request, timeout=2) as response:
        if response.status != 202 or response.headers.get("X-Oracle-Of-Eris") != "0.1.0":
            raise RuntimeError("The response did not identify the Oracle server; nothing else was stopped.")
except (URLError, TimeoutError) as error:
    print(f"Oracle shutdown request failed: {error}")
    raise SystemExit(1)

deadline = monotonic() + 4
while monotonic() < deadline and PID_FILE.exists():
    sleep(0.1)
if PID_FILE.exists():
    print(f"Oracle process {pid} did not stop before the timeout; no other process was targeted.")
    raise SystemExit(1)
print(f"Stopped Oracle process {pid} through its authenticated loopback control.")
