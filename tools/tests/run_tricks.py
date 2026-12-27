"""Does every trick with real key presses, a pretend controller or real touches, and checks the right name scores.
   python run_tricks.py keyboard|pad|buttons|minimal [url] [jax|judge]"""
import sys, json
from playwright.sync_api import sync_playwright
what = sys.argv[1]; url = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8080/'; dog = sys.argv[3] if len(sys.argv) > 3 else 'jax'
touch = what in ('buttons', 'minimal'); fails = []; n = 0; err = []
VEC = {'none': (0, 0), 'left': (-1, 0), 'right': (1, 0), 'up': (0, 1), 'down': (0, -1), 'upleft': (-1, 1), 'upright': (1, 1), 'downleft': (-1, -1), 'downright': (1, -1)}
SETUP = """([kind,a])=>{const {sk,combo,input}=SKATE;if(!window.H){window.H=1;const c=combo.on,o=sk.on;combo.on=(t,e)=>{if(t==='trick')L.push(e.name);c(t,e)};sk.on=(t,e)=>{L.push('*'+t);o(t,e)}}
 combo.reset();window.L=[];sk.rand=()=>.5;const go=(x,z,dx,dz,v)=>{sk.reset({x,z,dx,dz});sk.vel.copy(sk.f).multiplyScalar(v)};
 if(kind==='air'){go(9,16,0,-1,5);sk.mode='air';sk.airT=.1;sk.popped=true;sk.pos.y=1.6;sk.vel.set(0,a||9,-4)} if(kind==='ground')go(9,18,0,-1,8); if(kind==='rail')go(.4,17.6,0,-1,8.5); if(kind==='flat')go(-20,12.7,1,0,6); if(kind==='ramp')go(24,-19,1,0,11.5); if(kind==='wall'){go(-29.8,12.6,-1,0,8);sk.mode='air';sk.airT=.1;sk.popped=true;sk.pos.y=1.5;sk.vel.set(-7,4.5,-2.5)} if(a==='full')combo.meter=1;input.events.length=0}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True) if touch else b.new_context(viewport={'width': 960, 'height': 540})
    ctx.add_init_script("if(!localStorage.getItem('jax-judge-skate-prefs-v1'))localStorage.setItem('jax-judge-skate-prefs-v1','%s')" % json.dumps({'scheme': what if touch else 'buttons', 'dog': dog}))
    if what == 'pad': ctx.add_init_script("window.PAD={id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.PAD]")
    pg = ctx.new_page(); pg.set_default_timeout(6000); pg.on('console', lambda m: m.type in ('error', 'warning') and err.append(m.text[:300])); pg.on('pageerror', lambda e: err.append('ERROR ' + str(e)[:300])); pg.goto(url + '?q=4&park=city'); pg.wait_for_function('!!window.SKATE', timeout=15000)
    ev = pg.evaluate; wait = pg.wait_for_timeout; ev('SKATE.begin(true)'); wait(150); until = lambda js, ms=2500: pg.wait_for_function(js, timeout=ms, polling='raf')
    c = ctx.new_cdp_session(pg) if touch else None; pts = {}; home = (150, 260); held = set()
    def send(t, gone=None): c.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in (gone or pts).items()]})
    def lift(i): send('touchEnd', {i: pts.pop(i)})   # touchEnd names the finger that leaves
    def face(d):   # hold a direction
        x, y = VEC[d]
        if what == 'keyboard':
            want = {k for k, on in (('KeyA', x < 0), ('KeyD', x > 0), ('KeyW', y > 0), ('KeyS', y < 0)) if on}
            for k in held - want: pg.keyboard.up(k)
            for k in want - held: pg.keyboard.down(k)
            held.clear(); held.update(want)
        elif what == 'pad': k = .75 if x and y else 1; ev('([x,y])=>{PAD.axes[0]=x;PAD.axes[1]=y}', [x * k, -y * k])
        elif d == 'none':
            if 1 in pts: lift(1)
        else:
            if 1 not in pts: pts[1] = home; send('touchStart')
            k = 36 if x and y else 48; pts[1] = (home[0] + x * k, home[1] - y * k); send('touchMove')
    KEY = {'ollie': 'KeyK', 'flip': 'KeyJ', 'grab': 'KeyL', 'grind': 'KeyI', 'nollie': 'KeyU', 'switch': 'KeyO', 'fast': 'KeyE'}; PADB = {'ollie': 0, 'grab': 1, 'flip': 2, 'grind': 3, 'fast': 5, 'nollie': 6, 'switch': 7}
    SPOT = {k: tuple(ev("k=>{const q=document.querySelector(`#pad [data-b=${k}]`).getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2]}", k)) for k in ('ollie', 'flip', 'grab', 'grind')} if what == 'buttons' else {}
    def down(k):
        if what == 'keyboard': pg.keyboard.down(KEY[k])
        elif what == 'pad': ev('i=>{PAD.buttons[i].pressed=true;PAD.buttons[i].value=1}', PADB[k])
        else: pts[2] = SPOT.get(k, (680, 230)); send('touchStart')
    def up(k):
        if what == 'keyboard': pg.keyboard.up(KEY[k])
        elif what == 'pad': ev('i=>{PAD.buttons[i].pressed=false;PAD.buttons[i].value=0}', PADB[k])
        elif 2 in pts: lift(2)
    def tap(k, ms=35): down(k); wait(ms); up(k); wait(25)
    def flick(dx, dy): pts[2] = (680, 230); send('touchStart'); pts[2] = (680 + dx, 230 + dy); send('touchMove'); wait(20); lift(2)
    def setup(kind, a=0):
        face('none'); ev(SETUP, [kind, a])
    def check(name, how=''):
        global n; n += 1; L = ev('L')
        if name not in L: fails.append(name); print('FAIL', what, name, how, L[:12])
    T = ev("import('./js/tricks.js').then(t=>JSON.parse(JSON.stringify({...t})))"); F, G, R = T['FLIPS'], T['GRABS'], T['GRINDS']; M = T['MOVES']; mini = what == 'minimal'
    for d in F:
        if d == 'none' or mini and d not in ('left', 'right', 'down'): continue
        setup('air')
        if mini: flick(*{'left': (-60, 0), 'right': (60, 0), 'down': (0, 60)}[d])
        else: face(d); wait(20); tap('flip'); face('none')
        until(f"L.includes({json.dumps(F[d]['name'])})||L.includes('*bail')||SKATE.sk.mode==='ground'"); check(F[d]['name'], d)
    # the same flip twice: the double, as one trick
    for d in T['FLIPS2']:
        if mini and d not in ('left', 'right', 'down'): continue
        setup('air', 12)
        if mini: k = {'left': (-60, 0), 'right': (60, 0), 'down': (0, 60)}[d]; flick(*k); wait(30); flick(*k)
        else: face(d); wait(20); tap('flip'); wait(30); tap('flip')
        face('none'); wait(900); check(T['FLIPS2'][d]['name'], 'twice ' + d); L = ev('L'); n += 1; F[d]['name'] not in L or fails.append('both single and double: ' + d)
    for d in G:
        setup('air'); face(d); wait(25)
        if mini: pts[2] = (680, 230); send('touchStart'); pts[2] = (680, 170); send('touchMove'); wait(130); lift(2)
        else: tap('grab', 130)
        face('none'); wait(60); check(G[d]['name'], d)
    for d in T['GRABS2']:
        setup('air', 11); face(d); wait(25)
        if mini:
            for ms in (30, 200): pts[2] = (680, 230); send('touchStart'); pts[2] = (680, 170); send('touchMove'); wait(ms); lift(2); wait(20)
        else: tap('grab', 40); tap('grab', 200)
        face('none'); wait(60); check(T['GRABS2'][d]['name'], 'twice ' + d); n += 1; ev('SKATE.combo.list').count(T['GRABS2'][d]['name']) == 1 and G[d]['name'] not in ev('SKATE.combo.list') or fails.append('double grab is one trick: ' + d + str(ev('SKATE.combo.list')))
    # the same direction twice, then the button
    def twice(d): face(d); wait(50); face('none'); wait(50); face(d); wait(40)
    for k in ('flip', 'grab'):
        for d in ('up', 'down'):
            if mini and k == 'flip': continue
            setup('air', 13); twice(d)
            if mini: pts[2] = (680, 230); send('touchStart'); pts[2] = (680, 170); send('touchMove'); wait(120); lift(2)
            else: tap(k, 120)
            face('none'); wait(850); check(T['TWICE'][k][d]['name'], f'{d} {d} + {k}')
    # a front flip needs room: too low gives the normal grab, and nobody falls
    if not mini: setup('air', 5); twice('down'); tap('grab', 60); face('none'); wait(60); L = ev('L'); n += 1; (G['down']['name'] in L and '*bail' not in L) or fails.append('low McTreat ' + str(L))
    # the secret
    if not mini: setup('air', 13); face('upleft'); wait(20); tap('flip'); wait(480); tap('grab', 40); tap('grab', 120); face('none'); wait(80); n += 1; ev("document.getElementById('pop').textContent") == T['SECRET']['name'] or fails.append('secret ' + str(ev('L')))
    for d in R:
        setup('rail')
        if d == 'slide': ev("()=>{const s=SKATE.sk;s.reset({x:-3,z:12,dx:.95,dz:-.3});s.vel.copy(s.f).multiplyScalar(9)}"); wait(170)
        else: wait(190); face(d); wait(25)
        tap('grind'); face('none'); wait(170); check(R[d]['name'], d)
    if not mini: setup('rail'); wait(200); tap('grind'); wait(220); tap('flip'); tap('grab'); wait(120); L = ev("L.filter(x=>x[0]!=='*')"); n += 1; (len(L) >= 2 and L[0] != L[1]) or fails.append('change grind ' + str(L))
    if not mini:
        for d in T['GRINDS2']: setup('rail'); wait(190); face(d); wait(25); tap('grind'); wait(70); tap('grind'); face('none'); wait(140); check(T['GRINDS2'][d]['name'], 'twice ' + d)
        for d in ('up', 'down'): setup('rail'); wait(60); twice(d); tap('grind'); face('none'); wait(170); check(T['TWICE']['grind'][d]['name'], f'{d} {d} + grind')
    def manual(d):
        setup('flat'); a, b2 = ('up', 'down') if d == 'down' else ('down', 'up'); wait(30); face(a); wait(45); face(b2); wait(45); face('none'); wait(60)
    wait(700)
    for d in ('down', 'up'): manual(d); wait(40); check(T['MANUALS'][d]['name'], d)
    if not mini:
        for k in T['FLAT']: manual('down'); x, y = k.split(','); wait(60); tap(x); tap(y); wait(80); check(T['FLAT'][k]['name'], k)
    setup('ramp'); until("SKATE.sk.mode==='air'"); until("SKATE.sk.canRevert"); 
    if what == 'buttons': wait(40); q = ev("(()=>{const e=document.getElementById('bRevert'),r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,e.classList.contains('show')]})()"); n += 1; q[2] or fails.append('revert button hidden'); SPOT['switch'] = (q[0], q[1])
    tap('ollie' if mini else 'switch'); wait(60); check(M['revert'])
    for d in T['LIPS']: setup('ramp'); until("SKATE.sk.mode==='ground'&&SKATE.sk.pos.y>2.6||SKATE.sk.mode==='air'"); face(d); wait(15); tap('grind'); face('none'); wait(120); check(T['LIPS'][d]['name'], d)
    if not mini: setup('ramp'); until("SKATE.sk.mode==='ground'&&SKATE.sk.pos.y>2.6||SKATE.sk.mode==='air'"); tap('grind'); wait(180); tap('flip'); tap('grab'); wait(80); L = ev("L.filter(x=>x[0]!=='*')"); n += 1; len(L) > 1 or fails.append('change lip trick ' + str(L))
    wait(900); n += 1; ev("SKATE.sk.mode") != 'lip' or fails.append('lip trick never ends')
    setup('wall'); wait(60); tap('grind'); wait(420); check(M['wallride']); tap('ollie'); wait(60); check(M['walljump'])
    setup('wall'); until("SKATE.sk.touched"); wait(30); tap('grind'); wait(120); check(M['wallride'], 'pressed just late')
    if not mini: setup('wall'); wait(110); tap('ollie'); wait(300); check(M['wallplant'])
    if what in ('keyboard', 'pad'):
        setup('ground'); down('nollie'); wait(300); up('nollie'); wait(60); check(M['nollie']); wait(900)
        setup('ground'); tap('switch'); wait(60); n += 1; ev('SKATE.sk.sw') or fails.append('switch stance')
        setup('air', 10); down('fast'); wait(620); up('fast'); wait(900); L = ev('L'); n += 1; any(x in L for x in ('360', '540', '720')) or fails.append('fast spin ' + str(L))
        setup('ramp'); until("SKATE.sk.mode==='air'"); wait(60); tap('nollie'); wait(900); n += 1; ev('SKATE.sk.pos.y') > 3.3 or fails.append('climb over ' + str(ev('SKATE.sk.pos.y')))
    for k, (kind, a) in {'flip': ('air', 13), 'grab': ('air', 10), 'grind': ('rail', 'full')}.items():
        if mini and k == 'flip': continue
        S = T['SPECIALS'][k]; setup(kind, a); ev('()=>{SKATE.combo.meter=1}'); wait(60 if kind == 'rail' else 10); face(S['seq'][0]); wait(40); face(S['seq'][1]); wait(40)
        if mini and k == 'grab': pts[2] = (680, 230); send('touchStart'); pts[2] = (680, 170); send('touchMove'); wait(120); lift(2)
        else: tap(k)
        face('none'); wait(900 if k == 'flip' else 200); check(S['name'], S['seq'])
    print(('PASS' if not fails and not err else 'FAIL'), what, dog, f'{n - len(fails)}/{n} tricks and moves', fails or '', err or 'console clean'); b.close()
sys.exit(1 if fails or err else 0)
