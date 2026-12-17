from playwright.sync_api import sync_playwright
from zipfile import ZipFile
import subprocess,json,shutil
with ZipFile('downloads/Robin-Opera.zip') as z:
 assert not z.testzip()
 css=z.read("Opera/robin.css").decode()
 js=z.read('Opera/panel.js').decode()
 assert z.read('Windows/Robin-Cowork.exe')[:2]==b'MZ'
 assert json.loads(z.read('Opera/manifest.json'))['content_scripts'][0]['matches']==['https://sweet-dream-c9cfrobin-ai.kanuruaarush.workers.dev/*']
def handler(route):
 path=route.request.url.split('/')[-1]
 if path in ('','style.css','script.js'):
  body=subprocess.check_output(['git','show','a17fcee:frontend/'+(path or 'index.html')])
  route.fulfill(body=body,content_type={'':'text/html','style.css':'text/css','script.js':'text/javascript'}[path])
 else:route.fulfill(json=[])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 for w in [1160,700,375]:
  page=b.new_page(viewport={'width':w,'height':800})
  page.set_default_timeout(2200)
  page.route('http://localhost:4000/**',handler)
  page.goto('http://localhost:4000/')
  page.evaluate("""() => {
    const form=document.querySelector('form');
    const tools=document.createElement('div');
    tools.innerHTML='<button type="button" id="attach">Attach</button> <button type="button">Image</button> <button type="button">Download</button>';
    tools.append(document.querySelector('#send'));
    form.append(tools);
    document.querySelector('header span').textContent="Robin 2.0 / Workspace";
    document.querySelector('#chat').innerHTML='<div class="message user">Help me plan a study session.</div><div class="message assistant">Which topic are you working on today?</div>';
  }""")
  page.fill('#message','unfinished')
  page.add_style_tag(content=css)
  page.add_script_tag(content=js)
  assert not page.is_visible('#attach')
  page.click('.rb-more')
  assert page.is_visible('#attach')
  page.click('.rb-more')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

  assert page.locator('#workTab').bounding_box()['y']<50
  page.click('#workTab')
  assert not page.is_visible('#message')
  page.click('#sample')
  page.get_by_text('Add first column to Tasks').click()
  assert '0 of 2' in page.inner_text('#count')
  page.click('#plan')
  assert 'unfinished' in page.input_value('#message') and 'Revise physics' in page.input_value('#message')
  page.select_option('#tone',label='Study')
  page.select_option('#tone',label='Quick')
  assert page.input_value('#message').startswith('Give me')
  page.select_option('#tone',label='Study')
  assert page.input_value('#message').startswith('Teach me')
  page.reload()
  page.add_style_tag(content=css)
  page.add_script_tag(content=js)
  page.click('#tasksTab')
  assert '0 of 2' in page.inner_text('#count')
  page.click('#back')
  assert page.is_visible('#message')
  print(w,'passed')
