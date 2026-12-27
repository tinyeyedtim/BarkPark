"""Pictures of the real levels and parks for the comic, with ink lines added. Run from the game folder while the game is being served:
  python tools/shoot_comic.py http://127.0.0.1:8137/ [name ...]"""
import sys, io, base64, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter, ImageOps, ImageChops, ImageEnhance
# name: level (or park), metres from the start, camera [back or forward, up, away], looks at [x, up, z], how wide the view is
SHOTS = {n: (id, at, [-1, 1.35, 3.1], [1, 1.4, -6], 52) for n, (id, at) in {'city': ('j1', 44), 'bowl': ('j5', 40), 'sea': ('j3', 70), 'plaza': ('j2', 40), 'spill': ('j16', 330), 'garage': ('j18', 40), 'waves': ('j19', 50),
    'mega': ('j10', 60), 'under': ('j14', 46), 'barn': ('j15', 40), 'build': ('j20', 130), 'castle': ('j25', 100), 'gate': ('j21', 40), 'clouds': ('j28', 60), 'hall': ('j23', 40)}.items()}   # from the middle of the path, as high as a dog's eyes, on the nearest flat piece: so there is ground under the drawn dogs
SHOTS['pipe'] = ('gold', 0, None, None, 0)
# the parks: camera and what it looks at, in half park sizes, heights in metres
SPOT = {'pcity': ('city', [.3, 3.6, .72], [-.15, 2.6, -1]), 'pplaza': ('plaza', [.05, 3.8, .6], [-.15, 2.4, -1]), 'pbowl': ('bowl', [.42, 6.5, .62], [-.12, -.5, -.35]), 'pyard': ('yard', [.2, 3.8, .75], [-.05, 2.4, -1]), 'pflow': ('flow', [.35, 6.5, .75], [.02, .2, -.35]), 'pmega': ('mega', [.3, 4.4, .8], [-.1, 2.6, -1]), 'pold': ('city', [.3, 3.6, .72], [-.15, 2.6, -1]), 'wallx': ('bowl', [-.42, 2.7, -.12], [-.42, 1.75, -.52]), 'walls': ('bowl', [-.42, 2.7, -.12], [-.42, 1.75, -.52]), 'wallz': ('bowl', [-.42, 2.7, -.12], [-.42, 1.75, -.52]), 'ppipe': ('pipe', [-.45, 4.2, .55], [.35, 2.6, -.5])}
SHOTS.update({n: (q[0], 0, None, None, 0) for n, q in SPOT.items()})
PARK = {'pipe': ([0, 2.2, 21], [0, 3.6, 0], 50)}
JS = """async([id,at,c,l,f,W,H,old])=>{const S=SKATE,wait=ms=>new Promise(r=>setTimeout(r,ms));if(id[0]==='j'){const n=+id.slice(1)-1;S.playLevel(n);const C=S.course,flat=x=>{if(C.rails.some(r=>r.pts.some(p=>Math.abs(p[0]-x)<7)||r.pts[0][0]<x&&r.pts.at(-1)[0]>x)||C.decks.some(d=>d.x0<x+8&&d.x1>x-8)||C.props.some(p=>Math.abs(p.x-x)<6))return false;for(let d=-w;d<=w;d+=.5)if(Math.abs(C.low(x+d)-C.low(x))>.02||C.pits.some(p=>x+d>p[0]-1&&x+d<p[1]+1))return false;return true};let x=C.start+at,w=7,ok=0;for(w of [7,5,3.5])for(let k=0;k<260&&!ok;k++){const q=C.start+at+(k%2?-1:1)*Math.ceil(k/2)*.75;if(q>C.start+8&&q<C.finish-12&&flat(q)){x=q;ok=1}}if(!ok)console.log('no flat place in '+id);S.sk.home={x,z:0,dx:1,dz:0};S.sk.reset(S.sk.home);await wait(1600);const y=S.course.low(x);c=[x+c[0],y+c[1],c[2]];l=[x+l[0],y+l[1],l[2]]}else{S.show('title');S.openPark(id);S.begin(true);await wait(300)}
for(const k in S.views)S.views[k].root.visible=false;S.fx.reset(false);S.foes.box.visible=false;for(const k in S.fx){const q=S.fx[k];for(const o of [q,q&&q.mesh,q&&q.m])if(o&&o.isObject3D&&!o.isScene)o.visible=false}S.scene.traverse(o=>{if(o.userData.hideInComic||old&&o.isMesh&&o.renderOrder===1&&o.material.polygonOffset&&o.material.transparent)o.visible=false});const A=S.cam;A.position.set(...c);A.up.set(0,1,0);A.fov=f;A.aspect=W/H;A.updateProjectionMatrix();A.lookAt(...l);S.renderer.setPixelRatio(1);S.renderer.setSize(W,H,false);S.renderer.shadowMap.needsUpdate=true;S.renderer.render(S.scene,A);return S.renderer.domElement.toDataURL('image/png')}"""
url, want = sys.argv[1], sys.argv[2:] or list(SHOTS); os.makedirs('assets/comic', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); g = b.new_page(viewport={'width': 1280, 'height': 800}); g.on('pageerror', lambda e: print('ERR', e)); g.on('console', lambda m: 'no flat' in m.text and print(m.text)); g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE')
    for n in want:
        id, at, c, l, f = SHOTS[n]
        if n in PARK: c, l, f = PARK[n]
        if n[:4] == 'wall': g.evaluate("n=>{const S=SKATE;S.WALL.blank=n==='wallx';S.STORY.testing=n!=='walls';delete S.built.bowl;S.openPark('city')}", n)   # the wall in the bowl: blank, begun and finished
        if n in SPOT: g.evaluate("id=>{SKATE.show('title');SKATE.openPark(id)}", id); X, Z = g.evaluate('SKATE.bounds'); c, l = [[q[0] * X, q[1], q[2] * Z] for q in SPOT[n][1:]]; f = 50
        im = Image.open(io.BytesIO(base64.b64decode(g.evaluate(JS, [id, at, c, l, f, *((1440, 900) if n in SPOT else (1680, 700)), n == 'pold']).split(',')[1]))).convert('RGB')
        flat = im.filter(ImageFilter.MedianFilter(5)); grey = ImageOps.grayscale(flat); a, z = grey.filter(ImageFilter.GaussianBlur(1.1)), grey.filter(ImageFilter.GaussianBlur(3.2)); ink = ImageChops.subtract(z, a).point(lambda v: 255 - min(255, max(0, v - 5) * 17)).filter(ImageFilter.GaussianBlur(.6))   # dark lines where the picture gets darker quickly
        flat = ImageEnhance.Color(ImageEnhance.Contrast(ImageOps.posterize(flat, 4)).enhance(1.08)).enhance(1.12); out = Image.composite(flat, Image.new('RGB', im.size, '#1d1830'), ink).resize((1200, 750) if n in SPOT else (1400, 583), Image.LANCZOS); out.save(f'assets/comic/{n}.webp', quality=80, method=6); print(n, os.path.getsize(f'assets/comic/{n}.webp') // 1024, 'KB')
    b.close()
