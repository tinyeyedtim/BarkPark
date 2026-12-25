// The dog on the board. Legs are placed with simple IK so the paws always stay planted, whatever the body does.
import * as T from '../lib/three.min.js';
import { CFG, DOGS } from './config.js';
import { Geo, C } from './park.js';
import { toon, inkHull } from './art.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, clamp = T.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), DECK = .098;
const ax = V(1, 0, 0), ay = V(0, 1, 0), az = V(0, 0, 1), t1 = V(), t2 = V(), t3 = V(), m4 = new T.Matrix4(), qi = new T.Quaternion(), eu = new T.Group().rotation.clone(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
// Trick poses. Body: bx, by move it, rx, ry, rz turn it (roll, turn, nose up). hip, chest, neck, head: bend (+ lifts). look: head turn. ears.
// Paws: f / b for front / back and l / r for left / right, then x, y, z. pf, pb: 1 = paws stay on the board, 0 = they move with the body. Board: ox, oy, oz move it, orx, ory, orz turn it.
const POSES = {
  playbow: t => ({ rz: -20, by: .02, flx: .1, frx: .1, fly: .02, fry: .02, hip: 10, neck: 22, head: 14, orz: -14, wag: 1.5 }),
  hydrant: t => ({ rx: -10, brz: .2, bry: .17, brx: -.04, look: -34, head: 8, orx: 16 }),
  scratch: t => ({ rx: 13, blx: .27, bly: .17 + Math.sin(t * 34) * .03, blz: .07, neck: 6, look: 36, head: 8, orx: -14 }),
  chase: t => ({ by: .1, flx: Math.sin(t * 22) * .13, frx: Math.sin(t * 22 + 2.4) * .13, blx: Math.sin(t * 22 + 1.2) * .13, brx: Math.sin(t * 22 + 3.6) * .13, fly: .06 + Math.cos(t * 22) * .05, fry: .06 + Math.cos(t * 22 + 2.4) * .05, bly: .05 + Math.cos(t * 22 + 1.2) * .05, bry: .05 + Math.cos(t * 22 + 3.6) * .05, pf: 0, pb: 0, neck: 10, look: Math.sin(t * 5) * 30, ory: 12 }),
  sniffer: t => ({ by: -.015, neck: -30, head: -16 + Math.sin(t * 20) * 5, chest: -6 }),
  sitpretty: t => ({ rz: 30, bx: -.03, by: .02, pf: 0, flx: -.02, frx: -.02, fly: .08, fry: .08, neck: 6, head: -22 }),
  wagger: t => ({ hip: 8, look: 26, wag: 2.4, ry: Math.sin(t * 13) * 7 }),
  dogleg: t => ({ rx: 8, brz: .15, bry: .12, brx: -.12, neck: -12 }),
  lazy: t => ({ by: -.085, rx: 10, neck: -14, head: 4, wag: .5 }),
  pogo: t => { const h = Math.abs(Math.sin(t * 9)); return { rz: 34, bx: -.05, by: .03 + h * .1, pf: 0, pb: 0, flx: -.02, frx: -.02, fly: .08, fry: .08, orz: 62, oy: .09 + h * .1, ox: -.06, head: -20 }; },
  wrap: t => ({ by: .05, ry: t * 450, pf: 0, pb: 0, brz: .1, bry: .08, look: 20 }),
  pawstand: t => ({ rz: -62, bx: .06, by: .13, pb: 0, blx: -.08, brx: -.08, bly: .06, bry: .06, neck: 50, head: 24, wag: 1.6 }),
  playdead: t => ({ rx: 178, by: -.1, pf: 0, pb: 0, flx: .02, frx: .02, fly: .05, fry: .05, bly: .04, bry: .04, neck: -26, head: -22, look: 18, wag: .25, tongue: 1 }),
  stay: t => ({ rz: 34, bx: -.05, by: -.02, neck: 4, head: -26, flx: -.05, frx: -.05, wag: .2 }),
  ghost: t => ({ by: .13 + Math.sin(t * 5) * .03, pf: 0, pb: 0, flx: .1, frx: .1, fly: .07, fry: .07, blx: -.1, brx: -.1, bly: .06, bry: .06, rx: Math.sin(t * 4) * 9, orx: 180, oy: .1, neck: 10 }),
  sitter: t => ({ by: .085, orx: 90, oy: .06, flz: .03, frz: -.03, blz: .03, brz: -.03, fly: .085, fry: .085, bly: .085, bry: .085, rx: Math.sin(t * 7) * 6, look: Math.sin(t * 2) * 22 }),
  swap: t => { const h = Math.sin(t * 10); return { rx: h * 9, flz: h > 0 ? -.05 : 0, fly: Math.max(0, h) * .13, fry: Math.max(0, -h) * .13, bly: Math.max(0, -h) * .11, bry: Math.max(0, h) * .11, by: .03, look: h * 18 }; },
  highfive: t => ({ rz: 14, rx: -8, fry: .27 + Math.sin(t * 9) * .02, frx: .15, frz: .05, look: 20, neck: 10, wag: 1.8 }),
  topdog: t => ({ by: .025, neck: 26, head: -4, chest: 4, look: Math.sin(t * 1.6) * 16, wag: 1.6 }),
  pawsup: t => ({ rz: 56, bx: -.09, by: .11, pf: 0, flx: .06, frx: .06, fly: .13 + Math.sin(t * 9) * .02, fry: .13 - Math.sin(t * 9) * .02, head: -34, wag: 1.8 }),
  lookout: t => ({ rz: -14, by: 0, neck: 10, head: 4, look: Math.sin(t * 3) * 48, wag: .4 }),
  wall: t => ({ by: -.02, neck: 8, flx: Math.sin(t * 20) * .04, frx: -Math.sin(t * 20) * .04, wag: 1.4 }),
  plant: t => ({ rz: 26, by: .05, bly: -.03, bry: -.03, blx: -.08, brx: -.08, pb: 0, oy: .06, orz: 26 }),
  zoomies: t => ({ by: .16, ry: t * 900, flx: Math.sin(t * 34) * .13, frx: Math.sin(t * 34 + 3.1) * .13, blx: Math.sin(t * 34 + 3.1) * .13, brx: Math.sin(t * 34) * .13, fly: .05, fry: .05, bly: .05, bry: .05, pf: 0, pb: 0, wag: 3 }),
  show: t => ({ rz: 62, bx: -.1, by: .13, pf: 0, flx: .02, frx: .02, fly: .15, fry: .15, flz: -.04, frz: .04, head: -30, ry: t * 200, wag: 2.5 }),
  goodboy: t => ({ rx: 180, by: -.1, pf: 0, pb: 0, fly: .05 + Math.sin(t * 16) * .03, fry: .05 - Math.sin(t * 16) * .03, blx: Math.sin(t * 16) * .05, brx: -Math.sin(t * 16) * .05, bly: .04, bry: .04, neck: -28, head: -22, look: Math.sin(t * 6) * 22, wag: 3 })
};
const PKEYS = ['bx', 'by', 'rx', 'ry', 'rz', 'hip', 'chest', 'neck', 'head', 'look', 'tongue', 'ox', 'oy', 'oz', 'orx', 'ory', 'orz', ...['fl', 'fr', 'bl', 'br'].flatMap(l => ['x', 'y', 'z'].map(a => l + a))], SPIN = { ry: 1, orx: 1 };
const LEGS = [['upperarm_l', 'lowerarm_l', 'hand_l', 1, 1], ['upperarm_r', 'lowerarm_r', 'hand_r', 1, -1], ['thigh_l', 'calf_l', 'foot_l', 0, 1], ['thigh_r', 'calf_r', 'foot_r', 0, -1]];

function boardGeo(c1, c2) { const G = new Geo(), L = .46, W = .112, y = x => DECK - .012 + (Math.abs(x) > .3 ? .058 * ((Math.abs(x) - .3) / .16) ** 1.5 : 0), w = x => W * (Math.abs(x) > .34 ? Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - .34) / .121) ** 2)) : 1);
  const top = (dy, n) => (a, b) => { const x = -L + a * 2 * L, z = (b * 2 - 1) * w(x); return { p: [x, y(x) + dy, z], n: [0, n, 0], u: x, v: z }; }; G.grid(28, 1, top(.012, 1), '#2b2733', 3); for (const x of [-.02, .06]) G.rect([x, DECK + .001, -.1], [.03, 0, 0], [0, 0, .2], [0, 1, 0], c1, 3);
  G.grid(28, 1, top(0, -1), c1, 3); for (const [x, s] of [[-.2, .07], [0, .1], [.2, .07]]) G.grid(1, 1, (a, b) => ({ p: [x + (a - .5) * s, DECK - .014, (b * 2 - 1) * .09], n: [0, -1, 0], u: 0, v: 0 }), c2, 3);
  for (const s of [-1, 1]) G.grid(28, 1, (a, b) => { const x = -L + a * 2 * L; return { p: [x, y(x) + b * .012, s * w(x)], n: [0, 0, s], u: 0, v: 0 }; }, C.wood, 3);
  for (const x of [-.235, .235]) { G.add(new T.BoxGeometry(.05, .035, .06), m4.clone().makeTranslation(x, .062, 0), C.steel); G.add(new T.CylinderGeometry(.011, .011, .2, 6), new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, .042, 0), C.steel); for (const z of [-.092, .092]) G.add(new T.CylinderGeometry(.041, .041, .042, 12), new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, .041, z), c2); }
  return G.build(); }

