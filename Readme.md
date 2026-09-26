# Claude Usage Ring

A lightweight Chrome extension that shows your Claude.ai **5-hour usage limit** as a small progress ring right next to the chat input — and auto-refreshes after every response.

![Demo](./assets/loading.gif)

## Features

- **Usage ring** — shows what percentage of your 5-hour Claude.ai limit you've used, right in the chat UI
- **Reset timer** — hover over the ring to see how long until your limit resets
- **Auto-refresh** — automatically re-checks your usage right after each response finishes using real-time SSE stream parsing
- **Weekly limit view** — click the extension icon to see your weekly usage limit in the popup
- **Uses your existing session** — no login, API key, or extra setup needed; it reads usage the same way claude.ai itself does

## Screenshots:

##### Usage ring in the chat input

![Ring](./assets/ring.png)

##### Hover tooltip (reset time)

![Ring Hover](./assets/ring-hover.png)

##### Extension popup

![Popup](./assets/popup.png)

## Installation

1. Download or clone this repository.
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select this extension's folder.
5. Open [claude.ai](https://claude.ai) — the usage ring should appear near the chat input box.

## How it works

- On page load, the extension injects a content script that inserts the ring next to Claude's file upload button
- A background service worker hooks into Claude's completion fetches and watches for SSE response payloads containing usage data
- When Claude's completion stream includes `message_limit`, the extension parses the 5-hour and 7-day windows and saves the result locally
- The ring updates in real time, and after a response ends the UI shows a brief reload animation before displaying the new percentage
- A `MutationObserver` keeps the ring mounted and re-inserts it if Claude's DOM changes during the session
- The popup reads the cached usage data and displays both session and weekly limits with reset countdowns

## Architecture

### background.js
- Installs a fetch hook on Claude.ai pages when the tab loads
- Detects completion SSE responses and parses `message_limit` from payload data
- Sends usage updates to the content script and stores them in `chrome.storage.local`

### content.js
- Creates the circular usage indicator and tooltip in the Claude UI
- Receives SSE-based usage updates via `window.postMessage` and `chrome.runtime.onMessage`
- Renders ring percentage, expiry warnings, and reset timer text
- Uses DOM mutation observers to detect response completion and animate the refresh transition

### popup.html / popup.js
- Shows the 5-hour session usage and 7-day usage percentages
- Displays reset times and usage bars in the extension popup

## Disclaimer

This extension relies on an **undocumented, internal Claude.ai API endpoint** — the same one the claude.ai web app uses internally to display usage. It is:

- Not part of Anthropic's official public API
- Not affiliated with or endorsed by Anthropic
- Subject to breaking if Anthropic changes their internal API

Use at your own discretion.

## License

MIT

#### Last Updated: September 26, 2026
