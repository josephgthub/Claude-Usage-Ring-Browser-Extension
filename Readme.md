# Claude Usage Ring

A lightweight Chrome extension that shows your Claude.ai usage as a small progress ring right next to the chat input after a response completes.
A lightweight Chrome extension that shows your Claude.ai usage as a small progress ring right next to the chat input after a response completes.

![Demo](./assets/loading.gif)

## Features

- **Usage ring** — shows what percentage of your 5-hour Claude.ai limit you've used, right in the chat UI
- **Reset timer** — hover over the ring to see how long until your limit resets
- Usage is read from Claude's completion stream after you send a message.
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

- A small ring icon is injected next to the "Add files, connectors, and more" button.
- After a response completes, the extension reads the `message_limit` data from Claude's completion stream and updates the ring.
- Before the first completed response, the ring asks you to send a message to Claude.

## Disclaimer

This extension relies on an **undocumented, internal Claude.ai API endpoint** — the same one the claude.ai web app uses internally to display usage. It is:

- Not part of Anthropic's official public API
- Not affiliated with or endorsed by Anthropic
- Subject to breaking if Anthropic changes their internal API

Use at your own discretion.

## License

MIT
