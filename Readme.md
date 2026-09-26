# Claude Usage Ring

A lightweight Chrome extension that shows your Claude.ai **5-hour usage limit** as a small progress ring right next to the chat input — capturing real-time usage from Claude's response streams.

![Demo](./assets/loading.gif)

## Features

- **Usage ring** — shows what percentage of your 5-hour Claude.ai limit you've used, right in the chat UI
- **Reset timer** — hover over the ring to see how long until your limit resets
- **Real-time updates** — automatically captures usage data from Claude's message responses via SSE streams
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

## Important: How Usage Updates Work

**⚠️ Critical Change:** This extension no longer uses Claude's unofficial usage API (which was locked by Anthropic). Instead:

- Usage data is **only captured from SSE streams when you send a message to Claude**
- The ring and popup display the most recently captured usage data
- To see updated usage, you must send a message to Claude and wait for the response
- The popup shows `"Send a message to Claude to check usage limits"` and displays the timestamp of the last captured data

This means:
- ✅ Usage updates automatically after each response completes
- ✅ No manual refresh button needed (ring updates itself when a message is sent)
- ❌ Cannot manually refresh/check usage without sending a message
- ❌ Usage data is only as fresh as your last message interaction

## How it works

1. **Background Setup**: When you load claude.ai, a background service worker hooks into all fetch requests
2. **SSE Monitoring**: The hook watches Claude's completion API responses and parses Server-Sent Event (SSE) data streams
3. **Usage Extraction**: When Claude sends a response containing `message_limit` data (5-hour and 7-day windows), the extension captures and normalizes the usage percentages
4. **Ring Display**: The captured usage is stored locally and displayed in the ring next to the chat input
5. **Auto-Refresh Animation**: When a response finishes (indicated by the disappearance of Claude's "Stop response" button), the ring shows a brief loading animation before displaying the fresh usage percentage
6. **Popup Summary**: Click the extension icon to view both session and weekly usage limits with reset countdowns in the popup

## Architecture

### background.js
- Installs a fetch hook when claude.ai pages load
- Detects completion API requests (SSE streams) from Claude's message responses
- Parses `message_limit` data from SSE payloads containing both 5-hour and 7-day window information
- Stores captured usage in `chrome.storage.local` for the popup and ring to access
- Handles message passing to keep usage state synchronized

### content.js
- Creates the circular usage indicator and tooltip in the Claude chat UI
- Receives SSE-based usage updates via `window.postMessage` and `chrome.runtime.onMessage`
- Renders the ring with percentage (or `!` if expired), expiry warnings, and reset timer text
- Uses DOM mutation observers to detect when Claude finishes generating responses (Stop button disappears)
- Animates a smooth reload transition before updating the displayed percentage

### popup.html / popup.js
- Displays 5-hour session and 7-day weekly usage percentages with progress bars
- Shows color-coded bars: blue (healthy), orange (50%+), red (80%+)
- Displays reset times for each usage window
- Shows the timestamp of the last captured usage data
- Includes helpful message: "Send a message to Claude to check usage limits"

## Disclaimer

This extension relies on Claude.ai's **Server-Sent Event (SSE) responses** which are part of Claude's standard API response flow. However:

- The internal data structure and format are not officially documented by Anthropic
- Not affiliated with or endorsed by Anthropic
- Subject to breaking if Anthropic changes their SSE response format

The extension is read-only and non-invasive — it only observes Claude's existing data streams and does not modify any behavior.

Use at your own discretion.

## License

MIT

#### Last Updated: September 26, 2026
