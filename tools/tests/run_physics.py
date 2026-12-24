"""Physics checks in a real browser. Needs: pip install playwright, and the server running (PLAY.bat).   python run_physics.py moves|jax|judge"""
import sys, os, json
from playwright.sync_api import sync_playwright
what = sys.argv[1]; url = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8080/'
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); pg = b.new_page(viewport={'width': 640, 'height': 360}); err = []
    pg.on('console', lambda m: m.type in ('error', 'warning') and err.append(m.text[:300])); pg.on('pageerror', lambda e: err.append(str(e)[:300]))
    pg.goto(url + '?q=4')
    try: pg.wait_for_function('!!window.SKATE', timeout=12000)
    except Exception: print('GAME DID NOT START', err); b.close(); sys.exit(1)
    pg.add_script_tag(path=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'physics.js'))
    if what == 'moves':
        for n in pg.evaluate('PT.names'): print(f'{n:16}', json.dumps(pg.evaluate('n => PT.run(n)', n)))
    else:
        pg.evaluate("k => import('./js/config.js').then(m => { SKATE.sk.dog = m.DOGS[k]; })", what)
        for s in (3, 91): print(what, s, json.dumps(pg.evaluate('s => PT.run("fuzz", s, 5)', s)))
    print('console:', err or 'clean'); b.close()
