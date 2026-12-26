"""The King's crew: they can be jumped by every dog, they hit you when you roll on, they come again after a fall, and the bosses stay in view.
   python run_foes.py URL [levels, like 5,8]   (SHOTS=folder saves pictures)"""
import sys, os
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__)); url = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:8137/'); S = os.environ.get('SHOTS'); bad = 0; ONLY = [int(x) for a in sys.argv[1:] if a[0].isdigit() for x in a.split(',')]
def ok(n, v, x=''):
    global bad; bad += not v; print('ok  ' if v else 'FAIL', n, '' if v else x, flush=True)
WANT = {5: 3, 8: 3, 10: 5, 14: 3, 17: 3, 20: 6, 25: 4}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); g = b.new_page(viewport={'width': 1200, 'height': 640}); errs = []; g.on('pageerror', lambda e: errs.append(str(e)[:300]))
    g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE', timeout=20000); g.add_script_tag(path=os.path.join(here, 'journey_bot.js')); ev = g.evaluate; ev("import('./js/config.js').then(m=>{window.DG=m.DOGS})"); ev('SKATE.foes.preload()'); g.wait_for_timeout(200)
    have = ev("(()=>{const o={};for(let i=0;i<29;i++){SKATE.playLevel(i);const n=SKATE.course.foes.length;if(n)o[i+1]=n}return o})()"); ok('only levels 5, 8, 10, 14, 17, 20 and 25 have enemies', have == {str(k): v for k, v in WANT.items()}, have)
    for n in ONLY or WANT:
        for d in ('dachshund', 'jax', 'husky'):
            r = ev(f"(()=>{{const got=[],a=SKATE.combo.add;SKATE.combo.add=function(n,p){{if(/Hop|Dodge/.test(n))got.push(n);return a.call(this,n,p)}};const r=ride({n - 1},{{dog:DG.{d}}});delete SKATE.combo.add;return {{...r,got}}}})()"); ok(f'level {n}: {d} jumps all of them and finishes without a fall', r['done'] and not r['bails'] and len(r['got']) == WANT[n], r)
        ok(f'level {n}: none within 12 metres of a checkpoint, and flat ground on both sides', ev("(()=>{const c=SKATE.course,h=x=>{const o={};c.course.h(x,0,o);return o.h};return c.foes.every(f=>c.cps.every(k=>f.x<k.x||f.x-k.x>12)&&[-8,-4,0,4,8].every(d=>Math.abs(h(f.x+d)-h(f.x))<.05))})()"))
        # roll into one without jumping, then see that it is waiting again
        r = ev(f"""(()=>{{const S=SKATE;S.playLevel({n - 1});const f=S.foes.list[0],sk=S.sk;sk.pos.set(f.x-9,f.y,0);sk.drive=1;sk.vel.set(11,0,0);sk.mode='ground';let hit=0,t=0;while(t++<400&&!hit){{S.input.events.length=0;S.tick(S.cfg.step);hit=sk.mode==='bail'}}const at=sk.pos.x-f.x;while(t++<900&&sk.mode==='bail')S.tick(S.cfg.step);return [hit,+at.toFixed(2),f.state,S.bails]}})()"""); ok(f'level {n}: rolling into one is a fall, and it comes again', r[0] and abs(r[1]) < 2 and r[2] == 0 and r[3] == 1, r)
        if S:
            ev(f"(()=>{{const S=SKATE;S.playLevel({n - 1});const f=S.foes.list.at(-1);S.sk.pos.x=f.x-7.5;S.sk.pos.y=f.y;S.sk.drive=1;S.sk.vel.set(3,0,0);S.sk.mode='ground'}})()"); g.wait_for_timeout(420); g.screenshot(path=f'{S}/foe{n}.png')
    for n, who in ((10, 'Duke'), (20, 'King'), (25, 'King')):
        if ONLY and n not in ONLY: continue
        ev(f'SKATE.playLevel({n - 1})'); r = ev(f"(()=>{{const S=SKATE,b=S.foes.boss,V=S.cam.position.clone();let out=0,k=0;const L=S.course;for(let x=L.start;x<L.finish;x+=3){{S.sk.pos.x=x;S.foes.draw(.27,S.sk,S.sk.pos,(x-L.start)/(L.finish-L.start),true);const d=b.v.root.position.x-x,h=b.v.root.position.y,o={{}};k++;if(d<2.5||d>9||!Number.isFinite(h))out++}}return [out,k]}})()"); ok(f'level {n}: {who} is always just ahead', r[0] == 0, r)
    ev('SKATE.playLevel(9)'); g.wait_for_timeout(200); ok("Duke's score is on the screen", g.inner_text('#best').startswith('Duke'), g.inner_text('#best')); ev('SKATE.playLevel(19)'); g.wait_for_timeout(200); ok('the chase shows the normal goal', g.inner_text('#best').startswith(('Goal', 'Best', 'New')), g.inner_text('#best')); ok('no errors', not errs, errs); b.close()
print('ALL GOOD' if not bad else 'SOMETHING FAILED'); sys.exit(bad > 0)
