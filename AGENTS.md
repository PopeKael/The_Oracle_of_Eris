# Project guidance

- Keep this a local-first, standalone browser application. Do not add accounts, telemetry, cloud dependencies, or model downloads.
- Card choice and orientation happen locally before interpretation. AI may interpret the supplied draw but must never select or replace cards.
- Treat readings as reflective possibilities, not predictions or professional advice.
- Keep card reference data in `cards.js`, editable Eris instructions in `prompts/`, and document changes to assets in `docs/ASSET_ATTRIBUTION.md`.
- Use small, reversible changes and the standard-library local server unless a clear need requires otherwise.
- Preserve keyboard access, responsive layouts, and the candlelit mahogany/antique brass visual language.
- Use `main` as the primary branch.
- Maintain `.gitignore` rules for credentials, local settings, personal readings, caches, build output, and temporary development files.
- Commit and push completed, validated changes to the configured `origin`.
- After pushing, verify local `main` and `origin/main` point to the same commit and the worktree has no outstanding changes.
- Never force-push or discard unrelated work. Inspect the remote and reconcile divergent history before pushing.
- Treat all pre-existing workstation infrastructure as immutable. This project may bind only its own server to `127.0.0.1:8755`; do not change DNS, proxy, hosts, firewall, services, or unrelated applications.
- The launcher must verify the port responds with this project's own identity before opening `http://127.0.0.1:8755/`. Never open `index.html` directly from the launcher.
- Track and stop only the server process started from this project directory. Never terminate another process to acquire port 8755.
- If the embedded browser cannot reach the host loopback server, record that boundary and use a local, same-environment validation method; do not alter surrounding infrastructure.
