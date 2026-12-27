"""Rides up to every ramp edge in every park and ollies anywhere on the way up: you must go up and come back down into the ramp, not onto the deck. Pushing forward (up) must launch you out over the top, held all the way or only from the ollie on.   python run_ollie.py [url] [park,park]"""
import sys, json
from playwright.sync_api import sync_playwright
OUT = dict(city=320, bowl=255, pipe=115, plaza=145, flow=135, yard=270, mega=230, gold=50)   # rides that must launch out when you push forward: as many as before ramps got their own ollie. The rest are gentle, ride off an open end or land on something behind the edge
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'; bad = 0
JS = r'''async()=>{const {rails,heightAt}=await import('./js/park.js'),{DOGS}=await import('./js/config.js'),{sk,combo,cfg}=SKATE,dt=cfg.step,R={straight:0,back:0,deck:0,bail:0,none:0,upOver:0,upBack:0,by:{},where:{},fails:[]},on0=sk.on;sk.on=()=>{};
const at=(r,d)=>{const s=r.segs.find(s=>d<=s.s+s.L)||r.segs[r.segs.length-1],t=(d-s.s)/s.L;return{s,p:s.a.map((v,i)=>v+(s.b[i]-v)*t)}};
for(const r of rails)if(r.kind==='coping')for(const f of[.2,.5,.8]){const{s,p}=at(r,r.len*f),d=s.d,H=(k,m)=>heightAt(p[0]-d[2]*k*m,p[2]+d[0]*k*m);
 for(const side of[1,-1]){if(!(p[1]-H(side,.9)>.35&&H(side,.12)-H(side,.9)>.15))continue;if(H(-side,1)<p[1]-.4||(p[1]-H(side,.1))/.1<1.75)continue;   // the ramp is on this side, with a deck behind the edge. Launch ramps are not steep at the top: they are for flying off
  let D=8;while(D>3&&(H(side,D)>p[1]-1||Math.abs(H(side,D)-H(side,D-1))>.6))D-=.5;const ox=d[2]*side,oz=-d[0]*side;
  for(const dog of['dachshund','jax'])for(const sp of[9,13])for(const ang of[0,.4])for(const T of[0,.98,.9,.8,.65,.5,.35,.2])for(const up of T===.9?[0,1,2]:T===.5?[0,2]:[0]){
   const c=Math.cos(ang),e=Math.sin(ang),dx=ox*c-oz*e,dz=ox*e+oz*c;sk.dog=DOGS[dog];combo.reset();sk.reset({x:p[0]-dx*D/c,z:p[2]-dz*D/c,dx,dz});sk.vel.copy(sk.f).multiplyScalar(sp);const I={x:0,y:0,jump:false,grab:false,hold:false,fast:0,events:[]};let pop=!T,high=0,end='none',was=0,off=0;
   for(let i=0;i<3.5/dt;i++){if(up===2||up&&pop)I.y=1;I.jump=!pop&&sk.mode==='ground';if(!pop&&sk.mode==='ground'&&sk.vel.y>1&&sk.n.y<T){pop=true;I.jump=false;sk.charge=.55;I.events.push({type:'ollie'});if(up)I.y=1}sk.step(dt,I);if(sk.mode==='bail'){end='bail';break}if(sk.mode==='air'){if(!was)off=Math.hypot(sk.pos.x-p[0],sk.pos.z-p[2]);high=Math.max(high,sk.pos.y);was=1}else if(sk.mode==='ground'&&was&&high>p[1]+.3){if(off>7){end='none';break}end=sk.n.y>.95&&Math.abs(sk.pos.y-p[1])<.35?'deck':'back';break}else was=0}
   if(up){end==='deck'?R.upOver++:R.upBack++;continue}if(end==='deck'&&!ang)R.straight++;R[end]++;const k=T||'none';(R.by[k]=R.by[k]||{})[end]=(R.by[k][end]||0)+1;if(end==='deck'){const w=rails.indexOf(r)+'@'+p.map(v=>+v.toFixed(1)).join('/');R.where[w]=(R.where[w]||0)+1;if(R.fails.length<8)R.fails.push([w,dog,sp,ang,'pop '+T,'top '+high.toFixed(1)].join(' '))}}}}
sk.on=on0;sk.reset();combo.reset();return R}'''
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
        for park in (sys.argv[2].split(',') if len(sys.argv) > 2 else ('city', 'bowl', 'pipe', 'plaza', 'flow', 'yard', 'mega', 'gold')):
            pg = b.new_page(viewport={'width': 640, 'height': 360}); err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300])); pg.goto(url + '?q=4&park=' + park); pg.wait_for_function('!!window.SKATE', timeout=30000)
            r = pg.evaluate(JS); f, w, by = r.pop('fails'), r.pop('where'), r.pop('by'); no = bool(err or r['straight'] or r['deck'] > .01 * r['back'] or not r['back'] or r['upOver'] < OUT[park]); bad |= no; print('FAIL' if no else 'PASS', park, json.dumps(r), err or ''); no and print('    by steepness', json.dumps(by), '\n    places', json.dumps(w)[:500]); [print('   ', x) for x in f]; pg.close()
        b.close()
    sys.exit(bad)   # a few rides along a tight corner may still touch the deck, straight ones never
