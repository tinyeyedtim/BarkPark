// Arcade skating. Runs at a fixed step and knows nothing about drawing or input devices.
import * as T from '../lib/three.min.js';
import { CFG } from './config.js';
import { ground, rails, SPAWN, X, Z } from './park.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), D = Math.PI / 180, clamp = T.MathUtils.clamp;
const q = {}, q2 = {}, a = V(), b = V(), c = V(), qt = new T.Quaternion();
const GRABS = { up: 'Nose Boop', down: 'Tail Chaser', left: 'Shake Paw', right: 'Belly Rub', none: 'Good Boy Grab' };
const FLIPS = { left: ['Kickflip', 'kickflip'], right: ['Heelflip', 'heelflip'], down: ['Shuvit', 'shuvit'], up: ['Kickflip', 'kickflip'], none: ['Kickflip', 'kickflip'] };

export class Skater {
  constructor(dog, combo, on) { this.dog = dog; this.combo = combo; this.on = on; this.rand = Math.random; this.pos = V(); this.vel = V(); this.f = V(0, 0, -1); this.up = V(0, 1, 0); this.n = V(0, 1, 0); this.reset(); }
  reset(s = SPAWN) { ground(s.x, s.z, q); this.pos.set(s.x, q.h, s.z); this.f.set(s.dx, 0, s.dz).normalize(); this.vel.copy(this.f).multiplyScalar(3); this.up.set(0, 1, 0); this.n.set(0, 1, 0); this.mode = 'ground'; this.t = 0; this.airT = 0; this.charge = -1; this.vert = null; this.spin = 0; this.spun = 0; this.steerT = 0; this.steer = 0;
    this.flip = null; this.queue = null; this.grab = null; this.grindWant = 0; this.grindCool = 0; this.g = null; this.manual = null; this.steady(0); this.manualWant = 0; this.bailT = 0; this.squash = 0; this.stuck = 0; this.pushing = false; this.coyote = 0; this.kind = 0; this.landT = 9; this.wobble = 0; this.revert = 0; }
  get speed() { return this.vel.length(); }
  get grounded() { return this.mode === 'ground'; }
  railNear(range) { let best = null, bd = 1e9; const p = this.pos, G = CFG.grind;
    for (const r of rails) for (const s of r.segs) { a.fromArray(s.a); b.fromArray(s.b); const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz; const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (L2 || 1), 0, 1), x = a.x + dx * t, y = a.y + (b.y - a.y) * t, z = a.z + dz * t, h = Math.hypot(p.x - x, p.z - z), dy = p.y - y;
      if (h > range || dy < -G.below || dy > G.above) continue; const d = h + Math.abs(dy) * .5; if (d < bd) { bd = d; best = { r, s, t: t * s.L, d: h }; } } return best; }

  step(dt, inp) {
    this.t += dt; this.landT += dt; this.squash *= Math.exp(-7 * dt); this.grindCool -= dt; this.grindWant -= dt; this.coyote -= dt; if (this.queue && (this.queue.t -= dt) < 0) this.queue = null;
    if (this.mode === 'bail') { for (const e of inp.events) if (e.type === 'ollie') this.charge = -1; }
    else for (const e of inp.events) {
      if (e.type === 'flip') this.queue = { dir: e.dir, t: CFG.tricks.buffer };
      else if (e.type === 'grind') this.grindWant = CFG.grind.buffer;
      else if (e.type === 'manual' && !this.manual) this.manualWant = this.t;
      else if (e.type === 'ollie') this.jump(inp);
    }
    inp.events.length = 0; if (this.manualWant && this.mode === 'ground') this.startManual(inp);
    if (inp.jump && this.mode !== 'bail') this.charge = Math.max(0, this.charge) + dt; else if (!inp.jump) this.charge = -1;
    this.steer += (inp.x - this.steer) * Math.min(1, dt * 12);
    if (this.mode === 'ground') this.stepGround(dt, inp); else if (this.mode === 'air') this.stepAir(dt, inp); else if (this.mode === 'grind') this.stepGrind(dt, inp); else this.stepBail(dt);
    if (this.grindWant > 0 && this.grindCool <= 0 && (this.mode === 'air' || this.mode === 'ground')) this.tryGrind(inp);
    { const p = this.pos, v = this.vel, bx = X - .12, bz = Z - .12; if (Math.abs(p.x) > bx) { const k = Math.sign(p.x); p.x = k * bx; if (v.x * k > 0) v.x *= -.35; } if (Math.abs(p.z) > bz) { const k = Math.sign(p.z); p.z = k * bz; if (v.z * k > 0) v.z *= -.35; } }   // never leave the park
    if (this.mode === 'grind') this.combo.tick(CFG.score.grindPerSec, dt); else if (this.manual) this.combo.tick(CFG.score.manualPerSec, dt); else if (this.grab) this.combo.tick(CFG.score.grabPerSec, dt);
    if (this.mode === 'ground' && !this.manual) this.combo.ground(dt);
    if (!Number.isFinite(this.pos.x + this.pos.y + this.pos.z + this.vel.x)) this.reset();
  }

  /* ---------- on the ground ---------- */
  stepGround(dt, inp) {
    const S = CFG.speed, v = this.vel; ground(this.pos.x, this.pos.z, q); const n = this.n.set(q.nx, q.ny, q.nz); this.kind = q.kind;
    const brake = !this.manual && inp.y < -.55 && !inp.jump, boost = !this.manual && inp.y > .55;
    v.applyQuaternion(qt.setFromAxisAngle(n, -inp.x * (brake ? CFG.turn.brakeRate : CFG.turn.rate) * D * dt * (this.manual ? .6 : 1)));
    a.copy(UP).multiplyScalar(-CFG.gravity * CFG.slopeGravity).addScaledVector(n, CFG.gravity * CFG.slopeGravity * n.y); v.addScaledVector(a, dt); v.addScaledVector(n, -v.dot(n));
    let s = v.length(); if (s < .02) { v.copy(this.f).addScaledVector(n, -this.f.dot(n)).normalize().multiplyScalar(.02); s = .02; }
    const cruise = S.cruise * this.dog.speed * (boost ? S.fastBoost : 1), slope = n.y; this.pushing = false; let ns = s;
    if (brake) ns = Math.max(Math.min(s, S.brakeTo), s - S.brakeForce * dt);
    else if (slope > .9 && s < cruise) { ns = Math.min(cruise, s + S.pushAccel * (1 - .55 * s / cruise) * dt); this.pushing = !this.manual && s < cruise * .97; }
    else if (slope > .9 && s > cruise) ns = s - (s - cruise) * S.drag * dt;
    if (q.kind === 'stairs') { ns *= 1 - .25 * dt; this.wobble = 1; } else this.wobble *= Math.exp(-9 * dt);
    ns = Math.min(ns, S.max); v.multiplyScalar(ns / s); s = ns;
    if (s > .4) this.f.copy(v).multiplyScalar(1 / s);
    this.up.lerp(n, 1 - Math.exp(-22 * dt)).normalize();
    if (this.manual) { if (!this.balance(dt, inp.y, CFG.manual, inp.keyY)) return this.bail(); if (n.y < .85) this.endManual(); }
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
  wall(dt) { // hit something upright: find which way it faces, then slide or bounce off
    const p = this.pos, v = this.vel, y = p.y + .25; c.set(0, 0, 0);
    for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, dx = Math.cos(t), dz = Math.sin(t); for (const r of [.16, .4]) { ground(p.x + dx * r, p.z + dz * r, q2); if ((q2.h - y) * q2.ny > .05) { c.x -= dx; c.z -= dz; } } }
    if (c.lengthSq() < .01) c.set(-v.x, 0, -v.z); if (c.lengthSq() < 1e-6) c.set(0, 0, 1); c.normalize();
    const hit = -(v.x * c.x + v.z * c.z); if (hit <= 0) { p.addScaledVector(c, .03); return; }
    if (hit > CFG.bail.wallSpeed && this.mode !== 'bail') { v.addScaledVector(c, hit * 1.3); return this.bail(); }
    v.addScaledVector(c, hit * 1.35); v.x *= .82; v.z *= .82; p.addScaledVector(c, .02); if (this.mode === 'ground') { const h = Math.hypot(v.x, v.z); if (h < 1.5) v.addScaledVector(c, 2); }
    if (hit > 2.5) { this.squash = Math.max(this.squash, .4); this.on('bonk', { hit }); if (this.manual) this.endManual(); }
  }

  /* ---------- in the air ---------- */
  takeoff(inp, popped) {
    const v = this.vel, n = this.n; if (this.manual) this.endManual(); this.mode = 'air'; this.airT = 0; this.spin = 0; this.spun = 0; this.steerT = 0; this.coyote = popped ? 0 : CFG.pop.coyote; this.vert = null; this.popped = popped; this.landUp = null;
    if (n.y < Math.cos(CFG.air.vertAngle * D) && v.y > 2 && !(inp.y > .55)) { // straight up off a steep lip: stay above the ramp so you drop back into it
      const l = Math.hypot(n.x, n.z), ox = -n.x / l, oz = -n.z / l, o = v.x * ox + v.z * oz; v.x -= ox * (o + .55); v.z -= oz * (o + .55); this.vert = { ox, oz, y: this.pos.y, n: n.clone(), time: 2 * v.y / CFG.gravity }; this.up.copy(n); }
    this.on('air', { popped });
  }
  jump(inp) {
    const P = CFG.pop, k = clamp((this.charge < 0 ? 0 : this.charge) / P.chargeTime, 0, 1), pop = P.min + (P.max - P.min) * k; this.charge = -1;
    if (this.mode === 'grind') { const g = this.g; this.endGrind(); c.crossVectors(g.dir, UP).normalize(); this.vel.copy(g.dir).multiplyScalar(g.speed).addScaledVector(c, inp.x * 3); this.vel.y = Math.max(0, this.vel.y) + pop * .92; this.n.copy(UP); this.f.copy(g.dir); this.up.copy(UP); this.takeoff({ y: 1 }, true); return this.on('pop', { k }); }
    if (this.mode === 'ground') { if (this.n.y < .5) { if (this.vel.y > 1) { this.vel.y += pop * P.vertShare; this.popBoost = 1; return this.on('pop', { k }); } this.vel.addScaledVector(this.n, pop * .5); } this.vel.y += pop; this.pos.y += .02; this.takeoff({ y: 1 }, true); return this.on('pop', { k }); }
    if (this.mode === 'air' && this.coyote > 0) { this.coyote = 0; this.vel.y += pop * (this.vert ? P.vertShare : 1); if (this.vert) this.vert.time = 2 * this.vel.y / CFG.gravity; this.popped = true; this.on('pop', { k }); }
  }
  stepAir(dt, inp) {
    const v = this.vel, p = this.pos, A = CFG.air; this.airT += dt; v.y -= CFG.gravity * dt;
    // spin
    this.steerT = Math.abs(inp.x) > .35 ? this.steerT + dt : 0; let rate = 0;
    if (this.steerT > A.spinDelay) { rate = inp.x * A.spin * this.dog.spin; this.userSpin = true; }
    else if (this.vert && Math.abs(this.spun) < 20) rate = 180 / Math.max(.3, this.vert.time * .92) * (Math.abs(this.spin) < 180 ? 1 : 0);
    else { const base = this.vert ? 180 : 0, off = this.spin - base, goal = Math.round(off / 180) * 180 + base, d = goal - this.spin; rate = clamp(d * 12, -A.alignRate, A.alignRate); }
    if (this.steerT > A.spinDelay) this.spun += rate * dt; this.spin += rate * dt; this.f.applyQuaternion(qt.setFromAxisAngle(this.up, -rate * D * dt));
    // tilt toward whatever we are about to land on
    if (!this.vert) { let t = .08, best = null; for (let i = 0; i < 6; i++, t += .09) { const x = p.x + v.x * t, z = p.z + v.z * t, y = p.y + v.y * t - .5 * CFG.gravity * t * t; ground(x, z, q2); if (y <= q2.h && (q2.h - y) * q2.ny < 1) { best = q2; break; } } a.copy(UP); if (best) a.set(best.nx, best.ny, best.nz); this.tilt(a, 1 - Math.exp(-(best ? 9 : 3) * dt)); }
    else { ground(p.x, p.z, q2); if (q2.ny > .95 && q2.h > this.vert.y - .15) { // drifted over the deck (curved lips): guide back over the ramp
        c.set(0, 0, 0); for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, dx = Math.cos(t), dz = Math.sin(t); ground(p.x + dx * .7, p.z + dz * .7, q2); if (q2.h < this.vert.y - .2) { c.x += dx; c.z += dz; } }
        if (c.lengthSq() > .01) { c.normalize(); const o = v.x * c.x + v.z * c.z; if (o < .5) { v.x += c.x * (.5 - o); v.z += c.z * (.5 - o); } p.x += c.x * 1.6 * dt; p.z += c.z * 1.6 * dt; a.set(c.x, .22, c.z).normalize(); this.tilt(a, 1 - Math.exp(-9 * dt)); } } }
    // tricks
    if (this.queue && !this.flip && !this.grab) { const [name, id] = FLIPS[this.queue.dir] || FLIPS.none; this.flip = { id, name, t: 0, T: CFG.tricks.flipTime / this.dog.flip }; this.queue = null; this.on('flip', { id }); }
    if (this.flip) { this.flip.t += dt; if (this.flip.t >= this.flip.T) this.landFlip(); }
    if (inp.grab && !this.flip && !this.grab && this.airT > .06) { const dir = Math.abs(inp.x) > Math.abs(inp.y) ? (inp.x < -.4 ? 'left' : inp.x > .4 ? 'right' : 'none') : (inp.y > .4 ? 'up' : inp.y < -.4 ? 'down' : 'none'); this.grab = { dir, name: GRABS[dir], t: 0 }; this.combo.hold(this.grab.name, CFG.score.grab); this.on('grab', {}); }
    if (this.grab) { this.grab.t += dt; ground(p.x, p.z, q2); if (!inp.grab && this.grab.t > .18 || (v.y < 0 && p.y - q2.h < .45)) { this.grab = null; this.combo.endHold(); } }
    // move
    b.copy(p); p.addScaledVector(v, dt); ground(p.x, p.z, q); const gap = p.y - q.h; if (gap > 0) return;
    const deep = -gap * q.ny; if (q.ny > .95 && deep > .12 && deep < CFG.ledgeForgive && b.y - q.h > -CFG.ledgeForgive && v.y < 5) { p.y = q.h; return this.land(inp); }
    if (deep > CFG.wallDepth) { p.copy(b); return this.wall(dt); }
    if (v.x * q.nx + v.y * q.ny + v.z * q.nz > .5) { p.y = q.h + .005; return; }
    this.land(inp);
  }
  tilt(to, k) { b.copy(this.up); this.up.lerp(to, k).normalize(); this.f.applyQuaternion(qt.setFromUnitVectors(b, this.up)); this.f.addScaledVector(this.up, -this.f.dot(this.up)).normalize(); }
  landFlip() { if (!this.flip) return; this.combo.add(this.flip.name, CFG.score[this.flip.id]); this.flip = null; }
  land(inp) {
    const v = this.vel, p = this.pos; p.y = q.h; const n = this.n.set(q.nx, q.ny, q.nz), hit = -v.dot(n); if (this.grab) { this.grab = null; this.combo.endHold(); }
    if (this.flip) { if (this.flip.t / this.flip.T < CFG.tricks.finishAt) { this.flip = null; v.addScaledVector(n, hit); return this.bail(); } this.landFlip(); }
    v.addScaledVector(n, hit); const s = v.length(); this.tilt(n, 1);
    let turn = 0; if (s > 2.5) { a.copy(v).multiplyScalar(1 / s); turn = Math.acos(clamp(this.f.dot(a), -1, 1)) / D; const off = Math.min(turn, 180 - turn); if (off > CFG.air.maxLandAngle && Math.abs(this.spun) > 25) return this.bail(); }
    const spins = Math.round(Math.abs(this.spun) / 180); if (spins > 0) this.combo.add(String(spins * 180), CFG.score.spin180 * spins * (1 + (spins - 1) * .35));
    else if (this.vert && p.y > 1 && this.airT > .75) this.combo.add('Big Air', CFG.score.vertAir);
    this.mode = 'ground'; this.vert = null; this.spin = 0; this.landT = 0; this.squash = clamp(hit / 13, .15, 1); this.revert = turn > 90 ? 1 : 0; if (s > .4) this.f.copy(v).multiplyScalar(1 / s); this.on('land', { hit, clean: this.combo.active });
  }

  /* ---------- grinds and manuals ---------- */
  tryGrind(inp) {
    const hit = this.railNear(inp.touch ? CFG.grind.snapTouch : CFG.grind.snap); if (!hit) return; const v = this.vel; if (this.mode === 'air' && this.airT < .05 && !this.popped) return;
    const { r, s } = hit; a.fromArray(s.d); let along = v.dot(a); const sp = v.length(); if (Math.abs(along) < .2 * sp) along = this.f.dot(a) || 1; const sign = along < 0 ? -1 : 1, dir = a.clone().multiplyScalar(sign);
    b.copy(this.f).setY(0).normalize(); c.copy(dir).setY(0).normalize(); const ang = Math.acos(clamp(Math.abs(b.dot(c)), 0, 1)) / D, cross = b.x * c.z - b.z * c.x;
    const type = ang > 42 ? 'Boardslide' : inp.y < -.4 ? '5-0 Grind' : inp.y > .4 ? 'Nosegrind' : '50-50 Grind'; if (this.flip) this.landFlip(); if (this.grab) { this.grab = null; this.combo.endHold(); } if (this.manual) this.endManual();
    const spins = this.mode === 'air' ? Math.round(Math.abs(this.spun) / 180) : 0; if (spins) this.combo.add(String(spins * 180), CFG.score.spin180 * spins);
    this.mode = 'grind'; this.vert = null; this.grindWant = 0; this.spin = this.spun = 0; this.g = { r, at: s.s + hit.t, sign, dir, type, side: cross < 0 ? -1 : 1, speed: Math.max(CFG.grind.minSpeed, Math.abs(v.dot(dir)), sp * .8), from: this.pos.clone(), t: 0 };
    this.steady(inp.x); this.queue = null; this.charge = -1; this.combo.hold(type, CFG.score.grindStart); this.on('grind', { type, kind: r.kind });
  }
  stepGrind(dt, inp) {
    const g = this.g, r = g.r; g.t += dt; g.at += g.speed * g.sign * dt; g.speed = clamp(g.speed - g.dir.y * CFG.gravity * .5 * dt - g.speed * .03 * dt, 4, CFG.speed.max);
    if (r.closed) g.at = (g.at + r.len) % r.len; else if (g.at < 0 || g.at > r.len) { g.at = clamp(g.at, 0, r.len); this.railPoint(g); this.exitGrind(); return; }
    this.railPoint(g); if (!this.balance(dt, inp.x, CFG.grind, inp.keyX)) { this.endGrind(); this.vel.copy(g.dir).multiplyScalar(g.speed * .5); this.mode = 'air'; this.airT = 0; return this.bail(); }
  }
  railPoint(g) { const s = g.r.segs.find(s => g.at <= s.s + s.L + 1e-6) || g.r.segs[g.r.segs.length - 1], t = clamp((g.at - s.s) / s.L, 0, 1); a.set(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t + .05, s.a[2] + (s.b[2] - s.a[2]) * t);
    const k = Math.min(1, g.t / .13); this.pos.copy(g.from).lerp(a, k); this.pos.y += Math.sin(k * Math.PI) * (g.from.y < a.y - .2 ? .35 : .05); g.dir.fromArray(s.d).multiplyScalar(g.sign); this.vel.copy(g.dir).multiplyScalar(g.speed); this.f.lerp(g.dir, .15).normalize(); c.copy(g.dir).multiplyScalar(-g.dir.y).add(UP).normalize(); this.up.lerp(c, .15).normalize(); this.n.copy(UP); }
  exitGrind() { const g = this.g; this.endGrind(); this.vel.copy(g.dir).multiplyScalar(g.speed); this.vel.y = Math.max(this.vel.y, 0) + CFG.grind.exitHop; this.f.copy(g.dir).setY(0).normalize(); this.up.copy(UP); this.takeoff({ y: 1 }, true); }
  endGrind() { this.combo.endHold(); this.g = null; this.grindCool = .3; this.on('grindEnd', {}); }
  startManual(inp) { if (this.t - this.manualWant > CFG.manual.landWindow) this.manualWant = 0; if (!this.manualWant || this.manual || this.n.y < .85 || this.speed < 2) return; this.manualWant = 0; this.manual = { t: 0 }; this.steady(inp.y); this.combo.hold('Manual', CFG.score.manualStart); this.on('manual', {}); }
  endManual() { if (this.manual) { this.manual = null; this.combo.endHold(); } }
  steady(x) { this.bal = 0; this.edgeT = 0; this.press = 0; this.wander = 0; this.gust = 0; this.gustT = 0; this.hush = Math.abs(x) > .25 ? Math.sign(x) : 0; this.hushT = CFG.balance.ignore; }   // every grind and manual starts dead centre; the press that started it does not count
  balance(dt, x, K, key) { // the push moves the needle directly: no momentum and no smoothing
    const B = CFG.balance, t = this.manual ? (this.manual.t += dt) : this.g.t; this.hushT -= dt;
    if (this.hush) { if (Math.abs(x) < .25 || Math.sign(x) !== this.hush || this.hushT <= 0) this.hush = 0; else x = 0; }
    if (key && x) { this.press = Math.max(0, this.press * Math.sign(x)) + dt; x *= Math.min(1, B.tap + (1 - B.tap) * this.press / B.ramp); this.press *= Math.sign(x); } else this.press = 0;
    if ((this.gustT -= dt) <= 0) { this.gustT = .6 + this.rand(); this.gust = (this.rand() < .5 ? -1 : 1) * (.6 + this.rand() * .4); } this.wander += (this.gust - this.wander) * Math.min(1, dt * 4);
    const pull = t < B.calm ? B.calmDrift : Math.min(B.maxDrift, K.drift + K.grow * (t - B.calm)), drift = clamp(this.wander * .6 + this.bal * .8, -1, 1) * pull * this.dog.balance * (this.easy ? B.phoneHelp : 1);
    this.bal = clamp(this.bal + (drift + x * K.control) * dt, -1, 1); this.edgeT = Math.abs(this.bal) > .985 ? this.edgeT + dt : Math.max(0, this.edgeT - dt * 2); return this.edgeT < B.grace; }

  /* ---------- bails ---------- */
  bail() { this.flip = this.grab = this.queue = null; this.manual = null; this.manualWant = 0; if (this.g) this.endGrind(); this.combo.lose(); this.mode = 'bail'; this.bailT = 0; this.charge = -1; this.vert = null; this.on('bail', {}); }
  stepBail(dt) {
    this.bailT += dt; const v = this.vel, p = this.pos; ground(p.x, p.z, q); const on = p.y - q.h < .03;
    if (on) { this.n.set(q.nx, q.ny, q.nz); a.copy(UP).multiplyScalar(-CFG.gravity * .6).addScaledVector(this.n, CFG.gravity * .6 * q.ny); v.addScaledVector(this.n, -v.dot(this.n)); v.addScaledVector(a, dt); v.multiplyScalar(Math.exp(-2.4 * dt)); } else v.y -= CFG.gravity * dt;
    b.copy(p); p.addScaledVector(v, dt); ground(p.x, p.z, q); if ((q.h - p.y) * q.ny > CFG.wallDepth) { p.copy(b); this.wall(dt); } else if (p.y < q.h || (on && p.y - q.h < .25)) p.y = q.h;
    a.set(q.nx, q.ny, q.nz); this.up.lerp(a, 1 - Math.exp(-12 * dt)).normalize();
    if (this.bailT > CFG.bail.time && p.y - q.h < .05) { this.mode = 'ground'; this.n.copy(a); const s = Math.max(this.speed, CFG.speed.afterBail * .5); c.copy(v); if (c.length() < .5) c.copy(this.f); c.addScaledVector(a, -c.dot(a)).normalize(); this.f.copy(c); v.copy(c).multiplyScalar(s); this.up.copy(a); this.on('up', {}); }
  }
}
export { X, Z };
