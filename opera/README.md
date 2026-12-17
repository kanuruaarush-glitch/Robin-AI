# Robin Cowork 1.2 for Opera

This changes your original Robin page in your browser. It uses the existing Robin login, cloud providers and chat history. The interface has no dependency on ChatGPT, an external hosting account or a local AI model.

1. Extract Robin-Opera.zip to a folder you will keep.
2. In Opera, open opera://extensions. For a first install turn on Developer mode, choose Load unpacked and select the extracted **Opera** folder containing manifest.json.
3. If upgrading, replace the contents of your previously loaded Opera folder with the new Opera files and click Reload on Robin Cowork. Avoid loading two copies.
4. Refresh https://sweet-dream-c9cfrobin-ai.kanuruaarush.workers.dev/ and look for Chat, Cowork and Tasks in the header.

## Using the controls

- **Chat** keeps the existing attachment, voice, image and download buttons under +. Selecting Quick or Study adds editable instructions to the draft. Natural clears these instructions. Send still uses the original Robin form.
- **Cowork** converts pasted Markdown tables to tasks and CSV. Open the Robin Cowork extension popup for tab management.
- **Tasks** saves tasks in the current site's browser storage. Export a CSV for backups. Plan open tasks puts an editable draft into chat without sending it.
- **Windows** contains the optional unsigned x64 desktop companion, its source and instructions. Review before use. It runs separately and requires you to select and approve actions.

The extension uses tab permissions to find and move selected tabs. A content script runs only on the original Robin address. It does not transmit your chats, drafts or credentials to another service. Disable the extension to return to the unmodified site.

## For the Cloudflare owner

The GitHub branch includes downloads/robin-ui.mjs for an optional site-wide deployment. It is a helper module, not a replacement Worker. Back up the existing source. Import withRobinUI from that module in the existing Cloudflare module Worker and wrap only the response that already renders the authenticated chat page. For example, replace return pageResponse with return withRobinUI(pageResponse) after the existing authentication check. Leave authentication, streaming routes, storage, API endpoints, keys and provider settings intact. It expects the Robin page layout and permits only successful HTML responses. If your CSP blocks inline scripts or styles, serve the bundled Opera panel.js and robin.css locally as same-origin assets instead. Keep the CSP in place. Preview with the extension disabled and verify the login challenge, history, chat and tools before deploying. This does not install a browser extension or Windows application for visitors.

Build from source using python package_cowork.py and then python opera/build.py from the repository root. For the integration test install Playwright with Chromium and run python opera/check_ui.py.
