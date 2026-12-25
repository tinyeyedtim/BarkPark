"""Plays the real game in Chrome with real key presses, touches and a pretend controller.
   python run_play.py keyboard|touch|iphone|pad|flow|private|speed|slowphone [url] [folder for screenshots]"""
import sys, json, time
from playwright.sync_api import sync_playwright
what = sys.argv[1]; url = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8080/'; out = sys.argv[3] if len(sys.argv) > 3 else None
R = {}; err = []
def ok(n, v, note=''): R[n] = bool(v); print(('PASS ' if v else 'FAIL ') + what + ': ' + n + (f'  ({note})' if note != '' else ''))
PLACE = "([x,z,dx,dz,v])=>{const s=SKATE.sk;s.reset({x,z,dx,dz});s.vel.copy(s.f).multiplyScalar(v);SKATE.combo.reset();window.L=[];if(!window.H){window.H=1;const o=s.on;s.on=(t,e)=>{L.push(t);o(t,e)};const c=SKATE.combo.on;SKATE.combo.on=(t,e)=>{if(e.name)L.push(e.name);else if(t==='bank')L.push('bank');c(t,e)}}}"
with sync_playwright() as p:
    b = p.webkit.launch(headless=True) if what == 'iphone' else p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    phone = what in ('touch', 'slowphone', 'iphone'); ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=3, is_mobile=True, has_touch=True) if phone else b.new_context(viewport={'width': 1280, 'height': 720})
    if what == 'private': ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    if what == 'pad': ctx.add_init_script("window.PAD={id:'DualSense Wireless Controller (Vendor: 054c)',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.PAD]")
    pg = ctx.new_page(); pg.set_default_timeout(8000); pg.on('console', lambda m: m.type in ('error', 'warning') and err.append(m.text[:300])); pg.on('pageerror', lambda e: err.append('ERROR ' + str(e)[:300]))
    pg.goto(url + ('' if what in ('speed', 'slowphone') else '?q=2')); pg.wait_for_function('!!window.SKATE', timeout=15000); pg.wait_for_timeout(500)
    ev = pg.evaluate; log = lambda: ev('L'); mode = lambda: ev('SKATE.sk.mode'); shot = lambda n: out and pg.screenshot(path=f'{out}/{what}_{n}.png')
    until = lambda js, ms=4000: pg.wait_for_function(js, timeout=ms, polling='raf')
    place = lambda *a: ev(PLACE, list(a))
    def start(free=True):
        if phone: pg.tap('text=Skate!'); pg.wait_for_timeout(500); shot('select'); pg.tap('.dog[data-dog=judge]'); pg.tap('text=Free skate' if free else 'text=2-minute run')
        else: pg.click('text=Skate!'); pg.wait_for_timeout(500); shot('select'); pg.click('.dog[data-dog=judge]'); pg.click('text=Free skate' if free else 'text=2-minute run')
        until("SKATE.state==='play'"); pg.wait_for_timeout(200)
    if what == 'keyboard':
        shot('title'); start(); k = pg.keyboard; ok('picked Judge', ev('SKATE.sk.dog.name') == 'Judge')
        for key, d, name in (('KeyA', 'left', 'Kickflip'), ('KeyD', 'right', 'Heelflip'), ('KeyS', 'down', 'Shuvit')):
            place(9, 17, 0, -1, 9); k.down('Space'); pg.wait_for_timeout(450); k.up('Space'); until("SKATE.sk.mode==='air'"); k.down(key); k.press('KeyJ'); pg.wait_for_timeout(60); k.up(key); pg.wait_for_timeout(120); shot(name); pg.wait_for_timeout(1500); ok(f'{name} landed and banked', name in log() and 'bank' in log() and 'bail' not in log(), log())
        place(9, 17, 0, -1, 9); k.down('KeyK'); pg.wait_for_timeout(560); k.up('KeyK'); until("SKATE.sk.mode==='air'"); k.down('ArrowRight'); pg.wait_for_timeout(480); k.up('ArrowRight'); pg.wait_for_timeout(1300); ok('spin', any(x in log() for x in ('180', '360')) and 'bail' not in log(), log())
        place(9, 17, 0, -1, 9); k.down('KeyK'); pg.wait_for_timeout(560); k.up('KeyK'); until("SKATE.sk.mode==='air'"); k.down('ArrowUp'); k.down('KeyL'); pg.wait_for_timeout(300); k.up('KeyL'); k.up('ArrowUp'); pg.wait_for_timeout(500); ok('grab', 'Nose Boop' in log(), log())
        place(.5, 17.4, 0, -1, 9); pg.wait_for_timeout(230); k.press('KeyI'); pg.wait_for_timeout(200); shot('grind'); ok('grind from the ground', 'grind' in log(), log())
        place(-1, 9, 1, 0, 8); pg.wait_for_timeout(100); k.press('KeyW', delay=60); k.press('KeyS', delay=60); pg.wait_for_timeout(100); ok('manual', 'Manual' in log(), log()); shot('manual')
        pg.wait_for_timeout(700); METER = "(()=>{const r=document.querySelector('#balance i').getBoundingClientRect(),b=document.getElementById('balance').getBoundingClientRect(),d=SKATE.sk.pos.clone();d.y+=.6;d.project(SKATE.cam);const X=(d.x+1)/2*innerWidth,Y=(1-d.y)/2*innerHeight;return {needleX:r.x,needleY:r.y,bal:SKATE.sk.bal,cls:document.getElementById('balance').className,cover:X>b.x&&X<b.right&&Y>b.y&&Y<b.bottom,far:Math.round(Math.hypot(Math.max(b.x-X,0,X-b.right),Math.max(b.y-Y,0,Y-b.bottom)))}})()"
        place(-20, 11.2, 1, 0, 6); k.press('KeyW', delay=60); k.press('KeyS', delay=150); m = ev(METER); ok('the Down that starts a manual does not tip the meter', abs(m['bal']) < .12, round(m['bal'], 2)); pg.wait_for_timeout(300); y0 = ev(METER)['bal']; k.down('ArrowUp'); pg.wait_for_timeout(130); k.up('ArrowUp'); m2 = ev(METER); ok('Up moves the needle up in a manual', m2['bal'] > y0 + .08, [round(y0, 2), round(m2['bal'], 2)]); ok('vertical meter beside the dog, not over it', 'v' in m2['cls'] and not m2['cover'] and m2['far'] < 260, m2); shot('meter_manual')
        place(.5, 17.4, 0, -1, 9); pg.wait_for_timeout(230); k.press('KeyI'); until("SKATE.sk.mode==='grind'"); pg.wait_for_timeout(350); x0 = ev('SKATE.sk.bal'); ok('grind starts centered', abs(x0) < .12, round(x0, 2)); k.down('ArrowRight'); pg.wait_for_timeout(130); m3 = ev(METER); k.up('ArrowRight'); ok('Right moves the needle right', m3['bal'] > x0 + .08, round(m3['bal'], 2)); ok('horizontal meter above the dog, not over it', 'v' not in m3['cls'] and not m3['cover'] and m3['far'] < 260, m3); k.down('ArrowRight'); until('SKATE.sk.bal>.97', 2000); shot('meter_edge'); ok('edge warning shows and there is a moment before the bail', 'danger' in ev("document.getElementById('balance').className") and mode() == 'grind'); k.up('ArrowRight'); until("SKATE.sk.mode==='bail'||SKATE.sk.mode==='grind'"); place(9, 16, 0, -1, 5); pg.wait_for_timeout(200)
        k.press('Escape'); pg.wait_for_timeout(150); a = ev('SKATE.sk.pos.x'); pg.wait_for_timeout(250); ok('pause freezes play', ev("SKATE.state") == 'paused' and a == ev('SKATE.sk.pos.x')); shot('pause'); k.press('Escape'); pg.wait_for_timeout(100); ok('resume', ev("SKATE.state") == 'play')
    if what == 'slowphone':   # a rough stand-in for a mid-range phone: this computer's processor slowed six times
        start(); ctx.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': 6}); r = ev("()=>new Promise(r=>{let n=0,t0=performance.now();const f=t=>{n++;t-t0<8000?requestAnimationFrame(f):r(+(n/(t-t0)*1000).toFixed(1))};requestAnimationFrame(f)})"); ok('55+ frames per second with a 6x slower processor', r > 55, r)
    elif what == 'iphone':   # Safari's engine (WebKit) at iPhone size
        print('     ' + ev('navigator.userAgent')); start(); shot('play'); E = "([t,id,x,y])=>document.getElementById('touch').dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}))"
        f = lambda t, i, x, y: ev(E, ['pointer' + t, i, x, y])
        for dx, dy, name in ((-60, 0, 'Kickflip'), (60, 0, 'Heelflip'), (0, 60, 'Shuvit')):
            place(9, 17, 0, -1, 9); f('down', 2, 680, 230); pg.wait_for_timeout(480); f('up', 2, 680, 230); until("SKATE.sk.mode==='air'"); f('down', 2, 680, 230); f('move', 2, 680 + dx, 230 + dy); f('up', 2, 680 + dx, 230 + dy); pg.wait_for_timeout(1700); ok(f'{name} flick', name in log() and 'bail' not in log(), log())
        place(-1, 9, 1, 0, 8); f('down', 1, 150, 250); f('move', 1, 200, 250); pg.wait_for_timeout(80); ok('steers', ev('SKATE.input.x') > .9); f('up', 1, 200, 250); shot('ride'); pg.tap('#pauseBtn'); pg.wait_for_timeout(200); ok('pause button', ev('SKATE.state') == 'paused'); ok('no zoom or scroll', ev('scrollX===0&&scrollY===0&&visualViewport.scale===1'))
    elif phone:
        shot('title'); start(); c = ctx.new_cdp_session(pg); pts = {}
        def send(t): c.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in pts.items()]})
        def dn(i, x, y): pts[i] = (x, y); send('touchStart')
        def mv(i, x, y): pts[i] = (x, y); send('touchMove')
        def up(i): pts.pop(i); send('touchEnd')
        place(9, 17, 0, -1, 9); dn(1, 150, 270); mv(1, 200, 270); dn(2, 680, 250); pg.wait_for_timeout(120); st = ev('[SKATE.input.x,SKATE.input.jump]'); shot('thumbs'); ok('both thumbs at once', st[0] > .6 and st[1], st); up(2); up(1); pg.wait_for_timeout(500)
        for (dx, dy, name) in ((-60, 0, 'Kickflip'), (60, 0, 'Heelflip'), (0, 60, 'Shuvit')):
            place(9, 17, 0, -1, 9); dn(2, 680, 230); pg.wait_for_timeout(480); up(2); until("SKATE.sk.mode==='air'"); dn(2, 680, 230); mv(2, 680 + dx / 2, 230 + dy / 2); mv(2, 680 + dx, 230 + dy); up(2); pg.wait_for_timeout(1700); ok(f'{name} flick', name in log() and 'bail' not in log(), log())
        place(9, 17, 0, -1, 9); dn(2, 680, 250); pg.wait_for_timeout(560); up(2); until("SKATE.sk.mode==='air'"); dn(2, 680, 250); mv(2, 680, 190); pg.wait_for_timeout(280); shot('grab'); up(2); pg.wait_for_timeout(400); ok('flick up and hold grabs', 'grab' in log(), log())
        place(.9, 17.4, 0, -1, 9); pg.wait_for_timeout(230); dn(2, 680, 250); pg.wait_for_timeout(50); up(2); pg.wait_for_timeout(220); shot('grind'); ok('tap near a rail grinds', 'grind' in log(), log())
        place(-1, 9, 1, 0, 8); dn(1, 150, 250); mv(1, 150, 205); pg.wait_for_timeout(50); mv(1, 150, 300); pg.wait_for_timeout(60); mv(1, 150, 250); pg.wait_for_timeout(100); ok('stick up-down manual', 'Manual' in log(), log()); up(1)
        ev("()=>{const s=SKATE.sk;s.reset({x:9,z:-8,dx:0,dz:-1});s.vel.copy(s.f).multiplyScalar(11.5);window.L=[]}"); dn(2, 680, 230); until("SKATE.sk.mode==='air'"); mv(2, 650, 230); mv(2, 600, 230); pg.wait_for_timeout(500); ok('flick works after riding off a ramp with the thumb down', 'Kickflip' in log(), log()); up(2); pg.wait_for_timeout(900)
        place(9, 17, 0, -1, 9); dn(2, 680, 230); pg.wait_for_timeout(480); mv(2, 700, 230); mv(2, 745, 232); up(2); pg.wait_for_timeout(1500); ok('hold then flick off: ollie and trick in one move', 'pop' in log() and 'Heelflip' in log() and 'bail' not in log(), log())
        place(9, 17, 0, -1, 9); dn(2, 680, 230); pg.wait_for_timeout(480); up(2); until("SKATE.sk.mode==='air'"); ev("()=>{const l=document.getElementById('touch'),e=(t,x)=>l.dispatchEvent(new PointerEvent(t,{pointerId:77,pointerType:'touch',clientX:x,clientY:230,bubbles:true}));e('pointerdown',680);e('pointerup',620)}"); pg.wait_for_timeout(500); ok('a flick faster than one frame still counts', 'Kickflip' in log(), log()); pg.wait_for_timeout(1300)
        place(-1, 9, 1, 0, 8); ev("()=>{const l=document.getElementById('touch'),e=(t,y)=>l.dispatchEvent(new PointerEvent(t,{pointerId:78,pointerType:'touch',clientX:150,clientY:y,bubbles:true}));e('pointerdown',250);e('pointermove',200);e('pointermove',300);e('pointerup',250)}"); pg.wait_for_timeout(100); ok('a manual faster than one frame still counts', 'Manual' in log(), log())
        place(9, 17, 0, -1, 9); dn(2, 680, 230); pg.wait_for_timeout(300); pts.clear(); c.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []}); pg.wait_for_timeout(200); ok('an interrupted touch does nothing', 'pop' not in log() and not ev('SKATE.input.jump'), log())
        place(9, 17, 0, -1, 6); dn(1, 150, 250); mv(1, 100, 262); pg.wait_for_timeout(60); ok('slightly low thumb steers without braking', ev('SKATE.input.x') < -.9 and ev('SKATE.input.y') == 0, ev('[SKATE.input.x,SKATE.input.y]')); mv(1, 140, 262); pg.wait_for_timeout(60); ok('turning back is instant', ev('SKATE.input.x') > -.4, ev('SKATE.input.x')); up(1)
        lag = ev("()=>new Promise(async r=>{const l=document.getElementById('touch'),out=[],e=(t,x)=>l.dispatchEvent(new PointerEvent(t,{pointerId:79,pointerType:'touch',clientX:x,clientY:250,bubbles:true}));for(let i=0;i<12;i++){await new Promise(q=>setTimeout(q,37));e('pointerdown',150);const t=performance.now();e('pointermove',200);while(SKATE.input.x<.5)await new Promise(requestAnimationFrame);out.push(performance.now()-t);e('pointerup',200)}r(Math.max(...out))})"); ok('thumb reaches the game within two frames', lag < 34, f'{lag:.1f} ms worst')
        dn(1, 150, 250); mv(1, 190, 250); dn(3, 805, 35); pg.wait_for_timeout(150); ok('pause works with the other thumb down', ev('SKATE.state') == 'paused'); up(3); up(1); pg.wait_for_timeout(150); ok('stays paused, stick hidden', ev('SKATE.state') == 'paused' and not ev("document.getElementById('stick').classList.contains('on')")); pg.tap('text=Keep skating'); pg.wait_for_timeout(150)
        ok('page did not scroll or zoom', ev('scrollX===0&&scrollY===0&&visualViewport.scale===1')); ok('sound running after touch', ev('SKATE.sound.running')); pg.tap('#pauseBtn'); pg.wait_for_timeout(200); ok('pause button', ev('SKATE.state') == 'paused'); shot('pause')
        small = ev("[...document.querySelectorAll('.screen:not([hidden]) button')].map(b=>{const r=b.getBoundingClientRect();return [b.textContent,r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth]}).filter(x=>!x[1])"); ok('all pause buttons on screen', not small, small)
        ev('SKATE.begin(true)'); pg.wait_for_timeout(400); place(-1, 9, 1, 0, 8); pg.tap('#pauseBtn'); pg.wait_for_timeout(200); size = "(()=>{SKATE.cam.updateMatrixWorld();const a=SKATE.sk.pos.clone();return 1/a.distanceTo(SKATE.cam.position)})()"; got = [pg.inner_text('#zoomBtn')]; shot('pause')
        for _ in range(4): pg.tap('#zoomBtn'); got.append(pg.inner_text('#zoomBtn'))
        ok('phone starts closest, zoom button cycles', got == ['Zoom: closest', 'Zoom: far', 'Zoom: close', 'Zoom: closer', 'Zoom: closest'], got); sz = []
        for z in range(4): pg.tap('#zoomBtn'); sz.append(round(ev(size), 3))
        far = sz[0]; ok('close view is at least 15% bigger', sz[1] / far >= 1.15, [round(v / far, 2) for v in sz]); ok('zoom remembered', ev("JSON.parse(localStorage.getItem('jax-judge-skate-prefs-v1')).zoom") == 3)
        for z in (3, 0, 1):
            ev('SKATE.begin(true)'); pg.wait_for_timeout(1100); shot(f'zoom{z}'); pg.tap('#pauseBtn'); pg.wait_for_timeout(150); pg.tap('#zoomBtn')
        for w, h in ((667, 375), (932, 430), (1180, 820)):
            pg.set_viewport_size({'width': w, 'height': h}); bad = []
            for n in ('title', 'select', 'help', 'pause', 'results', 'scores'): ev('n=>SKATE.show(n)', n); bad += ev("n=>[...document.querySelectorAll('.screen:not([hidden]) button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth)}).map(b=>n+':'+b.textContent)", n)
            ok(f'all buttons fit at {w}x{h}', not bad, bad)
        ev('SKATE.begin(true)')
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(200); ok('asks to turn the phone', pg.is_visible('#rotate')); ok('turning upright pauses', ev('SKATE.state') == 'paused'); shot('portrait')
    if what == 'pad':
        btn = lambda i, v: ev('([i,v])=>{PAD.buttons[i].pressed=v}', [i, v]); axe = lambda i, v: ev('([i,v])=>{PAD.axes[i]=v}', [i, v])
        def tap(i): btn(i, True); pg.wait_for_timeout(70); btn(i, False); pg.wait_for_timeout(70)
        tap(0); pg.wait_for_timeout(300); ok('menu opens with controller', pg.is_visible('#select')); tap(0); until("SKATE.state==='play'"); ok('PlayStation prompts', 'Cross' in ev("document.getElementById('tips').textContent"))
        place(9, 17, 0, -1, 9); btn(0, True); pg.wait_for_timeout(450); btn(0, False); until("SKATE.sk.mode==='air'"); axe(0, -1); pg.wait_for_timeout(20); btn(2, True); pg.wait_for_timeout(60); btn(2, False); axe(0, 0); pg.wait_for_timeout(1500); ok('kickflip', 'Kickflip' in log() and 'bail' not in log(), log())
        for i, v, n in ((2, 1, 'Heelflip'), (3, 1, 'Shuvit'), (2, -1, 'Kickflip')): place(9, 17, 0, -1, 9); btn(0, True); pg.wait_for_timeout(450); btn(0, False); until("SKATE.sk.mode==='air'"); axe(i, v); pg.wait_for_timeout(70); axe(i, 0); pg.wait_for_timeout(1500); ok(f'right stick {n}', n in log() and 'bail' not in log(), log())
        place(.5, 17.4, 0, -1, 9); pg.wait_for_timeout(230); tap(3); pg.wait_for_timeout(100); ok('grind', 'grind' in log(), log()); tap(9); ok('Start pauses', ev('SKATE.state') == 'paused')
    if what in ('flow', 'private'):
        start(False); ev("SKATE.left=1.2"); place(9, 17, 0, -1, 9); ev("SKATE.combo.score=25000"); pg.wait_for_timeout(500); pg.keyboard.down('Space'); pg.wait_for_timeout(480); pg.keyboard.up('Space'); until("SKATE.sk.mode==='air'"); pg.keyboard.down('KeyA'); pg.keyboard.press('KeyJ'); pg.keyboard.up('KeyA'); until('SKATE.left===0', 3000); s1 = ev('SKATE.state'); until("SKATE.state==='over'", 6000); pg.wait_for_timeout(300)
        ok('combo in progress still counted after time ran out', s1 == 'play' and ev('SKATE.combo.score') > 25000, ev('SKATE.combo.score')); ok('rank', 'Very Good Boy' in pg.inner_text('#rank')); shot('results'); 
        for ch in 'PAK': pg.keyboard.press('Key' + ch)
        pg.keyboard.press('Enter'); pg.wait_for_timeout(300); ok('score listed with initials', 'PAK' in pg.inner_text('#list'), pg.inner_text('#list').replace('\n', ' ')); shot('scores'); ok('storage warning only when blocked', pg.is_visible('#nosave') == (what == 'private'))
        if what == 'flow':
            pg.reload(); pg.wait_for_function('!!window.SKATE'); pg.click('text=High scores'); pg.wait_for_timeout(200); ok('score survives reload', 'PAK' in pg.inner_text('#list')); pg.click('#scores [data-go=title]'); start(False); place(24, -19, 1, 0, 11.5)
            for l in 'BARK': ev("l=>{const q=SKATE.sk;}", l)
            ev("[['B',-16.5,3.3,-14.5],['A',-3,2.8,4.75],['R',31,5.1,-19],['K',28.1,3.9,19.1]].forEach((l,i)=>setTimeout(()=>{SKATE.sk.mode='air';SKATE.sk.vel.set(0,2,0);SKATE.sk.pos.set(l[1],l[2]-.4,l[3])},i*250))"); pg.wait_for_timeout(1300); ok('B-A-R-K pays a bonus', ev("Object.keys(SKATE.combo.letters).length") == 4 and ev('SKATE.combo.score') >= 10500, ev('SKATE.combo.score'))
    if what == 'speed':
        start(); ev("SKATE.auto.fn=(s,i)=>{if(Math.random()<.004)i.events.push({type:'ollie'});}"); r = ev("()=>new Promise(r=>{let n=0,t0=performance.now(),w=0,l=t0;const f=t=>{const d=t-l;l=t;if(n)w=Math.max(w,d);n++;t-t0<9000?requestAnimationFrame(f):r({fps:+(n/(t-t0)*1000).toFixed(1),worst:+w.toFixed(1)})};requestAnimationFrame(f)})"); i = ev("({calls:SKATE.renderer.info.render.calls,tris:SKATE.renderer.info.render.triangles,level:SKATE.level})"); ok('55+ frames per second', r['fps'] > 55, json.dumps({**r, **i}))
        ev("SKATE.auto.fn=null"); t = ev("()=>{const g=SKATE.renderer.getContext(),px=new Uint8Array(4),t=performance.now();for(let i=0;i<60;i++){SKATE.renderer.render(SKATE.scene,SKATE.cam);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)}return (performance.now()-t)/60}"); print(f'     one full picture takes {t:.2f} ms here')
    ok('console clean', not err, err or ''); b.close()
sys.exit(0 if all(R.values()) else 1)
