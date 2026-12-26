"""Measures how every dog sits on the board in every pose: parts sunk through the deck, and planted paws that float.   python run_looks.py dog[,dog] [url] [folder for pictures]"""
import sys, json
from playwright.sync_api import sync_playwright
dogs = sys.argv[1].split(','); url = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8080/'; out = sys.argv[3] if len(sys.argv) > 3 else ''; bad = 0
JS = r'''async k => { const T = await import('./lib/three.min.js'), { DOGS } = await import('./js/config.js'), X = await import('./js/tricks.js'), V = (x, y, z) => new T.Vector3(x, y, z);
 SKATE.show('breeds'); document.querySelector(`[data-dog=${k}]`).click(); for (let i = 0; i < 160 && !SKATE.views[k]; i++) await new Promise(r => setTimeout(r, 50)); SKATE.show('help'); const v = SKATE.views[k], base = { mode: 'ground', charge: -1, steer: 0, speed: 3, squash: 0, manual: null, bal: 0, g: null, flip: null, grab: null, pose: '', sw: false, turnT: 9, airT: 0, bailT: 0, vel: { y: 0 }, wobble: 0 }, S = [], add = (n, s, o = {}) => S.push({ n, s: { ...base, ...s }, ...o });
 add('Standing', { speed: 0 }); add('Riding fast', { speed: 13, steer: .8 }); add('Crouch', { charge: .6 }); add('Landing', { squash: 1 }); add('Pushing', { pushing: true }, { t: .3 }); add('Manual', { manual: { def: { tip: 15 } } }); add('Nose manual', { manual: { def: { tip: -15 } } });
 for (const t of [.1, .21, .32]) add('Kickflip ' + t, { mode: 'air', airT: .3, flip: { t, T: .42, roll: -1 } });
 for (const g of Object.values(X.GRABS)) add(g.name, { mode: 'air', airT: .4, grab: { pose: g.pose }, pose: g.pose });
 for (const g of Object.values(X.GRINDS)) add(g.name, { mode: 'grind', g: { def: g, side: 1 }, pose: g.pose || '' }); for (const g of Object.values(X.FLAT)) add(g.name, { manual: { def: { tip: 15 }, trick: g }, pose: g.pose });
 for (const g of Object.values(X.LIPS)) add(g.name, { mode: 'lip', lip: { def: g }, pose: g.pose }); add('Wall ride', { mode: 'wall', pose: 'wall' }); add('Best in Show', { mode: 'air', airT: .5, grab: { pose: 'show' }, pose: 'show' }, { t: .35 }); add('Full Zoomies', { mode: 'air', airT: .5, pose: 'zoomies' }, { t: .35 }); add("Who's a Good Boy", { mode: 'grind', g: { def: X.SPECIALS.grind, side: 1 }, pose: 'goodboy' });
 for (const t of [.12, .3, .45, .6, .8, 1.0]) add('* ' + DOGS[k].trick.name + ' ' + t, { mode: 'air', airT: .5, grab: { pose: DOGS[k].trick.pose }, pose: DOGS[k].trick.pose }, { t });
 const R = SKATE.renderer, W = 400, H = 330, cam = new T.PerspectiveCamera(30, W / H, .1, 300), pos = V(-26, 0, 8), F = V(1, 0, 0), U = V(0, 1, 0), cv = document.createElement('canvas'), N = 7; cv.width = W * N; cv.height = H * Math.ceil(S.length / N); const c = cv.getContext('2d'); R.setPixelRatio(1); R.setSize(W, H, false); for (const q in SKATE.views) SKATE.views[q].root.visible = q === k; let sk; v.root.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; });
 const n = sk.geometry.attributes.position.count, p = V(), m = new T.Matrix4(), rows = []; S.forEach((o, i) => { v.poseId = ''; v.first = true; v.time = 1; const run = t => { for (let j = 0; j < Math.round(t * 60); j++) v.update(1 / 60, o.s, pos, F, U); }; if (o.t) { run(.02); v.poseId = ''; run(o.t); } else run(1); v.root.updateMatrixWorld(true); m.copy(v.board.matrixWorld).invert(); let deep = 0, count = 0, tot = 0; const low = {};
  for (let j = 0; j < n; j += 3) { p.fromBufferAttribute(sk.geometry.attributes.position, j); sk.applyBoneTransform(j, p); p.applyMatrix4(sk.matrixWorld).applyMatrix4(m); tot++; if (Math.abs(p.x) < .36 && Math.abs(p.z) < .1) { const top = .098 + (Math.abs(p.x) > .3 ? .058 * ((Math.abs(p.x) - .3) / .16) ** 1.5 : 0); if (p.y < top - .012 && p.y > top - .2) { count++; deep = Math.max(deep, top - p.y); } } }
  const feet = v.legs.map(L => { const a = V(); L.K.bone.getWorldPosition(a); a.applyMatrix4(m); return +(a.y - L.K.p.y - .098).toFixed(3); }); rows.push({ n: o.n, sunk: +(count / tot * 100).toFixed(1), deep: +deep.toFixed(3), feet });
  cam.position.set(-26 + 1.7, 1.25, 8 + 3.6); cam.lookAt(-26 + .1, .66, 8); cam.updateMatrixWorld(); R.render(SKATE.scene, cam); c.drawImage(R.domElement, i % N * W, (i / N | 0) * H); c.fillStyle = '#000'; c.font = 'bold 19px sans-serif'; c.fillText(o.n + (count ? '  sunk ' + rows.at(-1).sunk + '%' : ''), i % N * W + 6, (i / N | 0) * H + 20); });
 return { rows, url: cv.toDataURL('image/jpeg', .9) }; }'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio'])
    for d in dogs:
        pg = b.new_page(viewport={'width': 844, 'height': 390}); pg.goto(url + '?q=0&park=yard'); pg.wait_for_function('!!window.SKATE', timeout=10000); r = pg.evaluate(JS, d); pg.close()
        if out: import base64; open(f'{out}/looks_{d}.jpg', 'wb').write(base64.b64decode(r['url'].split(',')[1]))
        w = [x for x in r['rows'] if x['sunk'] > 1.5]; bad |= bool(w); print(d, len(r['rows']), 'poses;', 'sunk:' if w else 'nothing sinks into the board')
        for x in w: print('  ', x['n'], f"{x['sunk']}% of the dog, {x['deep']} deep")
    b.close()
sys.exit(bad)
