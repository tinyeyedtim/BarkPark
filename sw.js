// Offline play. The internet always comes first, so a new version shows up on the next visit. The kept copy is only used without internet.
// A new game file is kept by itself the first time it loads. Add it below too, so it is there from the first visit.
const CACHE = 'bark-park-v1';
const FILES = [
  './',
  'assets/comic/barn.webp',
  'assets/comic/build.webp',
  'assets/comic/city.webp',
  'assets/comic/garage.webp',
  'assets/comic/mega.webp',
  'assets/comic/pbowl.webp',
  'assets/comic/pcity.webp',
  'assets/comic/pflow.webp',
  'assets/comic/pmega.webp',
  'assets/comic/ppipe.webp',
  'assets/comic/pplaza.webp',
  'assets/comic/pyard.webp',
  'assets/comic/sea.webp',
  'assets/comic/spill.webp',
  'assets/comic/under.webp',
  'assets/comic/waves.webp',
  'assets/jax.glb',
  'assets/judge.glb',
  'assets/parks/bowl.jpg',
  'assets/parks/city.jpg',
  'assets/parks/flow.jpg',
  'assets/parks/mega.jpg',
  'assets/parks/pipe.jpg',
  'assets/parks/plaza.jpg',
  'assets/parks/yard.jpg',
  'css/style.css',
  'fonts/bowlby.woff2',
  'fonts/sedgwick.woff2',
  'js/art.js',
  'js/audio.js',
  'js/builder.js',
  'js/combo.js',
  'js/comic.js',
  'js/config.js',
  'js/dog.js',
  'js/duo.js',
  'js/foes.js',
  'js/fx.js',
  'js/gear.js',
  'js/input.js',
  'js/journey.js',
  'js/levels.js',
  'js/main.js',
  'js/park.js',
  'js/scenery.js',
  'js/scores.js',
  'js/sets.js',
  'js/skater.js',
  'js/story.js',
  'js/toons.js',
  'js/tricks.js',
  'js/villains.js',
  'lib/three.min.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
];
const keep = async (url, r) => { if (r.ok && r.status === 200) await (await caches.open(CACHE)).put(url.split(/[?#]/)[0], r); };
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(Promise.all(FILES.map(f => { const u = new URL(f, self.registration.scope).href; return fetch(u).then(r => keep(u, r)).catch(() => {}); }))); });
// All my games share one address, so only this game's old copies are cleared.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('bark-park-') && n !== CACHE).map(n => caches.delete(n))))));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(q).then(r => { e.waitUntil(keep(q.url, r.clone()).catch(() => {})); return r; }, async err => { const r = await caches.match(q.url.split(/[?#]/)[0], { cacheName: CACHE }); if (r) return r; throw err; }));
});
