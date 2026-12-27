"""Checks that the game can be installed, opens without internet, shows new versions at once and keeps scores. Uses a temporary copy.   python run_app.py"""
import sys, os, json, shutil, subprocess, tempfile, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); tmp = tempfile.mkdtemp(); copy = os.path.join(tmp, 'game'); port = 8137; url = f'http://localhost:{port}/?sw&q=4'; fails = []
shutil.copytree(root, copy, ignore=shutil.ignore_patterns('.git', 'tests'))
def ok(n, v, note=''): print(('PASS ' if v else 'FAIL ') + n, note); v or fails.append(n)
def serve(): s = subprocess.Popen([sys.executable, os.path.join(copy, 'tools', 'serve.py'), str(port), '--quiet'], stdout=subprocess.DEVNULL); time.sleep(1.5); return s
srv = serve()
try:
    with sync_playwright() as p:
        c = p.chromium.launch_persistent_context(os.path.join(tmp, 'profile'), channel='chrome', headless=True, viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        ready = lambda: pg.wait_for_function('!!window.SKATE', timeout=20000)
        pg.goto(url); ready(); pg.evaluate("async()=>{localStorage.setItem('jax-judge-skate-scores-v1','[{\"name\":\"TIM\",\"score\":777}]');await caches.open('other-game-v1');await navigator.serviceWorker.ready}"); pg.wait_for_timeout(500)
        cdp = c.new_cdp_session(pg); e = cdp.send('Page.getInstallabilityErrors')['installabilityErrors']; m = cdp.send('Page.getAppManifest'); ok('Chrome can install it', not e and not m['errors'], json.dumps(e) + json.dumps(m['errors']))
        kept = pg.evaluate("async()=>(await(await caches.open('bark-park-v1')).keys()).map(r=>new URL(r.url).pathname)"); want = {'/' + f.replace(os.sep, '/') for d in ('js', 'css', 'assets', 'lib') for f in (os.path.join(d, n) for n in os.listdir(os.path.join(root, d))) if 'LICENSE' not in f and os.path.isfile(os.path.join(root, f))}; ok('every game file is kept on the first visit', want <= set(kept), sorted(want - set(kept)))
        f = os.path.join(copy, 'js', 'config.js'); s = open(f, encoding='utf-8').read(); open(f, 'w', encoding='utf-8').write(s + '\nwindow.NEWVERSION = 1;\n')
        pg.reload(); ready(); ok('the helper is running', pg.evaluate('!!navigator.serviceWorker.controller')); ok('a new version shows on the next visit', pg.evaluate('window.NEWVERSION===1')); pg.wait_for_timeout(500)
        srv.kill(); srv.wait(); pg.close(); pg = c.new_page(); pg.on('pageerror', lambda e: err.append(str(e)))
        pg.goto(f'http://localhost:{port}/'); ready(); ok('opens without internet, newest version', pg.evaluate('window.NEWVERSION===1'))
        pg.tap('text=Skate!'); pg.wait_for_timeout(400); pg.tap('.dog[data-dog=judge]'); pg.tap('text=Free skate'); pg.wait_for_timeout(300); ok('park pictures show without internet', pg.evaluate("[...document.querySelectorAll('#grid img')].filter(i=>i.complete&&i.naturalWidth).length") == 9); pg.tap('#grid .on'); pg.wait_for_function("SKATE.state==='play'", timeout=8000); ok('plays without internet', True)
        ok('scores are kept', '777' in pg.evaluate("localStorage.getItem('jax-judge-skate-scores-v1')")); ok('other games are left alone', pg.evaluate("caches.has('other-game-v1')")); ok('no errors', not err, err); c.close()
finally: srv.kill(); srv.wait(); shutil.rmtree(tmp, ignore_errors=True)
sys.exit(1 if fails else 0)
