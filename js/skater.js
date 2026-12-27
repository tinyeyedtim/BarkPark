// Arcade skating. Runs at a fixed step and knows nothing about drawing or input devices.
import * as T from '../lib/three.min.js';
import { CFG } from './config.js';
import { ground as groundAt, rails, walls, gaps, SPAWN, X, Z, wallTop, pace, AREA, DROP, LANE, nearest } from './park.js';
import { FLIPS, FLIPS2, GRABS, GRABS2, GRINDS, GRINDS2, TWICE, MANUALS, FLAT, LIPS, MOVES, SPECIALS, dir8 } from './tricks.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), D = Math.PI / 180, clamp = T.MathUtils.clamp;
const q = {}, q2 = {}, a = V(), b = V(), c = V(), qt = new T.Quaternion();
let FEET;   // Journey: how high the rider's feet are, so floors overhead do not count
const ground = (x, z, o) => groundAt(x, z, o, FEET);
export class Skater {
  constructor(dog, combo, on) { this.side = false; this.home = null; this.dog = dog; this.combo = combo; this.on = on; this.rand = Math.random; this.pos = V(); this.vel = V(); this.f = V(0, 0, -1); this.up = V(0, 1, 0); this.n = V(0, 1, 0); this.reset(); }
  reset(s = SPAWN) { FEET = undefined; this.gapX = 1e9; this.rode = false; this.road = null; ground(s.x, s.z, q); this.pos.set(s.x, q.h, s.z); this.f.set(s.dx, 0, s.dz).normalize(); this.vel.copy(this.f).multiplyScalar(3); this.up.set(0, 1, 0); this.n.set(0, 1, 0); this.mode = 'ground'; this.t = 0; this.airT = 0; this.charge = -1; this.vert = null; this.spin = 0; this.spun = 0; this.steerT = 0; this.steer = 0;
    this.flip = null; this.queue = null; this.grab = null; this.grindWant = 0; this.grindCool = 0; this.g = null; this.manual = null; this.steady(0); this.manualWant = 0; this.bailT = 0; this.squash = 0; this.stuck = 0; this.pushing = false; this.coyote = 0; this.kind = 0; this.landT = 9; this.wobble = 0;
    this.btn = null; this.grabWant = 0; this.grabbed = this.pressed = this.twin = null; this.grabOff = false; this.special = null; this.specialT = 0; this.lip = this.wall1 = null; this.sw = false; this.combo.bonus = 1; this.rampT = 9; this.revWant = -9; this.turnT = 9; this.hopT = -9; this.nollie = false; this.plantT = 9; this.wallCool = 0; this.wallWant = 0; this.touched = null; this.over = null; this.drive = 0; this.flow = CFG.lane.start; this.pop1 = null; this.popQ = 'none'; this.tricks0 = 0; this.dropPop = -1; this.drop = !!DROP && s.x > DROP.far; if (this.side) this.vel.set(0, 0, 0); }
  get speed() { return this.vel.length(); }
  get grounded() { return this.mode === 'ground'; }
  railNear(range) { let best = null, bd = 1e9; const p = this.pos, G = CFG.grind;
    for (const r of rails) for (const s of r.segs) { a.fromArray(s.a); b.fromArray(s.b); const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz; const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (L2 || 1), 0, 1), x = a.x + dx * t, y = a.y + (b.y - a.y) * t, z = a.z + dz * t, h = Math.hypot(p.x - x, p.z - z), dy = p.y - y;
      if (h > range || dy < -G.below || dy > G.above) continue; const d = h + Math.abs(dy) * .5; if (d < bd) { bd = d; best = { r, s, t: t * s.L, d: h }; } } return best; }

  step(dt, inp) { FEET = this.side ? this.pos.y + (this.mode === 'air' && this.vel.y > 0 ? .05 : .3) : undefined;
    this.t += dt; this.landT += dt; this.squash *= Math.exp(-7 * dt); this.grindCool -= dt; this.grindWant -= dt; this.coyote -= dt; if (this.queue && (this.queue.t -= dt) < 0) this.queue = null;
    this.rampT += dt; this.turnT += dt; this.plantT += dt; this.grabWant -= dt; this.specialT -= dt; this.wallCool -= dt; this.wallWant -= dt;
    if (this.mode === 'bail') { for (const e of inp.events) if (e.type === 'ollie') this.charge = -1; }
    else for (const e of inp.events) {
      const t = e.type; if (t === 'flip' || t === 'grab' || t === 'grind') { if (this.pair(e, inp)) continue; if (this.trySpecial(e)) continue; }
      if (t === 'flip') { if (!this.upgrade(e)) this.queue = { dir: e.dir, twice: this.twice(e), t: CFG.tricks.buffer }; }
      else if (t === 'grab') { if (this.grabAgain(e)) continue; const w = this.mode === 'air' && this.twice(e); if (w && w.front && this.frontFlip(w)) continue; this.grabDir = e.dir || 'none'; this.grabTwice = w && !w.front ? w : null; this.grabWant = .12; }
      else if (t === 'grind') { const tw = this.twice(e), o = this.pressed; this.twin = tw || (o && o.dir === e.dir && this.t - o.t < CFG.tricks.again && GRINDS2[e.dir]) || null; this.pressed = { dir: e.dir, t: this.t }; this.grindWant = CFG.grind.buffer; this.grindDir = e.dir || 'none'; this.wallWant = CFG.wall.early; const w = this.touched; if (w && this.mode === 'air' && this.t - w.t < CFG.wall.late) { this.pos.x = w.x; this.pos.z = w.z; this.vel.x = w.vx; this.vel.z = w.vz; this.tryWall(w.nx, w.nz, inp); } }
      else if (t === 'manual' && !this.manual) { this.manualWant = this.t; this.manualDir = e.dir === 'up' ? 'up' : 'down'; }
      else if (t === 'ollie') this.jump(inp); else if (t === 'nollie') this.jump(inp, true);
      else if (this.side || LANE && t === 'over') { /* no stance or revert here, and no way out of the beach halfpipe */ } else if (t === 'over') this.climbOut(); else if (t === 'revert' || t === 'switch') this.turn(t);
      if (this.mode === 'bail') break;
    }
    inp.events.length = 0; if (!inp.grab) this.grabOff = false; if (this.manualWant && this.mode === 'ground') this.startManual(inp);
    if (inp.jump && this.mode !== 'bail') this.charge = Math.max(0, this.charge) + dt; else if (!inp.jump) this.charge = -1; if (this.side && inp.jump && this.mode !== 'bail') this.speedUp(dt);
    if (LANE) return this.stepLane(dt, inp); this.after(dt, inp); }
  after(dt, inp) {
    this.steer += ((LANE ? 0 : inp.x) - this.steer) * Math.min(1, dt * 12);
    if (this.mode === 'ground') this.stepGround(dt, LANE ? { ...inp, x: 0, y: this.manual ? inp.y : 0 } : inp); else if (this.mode === 'air') this.stepAir(dt, inp); else if (this.mode === 'grind') this.stepGrind(dt, inp); else if (this.mode === 'lip') this.stepLip(dt, inp); else if (this.mode === 'wall') this.stepWall(dt, inp); else this.stepBail(dt);
    if (this.side) { const to = this.mode === 'wall' ? this.wall1.z : 0; this.pos.z += (to - this.pos.z) * (1 - Math.exp(-18 * dt)); if (Math.abs(this.pos.z - to) < .01) this.pos.z = to; this.vel.z = 0; }
    if (this.grindWant > 0 && this.grindCool <= 0 && (this.mode === 'air' || this.mode === 'ground')) this.tryGrind(inp);
    if (DROP) this.megaRamp(); if (AREA) { const p = this.pos, v = this.vel, k = nearest(p.x, p.z, .12), dx = p.x - k.x, dz = p.z - k.z; if (dx || dz) { p.x = k.x; p.z = k.z; if (v.x * dx > 0 && !this.tryWall(-Math.sign(dx), 0, inp)) v.x *= -.35; if (v.z * dz > 0 && !this.tryWall(0, -Math.sign(dz), inp)) v.z *= -.35; } } else { const p = this.pos, v = this.vel, bx = X - .12, bz = Z - .12; if (Math.abs(p.x) > bx) { const k = Math.sign(p.x); p.x = k * bx; if (v.x * k > 0 && !this.tryWall(-k, 0, inp)) v.x *= -.35; } if (Math.abs(p.z) > bz) { const k = Math.sign(p.z); p.z = k * bz; if (v.z * k > 0 && !this.tryWall(0, -k, inp)) v.z *= -.35; } }   // never leave the park
    const S = CFG.score; if (this.mode === 'grind') this.combo.tick(S.grindPerSec * (this.g.def.k || 1), dt); else if (this.mode === 'lip') this.combo.tick(S.lipPerSec * (this.lip.def.k || 1), dt); else if (this.mode === 'wall') this.combo.tick(S.wallPerSec, dt); else if (this.manual) this.combo.tick(S.manualPerSec * (this.manual.trick ? S.flatBoost : 1), dt); else if (this.grab) this.combo.tick(S.grabPerSec * (this.grab.k || 1), dt);
    if (this.mode === 'ground' && !this.manual) this.combo.ground(dt);
    if (!Number.isFinite(this.pos.x + this.pos.y + this.pos.z + this.vel.x)) this.reset();
  }

  /* ---------- the beach halfpipe: only up and down ---------- */
  // Everything works as on any halfpipe, but the dog stays on one line, the stick only aims tricks, and every ollie on the way up goes off at the edge. How close to the edge you let go decides how much swing you gain
  stepLane(dt, inp) { const was = this.mode, p = this.pos, v = this.vel; this.after(dt, inp); p.z = 0; v.z = 0; if (this.mode === 'bail') { if (was !== 'bail') { this.flow *= CFG.lane.bail; this.pop1 = null; } return; }
    if (was === 'bail') { this.f.set(Math.sign(v.x || -p.x) || 1, 0, 0); if (Math.abs(v.x) < 1) v.set(this.f.x * 4, 0, 0).addScaledVector(this.n, -v.dot(this.n)); }
    if (was === 'ground' && this.mode === 'air') this.tricks0 = this.combo.list.length; if (this.mode === 'lip') { this.popQ = 'lip'; this.pop1 = null; } }
  toEdge() { const p = this.pos, s = Math.max(1, this.speed), k = Math.max(0, LANE.top - p.y); return k / Math.max(.3, Math.sqrt(1 - this.n.y ** 2)) / s; }   // about how many seconds until the edge
  swing() { const L = CFG.lane, more = this.combo.list.length > this.tricks0 ? L.trick : 0; const g = this.popQ === 'good' && this.flow + L.gain.good > L.goodTop ? Math.max(0, L.goodTop - this.flow) : L.gain[this.popQ]; this.flow = clamp(this.flow + g + (this.popQ === 'perfect' || this.flow < L.goodTop ? more : 0), 0, 1); this.popQ = 'none'; this.on('swing', { flow: this.flow }); }
  lanePop(P, k, pop) { if (this.n.y > .93) return false; if (this.vel.y > .3) { const t = this.toEdge(), L = CFG.lane; this.pop1 = { k, pop }; this.popQ = t <= L.perfect ? 'perfect' : t <= L.good ? 'good' : 'early'; } return true; }   // on the way down the ramp an ollie does nothing

  /* ---------- journey: riding along a course, seen from the side ---------- */
  get top() { const S = CFG.side; return S.top * (1 + (this.dog.speed - 1) * S.dogs); }
  speedUp(dt) { const was = this.drive; if (was >= 1) return; this.drive = Math.min(1, was + dt / CFG.side.build); const k = Math.floor(this.drive * 3 + 1e-6); if (!was || k > Math.floor(was * 3 + 1e-6)) this.on('faster', { k }); }   // drive: 0 is standing still, 1 is top speed. Only a bail takes it away
  sideGround(dt, inp) {
    const S = CFG.side, v = this.vel, p = this.pos, n = this.n; ground(p.x, 0, q); n.set(q.nx, q.ny, 0).normalize(); this.kind = q.kind; if (q.kind === 'pit') return this.bail();
    const goal = this.drive ? this.top * (S.from + (1 - S.from) * this.drive) : 0; let s = Math.max(0, v.x * n.y - v.y * n.x); const slope = -n.x; this.pushing = false;
    { if (s < goal) s = Math.min(goal, s + S.accel * dt); else s -= (s - goal) * S.drag * dt; if (s > .05) s = clamp(s - CFG.gravity * CFG.slopeGravity * slope * dt, goal * S.climb * (s < goal * S.climb ? 0 : 1), S.max); }
    if (q.kind === 'stairs') this.wobble = 1; else this.wobble *= Math.exp(-9 * dt);
    this.f.set(n.y, -n.x, 0); this.up.lerp(n, 1 - Math.exp(-22 * dt)).normalize();
    if (this.manual) { if (!this.balance(dt, inp.y, CFG.manual, inp.keyY)) return this.bail(); const k = this.manual?.trick; if (k && (k.t += dt) > k.T) this.manual.trick = null; if (s < 1) this.endManual(); }
    v.set(n.y * s, -n.x * s, 0); b.copy(p); p.addScaledVector(v, dt); ground(p.x, 0, q); const gap = p.y - q.h, dist = gap * q.ny;
    if (dist < -CFG.wallDepth || (q.ny > .95 && gap < -CFG.stepUp && n.y > .95)) { p.copy(b); return this.wall(dt); }
    if (v.x * q.nx + v.y * q.ny > CFG.air.launchSpeed || dist > .32) return this.takeoff(inp, false);
    p.y = q.h; n.set(q.nx, q.ny, 0).normalize(); v.set(n.y * s, -n.x * s, 0); }

  megaRamp() { const p = this.pos; if (this.dropPop >= 0 && (p.x < DROP.gap[1] + 1 || this.mode !== 'ground')) { this.charge = this.dropPop; this.dropPop = -1; if (this.drop && this.mode !== 'bail') this.jump({ x: 0, y: 0 }); else this.charge = -1; } if (this.drop && (this.mode === 'bail' || p.x < DROP.gap[0] && this.mode !== 'air')) { this.drop = false; this.on('dropped', {}); }   // landed: from here on it is a normal run
    if (this.mode !== 'bail' && p.x > DROP.gap[0] && p.x < DROP.gap[1] && p.y < 1) this.bail(); }
  /* ---------- on the ground ---------- */
  stepGround(dt, inp) { if (this.side) return this.sideGround(dt, inp);
    const S = CFG.speed, v = this.vel; ground(this.pos.x, this.pos.z, q); const n = this.n.set(q.nx, q.ny, q.nz); this.kind = q.kind;
    const brake = !this.manual && inp.y < -.55 && !inp.jump && !this.drop, boost = !this.manual && inp.y > .55;
    v.applyQuaternion(qt.setFromAxisAngle(n, -inp.x * (this.drop ? .25 : 1) * (brake ? CFG.turn.brakeRate : CFG.turn.rate) * D * dt * (this.manual ? .6 : 1)));
    a.copy(UP).multiplyScalar(-CFG.gravity * CFG.slopeGravity).addScaledVector(n, CFG.gravity * CFG.slopeGravity * n.y); v.addScaledVector(a, dt); v.addScaledVector(n, -v.dot(n));
    let s = v.length(); if (s < .02) { v.copy(this.f).addScaledVector(n, -this.f.dot(n)).normalize().multiplyScalar(.02); s = .02; }
    const cruise = S.cruise * pace(this.pos.x, this.pos.z) * this.dog.speed * (boost ? S.fastBoost : 1), slope = n.y; this.pushing = false; let ns = s;
    if (brake) ns = Math.max(Math.min(s, S.brakeTo), s - S.brakeForce * dt);
    else if (slope > .9 && s < cruise) { ns = Math.min(cruise, s + S.pushAccel * (1 - .55 * s / cruise) * dt); this.pushing = !this.manual && s < cruise * .97; }
    else if (slope > .9 && s > cruise) ns = s - (s - cruise) * S.drag * dt;
    if (LANE) { const L = CFG.lane, top = (L.speed[0] + (L.speed[1] - L.speed[0]) * this.flow) * (1 + (this.dog.speed - 1) * L.dogs); this.pushing = false; ns = slope > .97 ? (s < top ? Math.min(top, s + L.push * dt) : Math.max(top, s - L.slow * dt)) : s; }
    if (q.kind === 'stairs') { ns *= 1 - .25 * dt; this.wobble = 1; } else this.wobble *= Math.exp(-9 * dt);
    if (DROP) { if (this.drop) { v.z *= Math.exp(-2.5 * dt); if (this.pos.x > DROP.gap[1] && this.pos.y < DROP.tall - .01) ns = DROP.speed(this.pos.y); } else if (v.x > 0 && this.pos.x > DROP.cloud && this.pos.z > DROP.lane - 9) ns = Math.max(0, ns - DROP.push * dt); }   // rolling in: straight, and the same speed for every dog, so it takes an ollie to clear the gap but any dog can. Riding back at the landing: the clouds stop you
    ns = Math.min(ns, DROP ? Math.max(S.max, this.drop ? DROP.max : s - 9 * dt) : S.max); v.multiplyScalar(ns / s); s = ns;   // the mega ramp is faster than anything else, and that wears off after the landing
    if (s > .4) this.f.copy(v).multiplyScalar(1 / s);
    this.up.lerp(n, 1 - Math.exp(-22 * dt)).normalize();
    if (this.manual) { if (!this.balance(dt, inp.y, CFG.manual, inp.keyY)) return this.bail(); const k = this.manual?.trick; if (k && (k.t += dt) > k.T) this.manual.trick = null; if (n.y < .85) this.endManual(); }
    // move, then settle on the surface
    const p = this.pos; b.copy(p); p.addScaledVector(v, dt); ground(p.x, p.z, q);
    const gap = p.y - q.h, dist = gap * q.ny;
    if (dist < -CFG.wallDepth || (q.ny > .95 && gap < -CFG.stepUp && n.y > .95)) { p.copy(b); return this.wall(dt); }
    const away = v.x * q.nx + v.y * q.ny + v.z * q.nz;
    if (away > CFG.air.launchSpeed || dist > .32) return this.takeoff(inp, false);
    for (let i = 0; i < 3; i++) { const d = (p.y - q.h) * q.ny; if (Math.abs(d) < 1e-4) break; p.x -= q.nx * d; p.y -= q.ny * d; p.z -= q.nz * d; ground(p.x, p.z, q); if (Math.abs(p.y - q.h) * q.ny > .3) { p.copy(b); return this.wall(dt); } }
    p.y = q.h; n.set(q.nx, q.ny, q.nz); v.addScaledVector(n, -v.dot(n)); const l = v.length(); if (l > .01) v.multiplyScalar(s / l);
    // never stay parked against something
    if (s < .5) { this.stuck += dt; if (this.stuck > .6) { this.stuck = 0; c.set(-p.x, 0, -p.z).normalize(); v.copy(c).multiplyScalar(3).addScaledVector(n, -c.dot(n) * 3); this.f.copy(c); } } else this.stuck = 0;
  }
  facing() { // which way the upright thing next to us faces, left in c
    const p = this.pos, v = this.vel, y = p.y + .25; c.set(0, 0, 0);
    for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, dx = Math.cos(t), dz = Math.sin(t); for (const r of [.16, .4]) { ground(p.x + dx * r, p.z + dz * r, q2); if ((q2.h - y) * q2.ny > .05) { c.x -= dx; c.z -= dz; } } }
    if (c.lengthSq() < .01) c.set(-v.x, 0, -v.z); if (c.lengthSq() < 1e-6) c.set(0, 0, 1); return c.normalize(); }
  wall(dt, inp) { // hit something upright: slide or bounce off
    if (this.side) { if (this.mode === 'bail') { this.vel.x *= -.3; return; } this.on('bonk', { hit: 6 }); this.vel.x *= -.25; this.vel.y = 2; return this.bail(); }
    const p = this.pos, v = this.vel; this.facing(); if (this.mode === 'air' && inp) { const nx = c.x, nz = c.z; if (this.tryWall(nx, nz, inp)) return; c.set(nx, 0, nz); }
    const hit = -(v.x * c.x + v.z * c.z); if (hit <= 0) { p.addScaledVector(c, .03); return; }
    if (hit > CFG.bail.wallSpeed && this.mode !== 'bail') { v.addScaledVector(c, hit * 1.3); return this.bail(); }
    v.addScaledVector(c, hit * 1.35); v.x *= .82; v.z *= .82; p.addScaledVector(c, .02); if (this.mode === 'ground') { const h = Math.hypot(v.x, v.z); if (h < 1.5) v.addScaledVector(c, 2); }
    if (hit > 2.5) { this.squash = Math.max(this.squash, .4); this.on('bonk', { hit }); if (this.manual) this.endManual(); }
  }

  /* ---------- in the air ---------- */
  takeoff(inp, popped) {
    const v = this.vel, n = this.n; if (this.manual) this.endManual(); if (this.mode === 'ground') { this.gapX = this.pos.x; this.rode = false; } this.mode = 'air'; this.airT = 0; this.spin = 0; this.spun = 0; this.steerT = 0; this.coyote = popped ? 0 : CFG.pop.coyote; this.vert = null; this.over = null; this.popped = popped;
    if (n.y < Math.cos(CFG.air.vertAngle * D) && v.y > 2 && inp.y > .55) { const l = Math.hypot(n.x, n.z); this.over = { ox: -n.x / l, oz: -n.z / l }; }   // clearing the top: still close enough for a lip trick
    else if (n.y < Math.cos(CFG.air.vertAngle * D) && v.y > 2) { // straight up off a steep lip: stay above the ramp so you drop back into it
      const l = Math.hypot(n.x, n.z), ox = -n.x / l, oz = -n.z / l, o = v.x * ox + v.z * oz; v.x -= ox * (o + .55); v.z -= oz * (o + .55); this.vert = { ox, oz, y: this.pos.y, n: n.clone(), time: 2 * v.y / CFG.gravity }; this.up.copy(n); }
    if (this.pop1 && this.vert) { const { k, pop } = this.pop1; v.y += pop * CFG.pop.vertShare; this.vert.time = 2 * v.y / CFG.gravity; this.popped = true; this.coyote = 0; this.on('pop', { k }); this.on('timing', { q: this.popQ }); } this.pop1 = null;
    this.on('air', { popped });
  }
  jump(inp, nollie = false) {
    if (this.mode === 'wall') return this.wallJump(); if (this.mode === 'lip') return this.dropIn(true); if (this.mode === 'air') this.hopT = this.t; this.nollie = nollie; if (nollie && this.grounded && this.combo.last !== MOVES.nollie) this.combo.add(MOVES.nollie, CFG.score.nollie);
    const P = CFG.pop, k = clamp((this.charge < 0 ? 0 : this.charge) / P.chargeTime, 0, 1), pop = P.min + (P.max - P.min) * k; if (this.drop && this.mode === 'ground' && this.pos.x > DROP.gap[1] + 1 && this.pos.x < DROP.gap[1] + DROP.early) { this.dropPop = Math.max(0, this.charge); this.charge = -1; return; } this.charge = -1;   // mega ramp: an ollie a little early waits for the edge
    if (this.mode === 'grind') { const g = this.g; this.endGrind(); c.crossVectors(g.dir, UP).normalize(); this.vel.copy(g.dir).multiplyScalar(g.speed).addScaledVector(c, inp.x * 3); this.vel.y = Math.max(0, this.vel.y) + pop * .92; this.n.copy(UP); this.f.copy(g.dir); this.up.copy(UP); this.takeoff({ y: 1 }, true); return this.on('pop', { k }); }
    if (LANE && this.mode === 'ground' && this.lanePop(P, k, pop)) return;
    if (this.mode === 'ground') { if (this.n.y < .5) { if (this.vel.y > 1) { this.vel.y += pop * P.vertShare; this.popBoost = 1; return this.on('pop', { k }); } this.vel.addScaledVector(this.n, pop * .5); } this.vel.y += pop; this.pos.y += .02; this.takeoff({ y: 1 }, true); return this.on('pop', { k }); }
    if (this.mode === 'air' && this.coyote > 0) { this.coyote = 0; this.vel.y += pop * (this.vert ? P.vertShare : 1); if (this.vert) this.vert.time = 2 * this.vel.y / CFG.gravity; if (LANE && this.vert) { this.popQ = 'perfect'; this.on('timing', { q: 'perfect' }); } this.popped = true; this.on('pop', { k }); }
  }
  stepAir(dt, inp) {
    const v = this.vel, p = this.pos, A = CFG.air; this.airT += dt; v.y -= CFG.gravity * dt;
    // spin
    const V0 = this.vert, ix = this.side ? inp.turn || 0 : LANE ? 0 : inp.x;   // Journey: the stick only aims tricks, so it does not spin you. inp.fast (triggers, Q and E) does
    if (V0?.held && (Math.abs(ix) < .25 || Math.sign(ix) !== V0.held)) V0.held = 0; this.steerT = Math.abs(ix) > .35 && !V0?.held ? this.steerT + dt : 0; let rate = 0;
    if (inp.fast) { this.steerT = 1; rate = inp.fast * A.spin * A.fast * this.dog.spin; }
    else if (this.steerT > A.spinDelay) rate = ix * A.spin * this.dog.spin;
    else if (this.vert && Math.abs(this.spun) < 20) rate = 180 / Math.max(.3, this.vert.time * .92) * (Math.abs(this.spin) < 180 ? 1 : 0);
    else { const base = this.vert ? 180 : 0, off = this.spin - base, goal = Math.round(off / 180) * 180 + base, d = goal - this.spin; rate = clamp(d * 12, -A.alignRate, A.alignRate); }
    if (this.steerT > A.spinDelay) this.spun += rate * dt; this.spin += rate * dt; this.f.applyQuaternion(qt.setFromAxisAngle(this.up, -rate * D * dt));
    // tilt toward whatever we are about to land on
    if (!this.vert) { let t = .08, best = null; for (let i = 0; i < 6; i++, t += .09) { const x = p.x + v.x * t, z = p.z + v.z * t, y = p.y + v.y * t - .5 * CFG.gravity * t * t; ground(x, z, q2); if (y <= q2.h && (q2.h - y) * q2.ny < 1) { best = q2; break; } } a.copy(UP); if (best) a.set(best.nx, best.ny, best.nz); this.tilt(a, 1 - Math.exp(-(best ? 9 : 3) * dt)); }
    else { ground(p.x, p.z, q2); if (q2.ny > .95 && q2.h > this.vert.y - .15) { // drifted over the deck (curved lips): guide back over the ramp
        c.set(0, 0, 0); for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, dx = Math.cos(t), dz = Math.sin(t); ground(p.x + dx * .7, p.z + dz * .7, q2); if (q2.h < this.vert.y - .2) { c.x += dx; c.z += dz; } }
        if (c.lengthSq() > .01) { c.normalize(); const o = v.x * c.x + v.z * c.z; if (o < .5) { v.x += c.x * (.5 - o); v.z += c.z * (.5 - o); } p.x += c.x * 1.6 * dt; p.z += c.z * 1.6 * dt; a.set(c.x, .22, c.z).normalize(); this.tilt(a, 1 - Math.exp(-9 * dt)); } } }
    // tricks
    if (this.queue && !this.flip && !this.grab) { const w = this.queue.twice, d = FLIPS[this.queue.dir] ? this.queue.dir : 'none'; this.startFlip(w && this.airLeft() > this.flipTime(w) * (CFG.tricks.finishAt + .08) ? w : { ...FLIPS[d], dir: d === 'none' ? 'left' : d }); this.queue = null; }
    if (this.flip) { const f = this.flip, was = f.t; f.t += dt; if (f.turn) { const ez = x => x * x * (3 - 2 * x), x = Math.min(1, f.t / f.T); this.f.applyQuaternion(qt.setFromAxisAngle(this.up, -f.turn * (ez(x) - ez(was / f.T)) * D)); } if (f.t >= f.T) this.landFlip(); }
    if ((inp.grab && !this.grabOff || this.grabWant > 0) && !this.flip && !this.grab && this.airT > .06) { const d = this.grabWant > 0 ? this.grabDir : dir8(inp.x, inp.y), w = this.grabWant > 0 && this.grabTwice; this.grabWant = 0; this.startGrab(w || GRABS[d], w ? null : d); }
    if (this.grab) { this.grab.t += dt; ground(p.x, p.z, q2); if (!inp.grab && this.grab.t > (this.grab.min || .18) || (v.y < 0 && p.y - q2.h < .45)) { this.grab = null; this.combo.endHold(); } }
    if (this.side && this.wallWant > 0 && this.wallCool <= 0 && this.sideWall()) return;
    // move
    b.copy(p); p.addScaledVector(v, dt); ground(p.x, p.z, q); const gap = p.y - q.h; if (gap > 0) return;
    const deep = -gap * q.ny; if (q.ny > .95 && deep > .12 && deep < CFG.ledgeForgive && b.y - q.h > -CFG.ledgeForgive && v.y < 5) { p.y = q.h; return this.land(inp); }
    if (deep > CFG.wallDepth) { p.copy(b); return this.wall(dt, inp); }
    if (v.x * q.nx + v.y * q.ny + v.z * q.nz > .5) { p.y = q.h + .005; return; }
    this.land(inp);
  }
  sideWall() { // journey: grind next to a wall panel to run along it
    const p = this.pos, v = this.vel, w = walls.find(w => p.x > w.x0 - .3 && p.x < w.x1 - 1.5 && p.y > w.y0 - .4 && p.y < w.y1); if (!w) return false; this.wallWant = this.grindWant = 0; if (this.flip) this.landFlip(); if (this.grab) { this.grab = null; this.combo.endHold(); }
    this.wall1 = { nx: 0, nz: 1, tx: 1, tz: 0, t: 0, w, z: w.z + .08, vy: clamp(v.y * .5 + 1.4, .6, 3.6), speed: clamp(v.x, 7, CFG.side.max) }; this.mode = 'wall'; this.rode = true; this.vert = null; this.queue = null; this.spin = this.spun = 0; this.combo.hold(MOVES.wallride, CFG.score.wallStart); this.on('grind', { kind: 'ledge' }); return true; }
  tilt(to, k) { b.copy(this.up); this.up.lerp(to, k).normalize(); this.f.applyQuaternion(qt.setFromUnitVectors(b, this.up)); this.f.addScaledVector(this.up, -this.f.dot(this.up)).normalize(); }
  landFlip() { if (!this.flip) return; this.combo.add(this.flip.name, this.flip.pts); this.flip = null; }
  flipTime(d) { return CFG.tricks.flipTime * (d.time || 1) / this.dog.flip; }
  startFlip(d) { this.flip = { ...d, t: 0, T: this.flipTime(d) }; this.on('flip', { name: d.name }); }
  startGrab(d, dir = null) { this.grab = { ...d, t: 0 }; this.grabbed = dir && { dir, t: this.t }; this.combo.hold(d.name, CFG.score.grab * (d.k || 1)); this.on('grab', {}); }
  grabAgain(e) { const o = this.grabbed; if (this.mode !== 'air' || this.flip || !o || this.t - o.t > CFG.tricks.again || (e.dir || 'none') !== o.dir || this.airLeft() < .3) return false;   // the same grab again, quickly: the double
    const d = GRABS2[o.dir]; this.grabbed = null; this.grabWant = 0; this.grab = { ...d, t: 0, min: CFG.tricks.minAgain }; this.combo.again(d.name, CFG.score.grab * d.k); this.on('grab', { again: true }); return true; }
  twice(e) { return e.twice && (e.dir === 'none' || e.dir === e.seq[0]) && TWICE[e.type]?.[e.seq[0]] || null; }   // the same direction twice, then the button
  frontFlip(d) { if (this.flip || this.grab || this.airLeft() < this.flipTime(d) * .95) return false; this.queue = null; this.grabWant = 0; this.grabOff = true; this.startFlip({ ...d, turn: this.vert || this.side ? 0 : 180 }); this.on('grab', {}); return true; }   // on a ramp you already turn 180 on the way down
  airLeft() { const p = this.pos, v = this.vel; for (let t = .04; t < 2.5; t += .04) if (p.y + v.y * t - .5 * CFG.gravity * t * t <= ground(p.x + v.x * t, p.z + v.z * t, q2).h) return t; return 2.5; }   // seconds until we land
  upgrade(e) { const f = this.flip, two = f && FLIPS2[f.dir]; if (this.mode !== 'air' || !two || f.t / f.T > .75 || (e.dir !== f.dir && e.dir !== 'none')) return false;   // the same flip again: the board keeps going for twice the turns
    const T = this.flipTime(two), ez = x => x * x * (3 - 2 * x), done = ez(f.t / f.T) / 2; let x = 0; while (ez(x) < done) x += .01; if (this.airLeft() < T * (CFG.tricks.finishAt + .08 - x)) return false; this.flip = { ...two, t: x * T, T }; this.on('flip', { name: two.name }); return true; }
  trySpecial(e) { const q = e.seq, O = SPECIALS.own, S = e.type === 'grab' && this.dog.trick && q && q[0] === O.seq[0] && q[1] === O.seq[1] ? { ...O, ...this.dog.trick } : SPECIALS[e.type]; if (!S || !this.combo.full || !q || q[0] !== S.seq[0] || q[1] !== S.seq[1]) return false;
    if (e.type === 'grind') { this.special = S; this.specialT = CFG.grind.buffer; return false; }
    if (this.mode !== 'air' || this.flip || this.grab || this.airLeft() < (e.type === 'flip' ? CFG.tricks.flipTime * S.time / this.dog.flip * .72 : .45)) return false;
    this.manualWant = 0; this.combo.spend(); this.on('special', { name: S.name }); if (e.type === 'flip') this.startFlip(S); else this.startGrab(S); return true; }
  land(inp) {
    if (this.side && q.kind === 'pit') { this.pos.y = q.h; this.on('splash', {}); return this.bail(); }
    const v = this.vel, p = this.pos; p.y = q.h; const n = this.n.set(q.nx, q.ny, q.nz), hit = -v.dot(n); if (this.grab) { this.grab = null; this.combo.endHold(); }
    if (this.flip) { if (this.flip.t / this.flip.T < CFG.tricks.finishAt) { this.flip = null; v.addScaledVector(n, hit); return this.bail(); } this.landFlip(); }
    v.addScaledVector(n, hit); const s = v.length(); this.tilt(n, 1);
    let turn = 0; if (s > 2.5) { a.copy(v).multiplyScalar(1 / s); turn = Math.acos(clamp(this.f.dot(a), -1, 1)) / D; const off = Math.min(turn, 180 - turn); if (off > CFG.air.maxLandAngle && Math.abs(this.spun) > 25) return this.bail(); }
    const spins = Math.round(Math.abs(this.spun) / 180); if (spins > 0) this.combo.add(String(spins * 180), CFG.score.spin180 * spins * (1 + (spins - 1) * .35));
    else if (this.vert && p.y > 1 && this.airT > .75) this.combo.add(MOVES.bigair, CFG.score.vertAir);
    if (this.side) { if (q.deck && q.deck.road !== this.road) { this.road = q.deck.road; this.combo.add(MOVES.high, CFG.score.high); } for (const g of gaps) if (this.gapX <= g.x0 && p.x >= g.x1 && (g.any || !this.rode)) this.combo.add(g.name, g.pts); this.gapX = 1e9; }
    const ramp = !!this.vert || n.y < .82; if (LANE && this.vert) this.swing(); this.mode = 'ground'; this.vert = null; this.spin = 0; this.landT = 0; this.rampT = ramp ? 0 : 9; this.squash = clamp(hit / 13, .15, 1); if (s > .4) this.f.copy(v).multiplyScalar(1 / s); this.on('land', { hit, clean: this.combo.active }); if (ramp && this.t - this.revWant < CFG.revert.early) this.revert();
  }

  /* ---------- grinds and manuals ---------- */
  tryGrind(inp) {
    const hit = this.railNear(inp.touch ? CFG.grind.snapTouch : CFG.grind.snap); if (!hit) return; const v = this.vel; if (this.mode === 'air' && this.airT < .05 && !this.popped) return;
    this.wallWant = 0; const { r, s } = hit; if (r.kind === 'coping' && this.atLip(s)) return this.startLip(hit, inp); if (LANE) return; a.fromArray(s.d); let along = v.dot(a); const sp = v.length(); if (Math.abs(along) < .2 * sp) along = this.f.dot(a) || 1; const sign = this.side ? (s.d[0] < 0 ? -1 : 1) : along < 0 ? -1 : 1, dir = a.clone().multiplyScalar(sign);
    b.copy(this.f).setY(0).normalize(); c.copy(dir).setY(0).normalize(); const ang = Math.acos(clamp(Math.abs(b.dot(c)), 0, 1)) / D, cross = b.x * c.z - b.z * c.x;
    const now = dir8(inp.x, inp.y, .4), way = now === 'none' ? this.grindDir || 'none' : now, sp1 = this.special && this.specialT > 0; const two = !sp1 && this.twin; this.twin = null; const def = sp1 ? this.special : two || (way === 'none' && ang > 42 ? GRINDS.slide : GRINDS[way]), type = def.name; if (sp1) { this.combo.spend(); this.on('special', { name: type }); } this.special = null; this.btn = null; if (this.flip) this.landFlip(); if (this.grab) { this.grab = null; this.combo.endHold(); } if (this.manual) this.endManual();
    const spins = this.mode === 'air' ? Math.round(Math.abs(this.spun) / 180) : 0; if (spins) this.combo.add(String(spins * 180), CFG.score.spin180 * spins);
    if (this.mode === 'ground') this.gapX = this.pos.x; this.rode = true; this.mode = 'grind'; this.vert = null; this.grindWant = 0; this.spin = this.spun = 0; this.g = { r, way: two || sp1 ? null : way, at: s.s + hit.t, sign, dir, def, type, side: cross < 0 ? -1 : 1, speed: Math.max(this.side ? CFG.side.minGrind : CFG.grind.minSpeed, Math.abs(v.dot(dir)), sp * .8), from: this.pos.clone(), t: 0 };
    this.steady(inp.x); this.queue = null; this.charge = -1; this.combo.hold(type, CFG.score.grindStart * (def.k || 1)); this.on('grind', { type, kind: r.kind });
  }
  stepGrind(dt, inp) {
    const g = this.g, r = g.r; g.t += dt; g.at += g.speed * g.sign * dt; g.speed = clamp(g.speed - g.dir.y * CFG.gravity * .5 * dt - g.speed * .03 * dt, this.side ? CFG.side.minGrind : 4, this.side ? CFG.side.max : CFG.speed.max);
    if (r.closed) g.at = (g.at + r.len) % r.len; else if (g.at < 0 || g.at > r.len) { g.at = clamp(g.at, 0, r.len); this.railPoint(g); this.exitGrind(); return; }
    this.railPoint(g); const ok = this.balance(dt, inp.x, CFG.grind, inp.keyX), side = Math.sign(this.bal); if (Math.abs(this.bal) > .985 && this.rampBeside(g, side)) return this.dropOff(side, inp);
    if (!ok) { const deck = this.rampBeside(g, -side); this.endGrind(); c.crossVectors(g.dir, UP).normalize(); this.vel.copy(g.dir).multiplyScalar(g.speed * .5); if (deck) this.vel.addScaledVector(c, side * 1.5); this.mode = 'air'; this.airT = 0; return this.bail(); }
  }
  rampBeside(g, side) { // is there a ramp to roll into on this side of the edge? side: 1 right, -1 left
    if (g.r.kind !== 'coping') return false; c.crossVectors(g.dir, UP).normalize(); const p = this.pos, h = d => { ground(p.x + c.x * side * d, p.z + c.z * side * d, q2); return q2.h; }, near = h(.12), far = h(.9); return p.y - far > .35 && near - far > .15; }   // a plain drop is already at the bottom close by
  dropOff(side, inp) { // tipped toward the ramp: fall back into it and ride on, combo alive
    const g = this.g, p = this.pos; c.crossVectors(g.dir, UP).setY(0).normalize().multiplyScalar(side); const ix = c.x, iz = c.z, r = g.r, to = g.at + g.speed * g.sign * .35, d = r.closed ? (to + r.len) % r.len : clamp(to, 0, r.len), s = r.segs.find(s => d <= s.s + s.L + 1e-6) || r.segs[r.segs.length - 1], k = clamp((d - s.s) / s.L, 0, 1), push = CFG.grind.dropIn + Math.max(0, (s.a[0] + (s.b[0] - s.a[0]) * k - p.x) * ix + (s.a[2] + (s.b[2] - s.a[2]) * k - p.z) * iz) / .35;   // push: extra where the edge curves inward, so you never fly over the deck
    this.endGrind(); this.mode = 'air'; this.airT = 0; this.popped = this.nollie = false; this.spin = 180; this.spun = this.steerT = this.coyote = 0; this.grindCool = .5; this.grindWant = 0; this.queue = this.btn = null; this.charge = -1;
    p.x += ix * .2; p.z += iz * .2; this.vel.copy(g.dir).multiplyScalar(g.speed * .8); this.vel.x += ix * push; this.vel.z += iz * push; this.vel.y = Math.min(this.vel.y, 0) + 1;
    this.up.set(ix, .25, iz).normalize(); this.f.copy(g.dir).addScaledVector(UP, -.5); this.f.addScaledVector(this.up, -this.f.dot(this.up)).normalize(); this.vert = { ox: -ix, oz: -iz, y: p.y, n: this.up.clone(), time: .3, held: Math.sign(inp.x) }; this.on('air', { popped: false }); }   // held: the push that tipped the meter is not a spin
  railPoint(g) { const s = g.r.segs.find(s => g.at <= s.s + s.L + 1e-6) || g.r.segs[g.r.segs.length - 1], t = clamp((g.at - s.s) / s.L, 0, 1); a.set(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t + .05, s.a[2] + (s.b[2] - s.a[2]) * t);
    const k = Math.min(1, g.t / .13); this.pos.copy(g.from).lerp(a, k); this.pos.y += Math.sin(k * Math.PI) * (g.from.y < a.y - .2 ? .35 : .05); g.dir.fromArray(s.d).multiplyScalar(g.sign); this.vel.copy(g.dir).multiplyScalar(g.speed); this.f.lerp(g.dir, .15).normalize(); c.copy(g.dir).multiplyScalar(-g.dir.y).add(UP).normalize(); this.up.lerp(c, .15).normalize(); this.n.copy(UP); }
  regrind(inp) { // two different trick buttons in a row: swap to another grind
    const g = this.g; g.way = null; if (g.t < .15 || g.swapT > g.t - .25) return true; const way = dir8(inp.x, inp.y, .4), list = Object.values(GRINDS); let def = GRINDS[way]; if (way === 'none' || def === g.def) def = list[(list.indexOf(g.def) + 1) % list.length];
    g.def = def; g.type = def.name; g.swapT = g.t; this.btn = null; this.bal *= .5; this.hush = Math.abs(inp.x) > .25 ? Math.sign(inp.x) : 0; this.hushT = CFG.balance.ignore; this.combo.hold(def.name, CFG.score.grindStart * (def.k || 1)); this.on('grind', { type: def.name, kind: g.r.kind }); return true; }
  grindAgain(e, soon) { // grind once more: the fancier version of this grind. Right after getting on, or two quick presses later
    const g = this.g, early = g.t < CFG.tricks.again && g.way, d = early ? (e.dir === 'none' || e.dir === g.way ? g.way : null) : soon ? (e.dir !== 'none' ? e.dir : Object.keys(GRINDS).find(k => GRINDS[k] === g.def)) : null, def = GRINDS2[d]; if (!def || def === g.def || g.swapT > g.t - .25) return true;
    g.def = def; g.type = def.name; g.way = null; g.swapT = g.t; this.btn = null; this.bal *= .5; this.hush = Math.abs(e.x || 0) > .25 ? Math.sign(e.x) : 0; this.hushT = CFG.balance.ignore; this.combo[early ? 'again' : 'hold'](def.name, CFG.score.grindStart * def.k); this.on('grind', { type: def.name, kind: g.r.kind }); return true; }
  relip(e) { const l = this.lip, list = Object.values(LIPS); if (l.t < .15 || l.swapT > l.t - .3) return true; let def = LIPS[e.dir]; if (!def || e.dir === 'none' || def === l.def) def = list[(list.indexOf(l.def) + 1) % list.length];   // two trick buttons in a row on top of a ramp: another lip trick
    l.def = def; l.swapT = l.t; l.min = l.t + CFG.lip.min; this.btn = null; this.bal *= .5; this.combo.hold(def.name, CFG.score.lipStart * (def.k || 1)); this.on('lip', { bark: def.bark }); return true; }
  exitGrind() { const g = this.g; this.endGrind(); this.vel.copy(g.dir).multiplyScalar(g.speed); this.vel.y = Math.max(this.vel.y, 0) + CFG.grind.exitHop; this.f.copy(g.dir).setY(0).normalize(); this.up.copy(UP); this.takeoff({ y: 1 }, true); }
  endGrind() { this.combo.endHold(); this.g = null; this.grindCool = .3; this.on('grindEnd', {}); }
  startManual(inp) { if (this.t - this.manualWant > CFG.manual.landWindow) this.manualWant = 0; if (!this.manualWant || this.manual || this.n.y < .85 || this.speed < 2) return; this.manualWant = 0; const def = MANUALS[this.manualDir || 'down']; this.manual = { t: 0, def, trick: null }; this.btn = null; this.steady(inp.y); this.combo.hold(def.name, CFG.score.manualStart); this.on('manual', {}); }
  pair(e, inp) { // remembers the last trick button, for the two-button tricks
    const last = this.btn, m = this.manual, soon = last && this.t - last.t < CFG.tricks.pairTime; this.btn = { type: e.type, t: this.t };
    if (this.mode === 'grind' && e.type === 'grind' && (!soon || last.type === 'grind')) return this.grindAgain({ ...e, x: inp.x }, soon);
    if (!soon) return false; if (this.mode === 'grind') return last.type !== e.type && this.regrind(inp); if (this.mode === 'lip') return this.relip(e);
    if (this.mode !== 'ground' || !m) return false; this.btn = null; this.queue = null; this.grindWant = 0; if (m.trick && m.trick.t < .3) return true; const d = FLAT[last.type + ',' + e.type]; m.trick = { ...d, t: 0, T: d.time || CFG.manual.flatTime }; this.bal *= .6; this.combo.hold(d.name, CFG.score.flat); this.on('flat', {}); return true; }
  endManual() { if (this.manual) { this.manual = null; this.combo.endHold(); } }
  steady(x) { this.bal = 0; this.edgeT = 0; this.press = 0; this.wander = 0; this.gust = 0; this.gustT = 0; this.hush = Math.abs(x) > .25 ? Math.sign(x) : 0; this.hushT = CFG.balance.ignore; }   // every grind and manual starts dead centre; the press that started it does not count
  get pose() { return this.mode === 'grind' ? this.g.def.pose : this.mode === 'lip' ? this.lip.def.pose : this.mode === 'wall' ? 'wall' : this.plantT < .35 ? 'plant' : this.grab ? this.grab.pose : this.flip ? this.flip.pose : this.manual?.trick ? this.manual.trick.pose : ''; }
  balance(dt, x, K, key) { // the push moves the needle directly: no momentum and no smoothing
    const B = CFG.balance, t = this.manual ? (this.manual.t += dt) : (this.g || this.lip).t; this.hushT -= dt;
    if (this.hush) { if (Math.abs(x) < .25 || Math.sign(x) !== this.hush || this.hushT <= 0) this.hush = 0; else x = 0; }
    if (key && x) { this.press = Math.max(0, this.press * Math.sign(x)) + dt; x *= Math.min(1, B.tap + (1 - B.tap) * this.press / B.ramp); this.press *= Math.sign(x); } else this.press = 0;
    if ((this.gustT -= dt) <= 0) { this.gustT = .6 + this.rand(); this.gust = (this.rand() < .5 ? -1 : 1) * (.6 + this.rand() * .4); } this.wander += (this.gust - this.wander) * Math.min(1, dt * 4);
    const pull = t < B.calm ? B.calmDrift : Math.min(B.maxDrift, K.drift + K.grow * (t - B.calm)), drift = clamp(this.wander * .6 + this.bal * .8, -1, 1) * pull * this.dog.balance * (this.easy ? B.phoneHelp : 1);
    this.bal = clamp(this.bal + (drift + x * K.control) * dt, -1, 1); this.edgeT = Math.abs(this.bal) > .985 ? this.edgeT + dt : Math.max(0, this.edgeT - dt * 2); return this.edgeT < B.grace; }

  /* ---------- lip tricks, walls, reverts ---------- */
  atLip(s) { const v = this.vel, out = this.grounded ? this.n.y < .6 && v.y > .5 : !!this.vert || !!this.over && this.airT < .45; return out && Math.abs(v.x * s.d[0] + v.y * s.d[1] + v.z * s.d[2]) < CFG.lip.straight * Math.max(2, this.speed); }   // heading straight up at the coping: a lip trick. At an angle: a grind
  startLip(hit, inp) {
    const { r, s, t } = hit, k = t / s.L; if (this.flip) this.landFlip(); if (this.grab) { this.grab = null; this.combo.endHold(); } let ox, oz; if (this.vert || (!this.grounded && this.over)) ({ ox, oz } = this.vert || this.over); else { const l = Math.hypot(this.n.x, this.n.z) || 1; ox = -this.n.x / l; oz = -this.n.z / l; }
    const now = dir8(0, inp.y, .4), def = LIPS[this.grindDir && this.grindDir !== 'none' ? this.grindDir : now] || LIPS.none; this.btn = this.twin = null; this.lip = { r, def, ox, oz, t: 0, from: this.pos.clone(), at: V(s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k + .05, s.a[2] + (s.b[2] - s.a[2]) * k) };
    this.mode = 'lip'; this.vert = null; this.grindWant = 0; this.queue = null; this.charge = -1; this.spin = this.spun = 0; this.vel.set(0, 0, 0); this.steady(inp.y); this.combo.hold(def.name, CFG.score.lipStart * (def.k || 1)); this.on('lip', { bark: def.bark }); }
  stepLip(dt, inp) { const l = this.lip; l.t += dt; this.pos.copy(l.from).lerp(l.at, Math.min(1, l.t / .12)); this.up.lerp(UP, 1 - Math.exp(-16 * dt)).normalize(); c.set(l.ox, 0, l.oz); this.f.lerp(c, 1 - Math.exp(-16 * dt)).normalize(); this.n.copy(UP);
    const ok = this.balance(dt, inp.y, CFG.lip, inp.keyY); if (this.bal < -.985) return this.dropIn(false);   // needle down is toward the ramp, up is toward the deck
    if (!ok) { this.pos.x += l.ox * .3; this.pos.z += l.oz * .3; this.combo.endHold(); this.lip = null; this.vel.set(l.ox * 2, 1, l.oz * 2); return this.bail(); }
    if ((!inp.hold && l.t > (l.min || CFG.lip.min)) || l.t > CFG.lip.max) this.dropIn(false); }
  dropIn(pop) { const l = this.lip, p = this.pos, up = pop ? 5 : 2; this.lip = null; this.combo.endHold(); this.mode = 'air'; this.airT = 0; this.popped = pop; this.nollie = false; this.spin = 180; this.spun = 0; this.steerT = 0; this.coyote = 0; this.grindCool = .5; this.charge = -1; p.x -= l.ox * .2; p.z -= l.oz * .2; p.y += .05;
    this.vel.set(-l.ox * .7, up, -l.oz * .7); this.up.set(-l.ox, .25, -l.oz).normalize(); this.f.set(0, -1, 0).addScaledVector(this.up, this.up.y).normalize(); this.vert = { ox: l.ox, oz: l.oz, y: l.at.y, n: this.up.clone(), time: 2 * up / CFG.gravity }; if (pop) this.on('pop', { k: .3 }); this.on('air', { popped: pop }); }
  tryWall(nx, nz, inp) { // just touched a wall in the air: run along it or kick off it
    if (this.mode !== 'air') return false; const p = this.pos, v = this.vel, W = CFG.wall, top = wallTop(p.x - nx * .5, p.z - nz * .5); if (top < p.y + W.need || p.y - ground(p.x, p.z, q2).h < .2) return false; const into = -(v.x * nx + v.z * nz); if (into < .5) return false;
    if (this.wallWant > 0 && this.wallCool <= 0) { this.touched = null; this.wallWant = 0; const tx = -nz, tz = nx, along = v.x * tx + v.z * tz, sign = Math.abs(along) > .6 ? Math.sign(along) : inp.x ? Math.sign(inp.x) * (v.x * -tz + v.z * tx > 0 ? 1 : -1) : 1; if (this.flip) this.landFlip(); if (this.grab) { this.grab = null; this.combo.endHold(); }
      this.wall1 = { nx, nz, tx: tx * sign, tz: tz * sign, t: 0, vy: clamp(v.y * .5 + 1.4, .6, 3.6), speed: clamp(Math.max(Math.abs(along), Math.hypot(v.x, v.z) * .8), 6, CFG.speed.max) }; this.mode = 'wall'; this.vert = null; this.grindWant = 0; this.queue = null; this.spin = this.spun = 0; this.combo.hold(MOVES.wallride, CFG.score.wallStart); this.on('grind', { kind: 'ledge' }); return true; }
    if (this.t - this.hopT < W.kick) { this.hopT = -9; if (this.flip) this.landFlip(); v.x += nx * (into + Math.max(5, into * .8)); v.z += nz * (into + Math.max(5, into * .8)); v.y = Math.max(0, v.y) + W.kickUp; this.combo.add(MOVES.wallplant, CFG.score.wallplant); this.leaveWall(true); this.plantT = 0; this.on('pop', { k: .5 }); return true; }
    this.touched = { nx, nz, x: p.x, z: p.z, vx: v.x, vz: v.z, t: this.t }; return false; }
  leaveWall(pop) { this.combo.endHold(); this.wall1 = null; this.mode = 'air'; this.airT = 0; this.popped = pop; this.nollie = false; this.vert = null; this.spin = this.spun = 0; this.steerT = 0; this.coyote = 0; this.charge = -1; this.wallCool = .35; this.grindCool = .1; this.up.copy(UP); this.f.copy(this.vel).setY(0); if (this.f.lengthSq() < .01) this.f.set(0, 0, 1); this.f.normalize(); this.on('air', { popped: pop }); }
  wallJump() { const w = this.wall1; this.vel.set(w.tx * w.speed + w.nx * 4.5, CFG.pop.max * .85, w.tz * w.speed + w.nz * 4.5); this.combo.endHold(); this.combo.add(MOVES.walljump, CFG.score.walljump); this.leaveWall(true); this.on('pop', { k: .8 }); }
  stepWall(dt) { const w = this.wall1, p = this.pos, W = CFG.wall; w.t += dt; w.vy -= CFG.gravity * W.fall * dt;
    if (this.side) { p.x += w.speed * dt; p.y = Math.min(p.y + w.vy * dt, w.w.y1 - .4); this.vel.set(w.speed, w.vy, 0); this.f.lerp(a.copy(this.vel).normalize(), 1 - Math.exp(-14 * dt)).normalize(); this.up.lerp(c.set(0, .18, 1).normalize(), 1 - Math.exp(-14 * dt)).normalize(); if (p.x > w.w.x1 || p.y < w.w.y0 - .6) { this.vel.y = Math.max(w.vy, 0) + CFG.grind.exitHop; this.leaveWall(false); } return; }
    const top = wallTop(p.x - w.nx * .5, p.z - w.nz * .5); p.x += w.tx * w.speed * dt; p.z += w.tz * w.speed * dt; p.y += w.vy * dt; if (p.y > top - .5) { p.y = Math.max(p.y - 3 * dt, top - .5); w.vy = Math.min(w.vy, 0); }
    this.vel.set(w.tx * w.speed, w.vy, w.tz * w.speed); this.f.lerp(a.copy(this.vel).normalize(), 1 - Math.exp(-14 * dt)).normalize(); c.set(w.nx, .18, w.nz).normalize(); this.up.lerp(c, 1 - Math.exp(-14 * dt)).normalize(); ground(p.x, p.z, q);
    const low = p.y <= q.h + .06, ahead = wallTop(p.x + w.tx * .4, p.z + w.tz * .4) > p.y + .3, gone = wallTop(p.x - w.nx * .5, p.z - w.nz * .5) < p.y + .2; if (low) p.y = q.h + .06; if (low || ahead || gone || w.t > W.time) { const s = ahead ? w.speed * .3 : w.speed; this.vel.set(w.tx * s + w.nx * 2.6, Math.max(w.vy, low ? .5 : -3), w.tz * s + w.nz * 2.6); if (ahead) { p.x -= w.tx * .1; p.z -= w.tz * .1; } this.leaveWall(false); } }
  get canRevert() { return this.mode === 'ground' && this.rampT < CFG.revert.late; }
  get revertSoon() { return this.canRevert || (this.mode === 'air' && !!this.vert && this.vel.y < -2); }
  turn(type) { if (this.mode === 'air' && (this.vert || type === 'revert')) this.revWant = this.t; else if (this.canRevert) this.revert(); else if (type === 'switch' && this.mode === 'ground') { this.sw = !this.sw; this.combo.bonus = this.sw ? CFG.score.switchBonus : 1; this.squash = Math.max(this.squash, .3); this.on('switch', { on: this.sw }); } }
  revert() { this.revWant = -9; this.rampT = 9; this.turnT = 0; this.combo.add(MOVES.revert, CFG.score.revert); this.combo.grace = -CFG.revert.extra; this.on('revert', {}); }   // keeps the combo alive long enough to start a manual
  climbOut() { const k = this.vert, v = this.vel; if (this.mode !== 'air' || !k) return; this.vert = null; v.x += k.ox * CFG.air.over; v.z += k.oz * CFG.air.over; v.y = Math.max(v.y, 1.5); this.spin = 0; }   // leave the ramp and land on the deck

  /* ---------- bails ---------- */
  bail() { this.flip = this.grab = this.queue = this.btn = this.special = this.grabbed = this.twin = null; this.lip = this.wall1 = null; this.grabWant = 0; this.manual = null; this.manualWant = 0; if (this.g) this.endGrind(); this.combo.lose(); this.mode = 'bail'; this.bailT = 0; this.charge = -1; this.vert = null; this.gear = 0; this.pushT = 0; this.on('bail', {}); }
  stepBail(dt) {
    this.bailT += dt; const v = this.vel, p = this.pos; ground(p.x, p.z, q); const on = p.y - q.h < .03;
    if (on) { this.n.set(q.nx, q.ny, q.nz); a.copy(UP).multiplyScalar(-CFG.gravity * .6).addScaledVector(this.n, CFG.gravity * .6 * q.ny); v.addScaledVector(this.n, -v.dot(this.n)); v.addScaledVector(a, dt); v.multiplyScalar(Math.exp(-2.4 * dt)); } else v.y -= CFG.gravity * dt;
    b.copy(p); p.addScaledVector(v, dt); ground(p.x, p.z, q); if ((q.h - p.y) * q.ny > CFG.wallDepth) { p.copy(b); this.wall(dt); } else if (p.y < q.h || (on && p.y - q.h < .25)) p.y = q.h;
    a.set(q.nx, q.ny, q.nz); this.up.lerp(a, 1 - Math.exp(-12 * dt)).normalize();
    if (this.side) { if (this.bailT > CFG.side.bailTime) { this.reset(this.home || SPAWN); this.on('back', {}); } return; }   // journey: back to the last checkpoint, standing still
    if (DROP && p.x > DROP.far && this.bailT > CFG.bail.time) { this.reset(DROP.home); this.on('home', {}); return; }   // fell on the mega ramp: go on in the halfpipe
    if (this.bailT > CFG.bail.time && p.y - q.h < .05) { this.mode = 'ground'; this.n.copy(a); const s = Math.max(this.speed, CFG.speed.afterBail * .5); c.copy(v); if (c.length() < .5) c.copy(this.f); c.addScaledVector(a, -c.dot(a)).normalize(); this.f.copy(c); v.copy(c).multiplyScalar(s); this.up.copy(a); this.on('up', {}); }
  }
}
export { X, Z };
