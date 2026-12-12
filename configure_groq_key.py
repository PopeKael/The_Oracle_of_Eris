"""Store a user's Groq key outside the web-served project directory."""
from pathlib import Path
import json
import os
import tempfile


def config_path():
    roaming = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming"))
    return roaming / "Oracle of Eris" / "private" / "groq.json"


def save_key(key):
    destination = config_path()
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


def key_problem(value):
    if not value:
        return "Type or paste the Oracle of Eris key."
    if not value.isascii() or not value.isprintable() or " " in value:
        return "Remove spaces, line breaks or other unexpected characters."
    if not value.startswith("gsk_") or len(value) == 4:
        return "Expected a Groq key beginning with gsk_ followed by its secret."
    if value.count("gsk_") > 1:
        return "Multiple key prefixes detected. Copy just one key and paste again."
    return ""


def main():
    try:
        import tkinter as tk
        from tkinter import ttk, messagebox
    except ImportError:
        raise SystemExit("Enable Tcl/Tk in your Python installation to use the masked key editor.")

    root = tk.Tk()
    root.title("The Oracle of Eris | Groq API key")
    panel = ttk.Frame(root, padding=18)
    panel.pack(fill="both", expand=True)
    panel.columnconfigure(0, weight=1)
    existing = config_path().is_file()
    notice = ("A key file exists. Save will replace it." if existing else "No key file found.")
    ttk.Label(panel, text=notice + " Cancel leaves the configuration unchanged.").grid(
        row=0, sticky="w", pady=(0, 12))
    value = tk.StringVar()
    field = ttk.Entry(panel, textvariable=value, show="*", width=60,
                      font="TkFixedFont", exportselection=False)
    field.grid(row=1, sticky="ew")
    feedback = ttk.Label(panel)
    feedback.grid(row=2, sticky="w", pady=(6, 14))
    buttons = ttk.Frame(panel)
    buttons.grid(row=3, sticky="ew")
    buttons.columnconfigure(2, weight=1)

    def update(*_):
        key = value.get()
        problem = key_problem(key)
        feedback.configure(text=f"{len(key)} characters   " + (problem or "Ready to save. Not yet tested."))
        save_button.configure(state="disabled" if problem else "normal")

    def paste(event=None):
        # Override the Entry's normal append behaviour, including Ctrl+V.
        try:
            copied = root.clipboard_get()
        except tk.TclError:
            feedback.configure(text="No text available to paste. The field is unchanged.")
            return "break"
        value.set(copied)
        field.icursor("end")
        field.xview_moveto(1)
        field.focus_set()
        return "break"

    def clear():
        value.set("")
        field.focus_set()

    def save():
        if key_problem(value.get()):
            return
        try:
            save_key(value.get())
        except OSError:
            messagebox.showerror("Save failed", "Check write access to your Windows profile.", parent=root)
            return
        value.set("")
        messagebox.showinfo("Groq key saved", "Saved locally. Reload the Oracle page and use "
                            "Settings > Test Groq connection to check the key.", parent=root)
        root.destroy()

    ttk.Button(buttons, text="Paste from Clipboard", command=paste).grid(row=0, column=0)
    ttk.Button(buttons, text="Clear", command=clear).grid(row=0, column=1, padx=8)
    ttk.Button(buttons, text="Cancel", command=root.destroy).grid(row=0, column=3, padx=8)
    save_button = ttk.Button(buttons, text="Save", command=save)
    save_button.grid(row=0, column=4)
    field.bind("<<Paste>>", paste)
    root.bind("<Escape>", lambda event: root.destroy())
    value.trace_add("write", update)
    update()
    field.focus_set()
    root.mainloop()


if __name__ == "__main__":
    main()
