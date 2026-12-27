"""The goals only street parks have, and the competitions on the two halfpipes. python tools/tests/run_contest.py URL"""
import sys, os
from playwright.sync_api import sync_playwright
url = sys.argv[1]; bad = 0; SH = os.environ.get('SHOTS')
def ok(name, good, info=''):
    global bad; bad += not good; print(('ok   ' if good else 'FAIL ') + name + ('' if good else f'  {info}'), flush=True)
RUN = "n=>{for(let i=0;i<n;i++)SKATE.tick(SKATE.cfg.step)}"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    c = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.goto(url + '?q=0'); pg.wait_for_function('!!window.SKATE', timeout=20000); ev = pg.evaluate; ev("import('./js/story.js').then(m=>{m.STORY.testing=false})")
    parks = ['city', 'bowl', 'plaza', 'flow', 'yard', 'mega']
    # the things to find and the letters: on open ground where a dog can be, and the word done in time
    HOP = "q=>{const S=SKATE,k=S.sk;k.mode='air';k.pos.set(q.x,q.y-.5,q.z);k.vel.set(0,0,0);S.tick(S.cfg.step)}"
    for k in parks:
        ev(f"SKATE.openPark('{k}');SKATE.begin(false)"); ok(f'{k}: starts with the whistle and 5 things, no letters yet', ev('SKATE.quest.whistle.on&&SKATE.quest.items.filter(q=>q.on).length===5&&!SKATE.quest.signs.some(q=>q.on)'))
        ev(HOP, ev("(({x,y,z})=>({x,y,z}))(SKATE.quest.whistle)")); ok(f'{k}: the whistle starts 30 seconds and shows the word', ev("SKATE.quest.left>29&&SKATE.quest.signs.every(q=>q.on)")); pg.wait_for_timeout(80); ok(f'{k}: the word is on the screen', ev("!document.getElementById('word').hidden"))
        ev("()=>{const S=SKATE;S.quest.left=.01;S.sk.reset();S.tick(S.cfg.step);S.tick(S.cfg.step)}"); ok(f'{k}: too late puts the letters away and the whistle back', ev("SKATE.quest.whistle.on&&!SKATE.quest.signs.some(q=>q.on)&&!SKATE.goalsOf(SKATE.park).more.word"))
        ev(HOP, ev("(({x,y,z})=>({x,y,z}))(SKATE.quest.whistle)"))
        for i in range(ev('SKATE.quest.signs.length')): ev(HOP, ev("i=>{const {x,y,z}=SKATE.quest.signs[i];return{x,y,z}}", i))
        ok(f'{k}: all letters in time wins Word Rush', ev('!!SKATE.goalsOf(SKATE.park).more.word'))
        for i in range(5): ev(HOP, ev("i=>{const {x,y,z}=SKATE.quest.items[i];return{x,y,z}}", i))
        ok(f'{k}: finding all 5 is a goal', ev('!!SKATE.goalsOf(SKATE.park).more.find'))
        ev("SKATE.quest.bank(SKATE.quest.g.combo-1)"); a = ev('!!SKATE.goalsOf(SKATE.park).more.combo'); ev("SKATE.quest.bank(SKATE.quest.g.combo)"); ok(f'{k}: the big combo counts from its number on', not a and ev('!!SKATE.goalsOf(SKATE.park).more.combo'))
    ev("SKATE.openPark('city');SKATE.begin(false);['B','A','R','K'].forEach(l=>SKATE.combo.letter(l))"); ev(RUN, 2); ok('B-A-R-K is a goal', ev("!!SKATE.goalsOf('city').more.bark"))
    # prizes: a board for ten goals in a park, the trail for all 60
    L = "(k,v)=>SKATE.Gear.locked(k,v)"; ok('the boards are locked at first', ev("SKATE.Gear.locked('deck','pcity')&&SKATE.Gear.locked('trail','gold')&&SKATE.Gear.locked('extra','medal')&&SKATE.Gear.locked('extra','belt')"))
    fill = "k=>{const G=SKATE.Goals;for(const q of['bark','word','gap','spot','combo','find','bone'])G.win(k,q);G.win(k,3)}"; ev(fill, 'city'); ok('10 goals in City Park give its board, not the others', ev("!SKATE.Gear.locked('deck','pcity')&&SKATE.Gear.locked('deck','pbowl')&&SKATE.doneOf('city')===10"))
    for k in parks[1:]: ev(fill, k)
    ok('all 60 give the gold trail', ev("!SKATE.Gear.locked('trail','gold')"))
    # the competitions
    r = ev("""async()=>{const {plan,CONTEST}=await import('./js/contest.js'),out=[];for(const k in CONTEST){let wins={},third=0;const n=400;for(let i=0;i<n;i++){const S=CONTEST[k].field.map(([w,p,s])=>[w,plan(s,p).reduce((a,e)=>a+e.pts,0)]).sort((a,b)=>b[1]-a[1]);wins[S[0][0]]=(wins[S[0][0]]||0)+1;for(const[w,p,s] of CONTEST[k].field){const L=plan(s,p);if(L.some(e=>e.t>123||e.t<3||e.pts<0)||L.reduce((a,e)=>a+e.pts,0)>p*1.6)out.push([w,p])}}out.push(['wins',k,wins])}return out}"""); ok('the others score about what they should, all in the two minutes', all(q[0] == 'wins' for q in r), r[:5]); print('      ', r)
    for park, first, prize in (('pipe', 'medal', 'gold medal'), ('gold', 'belt', "champion's belt")):
        ev(f"SKATE.show('parks');SKATE.openPark('{park}');SKATE.lineup()"); pg.wait_for_timeout(200); ok(f'{park}: the line-up shows 8 dogs, all different', pg.locator('#field > div').count() == 8 and len(set(ev("[...document.querySelectorAll('#field b')].map(b=>b.textContent)"))) == 8, pg.inner_text('#field')); ok(f'{park}: the line-up fits', ev("[...document.querySelectorAll('#lineup button,#field > div')].every(e=>{const r=e.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1})"))
        pg.click('#lineup [data-act=dropIn]'); pg.wait_for_function("SKATE.state==='play'", timeout=6000); pg.wait_for_timeout(500); ok(f'{park}: a place list instead of goals', ev("SKATE.contest.on&&!SKATE.quest.g&&!document.getElementById('board').hidden&&getComputedStyle(document.getElementById('board')).display!=='none'")); ok(f'{park}: the golden bone is there', ev('SKATE.fx.bone.visible'))
        ev("SKATE.contest.busy"); ok(f'{park}: seven dogs stand on the deck, on level ground', ev("""async()=>{const P=await import('./js/park.js');return SKATE.contest.rivals.every(r=>r.v&&r.v.root.visible&&Math.abs(P.heightAt(r.v.root.position.x+.5,r.v.root.position.z)-P.heightAt(r.v.root.position.x-.5,r.v.root.position.z))<.15&&Math.abs(P.heightAt(r.v.root.position.x,r.v.root.position.z+.5)-P.heightAt(r.v.root.position.x,r.v.root.position.z-.5))<.15)}"""), ev("async()=>{const P=await import('./js/park.js');return SKATE.contest.rivals.map(r=>[r.who,!!r.v,...[-.5,0,.5].map(d=>+P.heightAt(r.at[0]*({pipe:9.6,gold:11.5})[SKATE.park]+d,r.at[1]).toFixed(2)),...[-.5,.5].map(d=>+P.heightAt(r.at[0]*({pipe:9.6,gold:11.5})[SKATE.park],r.at[1]+d).toFixed(2))])}"))
        SH and pg.screenshot(path=f'{SH}/contest_{park}.jpg', type='jpeg')
        for score, place in ((0, 8), (999999, 1)):
            ev("SKATE.begin(false)"); ev("s=>{SKATE.combo.score=s;SKATE.finish()}", score); pg.wait_for_function("document.body.dataset.screen==='podium'", timeout=8000); L = ev("[...document.querySelectorAll('#top3 > div > div:nth-of-type(2),#placed b')].map(e=>+e.textContent.replace(/[^0-9]/g,''))"); t = pg.inner_text('#podName'); ok(f'{park}: with {score} points you are {place}', ('win' in t) == (place == 1) and ev('id=>SKATE.goalsOf(id).place', park) == place, t); ok(f'{park}: 3 on the podium and 5 in the list', pg.locator('#top3 > div').count() == 3 and pg.locator('#placed li').count() == 5); ok(f'{park}: the podium fits', ev("[...document.querySelectorAll('#podium button,#podium li,#top3 > div')].every(e=>{const r=e.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1})"))
            ok(f'{park}: the prize is {"won" if place == 1 else "still locked"}', ev("k=>SKATE.Gear.locked('extra',k)", first) == (place != 1) and prize in pg.inner_text('#podPrize')); pg.click('#podium [data-act=podNext]'); pg.wait_for_function("document.body.dataset.screen==='results'", timeout=6000)
        ev("SKATE.begin(true)"); ok(f'{park}: free skate has no other dogs, no bone', not ev('SKATE.contest.on') and not ev('SKATE.contest.box.visible') and not ev('SKATE.fx.bone.visible'))
    ev("import('./js/story.js').then(m=>{m.STORY.testing=true})"); ev("SKATE.openMap(29)"); ev("SKATE.playLevel(29)"); pg.wait_for_timeout(300); ok('level 30 is no competition', not ev('SKATE.contest.on') and ev("SKATE.park") == 'gold' and ev("!!SKATE.finale"), ev('[SKATE.park,SKATE.state]')); ok('level 30 has its letters on or over the ground of the halfpipe', ev("""async()=>{const P=await import('./js/park.js');return SKATE.fx.letters?Object.values(SKATE.fx.letters).every(l=>{const q=l.m?.position||l.position||l;return Math.abs(q.x)<12.6&&Math.abs(q.z)<24.6}):'?'}"""), ev("Object.keys(SKATE.fx)"))
    ev("SKATE.show('select');SKATE.openPark('city');SKATE.begin(false)"); ok('back in a park the goals are back and the dogs gone', ev("!!SKATE.quest.g&&!SKATE.contest.on")); ok('no errors', not errs, errs[:3]); b.close()
print('ALL GOOD' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
