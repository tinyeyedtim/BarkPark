"""Takes the round portrait of every dog for the competition screens. Run it again after changing how a dog looks.   python tools/shoot_rivals.py URL [folder]"""
import sys, os, base64
from playwright.sync_api import sync_playwright
url = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'rivals'); os.makedirs(out, exist_ok=True)
SHOT = '''async k=>{const S=SKATE,T=await import('./lib/three.min.js'),{Villain,rivalKey}=await import('./js/villains.js'),{DOGS}=await import('./js/config.js'),v=new Villain(rivalKey(k)),L=new T.GLTFLoader();await v.load(async d=>L.parseAsync(await(await fetch(DOGS[d].file)).arrayBuffer(),''));v.root.visible=true;v.show('wait',0);v.outline(true);
const s=new T.Scene();s.background=new T.Color({king:'#8dff3a',duke:'#b79bff',athena:'#ffd23e'}[k]||DOGS[k].color2);{const a=new T.DirectionalLight('#e8d8ff',1.6);a.position.set(2,-1,-3);s.add(a);}const d=new T.DirectionalLight('#fff',2.4);d.position.set(3,4,3);s.add(d);s.add(v.root);const G=v.parts[0][0].geometry.attributes.position,b={max:{x:-9,y:-9}};for(let i=0;i<G.count;i++){b.max.x=Math.max(b.max.x,G.getX(i));b.max.y=Math.max(b.max.y,G.getY(i))}const h=b.max.y,c=new T.PerspectiveCamera(15,1,.1,50),R=S.renderer;
const g=v.parts[0][0].geometry.attributes.position,q=new T.Vector3(b.max.x-.16*h,0,0);let top=0;for(let i=0;i<g.count;i++)if(g.getX(i)>b.max.x-.32*h)top=Math.max(top,g.getY(i));q.y=top-.17*h;c.position.set(q.x+h*2.0,q.y+h*.15,h*1.25);c.lookAt(q.x-.05*h,q.y,0);R.setPixelRatio(1);R.setSize(480,480,false);R.render(s,c);const o=document.createElement('canvas');o.width=o.height=160;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(R.domElement,0,0,160,160);return o.toDataURL('image/webp',.85)}'''
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); g = b.new_page(viewport={'width': 960, 'height': 540}); g.on('pageerror', lambda e: print('ERR', str(e)[:300])); g.goto(url + '?q=0'); g.wait_for_function('!!window.SKATE || !!document.querySelector("#load p")', timeout=20000)
        for k in g.evaluate("import('./js/config.js').then(m=>Object.keys(m.DOGS))") + ['king', 'duke', 'athena']:
            d = base64.b64decode(g.evaluate(SHOT, k).split(',')[1]); open(os.path.join(out, k + '.webp'), 'wb').write(d)
        b.close()
