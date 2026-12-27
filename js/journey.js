// Journey: the world map, the side view, checkpoints, stars and what has been unlocked. The courses are in levels.js, how they look is in scenery.js.
import * as T from '../lib/three.min.js';
import { CFG, DOGS } from './config.js';
import { heightAt } from './park.js';
import { LEVELS, NOW, THEMES } from './levels.js';
import { STORY } from './story.js';
import { MAP, turnPage, scene as mood, buildCourse, buildMap, paintMap, paintSky, sign } from './scenery.js';
import { floorTexture, muralMesh, isSmall, sceneParts, world } from './art.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (k, dt) => 1 - Math.exp(-k * dt);

/* ---------- what is kept: best score and stars for each level, and where you stand on the map ---------- */
const KEY = 'bark-park-journey-v1'; let mem = null;
const read = () => { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* private browsing */ } if (!mem || typeof mem !== 'object' || typeof mem.levels !== 'object' || !mem.levels) mem = { at: 0, levels: {} }; return mem; }, write = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* lasts until the page closes */ } };
export const ISLES = ['Barkside', 'Rollerdonia', 'Skateopia'];
export const STARS = ['No bails', 'Goal score', 'B-A-R-K'];
export const Progress = {
  of: id => { const l = read().levels[id] || {}; return { best: +l.best || 0, by: String(l.by || ''), stars: [0, 1, 2].map(i => !!l.stars?.[i]), done: !!l.done }; },
  open: i => !!LEVELS[i] && STORY.testing || i === 0 || i === 10 || !!LEVELS[i] && Progress.of(LEVELS[i - 1].id).done,
  get at() { const a = read().at | 0; return Progress.open(a) ? a : 0; }, set at(i) { read().at = i; write(); },
  total(page) { return LEVELS.slice(page * 10, page * 10 + 10).reduce((n, l) => n + Progress.of(l.id).stars.filter(Boolean).length, 0); },
  finish(id, score, stars, by = '') { const o = Progress.of(id), better = score > o.best; read().levels[id] = { best: Math.max(o.best, score), by: better ? by : o.by, stars: o.stars.map((s, i) => s || stars[i]), done: true }; write(); return better; } };

/* ---------- putting a course or the map on screen ---------- */
export const isJourney = id => isMap(id) || LEVELS.some(l => l.id === id);
const BEACH = { sky: ['#8e2f34', '#d0502f', '#f28a48', '#ffc58e'], far: ['hills', '#c4583a', '#a8443a'], haze: '#f2a066' };
const isMap = id => /^map\d?$/.test(id); let home = null, drawn = null;
export function setMood(scene, id) { // sky, haze and far ground. Without an id everything goes back to how the parks have it
  const { sky, lot, cap } = sceneParts(); home ||= { map: sky.material.map, fog: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far, cap: cap.material.color.clone(), lot: lot.material.color.clone() };
  if (!id) { sky.material.map = home.map; drawn?.dispose(); drawn = null; scene.fog.color.copy(home.fog); scene.fog.near = home.near; scene.fog.far = home.far; cap.material.color.copy(home.cap); lot.material.color.copy(home.lot); lot.visible = true; world.position.set(0, 0, 0); }
  else { if (id === 'gold') id = 'j30'; const beach = id === 'beach', isle = isMap(id), th = beach ? BEACH : isle ? { sky: ['#7fd0e8', '#bfeaf0', '#e6f7f2'], far: ['none'], haze: '#a9e2ea' } : THEMES[LEVELS.find(l => l.id === id).theme]; drawn?.dispose(); sky.material.map = drawn = paintSky(th.sky, th.far); scene.fog.color.set(th.haze); scene.fog.near = isle ? 50 : beach ? 45 : id === 'j30' ? 60 : 17; scene.fog.far = isle ? 130 : beach ? 260 : id === 'j30' ? 170 : 95; cap.material.color.set(th.sky[0]); lot.material.color.set(th.haze); lot.visible = id === 'j30' || beach; if (beach) lot.material.color.set('#e6a066'); }
  sky.material.needsUpdate = true; }
