"""Checks for the standalone Windows launcher and application identity assets."""
import struct
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ApplicationShellTests(unittest.TestCase):
    def test_browser_and_windows_icons_are_linked_and_valid(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="assets/oracle-of-eris.svg"', html)
        self.assertIn('href="assets/oracle-of-eris.ico"', html)
        svg = (ROOT / "assets" / "oracle-of-eris.svg").read_text(encoding="utf-8")
        self.assertIn('<svg xmlns="http://www.w3.org/2000/svg"', svg)
        self.assertIn("#140b0b", svg)
        ico = (ROOT / "assets" / "oracle-of-eris.ico").read_bytes()
        reserved, image_type, count = struct.unpack_from("<HHH", ico)
        self.assertEqual((reserved, image_type, count), (0, 1, 7))
        sizes = [entry[0] or 256 for entry in struct.iter_unpack("<BBBBHHII", ico[6:6 + count * 16])]
        self.assertEqual(sizes, [16, 24, 32, 48, 64, 128, 256])

    def test_tray_launcher_verifies_ownership_and_has_open_stop_exit_actions(self):
        launcher = (ROOT / "OracleTray.cs").read_text(encoding="utf-8")
        self.assertIn("stop_server.py", launcher)
        self.assertIn("--standalone", launcher)
        self.assertIn("--standalone-only", launcher)
        for action in ("Open Oracle", "Stop standalone Oracle server", "Exit Oracle and stop server"):
            self.assertIn(action, launcher)
        self.assertIn("Local\\\\OracleOfErisStandaloneTray", launcher)
        self.assertNotRegex(launcher, r"(?i)taskkill|Process\.Kill|netstat|Get-NetTCPConnection")
        self.assertIn("ProjectReady()", launcher)
        self.assertIn("Process.Start(new ProcessStartInfo(Url)", launcher)
        self.assertLess(launcher.index("EnsureOracle();"), launcher.index("Process.Start(new ProcessStartInfo(Url)"))
        self.assertIn('"--smoke-test"', launcher)
        self.assertEqual((ROOT / "Oracle of Eris Launcher.exe").read_bytes()[:2], b"MZ")

    def test_batch_shortcuts_route_through_tray_launcher(self):
        start = (ROOT / "Start Oracle.bat").read_text(encoding="utf-8")
        stop = (ROOT / "Stop Oracle.bat").read_text(encoding="utf-8")
        self.assertIn("Oracle of Eris Launcher.exe", start)
        self.assertIn("Build Oracle Launcher.bat", start)
        self.assertIn("stop_server.py", stop)
        self.assertIn("--standalone-only", stop)

    def test_runtime_version_identity_is_shared_by_server_and_readiness_probe(self):
        version = (ROOT / "version.py").read_text(encoding="utf-8")
        server = (ROOT / "server.py").read_text(encoding="utf-8")
        ready = (ROOT / "wait_for_server.py").read_text(encoding="utf-8")
        shutdown = (ROOT / "stop_server.py").read_text(encoding="utf-8")
        self.assertIn('APP_VERSION = "0.6.0"', version)
        self.assertIn('self.send_header("X-Oracle-Of-Eris", APP_VERSION)', server)
        self.assertIn('standalone = "--standalone" in sys.argv[1:]', server)
        self.assertIn('OWNER_FILE.write_text(str(os.getpid()), encoding="ascii")', server)
        self.assertIn('response.headers.get("X-Oracle-Of-Eris") != APP_VERSION', ready)
        self.assertIn('is_project_identity(response.headers.get("X-Oracle-Of-Eris"))', shutdown)
        self.assertIn('standalone_pid != pid', shutdown)
        tray = (ROOT / "OracleTray.cs").read_text(encoding="utf-8")
        self.assertIn('private const string AppVersion = "0.6.0"', tray)
        self.assertIn('r"\\d+\\.\\d+\\.\\d+"', shutdown)


if __name__ == "__main__":
    unittest.main()
