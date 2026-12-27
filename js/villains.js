// The King's crew in the game: our own Boxer and Shepherd, painted all black or all white, on skates. Each pose is worked out once and kept as a finished shape, so a whole Conga Line costs a phone very little.
import * as T from '../lib/three.min.js';
import { DOGS } from './config.js';
import { Geo } from './park.js';
import { toon, inkHull } from './art.js';
import { DogView, POSES } from './dog.js';
import { DECK } from './gear.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0), AHEAD = V(1, 0, 0), PURPLE = '#6d2be0', LIME = '#8dff3a', INK = '#1f1830', up = v => Math.max(0, v);
// a: how far through one push, 0 to 1. Long pushes from side to side, the paws glide
const glide = (a, more = {}) => { const s = Math.sin(a * TAU), r = up(s), l = up(-s); return { rx: s * 9, ry: s * 7, frz: .06 * r, brz: .1 * r, flz: -.06 * l, blz: -.1 * l, frx: -.04 * r, brx: -.09 * r, flx: -.04 * l, blx: -.09 * l, neck: 10, head: -2, look: -s * 8, wag: .5, ...more }; };
const POSE = {
  skate: a => glide(a), proud: a => glide(a, { chest: 5, neck: 26, head: -8 }), grump: a => glide(a, { by: -.02, neck: -4, head: 2 }),
  panic: a => ({ rx: Math.sin(a * TAU) * 15, ry: Math.cos(a * TAU) * 14, rz: 8, by: .02, flx: Math.sin(a * TAU) * .1, frx: -Math.sin(a * TAU) * .1, blx: -Math.sin(a * TAU) * .1, brx: Math.sin(a * TAU) * .1, fly: .03, fry: .03, neck: 20, head: 14, look: Math.sin(a * TAU) * 40, tongue: 1, wag: 3 }),
  point: () => ({ rz: 14, chest: 6, neck: 16, head: -8, frx: .2, fry: .24, frz: .02, wag: .4 }),
  wait: a => ({ by: Math.sin(a * TAU) * .006, neck: 14 + Math.sin(a * TAU) * 4, head: -4, look: Math.sin(a * TAU) * 26, wag: 1 }),
  cheer: a => { const s = up(Math.sin(a * TAU)); return { by: .03 + s * .06, rz: 6 + s * 12, chest: 8, neck: 22, head: 10, frx: .06 + s * .05, fry: .05 + s * .13, flx: .06 + s * .05, fly: .05 + s * .13, look: Math.sin(a * TAU) * 10, tongue: 1, wag: 3 }; },
  sad: () => ({ by: -.03, neck: -26, head: -14, wag: 0 }),
  split: () => ({ by: -.12, flx: .16, frx: .16, flz: -.12, frz: .12, blx: -.16, brx: -.16, blz: -.12, brz: .12, neck: 18, head: 16, tongue: 1, wag: .2 }) };
export const CAST = { // dog, coat, clothes, skates, poses and how many pictures each one has
  pup: { dog: 'boxer', coat: 'white', gear: { band: 'purple' }, size: .62, poses: { go: ['skate', 6] } },
  pup2: { dog: 'shepherd', coat: 'black', gear: { band: 'green' }, size: .72, poses: { go: ['skate', 6] } },
  guard: { dog: 'boxer', coat: 'black', gear: { hat: 'cap', hatc: 'purple', band: 'green' }, size: .95, sign: true, poses: { go: ['skate', 6] } },
  duke: { dog: 'boxer', coat: 'white', gear: { hat: 'helmet', hatc: 'purple', band: 'purple' }, size: 1.12, quad: true, poses: { go: ['grump', 8], point: ['point', 1] } },
  king: { dog: 'shepherd', coat: 'black', gear: { hat: 'crown', band: 'none' }, size: 1.18, royal: true, poses: { go: ['proud', 8], panic: ['panic', 6], point: ['point', 1], split: ['split', 1] } } };
// the other dogs of a competition, waiting on the deck on their own boards
const DECKPOSES = { wait: ['wait', 8], cheer: ['cheer', 6], sad: ['sad', 1] };
export const rivalKey = k => { const id = 'deck_' + k; CAST[id] ||= { ...(k === 'king' || k === 'duke' ? { ...CAST[k], sign: false } : k === 'athena' ? { dog: 'husky', coat: 'own', gear: { hat: 'halo', band: 'yellow' }, size: 1.08, board: true } : { dog: k, coat: 'own', gear: {}, size: 1, board: true }), poses: DECKPOSES, deck: true }; return id; };

