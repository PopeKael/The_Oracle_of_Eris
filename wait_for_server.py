"""Wait only for The Oracle of Eris on its dedicated loopback URL."""
from argparse import ArgumentParser
from time import monotonic, sleep
from urllib.request import ProxyHandler, build_opener
from version import APP_VERSION

URL = "http://127.0.0.1:8755/"
OPENER = build_opener(ProxyHandler({}))

def ready() -> bool:
    try:
        with OPENER.open(URL, timeout=0.8) as response:
            if response.headers.get("X-Oracle-Of-Eris") != APP_VERSION:
                return False
            body = response.read().decode("utf-8", errors="replace")
            return "<title>The Oracle of Eris</title>" in body
    except Exception:
        return False

if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--timeout", type=float, default=8.0)
    args = parser.parse_args()
    deadline = monotonic() + args.timeout
    while monotonic() < deadline:
        if ready():
            print(f"Oracle ready at {URL}")
            raise SystemExit(0)
        sleep(0.25)
    print("Oracle server did not identify itself on 127.0.0.1:8755. No other process was stopped.")
    raise SystemExit(1)
