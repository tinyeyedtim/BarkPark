"""The Style screen: a board and clothes for each dog. python tools/tests/run_style.py URL"""
import sys, os
from playwright.sync_api import sync_playwright
url = sys.argv[1]; bad = 0; SH = os.environ.get('SHOTS')
def ok(name, good, info=''):
    global bad; bad += not good; print(('ok   ' if good else 'FAIL ') + name + ('' if good else f'  {info}'), flush=True)
PAD = "window.PAD={index:0,id:'Xbox pad',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[PAD]"
# every dog: is the cloth found, does the hat cover the skull, does every choice make a sound shape
ALL = '''async()=>{const {DOGS}=await import('./js/config.js'),{OPTIONS}=await import('./js/gear.js'),out={};SKATE.show('breeds');for(const k in DOGS){if(!SKATE.views[k]){document.querySelector(`[data-dog=${k}]`).click();for(let i=0;i<200&&!SKATE.views[k];i++)await new Promise(r=>setTimeout(r,40))}
const v=SKATE.views[k],base=SKATE.Gear.of(k),wrong=[],good=g=>g.attributes.position.count>20&&[...g.attributes.position.array].every(Number.isFinite)&&g.index.count>0;for(const o in OPTIONS)for(const c in OPTIONS[o][2]){v.dress({...base,hat:o==='hatc'?'cap':base.hat,[o]:c});if(!good(v.deck.m.geometry)||v.hat.m.visible&&!good(v.hat.m.geometry))wrong.push(o+' '+c)}
v.dress({...base,band:'none'});const bare=v.cloth.g.index.count;v.dress(base);out[k]={cloth:v.cloth.list.length,gone:v.cloth.g.index.count-bare,fit:v.fit,wrong}}return out}'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    def page(w=844, h=390, touch=True, pad=False):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch); g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:300])); g.on('console', lambda m: m.type == 'error' and g.errs.append(m.text[:300]))
        if pad: g.add_init_script(PAD)
        g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE', timeout=20000); return g
    g = page(); ev = g.evaluate; r = ev(ALL); n = ev("import('./js/decks.js').then(m=>Object.values(m.BOARDS).map(b=>[b.n,b.v.length]))"); ok('35 drawn boards, each its own name and three colors', len({x[0] for x in n}) == len(n) == 35 and all(x[1] == 3 for x in n), n)
    ok('13 dogs: the bandana is found, and only the bandana', len(r) == 13 and all(300 < d['cloth'] < 800 and d['gone'] > 900 for d in r.values()), {k: [d['cloth'], d['gone']] for k, d in r.items()})
    ok('hats have a sensible size on all of them', all(.05 < d['fit']['a'] < .085 and .03 < d['fit']['b'] < .085 and .02 < d['fit']['h'] < .08 and d['fit']['chin'] < 0 for d in r.values()), {k: d['fit'] for k, d in r.items()}); ok('every choice works on every dog', not any(d['wrong'] for d in r.values()), {k: d['wrong'] for k, d in r.items() if d['wrong']})
    ev("SKATE.show('select')"); g.tap('.dog[data-dog=jax]'); g.tap('#select [data-go=gear]'); g.wait_for_timeout(300); ok('Style opens for the picked dog', g.is_visible('#gear') and g.inner_text('#gearName') == "Jax's style" and ev("Object.keys(SKATE.views).filter(k=>SKATE.views[k].root.visible).join()") == 'jax')
    name = lambda o: g.inner_text(f'[data-opt={o}] b').strip(); box = lambda o: g.locator(f'[data-opt={o}]').bounding_box()
    def side(o, right): q = box(o); g.touchscreen.tap(q['x'] + q['width'] * (.92 if right else .3), q['y'] + q['height'] / 2); g.wait_for_timeout(60)
    side('deck', True); ok('right side: next', name('deck') == 'BARK Louder', name('deck')); ok('its three colors', name('deckc') == 'Midnight'); side('deckc', True); ok('the next color', name('deckc') == 'Blue', name('deckc')); side('deck', False); side('deck', False); ok('left side: back, and round', name('deck') == 'Mega Woof', name('deck')); ok('a prize board has one color', g.is_disabled('[data-opt=deckc]') and not ev('SKATE.views.jax.skin.visible')); side('grip', False); ok('drawn grip tape', name('grip') == 'Dog blanket' and ev('SKATE.views.jax.skin.visible'), name('grip')); side('grip', True); ok('the board does a flip to show it', ev('SKATE.views.jax.board.rotation.x') != 0)
    g.tap('[data-tab=wear]'); ok('no hat: no hat color', g.is_disabled('[data-opt=hatc]')); side('hat', True); ok('a cap', name('hat') == 'Cap' and ev('SKATE.views.jax.hat.m.visible') and not g.is_disabled('[data-opt=hatc]')); side('band', True); ok('no bandana: no pattern', name('band') == 'None' and g.is_disabled('[data-opt=pat]')); side('band', True); side('pat', True); ok('a red one with dots', name('band') == 'Red' and name('pat') == 'Dots' and ev('SKATE.views.jax.cloth.u.uPat.value') == 1)
    ok('only this dog changed', ev("SKATE.Gear.of('judge').hat") == 'none' and ev("SKATE.Gear.of('judge').deck") == 'bark'); g.tap('[data-act=gearBack]'); g.wait_for_timeout(100); ok('Done goes back', g.is_visible('#select'))
    ev("SKATE.show('breeds')"); g.tap('[data-dog=husky]'); g.wait_for_timeout(300); g.tap('#breeds [data-go=gear]'); g.wait_for_timeout(100); ok('from the breeds too', g.inner_text('#gearName') == "Husky's style"); g.tap('[data-act=gearMix]'); m = ev("SKATE.Gear.of('husky')"); ok('Surprise me changes this tab only', m['deck'] and (m['hat'] != 'none' and m['deck'] == 'scream') , m); g.tap('[data-act=gearClear]'); ok('Reset', ev("JSON.stringify(SKATE.Gear.of('husky'))") == ev("JSON.stringify({...SKATE.Gear.of('boxer'),deck:'scream'})")); g.tap('[data-act=gearBack]'); g.wait_for_timeout(80); ok('and back to the breeds', g.is_visible('#breeds'))
    g.reload(); g.wait_for_function('!!window.SKATE'); ok('kept after closing the page, and worn', ev("SKATE.Gear.of('jax').hat") == 'cap' and ev('SKATE.views.jax.hat.m.visible') and ev('SKATE.views.jax.worn.deck') == 'pmega')
    # the hat stays on the head through tricks and a bail
    off = ev('''()=>{const S=SKATE,v=S.views.jax,T=v.root.position.constructor,a=new T(),b=new T();S.show('select');S.openPark('city');document.querySelector('.dog[data-dog=jax]').click();S.begin(true);let worst=0;for(const pose of ['','playbow','frisbee','show']){for(let i=0;i<40;i++){v.update(1/60,{mode:'air',airT:.4,speed:5,vel:{y:0},grab:pose?{pose}:null,pose,turnT:9},S.sk.pos,S.sk.f,S.sk.up);v.root.updateMatrixWorld(true);v.b.head.bone.getWorldPosition(a);v.hat.m.getWorldPosition(b);worst=Math.max(worst,a.distanceTo(b))}}return worst}'''); ok('the hat stays on the head in every pose', off < .01, off)
    ok('no errors', not g.errs, g.errs[:3]); g.context.close()
    # an odd or broken save never stops the game
    c = b.new_context(); q = c.new_page(); q.add_init_script("localStorage['bark-park-gear-v1']='{\"jax\":{\"hat\":\"sombrero\",\"deck\":5},\"judge\":null}'"); q.goto(url + '?q=0'); q.wait_for_function('!!window.SKATE', timeout=20000); ok('an unknown choice falls back', q.evaluate("SKATE.Gear.of('jax').hat+SKATE.Gear.of('jax').deck+SKATE.Gear.of('judge').hat") == 'nonebarknone'); c.close()
    # controller and keyboard
    g = page(1280, 720, False, True); ev = g.evaluate
    def tap(k): ev('k=>{PAD.buttons[k].pressed=true}', k); g.wait_for_timeout(80); ev('k=>{PAD.buttons[k].pressed=false}', k); g.wait_for_timeout(80)
    ev("SKATE.show('gear')"); tap(15); ok('controller: right changes the first row', ev("SKATE.Gear.of(SKATE.dog).deck") == 'bark2'); tap(13); tap(14); ok('down, then left', ev("SKATE.Gear.of(SKATE.dog).deckc") == 'a', ev("SKATE.Gear.of(SKATE.dog)")); tap(12); tap(12); ok('up reaches the tabs', ev('!!document.activeElement.dataset.tab')); tap(14); tap(15); ok('right: Clothes', ev("document.activeElement.dataset.tab") == 'wear' and g.is_visible('[data-opt=hat]')); tap(13); tap(0); ok('A is next too', ev("SKATE.Gear.of(SKATE.dog).hat") == 'cap'); tap(1); ok('B goes back', g.is_visible('#select'))
    ev("SKATE.show('gear')"); g.keyboard.press('ArrowRight'); ok('keyboard arrows', ev("SKATE.Gear.of(SKATE.dog).hat") == 'back'); g.keyboard.press('Backspace'); ok('Backspace goes back', g.is_visible('#select')); ok('no errors', not g.errs, g.errs[:3]); g.context.close()
    for w, h in ((667, 375), (740, 360), (1180, 820)):
        g = page(w, h); g.evaluate("SKATE.Gear.set('jackrussell',{hat:'back'})")
        for s in ('board', 'wear'):
            g.evaluate("s=>{SKATE.show('gear');document.querySelector(`[data-tab=${s}]`).click()}", s); g.wait_for_timeout(500); r = g.evaluate("[...document.querySelectorAll('#gear button,#gear .card,#gear b')].map(e=>[e.textContent.slice(0,14),e.getBoundingClientRect()]).filter(([n,r])=>r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1).map(l=>l[0])"); ok(f'{s} fits {w}x{h}', not r, r); SH and g.screenshot(path=f'{SH}/style_{s}_{w}.jpg', type='jpeg')
        g.context.close()
    b.close()
print('ALL GOOD' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
