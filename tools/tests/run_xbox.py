"""Checks the light mode for the Xbox browser, the red error text, and that every file name matches in uppercase and lowercase.   python run_xbox.py [folder for screenshots]
A pretend Xbox only: how much memory a real one has can only be seen on a real one."""
import sys, os, re, threading, http.server, functools
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); out = sys.argv[1] if len(sys.argv) > 1 else None; fails = []; bad = []
def ok(n, v, note=''): print(('PASS ' if v else 'FAIL ') + n, note); v or fails.append(n)
real = {os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/') for d, _, fs in os.walk(root) if '.git' not in d for f in fs}
class H(http.server.SimpleHTTPRequestHandler):   # like GitHub: in a folder, and strict about uppercase and lowercase
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2'}
    def log_message(self, *a): pass
    def send_head(self):
        p = unquote(self.path.split('?')[0])
        if not p.startswith('/BarkPark/') or (p[10:] or 'index.html') not in real: p != '/favicon.ico' and bad.append(p); self.send_error(404); return None
        self.path = '/' + p[10:]; return super().send_head()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root)); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f'http://127.0.0.1:{srv.server_port}/BarkPark/'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0'
INFO = "({lite:LITE,shadow:SKATE.renderer.shadowMap&&SKATE.scene.children.find(o=>o.isDirectionalLight).shadow.mapSize.x,aa:SKATE.renderer.getContext().getContextAttributes().antialias,level:SKATE.level,parks:Object.keys(SKATE.built).length,red:!!document.getElementById('oops')})"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    def page(ua=None, script=None, **k):
        c = b.new_context(viewport={'width': 1280, 'height': 720}, user_agent=ua, **k); script and c.add_init_script(script); return c, c.new_page()
    ready = lambda pg: (pg.wait_for_function('!!window.SKATE', timeout=30000), pg.wait_for_timeout(2500))
    c, pg = page(); pg.goto(url); ready(pg); i = pg.evaluate(INFO); ok('a computer is not changed', not i['lite'] and i['shadow'] == 4096 and i['aa'] and i['parks'] > 3 and not i['red'], i); c.close()
    c, pg = page(is_mobile=True, has_touch=True); pg.goto(url); ready(pg); i = pg.evaluate(INFO); ok('a phone is not changed', not i['lite'] and i['shadow'] == 2048 and i['parks'] > 3 and not i['red'], i); c.close()
    c, pg = page(UA); pg.goto(url); ready(pg); i = pg.evaluate(INFO); ok('an Xbox gets the light mode', i['lite'] and i['shadow'] == 2048 and not i['aa'] and i['level'] >= 2 and i['parks'] == 1 and not i['red'], i)
    ok('no offline helper on Xbox', pg.evaluate('navigator.serviceWorker.getRegistrations().then(r=>r.length)') == 0); out and pg.screenshot(path=f'{out}/xbox_menu.png')
    for k in pg.evaluate("[...document.querySelectorAll('#grid button')].map(b=>b.dataset.park)"):
        pg.evaluate("k=>{SKATE.openPark(k);SKATE.begin(true)}", k); pg.wait_for_timeout(500)
        if out: pg.screenshot(path=f'{out}/xbox_{k}.png')
    pg.evaluate("SKATE.playLevel(0)"); pg.wait_for_timeout(1500); ok('all parks and a Journey level open on Xbox', pg.evaluate(INFO)['red'] is False)
    try: pg.goto('chrome://crash', timeout=5000)
    except Exception: pass
    pg.close(); pg = c.new_page(); pg.goto(url, wait_until='commit'); pg.wait_for_selector('#oops', timeout=5000); t = pg.inner_text('#oops'); ok('after a crash the last step is shown', 'Last step: 5 building the map' in t, t.split('\n')[1]); out and pg.screenshot(path=f'{out}/xbox_crash.png')
    pg.wait_for_function('!!window.SKATE', timeout=40000); ok('and then the game starts by itself', not pg.evaluate("!!document.getElementById('oops')"))
    pg.reload(); ready(pg); ok('leaving normally is not a crash', not pg.evaluate("!!document.getElementById('oops')")); c.close()
    c, pg = page(); pg.goto(url); ready(pg); pg.evaluate("setTimeout(()=>{throw new Error('test one')});Promise.reject(new Error('test two'));0"); pg.wait_for_timeout(300); t = pg.inner_text('#oops'); ok('errors show in red', 'test one' in t and 'test two' in t); c.close()
    c, pg = page(UA, "const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:g.call(this,k,...a)}"); pg.goto(url); pg.wait_for_timeout(2500); ok('no WebGL: says so', 'could not start' in pg.inner_text('#load') and 'Error' in pg.inner_text('#oops')); c.close()
    c, pg = page(UA, "Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});window.AudioContext=function(){throw new Error('no sound')}"); pg.goto(url); ready(pg); pg.keyboard.press('Enter'); pg.wait_for_timeout(500); ok('blocked saving and sound: still plays', not pg.evaluate(INFO)['red']); c.close(); b.close()
# names that are only asked for later: written in the code, or put together there
src = ''.join(open(os.path.join(root, 'js', f), encoding='utf-8').read() for f in os.listdir(os.path.join(root, 'js'))); sw = open(os.path.join(root, 'sw.js'), encoding='utf-8').read()
names = set(re.findall(r"'(assets/[\w./-]+\.\w+)'", src)) | set(re.findall(r"^  '([^']+\.\w+)'", sw, re.M)) | {f'assets/music/{n}.mp3' for n in re.findall(r"file: '([^']+)'", open(os.path.join(root, 'js', 'songs.js'), encoding='utf-8').read())}
ok('every file name matches, also uppercase and lowercase', not (names - real) and not bad, [len(names), sorted(names - real), bad]); srv.shutdown(); sys.exit(1 if fails else 0)
