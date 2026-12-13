"""Request shutdown only from this project's loopback server instance."""
from pathlib import Path
from time import monotonic, sleep
from urllib.error import HTTPError, URLError
from urllib.request import Request, ProxyHandler, build_opener
import re
import sys

ROOT = Path(__file__).resolve().parent
PID_FILE = ROOT / ".oracle-server.pid"
TOKEN_FILE = ROOT / ".oracle-server.token"
OWNER_FILE = ROOT / ".oracle-server-owner"
URL = "http://127.0.0.1:8755/__oracle_shutdown"
OPENER = build_opener(ProxyHandler({}))

def is_project_identity(value):
    # The per-run shutdown token authenticates ownership; accept older owned
    # server versions so an app update can still stop the previous process.
    return bool(re.fullmatch(r"\d+\.\d+\.\d+", value or ""))

try:
    pid = PID_FILE.read_text(encoding="ascii").strip()
    token = TOKEN_FILE.read_text(encoding="ascii").strip()
except OSError:
    print("No Oracle server started from this project is recorded.")
    raise SystemExit(0)

if "--standalone-only" in sys.argv[1:]:
    try:
        standalone_pid = OWNER_FILE.read_text(encoding="ascii").strip()
    except OSError:
        standalone_pid = ""
    if standalone_pid != pid:
        print("The current Oracle server is not owned by the standalone launcher; use Ariadne Workshop to stop it.")
        raise SystemExit(2)

request = Request(URL, data=b"", method="POST", headers={"X-Oracle-Shutdown-Token": token})
shutdown_confirmed = False
try:
    with OPENER.open(request, timeout=3) as response:
        if response.status != 202 or not is_project_identity(response.headers.get("X-Oracle-Of-Eris")):
            raise RuntimeError("The response did not identify the Oracle server; nothing else was stopped.")
        shutdown_confirmed = True
except HTTPError as error:
    print(f"Oracle server rejected the authenticated shutdown request (HTTP {error.code}).")
    raise SystemExit(1)
except (URLError, TimeoutError):
    # Some loopback bridges drop the connection when their server shuts down.
    pass

probe_url = URL.rsplit("/__oracle_shutdown", 1)[0]
deadline = monotonic() + 5
while monotonic() < deadline:
    try:
        with OPENER.open(probe_url, timeout=0.7) as response:
            if not is_project_identity(response.headers.get("X-Oracle-Of-Eris")):
                print("A different or unidentified service answered; no process was terminated.")
                raise SystemExit(1)
    except SystemExit:
        raise
    except HTTPError:
        print("A different or unidentified service answered; no process was terminated.")
        raise SystemExit(1)
    except (URLError, TimeoutError, OSError):
        # The server owns cleanup of its markers; shutdown may race their removal.
        print(f"Stopped Oracle process {pid} through its authenticated loopback control.")
        raise SystemExit(0)
    sleep(0.15)

if shutdown_confirmed:
    print(f"Oracle process {pid} acknowledged shutdown but still answers readiness checks.")
else:
    print(f"Oracle process {pid} did not confirm shutdown; it remains untouched.")
raise SystemExit(1)
