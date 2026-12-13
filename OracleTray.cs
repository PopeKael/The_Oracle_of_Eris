using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace OracleOfErisLauncher
{
    internal static class Program
    {
        private const string MutexName = "Local\\OracleOfErisStandaloneTray";
        private const string AppVersion = "0.6.0";
        private const string Url = "http://127.0.0.1:8755/";
        private static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
        private static readonly bool SmokeTest = Array.IndexOf(Environment.GetCommandLineArgs(), "--smoke-test") >= 0;

        [STAThread]
        private static void Main()
        {
            try
            {
                bool createdNew;
                using (var mutex = new Mutex(true, MutexName, out createdNew))
                {
                    Application.EnableVisualStyles();
                    Application.SetCompatibleTextRenderingDefault(false);
                    if (!createdNew)
                    {
                        try { OpenOracle(); }
                        catch (Exception error) { ShowError(error.Message); }
                        return;
                    }
                    using (var context = new OracleTrayContext())
                        Application.Run(context);
                    mutex.ReleaseMutex();
                }
            }
            catch (Exception error)
            {
                if (SmokeTest) Environment.ExitCode = 1;
                else ShowError(error.Message);
            }
        }

        private static bool ProjectReady()
        {
            try
            {
                var request = (HttpWebRequest)WebRequest.Create(Url);
                request.Proxy = null;
                request.Timeout = 800;
                request.CachePolicy = new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);
                using (var response = (HttpWebResponse)request.GetResponse())
                using (var reader = new StreamReader(response.GetResponseStream()))
                    return response.Headers["X-Oracle-Of-Eris"] == AppVersion && reader.ReadToEnd().Contains("<title>The Oracle of Eris</title>");
            }
            catch (WebException) { return false; }
            catch (IOException) { return false; }
        }

        private static void EnsureOracle()
        {
            if (ProjectReady()) return;
            var initialDeadline = DateTime.UtcNow.AddMilliseconds(1200);
            while (DateTime.UtcNow < initialDeadline)
            {
                Thread.Sleep(200);
                if (ProjectReady()) return;
            }

            var serverPath = Path.Combine(Root, "server.py");
            var start = new ProcessStartInfo("python.exe", "\"" + serverPath + "\" --standalone");
            start.WorkingDirectory = Root;
            start.UseShellExecute = false;
            start.CreateNoWindow = true;
            start.WindowStyle = ProcessWindowStyle.Hidden;
            using (Process.Start(start)) { }

            var deadline = DateTime.UtcNow.AddSeconds(10);
            while (DateTime.UtcNow < deadline)
            {
                if (ProjectReady()) return;
                Thread.Sleep(250);
            }
            throw new InvalidOperationException("The Oracle server did not identify itself on 127.0.0.1:8755. No other service was stopped.");
        }

        private static void OpenOracle()
        {
            EnsureOracle();
            Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true });
        }

        private static StopResult StopStandalone()
        {
            var stopPath = Path.Combine(Root, "stop_server.py");
            var processInfo = new ProcessStartInfo("python.exe", "\"" + stopPath + "\" --standalone-only");
            processInfo.WorkingDirectory = Root;
            processInfo.UseShellExecute = false;
            processInfo.CreateNoWindow = true;
            processInfo.WindowStyle = ProcessWindowStyle.Hidden;
            processInfo.RedirectStandardOutput = true;
            processInfo.RedirectStandardError = true;
            using (var process = Process.Start(processInfo))
            {
                var stdout = process.StandardOutput.ReadToEnd();
                var stderr = process.StandardError.ReadToEnd();
                process.WaitForExit(10000);
                if (!process.HasExited) return new StopResult(1, "The project shutdown check timed out; the server was left untouched.");
                var message = (stdout + Environment.NewLine + stderr).Trim();
                return new StopResult(process.ExitCode, message);
            }
        }

        private static void ShowError(string message)
        {
            MessageBox.Show(message, "The Oracle of Eris", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }

        private sealed class StopResult
        {
            public readonly int Code;
            public readonly string Message;
            public StopResult(int code, string message) { Code = code; Message = message; }
        }

        private sealed class OracleTrayContext : ApplicationContext
        {
            private readonly NotifyIcon icon;
            private readonly ContextMenuStrip menu;

            public OracleTrayContext()
            {
                var iconPath = Path.Combine(Root, "assets", "oracle-of-eris.ico");
                if (!File.Exists(iconPath)) throw new FileNotFoundException("The Oracle tray icon is missing.", iconPath);
                menu = new ContextMenuStrip();
                menu.Items.Add("Open Oracle", null, delegate { TryOpen(); });
                menu.Items.Add("Stop standalone Oracle server", null, delegate { StopOracle(false); });
                menu.Items.Add(new ToolStripSeparator());
                menu.Items.Add("Exit Oracle and stop server", null, delegate { StopOracle(true); });
                icon = new NotifyIcon();
                icon.Icon = new Icon(iconPath);
                icon.Text = "The Oracle of Eris";
                icon.ContextMenuStrip = menu;
                icon.Visible = true;
                icon.DoubleClick += delegate { TryOpen(); };
                if (SmokeTest)
                {
                    var timer = new System.Windows.Forms.Timer();
                    timer.Interval = 1200;
                    timer.Tick += delegate
                    {
                        timer.Stop();
                        timer.Dispose();
                        icon.Visible = false;
                        ExitThread();
                    };
                    timer.Start();
                }
                else TryOpen();
            }

            private void TryOpen()
            {
                try { OpenOracle(); }
                catch (Exception error) { ShowError(error.Message); }
            }

            private void StopOracle(bool exitAfter)
            {
                try
                {
                    var result = StopStandalone();
                    if (result.Code == 1)
                    {
                        ShowError(String.IsNullOrWhiteSpace(result.Message) ? "The standalone Oracle server did not confirm shutdown." : result.Message);
                        return;
                    }
                    if (result.Code == 2)
                    {
                        var notice = String.IsNullOrWhiteSpace(result.Message)
                            ? "Ariadne owns the running Oracle. Use Workshop controls to stop it."
                            : result.Message;
                        if (!exitAfter) { ShowError(notice); return; }
                        MessageBox.Show(notice, "The Oracle of Eris", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    }
                    if (exitAfter)
                    {
                        icon.Visible = false;
                        icon.Dispose();
                        ExitThread();
                    }
                }
                catch (Exception error) { ShowError(error.Message); }
            }

            protected override void Dispose(bool disposing)
            {
                if (disposing && icon != null)
                {
                    icon.Visible = false;
                    icon.Dispose();
                    menu.Dispose();
                }
                base.Dispose(disposing);
            }
        }
    }
}
