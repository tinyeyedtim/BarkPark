"""Golden bones, the 50K, 100K and 150K goals, the 10 goals of the street parks and Free Skate. python tools/tests/run_goals.py URL"""
import sys, os
from playwright.sync_api import sync_playwright
url = sys.argv[1]; bad = 0; SH = os.environ.get('SHOTS')
def ok(name, good, info=''):
    global bad; bad += not good; print(('ok   ' if good else 'FAIL ') + name + ('' if good else f'  {info}'), flush=True)
# where to come from for each park's bone: a direction. Rides straight at it from several distances without pushing forward: with no ollie, a good one near the top, and a small one. Counts [rides, bones, landed on the deck or bailed]
AIM = '''async ([park,dir])=>{const S=SKATE,{DOGS,CFG}=await import(new URL('js/config.js',location.href).href),P=await import(new URL('js/park.js',location.href).href);S.openPark(park);S.begin(false);const sk=S.sk,b=S.fx.boneAt,[dx,dz]=dir,own=sk.on;sk.on=()=>{};const out={};
let edge=b.y;for(let k=0;k<4;k+=.1){const h=P.heightAt(b.x+dx*k,b.z+dz*k);if(h>b.y-1)break;edge=Math.max(k?edge:0,h)}   // how high the deck is
for(const d of ['dachshund','jax']){sk.dog=DOGS[d];for(const [name,T,ch] of [['none',0,0],['good',.4,.55],['early',.62,.55],['small',.4,.1]]){const r=[0,0,0];for(let D=8;D<=11;D+=.5)for(const o of [-.8,0,.8]){S.fx.bone.visible=true;sk.reset({x:b.x-dx*D+dz*o,z:b.z-dz*D+dx*o,dx,dz});sk.vel.copy(sk.f).multiplyScalar(11.5*sk.dog.speed);const I={x:0,y:0,jump:false,events:[],hold:false,fast:0};let pop=!T,got=false,air=false;r[0]++;for(let i=0;i<480;i++){I.jump=!pop&&sk.mode==='ground';if(!pop&&sk.mode==='ground'&&sk.vel.y>2&&sk.n.y<T){pop=true;I.jump=false;sk.charge=ch;I.events.push({type:'ollie'})}sk.step(CFG.step,I);if(S.fx.collectBone(sk.pos))got=true;if(sk.mode==='bail'){r[2]++;break}if(sk.mode==='air'&&sk.vert)air=true;else if(air&&sk.mode==='ground'){if(P.heightAt(sk.pos.x,sk.pos.z)>edge-.15)r[2]++;break}}r[1]+=got}out[d+' '+name]=r}}sk.on=own;return out}'''
DIR = {'city': [0, -1], 'bowl': [0, -1], 'pipe': [-1, 0], 'plaza': [-1, 0], 'flow': [-1, 0], 'yard': [1, 0], 'mega': [1, 0]}   # the golden map's bone hangs over the quarter pipe after the mega ramp: see run_drop.py
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    def page(w=844, h=390, seed=None):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True); g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:200]))
        if seed: g.add_init_script(seed)
        g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE', timeout=20000); return g
    pg = page(); ev = pg.evaluate
    for k, d in DIR.items():
        r = ev(AIM, [k, d]); ok(f'{k}: a good ollie at the top gets the bone, no ollie never does, and you land back in the ramp', all((v[1] >= .8 * v[0] if 'good' in n else v[1] == 0 if 'none' in n else True) and (not v[2] or 'early' in n) for n, v in r.items()), r); print('       ', r)
    ok('trying it out saves nothing', ev("!localStorage.getItem('bark-park-goals-v1')"))
    # taking it, in a park
    take = "()=>{const S=SKATE,b=S.fx.boneAt;S.sk.pos.set(b.x,b.y-.5,b.z);S.sk.mode='air';S.sk.vel.set(0,0,0);S.tick(S.cfg.step)}"
    ev("SKATE.openPark('city');SKATE.begin(false)"); ok('a run shows the bone', ev('SKATE.fx.bone.visible')); s = ev('SKATE.combo.score'); ev(take)
    ok('taking it: gone, 5,000 points, saved', not ev('SKATE.fx.bone.visible') and ev('SKATE.combo.score') == s + 5000 and ev("SKATE.goalsOf('city').bone") and pg.inner_text('#pop') == 'Golden bone!', pg.inner_text('#pop')); ok('only for this park', not ev("SKATE.goalsOf('plaza').bone"))
    ev("SKATE.combo.score=50000;SKATE.tick(SKATE.cfg.step)"); ok('50,000 is a High Score', pg.inner_text('#pop') == 'High Score!' and ev("SKATE.goalsOf('city').tiers.join()") == 'true,false,false', pg.inner_text('#pop'))
    ev("SKATE.combo.score=99999;SKATE.tick(SKATE.cfg.step)"); ok('99,999 is not yet crazy', ev("SKATE.goalsOf('city').tiers[1]") is False); ev("SKATE.combo.score=150000;SKATE.tick(SKATE.cfg.step)"); ok('150,000 is a Sick Score', pg.inner_text('#pop') == 'Sick Score!' and ev("SKATE.goalsOf('city').tiers.every(Boolean)"))
    ev('SKATE.pauseNow?.()'); pg.keyboard.press('Escape'); pg.wait_for_timeout(100); ok('pause lists the goals', pg.locator('#pauseGoals .on').count() == 4 and pg.locator('#pauseGoals span').count() == 11 and '4 of 10' in pg.inner_text('#pauseGoals') and '150K' in pg.inner_text('#pauseGoals'), pg.inner_text('#pauseGoals')); SH and pg.screenshot(path=SH + '/goal_pause.jpg', type='jpeg'); pg.keyboard.press('Escape')
    ev('SKATE.finish()'); pg.wait_for_timeout(200); ok('results list the goals', pg.locator('#resultGoals .on').count() == 4); SH and pg.screenshot(path=SH + '/goal_results.jpg', type='jpeg')
    ev("SKATE.openPark('yard');SKATE.begin(true);SKATE.combo.score=60000;SKATE.tick(SKATE.cfg.step)"); ok('free skate has no goals, no bone and no whistle', not ev("SKATE.goalsOf('yard').tiers[0]") and not ev('SKATE.fx.bone.visible') and not ev('!!SKATE.quest.g'))
    ev("SKATE.combo.reset();SKATE.combo.add('Kickflip',900);SKATE.combo.land?.();SKATE.combo.bank?.()"); ev("for(let i=0;i<400;i++)SKATE.tick(SKATE.cfg.step)"); ok('it keeps your highest combo on the map', ev('SKATE.freeBest') > 0 and ev("!!JSON.parse(localStorage['bark-park-combos-v1']||'{}').yard"), ev('[SKATE.freeBest,SKATE.combo.score]'))
    ev("SKATE.show('select')"); pg.click('#select [data-act=free]'); pg.wait_for_timeout(100); ok('free skate: only the highest combo', pg.inner_text('#grid [data-park=city] small').strip() == '' and pg.inner_text('#grid [data-park=yard] small').strip() != '' and pg.locator('#grid small.on').count() == 0, pg.inner_text('#grid')); pg.click('#parks [data-act=parksBack]'); ok('Back goes to the dogs', pg.is_visible('#select')); pg.click('#select [data-act=run]'); pg.wait_for_timeout(300); ok('the park pictures show the goals', pg.inner_text('#grid [data-park=city] small').strip() == '4/10' and pg.locator('#grid small.on').count() == 1 and pg.inner_text('#parksMode') == '2-minute run', pg.inner_text('#grid')); ok('all pictures are there', ev("[...document.querySelectorAll('#grid img')].filter(i=>i.complete&&i.naturalWidth).length") == 8); SH and pg.screenshot(path=SH + '/goal_select.jpg', type='jpeg')
    # in Journey: a bail does not take the points away or bring the bone back
    ev("SKATE.playLevel(0)"); ok('a level shows the bone', ev('SKATE.fx.bone.visible') and ev('SKATE.goalsOf("j1").bone') is False); SH and (pg.wait_for_timeout(300), pg.screenshot(path=SH + '/goal_start.jpg', type='jpeg')); ev("SKATE.combo.score=0"); ev(take); ev("SKATE.sk.bail();for(let i=0;i<240;i++)SKATE.tick(SKATE.cfg.step)"); ok('after a bail you keep the bone and its points', ev('SKATE.combo.score') >= 5000 and ev('SKATE.boned') and not ev('SKATE.fx.bone.visible'), ev('SKATE.combo.score'))
    ev("SKATE.combo.score=101000;SKATE.sk.reset({x:SKATE.course.finish+1,z:0,dx:1,dz:0});SKATE.tick(SKATE.cfg.step)"); pg.wait_for_timeout(200); ok('the level result lists the goals', pg.locator('#doneGoals .on').count() == 3, pg.inner_text('#doneGoals')); SH and pg.screenshot(path=SH + '/goal_done.jpg', type='jpeg')
    ev('SKATE.openMap(0)'); pg.wait_for_timeout(200); ok('the map card lists the goals', pg.locator('#mapGoals .on').count() == 3); SH and pg.screenshot(path=SH + '/goal_map.jpg', type='jpeg')
    pg.reload(); pg.wait_for_function('!!window.SKATE'); ok('kept after closing the page', ev("SKATE.goalsOf('city').tiers.every(Boolean)&&SKATE.goalsOf('city').bone&&SKATE.goalsOf('j1').tiers[1]&&!SKATE.goalsOf('j1').tiers[2]")); ok('no errors', not pg.errs, pg.errs[:3])
    # someone who already had big scores
    old = page(seed="localStorage.setItem('jax-judge-skate-scores-v1-mega','[{\"name\":\"TIM\",\"score\":120000,\"dog\":\"Jax\"}]');localStorage.setItem('bark-park-journey-v1','{\"at\":0,\"levels\":{\"j2\":{\"best\":52000,\"stars\":[],\"done\":true}}}')")
    ok('older best scores count, and stay', old.evaluate("[SKATE.goalsOf('mega').tiers.filter(Boolean).length,SKATE.goalsOf('j2').tiers.filter(Boolean).length,JSON.parse(localStorage['jax-judge-skate-scores-v1-mega'])[0].score].join()") == '2,1,120000'); ok('no errors with old saves', not old.errs, old.errs)
    for w, h in ((667, 375), (740, 360)):   # everything still fits on small phones
        q = page(w, h); q.evaluate("SKATE.openPark('city');SKATE.begin(false)"); q.keyboard.press('Escape'); q.wait_for_timeout(100)
        for s in ('pause', 'results', 'select', 'parks', 'done', 'map'):
            q.evaluate("s=>s==='results'?SKATE.finish():s==='map'?SKATE.openMap(0):s==='done'?(SKATE.playLevel(0),SKATE.sk.reset({x:SKATE.course.finish+1,z:0,dx:1,dz:0}),SKATE.tick(.008)):s==='select'||s==='parks'?SKATE.show(s):0", s); q.wait_for_timeout(200)
            r = q.evaluate("s=>[...document.getElementById(s).querySelectorAll('button,.card,.goals')].filter(e=>e.offsetParent&&!e.closest('#spots')).map(e=>[e.id||e.textContent.slice(0,12),e.getBoundingClientRect()]).filter(([n,r])=>r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1).map(l=>l[0])", s); ok(f'{s} fits {w}x{h}', not r, r)
            if SH and w == 667: q.screenshot(path=f'{SH}/fit_{s}.jpg', type='jpeg')
    b.close()
print('ALL GOOD' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
