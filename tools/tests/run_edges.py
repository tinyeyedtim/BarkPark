"""Tips over on every ramp edge in every park, both ways: toward the ramp must drop back in with the combo alive, toward the deck must bail. Also lip tricks, rails and trees.   python run_edges.py [url]"""
import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'; bad = 0
JS = r'''async()=>{const {rails,heightAt}=await import('./js/park.js'),{DOGS}=await import('./js/config.js'),{sk,combo,cfg}=SKATE,dt=cfg.step,G=cfg.gravity,R={drop:0,bail:0,lipDrop:0,lipBail:0,rail:0,noRamp:0,fails:[]};
const I={x:0,y:0,jump:false,grab:false,hold:true,touch:false,fast:0,events:[]};sk.dog=DOGS.jax;const on0=sk.on;let log=[];sk.on=t=>log.push(t);const fail=(...a)=>{if(R.fails.length<14)R.fails.push(a.join(' '));R.failed=(R.failed||0)+1};
const at=(r,d)=>{const s=r.segs.find(s=>d<=s.s+s.L)||r.segs[r.segs.length-1],t=(d-s.s)/s.L;return{s,p:s.a.map((v,i)=>v+(s.b[i]-v)*t)}};
for(const r of rails)for(const f of[.2,.35,.5,.65,.8])for(const dir of[1,-1])for(const speed of[7,11,15]){const{s,p}=at(r,r.len*f),d=s.d.map(v=>v*dir);
 // which side really has a ramp: right of travel is (-dz, dx)
 const h=k=>heightAt(p[0]-d[2]*k,p[2]+d[0]*k),ramp=k=>r.kind==='coping'&&p[1]-h(.9*k)>.35&&h(.12*k)-h(.9*k)>.15;
 for(const side of[1,-1]){combo.reset();log=[];sk.reset({x:p[0],z:p[2],dx:d[0],dz:d[2]});sk.rand=()=>.5;I.x=I.y=0;I.events.length=0;sk.pos.set(p[0],p[1]+.3,p[2]);sk.vel.set(d[0]*speed,-1,d[2]*speed);sk.mode='air';sk.airT=.2;sk.popped=true;sk.vert=null;I.events.push({type:'grind',dir:'none'});sk.step(dt,I);
  const name=[r.kind,rails.indexOf(r),f,dir,speed,side,p.map(v=>+v.toFixed(1)).join('/')].join(' ');if(sk.mode!=='grind'||sk.g.r!==r)continue;const own=sk.g;let i=0;sk.bal=0;for(;i<4/dt&&sk.g===own;i++){I.x=i*dt<.5?0:side;sk.step(dt,I)}
  const end=sk.mode;if(end==='air'&&log.includes('air')&&own.at<=.01||own.at>=r.len-.01&&!r.closed)continue;   // ran off the end first
  const e=at(r,own.at),safe=(k=>{const dd=own.dir,q=e.p,H=m=>heightAt(q[0]-dd.z*m,q[2]+dd.x*m);return r.kind==='coping'&&q[1]-H(.9*k)>.35&&H(.12*k)-H(.9*k)>.15})(side);
  if(!safe){if(end!=='bail')fail('should bail',name,end);else r.kind==='coping'?R.bail++:R.rail++;continue}
  if(end!=='air'||!combo.active){fail('should drop in',name,end);continue}
  let t=0;for(;t<1.5&&sk.mode==='air';t+=dt)sk.step(dt,I);I.x=0;if(sk.mode!=='ground')fail('drop ended in',sk.mode,name,'t',t.toFixed(2));else if(!combo.active)fail('combo lost',name);else if(heightAt(sk.pos.x,sk.pos.z)>e.p[1]-.1)fail('landed on the deck',name);else{const had=combo.mult;I.events.push({type:'revert'});sk.step(dt,I);if(combo.mult!==had+1)fail('revert did not add on',name);R.drop++;R.air=Math.max(R.air||0,+t.toFixed(2));for(t=0;t<4&&sk.mode!=='bail';t+=dt)sk.step(dt,I);if(sk.mode==='bail'){if(t<1)fail('bailed after',name,t.toFixed(2))}else if(!combo.score)fail('never banked',name)}}
 // lip trick here: ride straight up from the ramp side. Not where the edge itself slopes: there you grind
 if(speed===7&&r.kind==='coping'&&dir===1&&Math.abs(s.d[1])<.15)for(const side of[1,-1])if(ramp(side))for(const y of[-1,1]){const ox=d[2]*side,oz=-d[0]*side;combo.reset();log=[];sk.reset({x:p[0],z:p[2],dx:ox,dz:oz});sk.rand=()=>.5;sk.pos.set(p[0]-ox*.2,p[1],p[2]-oz*.2);sk.vel.set(0,3,0);sk.mode='air';sk.airT=.1;sk.vert={ox,oz,y:p[1],n:sk.up.clone(),time:.3};I.x=I.y=0;I.events.length=0;I.events.push({type:'grind',dir:'none'});sk.step(dt,I);
  const n=['lip',rails.indexOf(r),f,p.map(v=>+v.toFixed(1)).join('/'),y].join(' ');if(sk.mode!=='lip'){fail('no lip trick',n,sk.mode);continue}for(let t=0;t<3&&sk.mode==='lip';t+=dt){I.y=t<.5?0:y;sk.step(dt,I)}I.y=0;const m=sk.mode;
  if(y>0){m==='bail'?R.lipBail++:fail('lip should bail',n,m);continue}if(m!=='air'||!combo.active){fail('lip should drop in',n,m);continue}for(let t=0;t<2&&sk.mode==='air';t+=dt)sk.step(dt,I);sk.mode==='ground'&&combo.active?R.lipDrop++:fail('lip drop ended in',sk.mode,n)}}
sk.on=on0;sk.rand=Math.random;sk.reset();combo.reset();return R}'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    for park in ('city', 'bowl', 'pipe', 'plaza', 'flow', 'yard', 'mega', 'gold'):
        pg = b.new_page(viewport={'width': 640, 'height': 360}); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300])); pg.goto(url + '?q=4&park=' + park); pg.wait_for_function('!!window.SKATE', timeout=20000)
        r = pg.evaluate(JS); f = r.pop('fails'); no = bool(r.get('failed') or err or not r['drop'] or not r['bail'] or not r['lipDrop']); bad |= no; print('FAIL' if no else 'PASS', park, json.dumps(r), err or ''); [print('   ', x) for x in f]; pg.close()
    b.close()
sys.exit(bad)
