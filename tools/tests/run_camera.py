"""Skates randomly in real time and checks the camera: dog in view, never inside a ramp, ramps not hiding the dog.   python run_camera.py jax|judge [url] [zoom 0-3]"""
import sys, json
from playwright.sync_api import sync_playwright
dog = sys.argv[1]; url = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8080/'
JS = '''async dog => { const { heightAt } = await import('./js/park.js'); const S = SKATE, { sk, cam } = S; S.show('select'); document.querySelector(`.dog[data-dog=${dog}]`).click(); S.begin(true); await new Promise(r => setTimeout(r, 800)); let i = 0;
 S.auto.fn = (s, I) => { if (i++ % 40) return; const q = Math.random(); I.events.length = 0; S.want = { x: q < .4 ? 0 : q < .7 ? -1 : 1, y: Math.random() < .25 ? 1 : 0 }; if (Math.random() < .25) I.events.push({ type: 'grind' }); if (Math.random() < .35) { s.charge = .5; I.events.push({ type: 'ollie' }); } if (s.mode === 'air' && s.vel.y > 3 && Math.random() < .5) I.events.push({ type: 'flip', dir: 'left' }); };
 const old = S.auto.fn; S.auto.fn = (s, I) => { old(s, I); I.x = S.want.x; I.y = S.want.y; };
 const r = { frames: 0, offscreen: 0, inside: 0, hidden: 0, where: [] }, t0 = performance.now(); let n = 0;
 while (performance.now() - t0 < 40000) { await new Promise(requestAnimationFrame); r.frames++; const v = sk.pos.clone(); v.y += .4; const p = v.clone().project(cam); const bad = Math.abs(p.x) > .95 || Math.abs(p.y) > .95 || p.z > 1; if (bad) r.offscreen++; const c = cam.position; if (c.y < heightAt(c.x, c.z) + .1) r.inside++; let h = 0; for (let k = 1; k < 16; k++) { const t = k / 16, x = c.x + (v.x - c.x) * t, z = c.z + (v.z - c.z) * t, y = c.y + (v.y - c.y) * t; if (y < heightAt(x, z)) h = 1; } r.hidden += h; if ((bad || h) && r.where.length < 8 && r.frames - n > 60) { n = r.frames; r.where.push([bad ? 'off' : 'hid', sk.mode, ...[v.x, v.y, v.z].map(q => +q.toFixed(1))].join(' ')); } }
 S.auto.fn = null; return r; }'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); pg = b.new_page(viewport={'width': 844, 'height': 390}); z = sys.argv[3] if len(sys.argv) > 3 else '0'; pg.add_init_script("localStorage.setItem('jax-judge-skate-prefs-v1','{\"zoom\":%s}')" % z); pg.goto(url + '?q=3'); pg.wait_for_function('!!window.SKATE', timeout=15000)
    r = pg.evaluate(JS, dog); print(dog, 'zoom', z, json.dumps(r)); b.close(); sys.exit(1 if r['inside'] or r['offscreen'] > r['frames'] * .01 or r['hidden'] > r['frames'] * .03 else 0)
