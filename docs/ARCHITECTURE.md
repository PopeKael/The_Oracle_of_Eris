# Architecture · 0.1.0

The app is plain HTML, CSS and JavaScript served from `127.0.0.1:8755` by a Python standard-library server. It binds explicitly to loopback, with no custom hostname or Ariadne dependency. The launcher waits for the server's `X-Oracle-Of-Eris: 0.1.0` identity header and page title before opening the HTTP URL. The stop launcher sends an authenticated loopback request using a random per-run token; the server shuts itself down and removes its PID/token markers. It never kills another listener to claim the port. There is no build step or third-party runtime dependency. `cards.js` contains all 78 card records and their upright/reversed reflection text. `index.html` loads `cards.js` before `app.js`; the cut action checks deck integrity before drawing. `app.js` owns the staged interaction, draw, orientation, offline interpretation, and optional chat-completions call. The prompt files are editable plain text loaded by the browser when the optional endpoint is used.

## Draw integrity

The application uses `crypto.getRandomValues`, rejection sampling for unbiased bounded integers, and Fisher–Yates to shuffle a copy of the 78-card deck. It takes 12 choices from that shuffled order and reveals the visitor's three selections. Each physical card can appear only once in a reading. Orientation is generated separately, after the deck shuffle. The AI request payload only contains the selected three cards and their orientations.

## Data flow and privacy

Without a configured endpoint, interpretation is generated entirely in the browser from `cards.js`. With an endpoint, the browser sends the configured model, draw, question and voluntary context to that URL. The endpoint is user-configured and may be local or remote; credentials are stored in local storage. No reading history is persisted by the app.

## Extension points

Spread positions are currently `Past`, `Present`, and `Future`; future spreads can supply their own position labels and count. The card records are independent of the view. Interpretation can be replaced or extended while preserving the draw contract. Localisation should externalize UI copy and spread labels; card content can later use language-keyed data.
