Robin Cowork for Windows 10 and 11 (64-bit Intel or AMD)
========================================================

This portable build is unsigned. Review the source or build it with Go 1.25+
before use. No installation, admin access, account or startup service is needed.

1. Extract the ZIP and open Robin-Cowork.exe. Keep the console open.
2. In the browser page it opens, choose a routine or type a list of supported
   apps and sites, for example "Open Calculator, Notepad and Kaggle".
3. Review and uncheck steps as needed. Edit the note template if desired.
   Run selected steps opens the apps or sites and creates any requested note.
   Notes are new text files in %USERPROFILE%\Robin Notes.
4. Choose folder opens a Windows folder picker. Select a local personal folder,
   preferably a copy for your first run. Only the listed files will move.
   Existing destinations are skipped. Undo covers only the last moved batch
   until the program stops. Empty category folders are left in place.
5. Stop Robin or close its console to exit. Closing the browser tab alone
   leaves the console running. Do not share the private session URL.

Robin uses a local browser interface on 127.0.0.1. The Windows app does not
upload your files or contact an AI provider. Site actions open the listed sites
in your default browser. They use that browser's existing sign-in state.
This is a menu of actions with a simple list parser. It cannot control arbitrary
apps, read the screen, log into accounts for you or execute shell commands.

Build from the source folder on Windows with go build -o Robin-Cowork.exe .
