# Robin Cowork for Opera

1. Extract the entire Robin-Opera.zip to a folder you will keep.
2. In Opera, open opera://extensions and turn on Developer mode.
3. Choose Load unpacked and select the extracted **Opera** folder containing manifest.json.
4. Reload your original Robin page. Choose **Cowork** or **Tasks** above the chat. Your existing login stays in place.

The extension adds controls only to the original Robin Worker. The reply style button inserts editable instructions in the composer. The task planner drafts a message for review. Neither sends it automatically. Tasks are saved in the Robin origin's browser storage. Export CSV for a backup. To import a table, paste it in Cowork.

The extension uses the tabs permission to find and move pages you select via its toolbar popup. It accesses the Robin page to display controls and edit drafts. It does not collect login credentials or upload your chat history.

The optional Windows folder contains the unsigned x64 desktop companion, its source and usage instructions. Review it before running it. The extension cannot silently launch the app. Removing the extension in Opera disables the extra controls. The Cloudflare service stays unchanged.

To rebuild from the project root with Python and Go, run python package_cowork.py and then python opera/build.py.