export class DogView {
  constructor(key, gltf) {
    const d = this.d = DOGS[key]; this.root = new T.Group(); this.body = new T.Group(); this.board = new T.Group(); this.tilt = new T.Group(); this.around = new T.Group(); this.root.add(this.tilt); this.tilt.add(this.around); this.around.add(this.body, this.board); this.P = Object.fromEntries(PKEYS.map(k => [k, 0])); this.P.pf = this.P.pb = this.P.wag = 1; this.poseT = 0; this.poseId = ''; this.away = 0; this.root.scale.setScalar(d.scale); this.hulls = [];
    const model = gltf.scene; this.body.add(model); model.updateMatrixWorld(true); let sk; model.traverse(o => { if (o.isSkinnedMesh) sk = o; }); const inv = new T.Matrix4().copy(model.matrixWorld).invert();
    sk.material = toon(new T.MeshLambertMaterial({ vertexColors: true }), { rim: key === 'judge' ? .16 : .2, soft: .1 }); if (key === 'jax') sk.material.color.setRGB(1.34, 1.1, .92); sk.frustumCulled = false; const g = sk.geometry; const hull = new T.SkinnedMesh(g, inkHull(.0055)); hull.bind(sk.skeleton, sk.bindMatrix); hull.frustumCulled = false; sk.parent.add(hull); hull.position.copy(sk.position); hull.quaternion.copy(sk.quaternion); hull.scale.copy(sk.scale); this.hulls.push(hull);
    this.b = {}; for (const b of sk.skeleton.bones) { const m = new T.Matrix4().multiplyMatrices(inv, b.matrixWorld), r = { bone: b, p: V(), q: new T.Quaternion(), P: V(), Q: new T.Quaternion(), lp: b.position.clone(), kids: [] }; m.decompose(r.p, r.q, t1); this.b[b.name] = r; }
    for (const n in this.b) { const r = this.b[n], p = this.b[r.bone.parent?.name]; r.par = p || null; } this.order = sk.skeleton.bones.map(b => this.b[b.name]).filter(r => r.par); this.top = Object.values(this.b).filter(r => !r.par); this.topInv = this.top.map(r => { const m = new T.Matrix4().multiplyMatrices(inv, r.bone.parent.matrixWorld), q = new T.Quaternion(); m.decompose(t1, q, t2); return { inv: m.invert(), q: q.invert() }; });
    this.legs = LEGS.map(([a, b, c, front, side]) => { const A = this.b[a], B = this.b[b], K = this.b[c]; return { A, B, K, front, side, l1: A.p.distanceTo(B.p), l2: B.p.distanceTo(K.p), d1: B.p.clone().sub(A.p).normalize(), d2: K.p.clone().sub(B.p).normalize(), off: V() }; });
    const bg = boardGeo(d.color, d.color2); this.board.add(new T.Mesh(bg, toon(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { rim: .12, soft: .05 }))); const bh = new T.Mesh(bg, inkHull(.005)); bh.material.side = T.BackSide; this.board.add(bh); this.hulls.push(bh);
    this.s = { crouch: 0, tuck: 0, lean: 0, pitch: 0, yaw: 0, look: 0, push: 0, slide: 0, grab: 0, stand: 1 }; this.time = Math.random() * 9; this.pushT = 0; this.q = new T.Quaternion(); this.first = true; this.extra = {}; }
  outline(on) { this.hulls.forEach(h => { h.visible = on; }); }

