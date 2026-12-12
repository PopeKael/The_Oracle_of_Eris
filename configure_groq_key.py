"""Store a user's Groq key outside the web-served project directory."""
from getpass import getpass
from pathlib import Path
import json
import os
import tempfile


def config_path():
    roaming = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming"))
    return roaming / "Oracle of Eris" / "private" / "groq.json"


def main():
    destination = config_path()
    print("The key will be stored in your Windows roaming profile, outside the project and Git.")
    key = getpass("Groq API key (input hidden): ").strip()
    if not key:
        print("No key entered; no configuration was changed.")
        return
    destination.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(prefix="groq-", suffix=".tmp", dir=destination.parent)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as stream:
            json.dump({"api_key": key}, stream)
            stream.write("\n")
        os.replace(temporary, destination)
    finally:
        try:
            os.unlink(temporary)
        except FileNotFoundError:
            pass
    del key
    print("Groq key saved privately. Restart the Oracle server to refresh configuration status.")


if __name__ == "__main__":
    main()
