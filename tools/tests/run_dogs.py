"""Every dog: loads only when picked, stands and skates, does its own special with real keys, and is remembered.   python run_dogs.py [url] [folder for screenshots]"""
import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'; out = sys.argv[2] if len(sys.argv) > 2 else ''; bad = 0
def ok(n, v, x=''):
    global bad; bad |= not v; print('PASS' if v else 'FAIL', n, x)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); ctx = b.new_context(viewport={'width': 844, 'height': 390}, service_workers='block'); pg = ctx.new_page(); pg.set_default_timeout(8000); err = []; got = []
    pg.on('pageerror', lambda e: err.append(str(e)[:300])); pg.on('console', lambda m: m.type == 'error' and 'ERR_FAILED' not in m.text and err.append(m.text[:300])); pg.on('request', lambda r: '/breeds/' in r.url and got.append(r.url.split('/')[-1])); start = lambda: (pg.goto(url + '?q=3&park=yard'), pg.wait_for_function('!!window.SKATE'))
    start(); D = pg.evaluate("import('./js/config.js').then(m=>m.DOGS)"); breeds = [k for k in D if not D[k].get('star')]; ok('no breed is loaded before it is picked', not got, got); ok('Jax is maxed out', all(v == 5 for v in D['jax']['stats'].values()) and D['jax']['speed'] == D['judge']['speed'] and D['jax']['balance'] == D['judge']['balance'])
    # no internet: the pick fails politely, the old dog stays, and it works again afterwards
    pg.route('**/breeds/*', lambda r: r.abort()); pg.click('text=Skate!'); pg.click('#more'); pg.wait_for_timeout(500); t = pg.inner_text('#breed small'); ok('without internet it says so and keeps the dog you had', 'internet' in t and pg.evaluate("document.querySelector('#breeds [data-act=run]').disabled"), t); pg.unroute('**/breeds/*')
    for k in breeds:
        pg.click(f'#kinds [data-dog={k}]'); pg.wait_for_function('k=>!!SKATE.views[k]', arg=k); pg.wait_for_timeout(500); s = pg.evaluate("k=>({seen:Object.keys(SKATE.views).filter(d=>SKATE.views[d].root.visible),name:document.querySelector('#breed b').textContent})", k); ok(k + ' stands in the menu, alone', s['seen'] == [k] and s['name'] == D[k]['name'], s); out and pg.screenshot(path=f'{out}/dogs_{k}.png')
    ok('each breed is fetched once', all(1 <= got.count(k + '.glb') <= 1 + (k == breeds[0]) for k in breeds), got); pg.click('#breeds [data-go=select]'); pg.wait_for_timeout(300); ok('the middle card names the breed', D[breeds[-1]]['name'] in pg.inner_text('#more')); out and pg.screenshot(path=f'{out}/dogs_select.png')
    for k in D:
        if D[k].get('star'): pg.click(f'#select .dog[data-dog={k}]'); pg.click('#select [data-act=free]'); pg.click('#grid .on')
        else: pg.click('#more'); pg.click(f'#kinds [data-dog={k}]'); pg.click('#breeds [data-act=free]'); pg.click('#grid .on')
        pg.wait_for_timeout(150); pg.evaluate("()=>{const s=SKATE.sk;window.names=[];const o=SKATE.combo.on;window.back=()=>{SKATE.combo.on=o};SKATE.combo.on=(t,e)=>{if(t==='trick')names.push(e.name);o(t,e)};SKATE.combo.meter=1;s.reset({x:-20,z:10,dx:1,dz:0});s.pos.y=9;s.vel.set(3,7,0);s.mode='air';s.airT=.2}")
        pg.keyboard.press('KeyA', delay=40); pg.wait_for_timeout(30); pg.keyboard.press('KeyD', delay=40); pg.keyboard.down('KeyL'); pg.wait_for_timeout(320); r = pg.evaluate("k=>({names,prop:SKATE.views[k].props.some(m=>m.visible),who:document.querySelector('#who').textContent,seen:Object.keys(SKATE.views).filter(d=>SKATE.views[d].root.visible)})", k); out and pg.screenshot(path=f'{out}/special_{k}.png'); pg.keyboard.up('KeyL'); pg.evaluate('back()')
        ok(k + ' does ' + D[k]['trick']['name'], any(D[k]['trick']['name'] in n for n in r['names']) and r['prop'] and r['seen'] == [k] and D[k]['name'] in r['who'], r); pg.wait_for_timeout(900); ok(k + ' puts its toy away', not pg.evaluate("k=>SKATE.views[k].props.some(m=>m.visible)", k)); pg.keyboard.press('Escape'); pg.click('#pause [data-act=quit]'); pg.click('text=Skate!')
    start(); ok('the last breed is remembered', pg.evaluate("k=>!!SKATE.views[k]&&SKATE.views[k].root.visible", breeds[-1])); pg.route('**/breeds/*', lambda r: r.abort()); start(); pg.wait_for_function("Object.keys(SKATE.views).length > 1", timeout=9000); ok('and falls back to Jax when it cannot load', pg.evaluate("Object.keys(SKATE.views).sort().join()") == 'jax,judge', pg.evaluate("Object.keys(SKATE.views).sort().join()")); ok('no errors', not err, err); b.close()
sys.exit(bad)