  // pose from the skater state; pos / f / up are already smoothed between physics steps
  update(dt, k, pos, f, up) {
    this.time += dt; const s = this.s, bail = k.mode === 'bail', air = k.mode === 'air', fl = k.flip, ft = fl ? clamp(fl.t / fl.T, 0, 1) : 0, hump = Math.sin(ft * Math.PI), sp = k.speed || 0;
    t1.copy(f); t2.copy(up); t3.crossVectors(t1, t2).normalize(); t1.crossVectors(t2, t3).normalize(); m4.makeBasis(t1, t2, t3); q1.setFromRotationMatrix(m4); if (this.first) this.q.copy(q1); this.first = false; this.q.slerp(q1, 1 - Math.exp(-(air ? 30 : 17) * dt)); this.root.position.copy(pos); this.root.quaternion.copy(this.q);
    const charge = k.charge > 0 ? clamp(k.charge / CFG.pop.chargeTime, 0, 1) : 0, G = k.g, gd = G ? G.def : null, slideT = gd?.yaw ? gd.yaw * (gd.yaw === 74 ? G.side : 1) : 0; this.trickPose(dt, k.pose || '', air);
    s.crouch = damp(s.crouch, bail ? .2 : charge * .8 + (k.squash || 0) * .9 + (k.mode === 'grind' ? .45 : 0) + (sp > 12 ? .16 : .06) + (k.wobble || 0) * .15, 20, dt); s.tuck = damp(s.tuck, air ? .5 + .35 * hump + (k.grab ? .35 : 0) : 0, air ? 13 : 24, dt); s.lean = damp(s.lean, k.mode === 'ground' ? (k.steer || 0) * CFG.turn.lean * clamp(sp / 7, .2, 1) : 0, 11, dt); s.tipX = damp(s.tipX || 0, G ? k.bal * 40 + (gd.roll || 0) : 0, 45, dt); s.tipY = damp(s.tipY || 0, k.manual ? k.bal * -14 : k.mode === 'lip' ? k.bal * -24 : 0, 45, dt);
    s.pitch = damp(s.pitch, k.manual ? k.manual.def.tip : G ? gd.tip || 0 : k.mode === 'lip' ? (k.pose === 'lookout' ? 12 : 0) : air && k.airT < .16 && k.popped ? (k.nollie ? -20 : 20) : charge * -2, 14, dt); s.slide = damp(s.slide, slideT, 14, dt); s.look = damp(s.look, (k.steer || 0) * 24 - s.slide * .5, 9, dt); s.grab = damp(s.grab, k.grab ? 1 : 0, 16, dt);
    const T1 = this.tilt; const pitch = s.pitch + s.tipY; T1.rotation.set((s.lean + s.tipX) * D, -s.slide * D, pitch * D, 'YXZ'); T1.position.set(0, 0, 0); if (Math.abs(pitch) > .5 && !air) { const px = pitch > 0 ? -.235 : .235; T1.position.set(px - px * Math.cos(pitch * D), -px * Math.sin(pitch * D), 0); } s.at = damp(s.at || 0, gd?.at || 0, 14, dt); if (Math.abs(s.at) > .01) { t1.set(-s.at, 0, 0).applyEuler(T1.rotation); T1.position.add(t1); }
    this.away = damp(this.away, k.sw ? 180 : 0, 13, dt); const tn = k.turnT < .4 ? (1 - k.turnT / .4) ** 2 * 180 : 0; this.around.rotation.y = (this.away + tn) * D;   // switch stance rides backward; a revert whips round
    // board: flips, grabs, and flying off in a bail
    const B = this.board, e = ft * ft * (3 - 2 * ft); B.visible = true; B.position.set(0, s.tuck * .02 - hump * .05 + s.grab * .1, 0); B.rotation.set(0, 0, 0); B.scale.setScalar(1); const Pq = this.P; const boardUp = this.boardUp = B.position.y; if (fl) { B.position.y -= DECK * .4 * hump; const a = (fl.roll || 0) * e * Math.PI * 2; B.rotation.set(a, (fl.yaw || 0) * e * Math.PI * 2, (fl.pitch || 0) * e * Math.PI * 2, 'YXZ'); B.position.y += DECK * .6 * (1 - Math.cos(a)) * .5; if (fl.pitch) { const w = fl.pitch * e * Math.PI * 2; B.position.y += .1 * Math.sin(e * Math.PI) - DECK * .5 * (1 - Math.cos(w)); } }
    if (s.grab > .02 && k.grab) { const g = k.grab.pose; if (g.length < 6 && !POSES[g]) B.rotation.set((g === 'left' ? -.5 : g === 'right' ? .5 : 0) * s.grab, 0, (g === 'down' ? .38 : g === 'up' ? -.38 : .12) * s.grab); }
    if (!bail) { B.position.x += Pq.ox; B.position.y += Pq.oy; B.position.z += Pq.oz; B.rotation.x += Pq.orx * D; B.rotation.y += Pq.ory * D; B.rotation.z += Pq.orz * D; }
    const Bd = this.body; Bd.position.set(0, DECK, 0); Bd.rotation.set(0, 0, 0); if (!bail && (Pq.rx || Pq.ry || Pq.rz || Pq.bx || Pq.by)) { eu.set(Pq.rx * D, Pq.ry * D, Pq.rz * D, 'YXZ'); Bd.quaternion.setFromEuler(eu); t1.set(0, .27, 0).applyQuaternion(Bd.quaternion); Bd.position.set(-t1.x + Pq.bx, .27 - t1.y + DECK + Pq.by, -t1.z); } this.keep = bail ? 0 : 1; let roll = 0, limp = 0; if (bail) { const t = k.bailT / CFG.bail.time, r = clamp(t / .6, 0, 1), z = 1 - (1 - r) ** 2; roll = -z * Math.PI * 4; limp = 1 - clamp((t - .55) / .12, 0, 1); const y = DECK * (1 - r) + Math.abs(Math.sin(r * Math.PI * 2)) * .22 * (1 - r * .6); q1.setFromAxisAngle(az, roll); t1.set(0, .27, 0); t2.copy(t1).applyQuaternion(q1); Bd.quaternion.copy(q1); Bd.position.set(-t2.x, t1.y - t2.y + y - limp * .08, 0);
        const sh = t > .6 ? Math.sin((t - .6) * 62) * (1 - (t - .6) / .4) : 0; if (t > .6) { Bd.rotation.set(sh * .3, sh * .1, 0); Bd.position.y = DECK * clamp((t - .85) / .12, 0, 1); }
        if (t < .8) { B.position.set(t * 1.3, .25 * Math.sin(Math.min(1, t * 1.5) * Math.PI), .32 * Math.min(1, t * 4)); B.rotation.set(t * 17, t * 9, 0); if (t > .68) B.scale.setScalar(Math.max(.01, 1 - (t - .68) / .12)); } else B.scale.setScalar(clamp((t - .8) / .14, .01, 1)); }
    // now and then a back paw kicks the ground
    if (k.pushing && k.mode === 'ground' && !charge) this.pushT += dt * 1.55; else this.pushT = this.pushT % 1 > .02 && this.pushT % 1 < .9 ? this.pushT + dt * 2.6 : 0; const ph = this.pushT % 1, pw = k.pushing || ph > 0 ? Math.sin(clamp(ph / .85, 0, 1) * Math.PI) : 0; s.push = damp(s.push, pw, 25, dt);
    this.pose({ limp, ph, wag: ((k.combo ? 1 : .55) + (bail ? .3 : 0)) * Pq.wag, sp, vy: k.vel ? k.vel.y : 0, boardUp }); }

