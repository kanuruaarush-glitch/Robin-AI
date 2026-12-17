# Robin AI

My personal cloud-based AI assistant powered by Convex.

## Running Robin privately

Install Flask, requests and psutil in a Python environment. Set ROBIN_SECRET for the existing Convex service and at least one of GROQ_API_KEY or OPENROUTER_API_KEY in the server environment. Run `cd frontend && python server.py` and visit http://localhost:8000. Keep the port private. The app has no user authentication and shares chat history.

Choose Natural, Quick or Study below the message. The model name under the composer reflects the latest successful reply.

## Kaggle

Import Robin.ipynb into a private Kaggle notebook, select an available GPU accelerator, enable Internet and run the cells. The notebook runs independently of the website. It does not serve web requests or use Convex. Stop the session when done to conserve quota.

## Cowork

Open Cowork to download the optional Windows app or browser extension. The desktop app runs on the laptop and has an allowlist of local actions. It has no cloud account, remote controller or background startup. See desktop/README.txt. The separate extension groups selected pages in their own window. See extension/README.txt.

To build both downloads from source, install Go 1.25+ and Python 3.10+ and run `python package_cowork.py` at the repository root before starting Flask. The downloads are served from dist. The source archive provided with the preview already includes the two ZIPs.

## Tasks

Open Tasks to add and rename tasks, set dates and statuses, filter by progress, undo the last deletion, or download CSV. Tasks are stored per browser and origin. They are separate from Convex chat history. Planning creates an editable draft containing open tasks. Sending that draft shares it with the configured chat provider and history store.

Robin renders basic pipe tables with a Markdown separator row. Export a table or add its first column to Tasks. This skips identical task names and uses the first ISO date found in each row.

## Original Robin page in Opera

[Download Robin Cowork for Opera](https://github.com/kanuruaarush-glitch/Robin-AI/raw/refs/heads/robin-cowork/downloads/Robin-Opera.zip) and follow [the setup steps](opera/README.md). The ZIP includes the optional unsigned Windows x64 helper and its source.