const mat = (o = {}) => toon(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { rim: .2, soft: .08, ...o });
function paint(K, coat, k) { if (coat === 'own') return new T.BufferAttribute(Float32Array.from({ length: K.count * 3 }, (_, i) => Math.min(1, K.getComponent(i / 3 | 0, i % 3) * [k.r, k.g, k.b][i % 3])), 3); // keep the nose, eyes and tongue; everything else becomes one colour, with the old light and dark still in it
  const n = K.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = K.getX(i), g = K.getY(i), b = K.getZ(i), l = r * .3 + g * .6 + b * .1, red = r > .3 && b > g * .75 && g < r * .5, q = Math.min(1, Math.sqrt(l) * 1.1); if (red) C.set([r, g, b], i * 3); else if (coat === 'black') C.set([.018 + q * .05, .017 + q * .046, .026 + q * .075], i * 3); else l < .012 ? C.set([r, g, b], i * 3) : C.set([.56 + q * .34, .55 + q * .34, .56 + q * .36], i * 3); }
  return new T.BufferAttribute(C, 3); }
function boot(G, p, quad) { const at = (x, y, z, rx = 0) => new T.Matrix4().makeRotationX(rx).setPosition(p.x + x, p.y + y, p.z + z), ball = (c, x, y, z, a, b, d) => G.add(new T.SphereGeometry(1, 12, 9), at(x, y, z).scale(V(a, b, d)), c); const c = quad ? '#8a4a2a' : PURPLE;
  ball(c, .012, .02, 0, .062, .04, .042); G.add(new T.CylinderGeometry(.036, .04, .06, 12), at(-.012, .05, 0), c); G.add(new T.CylinderGeometry(.041, .041, .014, 12), at(-.012, .078, 0), quad ? '#ffe0a0' : LIME); G.add(new T.BoxGeometry(.13, .02, quad ? .06 : .018), at(.008, -.03, 0), quad ? '#c9ced8' : INK);
  if (quad) for (const x of [-.04, .055]) for (const z of [-.036, .036]) G.add(new T.CylinderGeometry(.031, .031, .026, 12), at(x, -.065, z, Math.PI / 2), '#ff5a3c'); else for (let i = 0; i < 4; i++) G.add(new T.CylinderGeometry(.024, .024, .02, 12), at(-.05 + i * .038, -.072, 0, Math.PI / 2), LIME); }
