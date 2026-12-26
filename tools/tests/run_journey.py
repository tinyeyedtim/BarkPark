"""Journey mode. python tools/tests/run_journey.py URL [levels|rules|look]   (levels 1 to levels 4 do a quarter each, to run side by side)"""
import sys, json, os
from playwright.sync_api import sync_playwright
url = sys.argv[1]; what = sys.argv[2] if len(sys.argv) > 2 else 'all'; bad = 0; here = os.path.dirname(os.path.abspath(__file__))
def ok(name, good, info=''):
    global bad; bad += not good; print(('ok   ' if good else 'FAIL ') + name + ('' if good and what != 'levels' else f'  {info}'), flush=True)
KEY = 'bark-park-journey-v1'; ALL = json.dumps({'at': 0, 'levels': {f'j{i}': {'best': 0, 'stars': [], 'done': True} for i in range(1, 21)}})
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    def page(w=844, h=390, touch=True, saved=None):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch); pg = c.new_page(); pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)[:200])); pg.on('console', lambda m: pg.errs.append(m.text[:200]) if m.type == 'error' else None)
        if saved: pg.add_init_script(f"if(!localStorage.getItem('{KEY}'))localStorage.setItem('{KEY}',{json.dumps(saved)})")
        pg.goto(url + '?q=0'); pg.wait_for_function('!!window.SKATE', timeout=20000); pg.add_script_tag(path=os.path.join(here, 'journey_bot.js')); return pg
    if what in ('all', 'levels'):
        pg = page(saved=ALL); ev = pg.evaluate
        dogs = ev("async()=>{const {DOGS}=await import('./js/config.js');window.DG=DOGS;const l=Object.keys(DOGS).sort((a,b)=>DOGS[a].speed-DOGS[b].speed);return [l[0],l.at(-1)]}")
        for i in (range(int(sys.argv[3]) - 1, 20, 4) if len(sys.argv) > 3 else range(20)):
            name = ev(f"SKATE.Progress&&(SKATE.playLevel({i}),SKATE.stage.name)"); slow, fast = [ev(f"ride({i},{{dog:DG['{d}']}})") for d in dogs]
            ok(f'{name}: slowest and fastest dog finish without a bail', slow['done'] and fast['done'] and not slow['bails'] and not fast['bails'], [slow, fast]); ok(f'{name}: at least 60 seconds', fast['t'] >= 60, fast['t'])
            got = set(slow['letters'] + fast['letters']); order = ev("SKATE.course.letters.map(l=>l[0]).join('')"); xs = ev("SKATE.course.letters.map(l=>l[1])"); ok(f'{name}: letters stand in order B-A-R-K', order == 'BARK' and xs == sorted(xs), order)
            tries = [ev(f"ride({i},{{dog:DG.jax,extra:{e},flip:{f}}})") for e, f in ((.3, 'true'), (.6, 'false'), (1, 'false'))]; [got.update(t['letters']) for t in tries]; ok(f'{name}: every letter can be reached', got == set('BARK'), ''.join(sorted(got))); print('     with tricks:', tries[0], flush=True)
            ok(f'{name}: every rail and ledge can be ridden', slow['rails'][0] == slow['rails'][1], slow['rails'])
            n = ev("SKATE.course.cps.length"); ok(f'{name}: 3 to 5 checkpoints', 3 <= n <= 5, n)
        ok('no errors', not pg.errs, pg.errs[:3])
    if what in ('all', 'rules'):
        pg = page(); ev = pg.evaluate; ev("SKATE.show('select')"); pg.click('#select [data-act=journey]'); ok('Journey button opens the map', ev("document.body.dataset.screen") == 'map' and ev('SKATE.park') == 'map')
        ok('only the first place of each island is open', ev("[...document.querySelectorAll('#spots button')].map((b,i)=>b.classList.contains('locked')?0:i+1).filter(Boolean).join()") == '1,11'); pg.click('#mapIsle'); ok('the button goes to island 2', ev('SKATE.map.at') == 10 and ev('SKATE.park') == 'map2' and pg.inner_text('#mapName').startswith('11.')); pg.wait_for_timeout(150); pg.click('#mapPlay'); ok('level 11 starts', ev('SKATE.park') == 'j11'); ev('SKATE.openMap()'); ok('Quit comes back to the same island', ev('SKATE.park') == 'map2'); pg.click('#mapIsle'); ev('SKATE.playLevel(3)'); ok('a locked level does not start', ev('SKATE.state') == 'menu'); ok('cannot walk to a locked place', ev('SKATE.map.go(1)') is False)
        pg.click('#mapPlay'); ok('level 1 starts', ev('SKATE.state') == 'play' and ev('SKATE.park') == 'j1')
        run = "n=>{for(let i=0;i<n;i++)SKATE.tick(SKATE.cfg.step)}"; ev(run, 240); ok('you start standing still', ev('Math.abs(SKATE.sk.vel.x)') < .01); v = []
        for i in range(4): ev("SKATE.input.events.push({type:'push'})"); ev(run, 110); v.append(round(ev('SKATE.sk.vel.x'), 2))
        ok('each of 3 pushes is faster, a 4th is not', v[0] < v[1] < v[2] and abs(v[3] - v[2]) < .1, v); ok('stays on the line', ev('SKATE.sk.pos.z') == 0)
        ev("()=>{const S=SKATE,c=S.course.cps[1];S.sk.reset({x:c.x-.3,z:0,dx:1,dz:0});S.sk.vel.x=8;S.sk.gear=3;S.sk.home=S.course.cps[0];S.combo.score=5000}"); ev(run, 40); at = ev('SKATE.sk.home.x'); ok('passing a flag makes it your checkpoint', at == ev('SKATE.course.cps[1].x'))
        ev("()=>{SKATE.combo.score+=900;SKATE.combo.add('Kickflip',100);SKATE.sk.bail()}"); ev(run, 200); s = ev("[SKATE.sk.pos.x,SKATE.sk.vel.x,SKATE.sk.gear,SKATE.combo.score,SKATE.combo.active,SKATE.bails]"); ok('a bail puts you back at the checkpoint, standing still', abs(s[0] - at) < .1 and abs(s[1]) < .01 and s[2] == 0, s); ok('with the score you had there and no combo', s[3] == 5000 and not s[4] and s[5] == 1, s)
        r = ev('ride(0,{extra:.3,flip:true})'); pg.wait_for_timeout(150); ok('finishing shows the result', r['done'] and ev("document.body.dataset.screen") == 'done', r); best = ev("SKATE.Progress.of('j1').best"); ok('high score kept', best == r['score'], best); pg.screenshot(path=os.path.join(os.environ.get('SHOTS', '.'), 'journey_done.png')) if os.environ.get('SHOTS') else None
        pg.click('#doneNext'); ok('the next place opens', ev("document.querySelectorAll('#spots button')[1].className").find('locked') < 0); pg.reload(); pg.wait_for_function('!!window.SKATE'); ev = pg.evaluate; ok('kept after closing the page', ev("SKATE.Progress.of('j1').best") == best and ev('SKATE.Progress.open(1)') and not ev('SKATE.Progress.open(2)'))
        ev('SKATE.playLevel(0)'); pg.wait_for_timeout(200); ok('high score shown while skating', f'{best:,}' in pg.inner_text('#best'), pg.inner_text('#best')); ev(f'SKATE.combo.score={best + 5}'); pg.wait_for_timeout(200); ok('and it tells you when you beat it', 'New' in pg.inner_text('#best'))
        ev("SKATE.show('select')"); pg.wait_for_timeout(100); ok('leaving puts the parks back', ev('SKATE.park') == 'city' and not ev('SKATE.input.side') and not ev('SKATE.sk.side')); ev('SKATE.begin(false)'); ev(run, 240); ok('a park run rolls off by itself as before', ev('SKATE.sk.speed') > 5 and ev("getComputedStyle(document.getElementById('best')).display") == 'none' and ev("getComputedStyle(document.getElementById('clock')).display") != 'none')
        ok('scores and settings of the parks untouched', ev("Object.keys(localStorage).filter(k=>k.includes('scores')).length") == 0); ok('no errors', not pg.errs, pg.errs[:3])
        # real keys and thumbs
        pg = page(1280, 720, False, ALL); pg.evaluate('SKATE.openMap()'); pg.wait_for_timeout(100); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(2600); ok('right arrow goes to the next place', pg.evaluate('SKATE.map.at') == 1); pg.evaluate('SKATE.openMap(9)'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(150); ok('right from place 10 sails to island 2', pg.evaluate('[SKATE.map.at,SKATE.park].join()') == '10,map2'); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(150); ok('and left comes back', pg.evaluate('[SKATE.map.at,SKATE.park].join()') == '9,map'); pg.evaluate('SKATE.openMap(1)'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200); ok('Enter starts it', pg.evaluate('SKATE.park') == 'j2')
        for _ in range(3): pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(260)
        ok('right arrow pushes', pg.evaluate('SKATE.sk.gear') == 3, pg.evaluate('SKATE.sk.gear')); pg.keyboard.press('Escape'); pg.wait_for_timeout(80); pg.click('#pause [data-act=quit]'); ok('Quit goes to the map', pg.evaluate('SKATE.park') == 'map'); pg.keyboard.press('Escape'); pg.wait_for_timeout(60); ok('no errors with keys', not pg.errs, pg.errs[:3])
        # controller: the stick pushes and never spins, the triggers spin
        def pad(w=1280, h=720, touch=False, park=False):
            c = b.new_context(viewport={'width': w, 'height': h}); g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:200])); g.add_init_script("window.PAD={id:'Xbox Controller',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.PAD]"); g.add_init_script(f"localStorage.setItem('{KEY}',{json.dumps(ALL)})"); g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE'); return g
        AIR = "([ax,bt])=>new Promise(r=>{const S=SKATE,k=S.sk;k.reset({...S.course?.spawn,...(S.stage?{}:{x:9,z:16,dx:0,dz:-1})});PAD.axes[0]=ax;setTimeout(()=>{const g=k.gear;k.vel.y=9;k.pos.y+=.4;k.mode='ground';k.takeoff({y:0},true);k.vel.y=8;if(bt!=null){PAD.buttons[bt]={pressed:true,value:1}}let m=0;const t=setInterval(()=>{m=Math.max(m,Math.abs(k.spun))},8);setTimeout(()=>{clearInterval(t);PAD.axes[0]=0;if(bt!=null)PAD.buttons[bt]={pressed:false,value:0};r([g,Math.round(m)])},400)},150)})"
        g = pad(); g.evaluate('SKATE.playLevel(0)'); g.wait_for_timeout(200); a = g.evaluate(AIR, [1, None]); ok('controller: stick right pushes and does not spin', a[0] == 1 and a[1] == 0, a)
        for n, i in (('LT', 6), ('RT', 7)): a = g.evaluate(AIR, [1, i]); ok(f'controller: {n} spins with the stick still held', a[1] > 90, a)
        g.evaluate("()=>{const k=SKATE.sk;k.reset(SKATE.course.spawn);PAD.buttons[7]={pressed:true,value:1}}"); g.wait_for_timeout(120); g.evaluate("PAD.buttons[7]={pressed:false,value:0}"); ok('controller: RT no longer pushes', g.evaluate('SKATE.sk.gear') == 0)
        ok('controller: the tip names the triggers', 'LT / RT' in g.evaluate("document.getElementById('tips').textContent")); g.evaluate("SKATE.show('select');SKATE.openPark('city');SKATE.begin(true)"); g.wait_for_timeout(150); a = g.evaluate(AIR, [1, None]); ok('parks: the stick still spins', a[1] > 60, a); ok('no errors with the controller', not g.errs, g.errs[:3])
        # touch: a stick still held from pushing does not spin, a new press does
        g = page(844, 390, True, ALL); g.evaluate('SKATE.playLevel(0)'); g.wait_for_timeout(200); r = g.evaluate('''()=>new Promise(async done=>{const L=document.getElementById('touch'),W=m=>new Promise(r=>setTimeout(r,m)),k=SKATE.sk,P=(t,x)=>L.dispatchEvent(new PointerEvent(t,{pointerId:5,pointerType:'touch',clientX:x,clientY:250,bubbles:true,cancelable:true})),up=()=>{k.pos.y+=.4;k.takeoff({y:0},true);k.vel.y=8};P('pointerdown',60);P('pointermove',120);await W(120);up();await W(300);const a=Math.abs(k.spun);k.reset(SKATE.course.spawn);up();P('pointermove',70);P('pointerup',70);await W(50);P('pointerdown',60);P('pointermove',120);await W(300);const b=Math.abs(k.spun);P('pointerup',120);done([a,b])})'''); ok('touch: held stick does not spin, a new press does', r[0] == 0 and r[1] > 40, r)
        for scheme in ('buttons', 'minimal'):
            pg = page(667, 375, True, ALL); pg.evaluate(f"SKATE.change('scheme','{scheme}');SKATE.playLevel(0)"); pg.wait_for_timeout(300)
            for _ in range(3): q = pg.locator('#bPush').bounding_box(); pg.touchscreen.tap(q['x'] + q['width'] / 2, q['y'] + q['height'] / 2); pg.wait_for_timeout(280)
            ok(f'Push button works ({scheme})', pg.evaluate('SKATE.sk.gear') == 3 and pg.evaluate('SKATE.sk.mode') == 'ground', pg.evaluate('[SKATE.sk.gear,SKATE.sk.mode]'))
            for size in range(3):
                pg.evaluate("n=>SKATE.change('size',n)", size); pg.wait_for_timeout(80); pg.evaluate("document.getElementById('names').textContent='Kickflip + Kickflip + Kickflip';document.getElementById('total').textContent='12,345 × 6'")
                r = pg.evaluate("()=>{const R=i=>document.getElementById(i).getBoundingClientRect(),p=R('bPush'),k=document.getElementById('stick').getBoundingClientRect(),hit=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;return{left:p.right<innerWidth*.48,stick:Math.hypot(p.x+p.width/2-k.x,p.y+p.height/2-k.y)-p.width/2-58,ui:['bOllie','bFlip','bGrind','bGrab'].concat(document.body.classList.contains('minimal')?[]:['combo']).filter(i=>hit(p,R(i))&&R(i).width)}}")
                ok(f'Push sits left, beside the stick, touching nothing ({scheme}, size {size})', r['left'] and (scheme == 'minimal' or r['stick'] > 0) and not r['ui'], r)
            if scheme == 'buttons' and os.environ.get('SHOTS'): pg.evaluate("SKATE.change('size',1)"); pg.wait_for_timeout(100); pg.screenshot(path=os.path.join(os.environ['SHOTS'], 'journey_push.jpg'), type='jpeg')
    if what in ('all', 'look'):
        for w, h in ((667, 375), (844, 390), (740, 360), (1180, 820)):
            pg = page(w, h, True, ALL)
            for s in ('select', 'breeds', 'map', 'done'):
                pg.evaluate("s=>s==='map'?SKATE.openMap(4):s==='done'?(SKATE.playLevel(9),ride(9,{limit:.1}),SKATE.sk.pos.x=SKATE.course.finish+1,SKATE.tick(.008)):SKATE.show(s)", s); pg.wait_for_timeout(250)
                r = pg.evaluate("s=>{const e=document.getElementById(s),L=[...e.querySelectorAll('button,.card')].filter(b=>b.offsetParent&&!b.closest('#spots')).map(b=>[b.id||b.textContent.slice(0,14),b.getBoundingClientRect()]);const out=L.filter(([n,q])=>q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1).map(l=>l[0]);const B=L.filter(([n,q])=>1).map(l=>l);const hit=[];const bt=[...e.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.closest('#spots')).map(b=>[b.textContent,b.getBoundingClientRect()]);for(let i=0;i<bt.length;i++)for(let j=i+1;j<bt.length;j++){const a=bt[i][1],c=bt[j][1];if(a.left<c.right-2&&c.left<a.right-2&&a.top<c.bottom-2&&c.top<a.bottom-2)hit.push(bt[i][0]+'/'+bt[j][0])}return{out,hit}}", s)
                ok(f'{s} fits {w}x{h}', not r['out'] and not r['hit'], r)
                if os.environ.get('SHOTS') and w == 667: pg.screenshot(path=os.path.join(os.environ['SHOTS'], f'journey_{s}_{w}.jpg'), type='jpeg')
            ok('no errors', not pg.errs, pg.errs[:3]); pg.context.close()
    b.close()
print('ALL GOOD' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
