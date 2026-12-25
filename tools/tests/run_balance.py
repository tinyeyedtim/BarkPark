"""Measures the balance meter with pretend players who react late, like people do.   python run_balance.py [url]"""
import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'
JS = r'''async()=>{const {sk,cfg}=SKATE,dt=cfg.step,{rails}=await import('./js/park.js'),{DOGS}=await import('./js/config.js'),R={};
const med=a=>{a=a.slice().sort((x,y)=>x-y);return +a[Math.floor(a.length/2)].toFixed(1)},begin=(man,x=0)=>{sk.reset();sk.manual=man?{t:0}:null;sk.g=man?null:{t:0};sk.steady(x)},step=(man,x,key)=>{if(!man)sk.g.t+=dt;return sk.balance(dt,x,man?cfg.manual:cfg.grind,key)};
const r0=sk.rand,d0=sk.dog,e0=sk.easy;sk.easy=false;sk.dog=DOGS.jax;sk.rand=()=>.5;
for(const key of[false,true]){begin(0);const o=[];for(let i=0;i<60;i++){step(0,1,key);o.push(sk.bal)}R[(key?'key':'full stick')+': percent moved after ms']=Object.fromEntries([17,50,100,200].map(ms=>[ms,+(o[Math.round(ms/1000/dt)-1]*100).toFixed(1)]))}
begin(1,-1);for(let i=0;i<.3/dt;i++)step(1,-1,true);for(let i=0;i<.2/dt;i++)step(1,0,true);R['leftover Down held 0.3 s, needle at 0.5 s']=+sk.bal.toFixed(2);
sk.rand=Math.random;const play=(man,mode,delay)=>{const out=[];for(let n=0;n<200;n++){begin(man);const h=[];let t=0,x=0,nap=0;for(;t<30;t+=dt){if(mode==='sloppy'&&Math.random()<dt*.7)nap=.55;nap-=dt;h.push(sk.bal);const k=h.length-1-Math.round(delay/dt);if(k>=0){const p=h[k];x=mode==='none'||nap>0?0:mode!=='stick'?(x?(Math.abs(p)<.1||Math.sign(p)===Math.sign(x)?0:x):Math.abs(p)>.25?-Math.sign(p):0):Math.max(-1,Math.min(1,-p*1.6))}if(!step(man,x,mode!=='stick'))break}out.push(t)}return{median:med(out),reach3s:Math.round(out.filter(t=>t>=3).length/2)}};
for(const d in DOGS){sk.dog=DOGS[d];for(const man of[0,1])for(const [m,r] of[['none',.3],['keys',.3],['stick',.3],['keys',.4],['sloppy',.35]])R[`${d} ${man?'manual':'grind'} ${m} ${r}s reactions`]=play(man,m,r)}
sk.manual=sk.g=null;sk.rand=r0;sk.dog=d0;sk.easy=e0;sk.reset();R.longGrinds=rails.map(r=>+(r.len/11.5).toFixed(1)).sort((a,b)=>b-a).slice(0,6);return R}'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); pg = b.new_page(viewport={'width': 640, 'height': 360}); err = []; pg.on('pageerror', lambda e: err.append(str(e))); pg.goto(url + '?q=4')
    try: pg.wait_for_function('!!window.SKATE', timeout=12000)
    except Exception: print('GAME DID NOT START', err); sys.exit(1)
    r = pg.evaluate(JS); bad = [k for k, v in r.items() if ('keys' in k or 'stick ' in k or 'sloppy' in k) and isinstance(v, dict) and 'reach3s' in v and v['reach3s'] < (75 if 'sloppy' in k else 90)]
    for k, v in r.items(): print(k, json.dumps(v))
    print('FAIL ' + str(bad) if bad or err else 'PASS balance', err or ''); b.close()
