"""The mega ramp on the golden halfpipe: every dog clears the gap by rolling in, with or without steering, braking or an ollie, and lands. Then the giant quarter pipe, the golden bone and the way back.   python run_drop.py [url]"""
import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'; bad = 0
def ok(name, good, info=''):
    global bad; bad += not good; print(('ok   ' if good else 'FAIL ') + name + ('' if good else f'  {info}'), flush=True)
JS = r'''async()=>{const {DOGS}=await import('./js/config.js'),{DROP,within}=await import('./js/park.js'),{sk,combo,cfg,fx}=SKATE,on=sk.on,R={rolls:0,gap:[],bails:[],air:[9,0],plain:[99,0],pop:[99,0],bonePlain:0,bonePop:0,pops:0,back:0,over:0,out:0,later:[]};let ev=[];sk.on=t=>ev.push(t);
const I=()=>({x:0,y:0,jump:false,grab:false,hold:false,fast:0,events:[]});
for(const dog in DOGS)for(const x of[0,-1,1])for(const y of[0,-1,1])for(const jump of[0,1])for(const top of[0,1]){if(x&&y)continue;sk.dog=DOGS[dog];combo.reset();ev=[];sk.reset();fx.bone.visible=true;const i=I();let air=0,t=0,done=0,high=0,pop=0,got=false,name=[dog,x,y,jump,top].join();R.rolls++;
 for(let n=0;n<120*13;n++){i.x=sk.drop&&sk.mode==='ground'?x:0;i.y=sk.drop?y:0;if(sk.mode==='ground'&&sk.drop){i.jump=jump&&sk.pos.x<DROP.gap[1]+9;if(jump&&!done&&sk.pos.x<DROP.gap[1]+1.2){done=1;i.jump=false;sk.charge=.55;i.events.push({type:'ollie'})}}
  if(top&&!sk.drop&&!pop&&sk.mode==='ground'&&sk.pos.x<0){i.jump=true;if(sk.n.y<.4&&sk.vel.y>2){pop=1;i.jump=false;sk.charge=.55;i.events.push({type:'ollie'})}}else if(pop)i.jump=false;
  const was=sk.mode;sk.step(cfg.step,i);if(sk.mode==='bail'){(sk.pos.x>DROP.gap[0]-1?R.gap:R.bails).push(name);break}if(!within(sk.pos.x,sk.pos.z))R.out++;if(sk.drop&&sk.mode==='air')air+=cfg.step;if(fx.collectBone(sk.pos))got=true;
  if(!sk.drop&&sk.vert)high=Math.max(high,sk.pos.y);if(high&&sk.mode==='ground'&&was==='air'){if(sk.pos.x>-9.8)R.back++;else R.over++;break}}
 if(air){R.air[0]=Math.min(R.air[0],air);R.air[1]=Math.max(R.air[1],air)}if(high&&!x){const k=top?R.pop:R.plain;k[0]=Math.min(k[0],high);k[1]=Math.max(k[1],high);if(top){R.pops++;R.bonePop+=got}else R.bonePlain+=got}}
// long random rides: nobody ends up in the gap or outside, and you can get back up the giant wall
let s=7;const rnd=()=>(s=s*48271%2147483647)/2147483647;for(const dog of['dachshund','jax','judge','pomeranian']){sk.dog=DOGS[dog];combo.reset();sk.reset();const i=I();let n=0,big=0,home=0;ev=[];for(let k=0;k<120*60;k++){if(k%40===0){i.x=rnd()<.5?0:rnd()*2-1;i.y=rnd()<.6?0:rnd()*2-1;if(rnd()<.2)i.events.push({type:'ollie'});if(rnd()<.1)i.events.push({type:'flip',dir:'left',seq:['left']})}sk.step(cfg.step,i);if(!within(sk.pos.x,sk.pos.z))R.out++;if(sk.pos.z>27&&sk.pos.x<0&&sk.pos.y>10)big=Math.max(big,sk.pos.y);if(sk.pos.x>DROP.gap[0]&&sk.pos.x<DROP.gap[1]&&sk.pos.y<1)n++}R.later.push([dog,+big.toFixed(1),n,ev.filter(e=>e==='home').length])}
R.again=[];for(const dog of['dachshund','jax']){sk.dog=DOGS[dog];sk.reset({x:9,z:20,dx:-.2,dz:1});sk.vel.copy(sk.f).multiplyScalar(11.5*sk.dog.speed);const i=I();let h=0;for(let k=0;k<120*5;k++){const f=sk.f;i.x=sk.mode==='ground'&&sk.n.y>.9&&f.x>-.97?1:0;if(f.z<0&&f.x>-.97)i.x=-1;sk.step(cfg.step,i);if(sk.vert&&sk.pos.z>27)h=Math.max(h,sk.pos.y)}R.again.push(+h.toFixed(1))}
// riding back at the landing: the clouds stop you
R.cloud=[];for(const v of[12,17,21]){sk.dog=DOGS.jax;sk.reset({x:-1,z:34.5,dx:1,dz:0});sk.vel.set(v,0,0);const i=I();let far=0;for(let k=0;k<120*6;k++){sk.step(cfg.step,i);far=Math.max(far,sk.pos.x)}R.cloud.push(+(far-DROP.gap[0]).toFixed(1))}
sk.reset({x:DROP.gap[0]+3,z:34.5,dx:1,dz:0});sk.drop=false;ev=[];for(let k=0;k<120*3;k++)sk.step(cfg.step,I());R.fell=[ev.filter(e=>e==='bail').length,ev.includes('home'),Math.abs(sk.pos.x)<13];
sk.on=on;sk.reset();combo.reset();for(const k of['air','plain','pop'])R[k]=R[k].map(v=>+v.toFixed(2));return R}'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); g = b.new_page(viewport={'width': 640, 'height': 360}); err = []; g.on('pageerror', lambda e: err.append(str(e)[:300])); g.goto(url + '?q=4&park=gold'); g.wait_for_function('!!window.SKATE || document.querySelector("#load p")', timeout=30000); ok('starts', g.evaluate('!!window.SKATE'), err)
    r = g.evaluate(JS); print(json.dumps(r)[:900])
    ok('every dog clears the gap', not r['gap'], r['gap'][:9]); ok('and lands it', not r['bails'], r['bails'][:9]); ok('plenty of time in the air', r['air'][0] > 1.3, r['air']); ok('nobody gets out of the map', not r['out'], r['out'])
    ok('the giant quarter pipe throws you high and you come back in', r['plain'][0] > 11.5 and not r['over'], (r['plain'], r['over'])); ok('the bone needs a good ollie there', not r['bonePlain'] and r['bonePop'] >= .8 * r['pops'], (r['bonePlain'], r['bonePop'], r['pops']))
    ok('you can come back from the halfpipe and air it again', all(h > 9.5 for h in r['again']), r['again'])
    ok('the clouds stop you before the gap', all(c < 0 for c in r['cloud']), r['cloud']); ok('a fall in the gap: one bail, and you go on in the halfpipe', r['fell'] == [1, True, True], r['fell'])
    g.evaluate("SKATE.begin(false)"); g.wait_for_timeout(1500); ok('the clock waits while you drop in', g.evaluate("SKATE.left") == 120, g.evaluate("SKATE.left")); g.wait_for_function("!SKATE.sk.drop", timeout=9000); g.wait_for_timeout(600); ok('and starts when you land', g.evaluate("SKATE.left") < 120); ok('no errors', not err, err); b.close()
print('ALL GOOD' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