export function dress(group, id, concrete) { const add = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  if (isMap(id)) { floorTexture(paintMap(isSmall()), 2 * (MAP.X + 60), 2 * (MAP.Z + 60)); const m = buildMap(); add(m.geo, concrete); group.add(muralMesh(m.murals)); }
  else { banner(group, NOW.start + 5, NOW.level.name); banner(group, NOW.finish, 'Finish'); mood.won = !!LEVELS[24] && Progress.of(LEVELS[24].id).done; const c = buildCourse(); for (const g of c.geos) add(g, concrete); for (const g of c.murals) if (g) group.add(muralMesh(g)); } }

function banner(group, x, text) { const t = sign(text), m = new T.Mesh(new T.PlaneGeometry(7, 1.75), new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3 })); m.userData.own = true; m.position.set(x, heightAt(x, 0) + 4.35, -3.15); m.renderOrder = 2; group.add(m); }

/* ---------- the camera: from the side, a little above, looking ahead ---------- */
const eye = V(), aim = V(); let ready = false; export const cutCamera = () => { ready = false; };
export function sideCamera(cam, p, sk, dt, zoom) { const C = CFG.side.cam, air = Math.max(0, p.y - NOW.low(p.x)), v = clamp(sk.vel.x / CFG.side.top, 0, 1.3), d = (C.dist + v * 1.6 + Math.min(4, air * .45)) * zoom, lead = C.lead[0] + (C.lead[1] - C.lead[0]) * v, ground = NOW.low(p.x + 4), py = Math.max(p.y, ground - 2.2), y = Math.max(ground, py - 3.2) * .35 + py * .65;
  let more = 0; for (const l of NOW.bone ? [...NOW.letters, ['G', ...NOW.bone]] : NOW.letters) if (l[1] > p.x - 1 && l[1] < p.x + 15) more = Math.max(more, l[2] + 1.1 - (y + C.look + 2.5));   // a high letter is coming: step back so you can see it
  for (const h of NOW.highs) if (p.x > h.x0 - 16 && p.x < h.end + 2) more = Math.max(more, Math.min(1, (p.x - h.x0 + 16) / 8) * Math.max(0, h.top + 1.7 - (y + C.look + 2.5)));   // two floors: step back so you see both
  const e = V(p.x + lead - C.back, y + C.height + more * .55, d + more * 1.25), a = V(p.x + lead, y + C.look + more * .55, 0); if (!ready) { eye.copy(e); aim.copy(a); ready = true; } eye.x += (e.x - eye.x) * near(12, dt); aim.x += (a.x - aim.x) * near(12, dt); eye.y += (e.y - eye.y) * near(6, dt); aim.y += (a.y - aim.y) * near(6, dt); eye.z += (e.z - eye.z) * near(3, dt);
  cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); if (cam.fov !== C.fov) { cam.fov = C.fov; cam.updateProjectionMatrix(); } world.position.set(eye.x, eye.y - 9, 0); }

// the beach halfpipe: also from the side, but the whole ramp stays around the middle. Higher up it steps back, so you see the edge you come down to
export function laneCamera(cam, p, sk, dt, zoom, L) { const C = CFG.lane.cam, h = Math.max(0, p.y - L.top), y = C.low + p.y * C.follow, d = (C.dist + h * C.back) * zoom, e = V(p.x * C.x, y + C.up, d), a = V(p.x * C.x, y, 0); if (!ready) { eye.copy(e); aim.copy(a); ready = true; } eye.x += (e.x - eye.x) * near(10, dt); aim.x = eye.x; eye.y += (e.y - eye.y) * near(8, dt); aim.y += (a.y - aim.y) * near(8, dt); eye.z += (e.z - eye.z) * near(4, dt);
  cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); if (cam.fov !== C.fov) { cam.fov = C.fov; cam.updateProjectionMatrix(); } }

