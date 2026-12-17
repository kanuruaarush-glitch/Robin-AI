"""Package the Robin page integration with the existing Cowork companions."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json
root=Path(__file__).resolve().parents[1]
def read(path):
    return (root/path).read_text(encoding="utf8")
js=read('frontend/script.js')
html=read('frontend/index.html')
panel=read('opera/panel.html').replace('<!-- TASK_PANEL -->',html[html.index('<section id="board"'):html.index('<div id="chat">')].replace('import a table from Chat','import a table from Cowork'))
logic=js[js.index('const key ='):js.index('function showBoard')]+js[js.index('function saveTasks'):]
css=read('frontend/style.css')+'\n'+read('opera/panel.css')
code='const panelHTML='+json.dumps(panel)+';\nconst panelCSS='+json.dumps(css)+';\n'+read('opera/panel.js').replace('// TASK_LOGIC',logic)
manifest=json.loads(read('extension/manifest.json'))
manifest.update(name='Robin Cowork',version='1.1.0',description='Adds Cowork and Tasks on Robin and organizes selected browser tabs.',
    content_scripts=[dict(matches=['https://sweet-dream-c9cfrobin-ai.kanuruaarush.workers.dev/*'],js=['panel.js'],run_at='document_idle')])
out=root/'downloads/Robin-Opera.zip'
out.parent.mkdir(exist_ok=True)
with ZipFile(out,'w',ZIP_DEFLATED) as z:
    for f in ['popup.js','popup.css','popup.html','worker.js']:
        z.write(root/'extension'/f,'Opera/'+f)
    z.writestr('Opera/manifest.json',json.dumps(manifest,indent=2))
    z.writestr('Opera/panel.js',code)
    z.write(root/'opera/README.md','START HERE.md')
    with ZipFile(root/'dist/Robin-Windows.zip') as app:
        for f in app.namelist():
            z.writestr('Windows/'+f,app.read(f))
