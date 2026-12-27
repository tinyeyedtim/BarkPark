"""How long a tap on a park or a dog takes to show, with the processor slowed to about a phone.   python run_lag.py [url] [slowdown]"""
import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'; slow = float(sys.argv[2]) if len(sys.argv) > 2 else 4; bad = 0
TAP = """async([sel,done])=>{await new Promise(requestAnimationFrame);const ok=new Function('return '+done),b=document.querySelector(sel),t=performance.now();let n=0,end=0,lit=0;b.click();while(n<3&&performance.now()-t<9000){await new Promise(requestAnimationFrame);const x=performance.now();if(b.classList.contains('on'))lit=lit||x;if(ok()){n++;end=end||x}}return [Math.round(lit-t),Math.round(end-t)]}"""
def ok(n, r, light, ready):
    global bad; f = 0 <= r[0] <= light and 0 < r[1] <= ready; bad |= not f; print('PASS' if f else 'FAIL', n, f'button lights after {r[0]} ms, ready after {r[1]} ms')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block'); pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:200])); pg.goto(url + '?park=city'); pg.wait_for_function('!!window.SKATE', timeout=30000)
    c.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': slow}); pg.evaluate("SKATE.show('select')"); pg.wait_for_timeout(3000)
    for r in (1, 2):
        for k in ('bowl', 'flow', 'yard', 'mega', 'pipe', 'plaza', 'gold', 'beach', 'city'): ok(f'{k}, visit {r}', pg.evaluate("SKATE.show('parks')") or pg.wait_for_timeout(250) or pg.evaluate(TAP, [f'#grid [data-park={k}]', f"SKATE.park==='{k}'&&(SKATE.state==='play'||document.body.dataset.screen==='lineup')"]), 120, 600); k in ('pipe', 'gold') and (pg.wait_for_timeout(250), ok(f'{k}: Drop in', [0, pg.evaluate(TAP, ['#lineup [data-act=dropIn]', "SKATE.state==='play'"])[1]], 120, 600)); pg.wait_for_timeout(250)
    pg.evaluate("SKATE.show('breeds')"); pg.wait_for_timeout(4000); K = pg.evaluate("[...document.querySelectorAll('#kinds button')].map(b=>b.dataset.dog)")
    for k in K[1:]: ok(k, pg.evaluate(TAP, [f'#kinds [data-dog={k}]', f'!!SKATE.views.{k}&&SKATE.views.{k}.root.visible']), 120, 400); pg.wait_for_timeout(150)
    # once a round has started, nothing may stop the picture: enemies, colors and the course are ready before the clock runs
    START = """async i=>{SKATE.playLevel(i);let l=performance.now(),t0=l,go=0,worst=0;while(!go||l-go<2500){await new Promise(requestAnimationFrame);const n=performance.now();if(go)worst=Math.max(worst,n-l);else if(!SKATE.holding)go=n;l=n;if(n-t0>9000)break}return [Math.round(go-t0),Math.round(worst)]}"""
    pg.evaluate("SKATE.openMap(0)"); pg.wait_for_timeout(5000)
    for i in (4, 13, 25): r = pg.evaluate(START, i); f = 0 < r[0] < 3500 and r[1] < 150; bad |= not f; print('PASS' if f else 'FAIL', f'level {i + 1} starts after {r[0]} ms, slowest picture after that {r[1]} ms'); pg.evaluate("SKATE.openMap(0)"); pg.wait_for_timeout(300)
    print('errors:', err or 'none'); b.close()
sys.exit(1 if bad or err else 0)
