"""Takes the picture of each park for the Pick a park screen. Run it again after changing how a park looks.   python tools/shoot_parks.py URL [folder]"""
import sys, os, base64
from playwright.sync_api import sync_playwright
url = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'parks'); os.makedirs(out, exist_ok=True)
# where the camera stands and looks, in half park sizes: x, height in metres, z, then the spot looked at
VIEW = {'beach': (0, 5.2, 1.75, 0, 3, 0), 'pipe': (-.62, 9, .72, .1, 1, -.15), 'gold': (.175, 18, 1.49, .05, 4, .625)}; ALL = (.55, 17, 1.0, 0, 0, -.1)
SHOT = '''async ([id,v])=>{const S=SKATE,T=await import('./lib/three.min.js'),W=960,H=540;S.show('help');S.openPark(id);S.fx.reset(false);for(const k in S.views)S.views[k].root.visible=false;await new Promise(r=>setTimeout(r,350));const [X,Z]=S.bounds,cam=new T.PerspectiveCamera(50,W/H,.1,420),R=S.renderer;R.setPixelRatio(1);R.setSize(W,H,false);cam.position.set(v[0]*X,v[1],v[2]*Z);cam.lookAt(v[3]*X,v[4],v[5]*Z);cam.updateMatrixWorld();R.shadowMap.needsUpdate=true;R.render(S.scene,cam);const c=document.createElement('canvas');c.width=480;c.height=270;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(R.domElement,0,0,480,270);return c.toDataURL('image/jpeg',.82)}'''
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); g = b.new_page(viewport={'width': 960, 'height': 540}); g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE', timeout=20000)
        for k in g.evaluate("import('./js/park.js').then(m=>Object.keys(m.PARKS))"):
            d = base64.b64decode(g.evaluate(SHOT, [k, VIEW.get(k, ALL)]).split(',')[1]); open(os.path.join(out, k + '.jpg'), 'wb').write(d); print(k, len(d) // 1024, 'KB')
        b.close()