  trickPose(dt, id, air) { const P = this.P; if (id !== this.poseId) { this.poseId = id; this.poseT = 0; for (const k in SPIN) P[k] = ((P[k] + 180) % 360 + 360) % 360 - 180; } this.poseT += dt; const F = POSES[id], g = F ? F(this.poseT) : null; for (const k of PKEYS) { const to = g?.[k] || 0; P[k] = k === 'ry' && Math.abs(to) > 60 ? to : damp(P[k], to, 17, dt); if (!g && Math.abs(P[k]) < .0005) P[k] = 0; } for (const k of ['pf', 'pb', 'wag']) P[k] = damp(P[k], g?.[k] ?? 1, 17, dt); }
  pose({ limp, ph, wag, sp, vy, boardUp }) {
    const P = this.P, bodyQ = this.body.quaternion, bodyP = this.body.position, turned = this.keep && (P.rx || P.ry || P.rz || P.bx || P.by); if (turned) qi.copy(bodyQ).invert();
    const s = this.s, t = this.time, b = this.b, rot = {}, R = (n, x, y, z) => { rot[n] = [x, y, z]; }, breathe = Math.sin(t * 3.2) * .004, drop = s.crouch * .105 + limp * .02; const lift = s.tuck * .06;
    // body bones: x = roll, y = yaw, z = pitch (+ lifts the nose)
    R('pelvis', 0, 0, P.hip - s.crouch * 3 + s.tuck * 9 + limp * 10); R('spine_01', 0, s.look * .1, -s.tuck * 7 - limp * 9); R('spine_02', 0, s.look * .15, -s.tuck * 5 - s.grab * 7); R('spine_03', 0, s.look * .15, P.chest - s.tuck * 2 - s.grab * 7);
    R('neck_01', 0, s.look * .3 + P.look * .3, P.neck * .6 - s.crouch * 20 - s.grab * 16 + Math.sin(t * 2.1) * 1.5); R('neck_02', 0, s.look * .3 + P.look * .3, P.neck * .4 - s.crouch * 9 - s.grab * 14); R('head', Math.sin(t * 1.3) * 3, s.look * .4 + P.look * .4, P.head + s.crouch * 26 + s.grab * 9 - s.pitch * .5); R('jaw', 0, 0, -(5 + clamp(sp, 0, 14) * .9 + limp * 12 + P.tongue * 14 + Math.sin(t * 13) * 2));
    const flap = clamp(sp * 1.5 - vy * 3.4, -22, 42) + Math.sin(t * 17) * clamp(sp, 0, 12) * .45; for (const q of ['l', 'r']) { const m = q === 'l' ? 1 : -1; R('ear_01_' + q, m * flap * .35, 0, 0); R('ear_02_' + q, m * flap * .6, 0, flap * .3); }
    const w = Math.sin(t * 13) * 17 * wag; for (let i = 1; i <= 5; i++) R('tail_0' + i, 0, w * (.35 + i * .13), (i === 1 ? -clamp(vy, -9, 9) * 1.5 : 0));
    // walk down the skeleton in model space
    this.top.forEach((r, i) => { r.P.copy(r.p); r.Q.identity(); });
    for (const r of this.order) { const p = r.par; r.P.copy(r.p).sub(p.p).applyQuaternion(p.Q).add(p.P); if (r === b.pelvis) r.P.y += lift + breathe - drop; r.Q.copy(p.Q); const e = rot[r.bone.name]; if (e) { if (e[2]) r.Q.multiply(q2.setFromAxisAngle(az, e[2] * D)); if (e[1]) r.Q.multiply(q2.setFromAxisAngle(ay, -e[1] * D)); if (e[0]) r.Q.multiply(q2.setFromAxisAngle(ax, e[0] * D)); } }
    // legs: put each paw where it should be
    for (const L of this.legs) { const o = t1.set(L.front ? .055 : -.035, 0, 0), wave = Math.sin(t * 24 + (L.front ? 0 : 2) + L.side); o.y += boardUp + s.tuck * .015; if (s.tuck > .01) o.x += (L.front ? -.02 : .03) * s.tuck; if (s.hump) o.y += s.hump; o.y += this.flipLift * (L.front ? 1 : .85); if (limp) { o.x += (L.front ? .07 : -.06) * limp + wave * .05 * limp; o.y += (.09 + wave * .04) * limp; o.z += -L.side * .03 * limp; }
      if (!L.front && L.side < 0 && s.push > .01) { o.z += .085 * s.push; o.y -= DECK * s.push * .95; o.x += (.09 - ph * .24) * s.push; } if (L.front && L.side > 0 && s.grab > .01) { o.z -= .05 * s.grab; o.y -= .02 * s.grab; }
      const n = (L.front ? 'f' : 'b') + (L.side > 0 ? 'l' : 'r'), px = P[n + 'x'], py = P[n + 'y'], pz = P[n + 'z']; o.x += px; o.y += py; o.z += pz; t2.copy(L.K.p).add(o); if (turned) { const w = L.front ? P.pf : P.pb; if (w > .01) { t3.copy(t2); t3.y += DECK; t3.sub(bodyP).applyQuaternion(qi); t2.lerp(t3, Math.min(1, w)); } } const A = L.A.P; t3.copy(t2).sub(A); let d = t3.length(); const mx = (L.l1 + L.l2) * .998, mn = Math.abs(L.l1 - L.l2) + .012; if (d > mx) { t3.multiplyScalar(mx / d); d = mx; } else if (d < mn) { t3.multiplyScalar(mn / d); d = mn; } t3.multiplyScalar(1 / d); const a = (L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.l1 * L.l1 - a * a)); const pole = t2.set(L.front ? -1 : 1, 0, -L.side * .12); pole.addScaledVector(t3, -pole.dot(t3)).normalize();
      const B = L.B.P.copy(A).addScaledVector(t3, a).addScaledVector(pole, h), K = L.K.P.copy(A).addScaledVector(t3, d); L.A.Q.setFromUnitVectors(L.d1, t2.copy(B).sub(A).normalize()); L.B.Q.setFromUnitVectors(L.d2, t2.copy(K).sub(B).normalize()); L.K.Q.setFromAxisAngle(az, -(s.tuck * 14 + limp * 30) * D); L.K.kid && 0; }
    for (const r of this.order) { const p = r.par; q1.copy(p.Q).multiply(p.q).invert(); r.bone.quaternion.copy(q1).multiply(q2.copy(r.Q).multiply(r.q)); if (r === b.pelvis) r.bone.position.copy(r.P).sub(p.P).applyQuaternion(q1); if (LEAF.test(r.bone.name)) r.bone.quaternion.copy(q1.copy(p.q).invert()).multiply(r.q); } }
  get flipLift() { return this.s.tuck > .55 ? (this.s.tuck - .55) * .36 : 0; } }
const LEAF = /^(paw|toe)_/;
