"""Songs per place, the barks (they must stay rare) and that every sound plays without an error.   python run_sound.py [url]"""
import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'; bad = 0
def ok(name, good, info=''):
    global bad; bad += not good; print(('ok   ' if good else 'FAIL ') + name + ('' if good else f'  {info}'), flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--mute-audio']); err = []
    c = b.new_context(viewport={'width': 844, 'height': 390}, service_workers='block'); g = c.new_page(); g.on('pageerror', lambda e: err.append(str(e)[:300])); g.on('console', lambda m: m.type == 'error' and err.append(m.text[:300]))
    # counts how often each recording really starts
    g.add_init_script("window.N=0;const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&this.buffer.duration!==2&&!this.loop)N++;return st.apply(this,a)}")
    g.goto(url + '?q=3'); g.wait_for_function('!!window.SKATE', timeout=30000); ev = g.evaluate; song = lambda: ev('SKATE.sound.song'); plays = lambda s: g.wait_for_function("s=>{const q=SKATE.sound.song;return q.song===s&&q.want===s&&q.playing&&!q.lost&&q.at>.05}", arg=s, timeout=9000)
    P = ev("async()=>{const [{SONGS,PLAYS,SCENE_SONGS},{PARKS},{LEVELS},{SCENES}]=await Promise.all(['./js/songs.js','./js/park.js','./js/levels.js','./js/story.js'].map(u=>import(u)));const bad=[];for(const k of [...Object.keys(PARKS),...LEVELS.map(l=>l.id)])for(const s of [PLAYS[k]].flat())if(!SONGS[s])bad.push(k);for(const k in SCENES)if(!SONGS[SCENE_SONGS[k]])bad.push(k);for(const s of Object.values(SONGS)){const r=await fetch('assets/music/'+s.file+'.mp3',{method:'HEAD'});if(!r.ok)bad.push(s.file)}const L=LEVELS.map(l=>PLAYS[l.id]);return {bad,twice:L.filter((s,i)=>i&&s===L[i-1]),unused:Object.keys(SONGS).filter(s=>!L.includes(s)),PLAYS}}")
    ok('every park, level and comic scene has a song, never the same twice in a row, all songs used', not P['bad'] and not P['twice'] and not P['unused'], {k: P[k] for k in ('bad', 'twice', 'unused')})
    g.mouse.click(5, 5); plays('funky'); ok('the menu song plays after the first touch', True)
    ev("SKATE.openPark('city');SKATE.begin(true)"); plays('punk'); ok('City Park has its own song', True); ev("SKATE.openPark('gold');SKATE.begin(true)"); plays('groovy'); ok('another map, another song', True)
    s = "SKATE.sound."; ev(s + "set('music',false)"); g.wait_for_timeout(150); ok('music off stops the song', not song()['playing']); ev(s + "set('music',true)"); plays('groovy'); ok('and on again', True)
    ev("SKATE.sound.nextSong()"); plays('trance'); ok('next song', True); ev("document.querySelector('[data-act=radio]').click()"); g.wait_for_function("SKATE.sound.songs===27"); a = song()['want']; plays(a); ev("SKATE.openPark('yard');SKATE.begin(true)"); g.wait_for_timeout(900); ok('all songs in free skate, and it goes on when the map changes', song()['want'] == a and song()['playing'], song())
    ev("SKATE.begin(false)"); plays('grip'); ok('a 2 minute run has the songs of the map', ev(s + 'songs') == 4); ev("document.querySelector('[data-act=radio]').click();SKATE.begin(true)")
    ev("void SKATE.comic.play('duke')"); plays('bap'); ok('a comic scene has its own song', True); ev("SKATE.comic.stop();SKATE.show('')"); g.wait_for_timeout(900)
    g.wait_for_timeout(300); n = ev("()=>{const S=SKATE.sound,r={},t=(k,f)=>{const a=N;f();r[k]=N-a};t('first',()=>S.bark(2,['big1',1]));t('again',()=>{for(let i=0;i<20;i++)S.bark(2,['big1',1])});t('whine',()=>{for(let i=0;i<20;i++)S.whine()});t('howl',()=>{for(let i=0;i<9;i++)S.howl()});t('grunt',()=>{for(let i=0;i<9;i++)S.grunt()});return r}")
    ok('barks, whines, howls and grunts stay rare', n == {'first': 2, 'again': 0, 'whine': 1, 'howl': 1, 'grunt': 1}, n)
    ev("()=>{const S=SKATE.sound;for(const k of ['pop','land','flip','grab','bonk','bail','page','page','flick','whoosh','whoosh','whoosh','whoosh','alert','bank','letter','warn','tick','ui','end'])S[k](1);S.clank(true);S.grumble(1);S.grumble(.8,true);for(let i=0;i<30;i++)S.drive(16,'ground',0,0);S.drive(0,'none')}"); ok('every sound plays', True)
    # no internet for songs: the small beat takes over
    c.route('**/assets/music/**', lambda r: r.abort()); ev("SKATE.openPark('mega');SKATE.begin(true)"); g.wait_for_timeout(1300); q = song(); ok('without internet the small beat plays', q['lost'] and ev('SKATE.sound.running'), q); err[:] = [e for e in err if 'ERR_FAILED' not in e]
    ev("SKATE.show('settings')"); g.click('[data-act=music2]'); t = g.inner_text('#songList'); ok('music credits', all(x in t for x in ('Kevin MacLeod', 'Melatronic', 'Joseph Sacco', 'Playsound', 'CC BY 4.0')), t); g.screenshot(path=sys.argv[2]) if len(sys.argv) > 2 else 0; g.click('[data-act=tunesBack]'); ok('and back', g.is_visible('#settings'))
    ok('no errors', not err, err[:4]); b.close()
print('ALL GOOD' if not bad else f'{bad} FAILED'); sys.exit(bool(bad))