/* ---------- the world map ---------- */
export class WorldMap {
  constructor(on) { this.on = on; this.at = Progress.at; this.path = []; this.pos = V(); this.f = V(1, 0, 0); this.speed = 0; this.box = $('spots'); this.box.innerHTML = LEVELS.map((l, i) => `<button data-spot="${i}" aria-label="${l.name}"><b>${i + 1}</b><span></span></button>`).join(''); this.eye = V(); this.aim = V(); this.v = V(); }
  get pages() { return Math.ceil(LEVELS.length / 10); }
  get page() { return Math.floor(this.at / 10); }
  enter(at = Progress.at) { this.at = at; Progress.at = at; turnPage(this.page); this.path = []; const [x, z] = MAP.spots[at % 10]; this.pos.set(x, .15, z); this.f.set(1, 0, 0); this.speed = 0; this.fresh = true; this.draw(); }
  draw() { [...this.box.children].forEach((b, i) => { const p = Progress.of(LEVELS[i].id), open = Progress.open(i); b.hidden = Math.floor(i / 10) !== this.page; b.className = (open ? '' : 'locked ') + (p.done ? 'done ' : '') + (i === this.at ? 'here' : ''); b.firstChild.textContent = open ? i + 1 : ''; b.lastChild.innerHTML = open ? p.stars.map(s => `<i class="${s ? 'on' : ''}">★</i>`).join('') : ''; });
    const l = LEVELS[this.at], p = Progress.of(l.id); $('mapName').textContent = `${this.at + 1}. ${l.name}`; $('mapBest').textContent = p.best ? 'Best ' + p.best.toLocaleString() + (p.by && ` by ${p.by}`) : l.tip; $('mapStars').innerHTML = STARS.map((s, i) => `<span class="${p.stars[i] ? 'on' : ''}">★ ${i === 1 ? l.goal.toLocaleString() + ' points' : s}</span>`).join(''); this.on('goals', l.id); $('mapTotal').textContent = `★ ${Progress.total(this.page)} / 30`; $('mapTitle').textContent = this.at > 19 && this.at < 25 ? 'Castle Inline' : ISLES[this.page]; $('mapIsle').textContent = ISLES[(this.page + 1) % this.pages] + ' →'; $('mapPrev').disabled = this.at === 0 || !Progress.open(this.at - 1); $('mapNext').disabled = !Progress.open(this.at + 1); }
  go(to) { if (to === this.at || !LEVELS[to]) return false; if (!Progress.open(to)) { this.on('locked', to); return false; } if (Math.floor(to / 10) !== this.page) { this.on('isle', to); return true; } const s = Math.sign(to - this.at), P = []; for (let i = this.at; i !== to; i += s) P.push(...(s > 0 ? MAP.way[i % 10] : [...MAP.way[i % 10 - 1]].reverse())); this.path.push(...P); this.at = to; Progress.at = to; this.draw(); return true; }
  update(dt, cam, w, h) { const far = this.path.length; this.speed += ((far ? 11 + far * .12 : 0) - this.speed) * near(far ? 6 : 12, dt); let go = this.speed * dt; while (this.path.length && go > 0) { const [x, z] = this.path[0], dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d > .001) { this.v.set(dx / d, 0, dz / d); this.f.lerp(this.v, near(14, dt)).normalize(); } if (d <= go) { this.pos.x = x; this.pos.z = z; go -= d; this.path.shift(); } else { this.pos.x += dx / d * go; this.pos.z += dz / d * go; go = 0; } } if (!this.path.length) { this.v.set(.8, 0, .6); this.f.lerp(this.v, near(4, dt)).normalize(); }
    const x = clamp(this.pos.x, -44, 44), z = this.pos.z * .35 + 3.4, e = V(x, 19.5, z + 27), a = V(x, 1, z + 1.1), k = this.fresh ? 1 : near(4, dt); this.fresh = false; this.eye.lerp(e, k); this.aim.lerp(a, k); cam.position.copy(this.eye); cam.up.set(0, 1, 0); cam.lookAt(this.aim); if (cam.fov !== 42) { cam.fov = 42; cam.updateProjectionMatrix(); } world.position.set(this.eye.x, 0, 0); cam.updateMatrixWorld();
    [...this.box.children].forEach((b, i) => { if (b.hidden) return; const [sx, sz] = MAP.spots[i % 10]; this.v.set(sx, 0, sz + 2.9).project(cam); b.style.transform = `translate3d(${(this.v.x + 1) / 2 * w}px,${(1 - this.v.y) / 2 * h}px,0) translate(-50%,-50%)`; b.style.visibility = Math.abs(this.v.x) < 1.15 ? '' : 'hidden'; }); }
}