function bake(key, gltf) { const o = CAST[key], v = new DogView(o.dog, gltf); v.dress({ deck: 'own', art: 'plain', grip: 'black', wheels: 'own', hat: 'none', hatc: 'own', band: 'own', pat: 'plain', ...o.gear }); const k = o.size * DOGS[o.dog].scale; v.root.scale.setScalar(k); let skin; v.body.traverse(q => { if (q.isSkinnedMesh && q.material !== v.hulls[0].material) skin ||= q; });
  const P = skin.geometry.attributes.position, N = skin.geometry.attributes.normal, K = skin.geometry.attributes.color, n = P.count, color = paint(K, o.coat, skin.material.color), index = skin.geometry.index.clone(), set = v.cloth.list; if (o.gear.band && o.gear.band !== 'none') for (const i of set) color.setXYZ(i, K.getX(i), K.getY(i), K.getZ(i));
  const out = {}, a = V(), b = V(), m = new T.Matrix4(), old = POSES.crew; for (const [name, [pose, count]] of Object.entries(o.poses)) { out[name] = []; for (let f = 0; f < count; f++) { const g = POSE[pose](f / count); POSES.crew = () => g; for (let i = 0; i < 24; i++) v.update(.05, { mode: 'ground', speed: 7, pose: 'crew', turnT: 9, vel: { y: 0 } }, V(), AHEAD, UP); v.root.updateMatrixWorld(true); v.root.traverse(q => { if (q.isSkinnedMesh) q.skeleton.update(); });
      const p = new Float32Array(n * 3), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(N, i).multiplyScalar(.01).add(a); skin.applyBoneTransform(i, a); skin.applyBoneTransform(i, b); a.applyMatrix4(skin.matrixWorld); b.applyMatrix4(skin.matrixWorld).sub(a).normalize(); a.toArray(p, i * 3); b.toArray(q, i * 3); }
      const dog = new T.BufferGeometry(); dog.setAttribute('position', new T.BufferAttribute(p, 3)); dog.setAttribute('normal', new T.BufferAttribute(q, 3)); dog.setAttribute('color', color); dog.setIndex(index); const G = new Geo(), W = b_ => b_.P.clone().applyQuaternion(v.body.quaternion).add(v.body.position), B = v.b;
      const wearing = q => { q.updateMatrixWorld(true); m.copy(v.root.matrixWorld).invert().multiply(q.matrixWorld); const h = q.geometry, s = G.k.length, hp = h.attributes.position, hn = h.attributes.normal, hc = h.attributes.color; for (let i = 0; i < hp.count; i++) { a.fromBufferAttribute(hp, i).applyMatrix4(m); b.fromBufferAttribute(hn, i).transformDirection(m); G.v(a.toArray(), b.toArray(), { r: hc.getX(i), g: hc.getY(i), b: hc.getZ(i) }, [9, 9, 9, 9], 3, 0, 0); } for (let i = 0; i < h.index.count; i++) G.i.push(s + h.index.getX(i)); };
      if (o.board) wearing(v.deck.m); else for (const L of v.legs) { const w = W(L.K); w.y += DECK - .012 - (L.K.p.y + DECK) + .012; boot(G, w, o.quad); }
      if (o.gear.hat) wearing(v.hat.m);
      const H = W(B.head), Hq = v.body.quaternion.clone().multiply(B.head.Q), from = (x, y, z) => V(x, y, z).applyQuaternion(Hq).add(H);
      if (o.sign) { const w = from(.17, -.05, 0); G.tube([[w.x, w.y - .16, .02], [w.x, w.y + .24, .02]], .011, '#fff6e6'); const disc = (r, x, c) => G.add(new T.CylinderGeometry(r, r, .012, 8), new T.Matrix4().makeRotationX(Math.PI / 2).multiply(new T.Matrix4().makeRotationY(Math.PI / 8)).setPosition(w.x, w.y + .3, .02 + x), c); disc(.15, 0, '#fff6e6'); disc(.13, .008, '#ff2f4e'); disc(.13, -.008, '#ff2f4e'); for (const z of [.032, .008]) G.add(new T.BoxGeometry(.17, .045, .012), new T.Matrix4().setPosition(w.x, w.y + .3, z), '#fff6e6'); }
      if (o.royal) { const n0 = W(B.neck_01), n1 = W(B.neck_02), axis = n1.clone().sub(n0).normalize(), c = n0.clone().lerp(n1, .55), q0 = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis), turn = new T.Matrix4().compose(c, q0, V(1, 1, 1)); G.add(new T.TorusGeometry(.078, .014, 8, 24), turn, PURPLE); for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; G.add(new T.ConeGeometry(.013, .04, 7), turn.clone().multiply(new T.Matrix4().makeRotationZ(t - Math.PI / 2).setPosition(Math.cos(t) * .104, Math.sin(t) * .104, 0)), LIME); }
        const s = n0, e = W(B.pelvis), wave = f / count * TAU; for (const [grow, col, lift] of [[1, PURPLE, 0], [1.09, LIME, -.007]]) G.grid(10, 8, (u, w) => { const z = (w - .5) * 2, x = s.x + (e.x - .1 - s.x) * u * (.96 + .04 * grow), y = s.y + .062 + (e.y + .1 - s.y - .062) * Math.min(1, u * 1.2) + Math.sin(wave + u * 5) * .018 * u + (u > .7 ? (u - .7) * .12 : 0), wide = (.075 + .055 * u) * grow; return { p: [x, y - z * z * (.06 + .035 * u) + lift, z * wide], n: V(0, 1, z * .8).normalize().toArray(), u: 0, v: 0 }; }, col, 3); }
      const kit = G.build(); kit.scale?.(k, k, k); out[name].push([dog, kit]); } } POSES.crew = old; return out; }

const made = {}, done = {}, mats = {}; let ink = null, ink2 = null;
const loadCast = async (key, open) => made[key] ??= open(CAST[key].dog).then(g => done[key] = bake(key, g)).catch(e => { delete made[key]; throw e; });
export const loadCrew = open => Promise.all(Object.keys(CAST).filter(k => !CAST[k].deck).map(k => loadCast(k, open)));
export class Villain { // one of them on screen. show(pose, 0 to 1) picks the picture
  constructor(key) { this.key = key; this.root = new T.Group(); this.root.visible = false; this.ready = false; if (done[key]) this.wear(done[key]); }
  async load(open) { if (!done[this.key]) await loadCast(this.key, open); return this.wear(done[this.key]); }
  wear(set) { if (this.ready) return this; this.set = set; ink ||= inkHull(.009); ink2 ||= inkHull(.007); const m = mats[this.key] ||= mat(CAST[this.key].royal ? { rim: .55 } : CAST[this.key].coat === 'black' ? { rim: .42 } : {}); this.parts = [m, m].map((q, i) => { const o = new T.Mesh(this.first[i], q), h = new T.Mesh(this.first[i], i ? ink2 : ink); o.add(h); o.castShadow = false; o.frustumCulled = h.frustumCulled = false; this.root.add(o); return [o, h]; }); this.ready = true; return this; }
  get first() { return Object.values(this.set)[0][0]; }
  show(pose, a) { const L = this.set[pose] || this.set.go, f = L[Math.floor(((a % 1) + 1) % 1 * L.length)]; if (f === this.now) return; this.now = f; this.parts.forEach(([o, h], i) => { o.geometry = h.geometry = f[i]; }); }
  outline(on) { this.parts?.forEach(p => { p[1].visible = on; }); } }
