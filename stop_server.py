"""Request shutdown only from this project's loopback server instance."""
from pathlib import Path
from time import monotonic, sleep
from urllib.error import HTTPError, URLError
from urllib.request import Request, ProxyHandler, build_opener

ROOT = Path(__file__).resolve().parent
PID_FILE = ROOT / ".oracle-server.pid"
TOKEN_FILE = ROOT / ".oracle-server.token"
URL = "http://127.0.0.1:8755/__oracle_shutdown"
OPENER = build_opener(ProxyHandler({}))

try:
    pid = PID_FILE.read_text(encoding="ascii").strip()
    token = TOKEN_FILE.read_text(encoding="ascii").strip()
except OSError:
    print("No Oracle server started from this project is recorded.")
    raise SystemExit(0)

request = Request(URL, data=b"", method="POST", headers={"X-Oracle-Shutdown-Token": token})
shutdown_confirmed = False
try:
    with OPENER.open(request, timeout=3) as response:
        if response.status != 202 or response.headers.get("X-Oracle-Of-Eris") != "0.2.0":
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
            if response.headers.get("X-Oracle-Of-Eris") != "0.2.0":
                print("A different or unidentified service answered; no process was terminated.")
                raise SystemExit(1)
    except SystemExit:
        raise
    except HTTPError:
        print("A different or unidentified service answered; no process was terminated.")
        raise SystemExit(1)
    except (URLError, TimeoutError, OSError):
        if TOKEN_FILE.exists() and TOKEN_FILE.read_text(encoding="ascii").strip() == token:
            TOKEN_FILE.unlink()
        if PID_FILE.exists() and PID_FILE.read_text(encoding="ascii").strip() == pid:
            PID_FILE.unlink()
        print(f"Stopped Oracle process {pid} through its authenticated loopback control.")
        raise SystemExit(0)
    sleep(0.15)

if shutdown_confirmed:
    print(f"Oracle process {pid} acknowledged shutdown but still answers readiness checks.")
else:
    print(f"Oracle process {pid} did not confirm shutdown; it remains untouched.")
raise SystemExit(1)
