"""Pictures of the real levels and parks for the comic, with ink lines added. Run from the game folder while the game is being served:
  python tools/shoot_comic.py http://127.0.0.1:8137/ [name ...]"""
import sys, io, base64, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter, ImageOps, ImageChops, ImageEnhance
# name: level (or park), metres from the start, camera [back or forward, up, away], looks at [x, up, z], how wide the view is
SHOTS = {
    'city': ('j1', 44, [-2, 3.2, 13], [3, 2.6, -4], 48), 'mural': ('j1', 60, [0, 3.4, 5], [0, 4.4, -9], 46), 'bowl': ('j5', 40, [-3, 3.4, 13], [3, 2.0, -4], 48), 'sea': ('j3', 70, [-3, 3.6, 13], [4, 2.4, -6], 50),
    'plaza': ('j2', 40, [-3, 3.2, 13], [3, 2.6, -4], 48), 'spill': ('j16', 60, [-3, 3.4, 13], [3, 2.4, -4], 48), 'garage': ('j18', 40, [-3, 3.0, 12], [3, 2.4, -4], 48), 'waves': ('j19', 50, [-3, 3.4, 13], [3, 2.2, -4], 48),
    'mega': ('j10', 120, [-3, 3.2, 13], [3, 2.6, -4], 48), 'under': ('j14', 46, [-3, 3.0, 12], [3, 2.6, -4], 48), 'barn': ('j15', 40, [-2, 2.8, 12], [2, 2.6, -4], 48), 'build': ('j20', 130, [-3, 3.4, 14], [3, 3.2, -4], 48),
    'castle': ('j25', 100, [-3, 3.4, 13], [3, 3, -4], 50), 'gate': ('j21', 40, [-3, 3.4, 13], [3, 3.4, -4], 52), 'clouds': ('j27', 60, [-3, 3.6, 13], [3, 2.6, -4], 50), 'pipe': ('gold', 0, None, None, 0), 'pipetop': ('gold', 0, None, None, 0) }
# the parks: camera and what it looks at, in half park sizes, heights in metres
SPOT = {'pcity': ('city', [.3, 3.6, .72], [-.15, 2.6, -1]), 'pplaza': ('plaza', [.05, 3.8, .6], [-.15, 2.4, -1]), 'pbowl': ('bowl', [.42, 6.5, .62], [-.12, -.5, -.35]), 'pyard': ('yard', [.2, 3.8, .75], [-.05, 2.4, -1]), 'pflow': ('flow', [.35, 6.5, .75], [.02, .2, -.35]), 'pmega': ('mega', [.3, 4.4, .8], [-.1, 2.6, -1]), 'ppipe': ('pipe', [-.45, 4.2, .55], [.35, 2.6, -.5])}
SHOTS.update({n: (q[0], 0, None, None, 0) for n, q in SPOT.items()})
PARK = {'pipe': ([0, 9, 33], [0, 3.6, 0], 50), 'pipetop': ([-3, 15, 21], [6, 8.5, -8], 58)}
JS = """async([id,at,c,l,f])=>{const S=SKATE,wait=ms=>new Promise(r=>setTimeout(r,ms));S.Progress.finish(id,0,[]);if(id[0]==='j'){const n=+id.slice(1)-1;S.playLevel(n);const x=S.course.start+at;S.sk.home={x,z:0,dx:1,dz:0};S.sk.reset(S.sk.home);await wait(300);const y=S.course.low(x);c=[x+c[0],y+c[1],c[2]];l=[x+l[0],y+l[1],l[2]]}else{S.show('title');S.openPark(id);S.begin(true);await wait(300)}
for(const k in S.views)S.views[k].root.visible=false;S.fx.reset(false);S.scene.traverse(o=>{if(o.userData.hideInComic)o.visible=false});const A=S.cam;A.position.set(...c);A.up.set(0,1,0);A.fov=f;A.aspect=1.6;A.updateProjectionMatrix();A.lookAt(...l);S.renderer.setPixelRatio(1);S.renderer.setSize(1440,900,false);S.renderer.shadowMap.needsUpdate=true;S.renderer.render(S.scene,A);return S.renderer.domElement.toDataURL('image/png')}"""
url, want = sys.argv[1], sys.argv[2:] or list(SHOTS); os.makedirs('assets/comic', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); g = b.new_page(viewport={'width': 1280, 'height': 800}); g.on('pageerror', lambda e: print('ERR', e)); g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE')
    for n in want:
        id, at, c, l, f = SHOTS[n]
        if n in PARK: c, l, f = PARK[n]
        if n in SPOT: g.evaluate("id=>{SKATE.show('title');SKATE.openPark(id)}", id); X, Z = g.evaluate('SKATE.bounds'); c, l = [[q[0] * X, q[1], q[2] * Z] for q in SPOT[n][1:]]; f = 50
        im = Image.open(io.BytesIO(base64.b64decode(g.evaluate(JS, [id, at, c, l, f]).split(',')[1]))).convert('RGB')
        flat = im.filter(ImageFilter.MedianFilter(5)); grey = ImageOps.grayscale(flat); a, z = grey.filter(ImageFilter.GaussianBlur(1.1)), grey.filter(ImageFilter.GaussianBlur(3.2)); ink = ImageChops.subtract(z, a).point(lambda v: 255 - min(255, max(0, v - 5) * 17)).filter(ImageFilter.GaussianBlur(.6))   # dark lines where the picture gets darker quickly
        flat = ImageEnhance.Color(ImageEnhance.Contrast(ImageOps.posterize(flat, 4)).enhance(1.08)).enhance(1.12); out = Image.composite(flat, Image.new('RGB', im.size, '#1d1830'), ink).resize((1200, 750), Image.LANCZOS); out.save(f'assets/comic/{n}.webp', quality=80, method=6); print(n, os.path.getsize(f'assets/comic/{n}.webp') // 1024, 'KB')
    b.close()
