// The skateparks: one list of pieces gives both the riding surface (height at any x,z) and the drawn shapes.
import { CFG } from './config.js';
import * as T from '../lib/three.min.js';
export let X = 33, Z = 24, LETTERS = [], BONE = null, SPAWN = {}, MENU = {}, parkId = '';   // half size of the park, letter spots, start, where the dogs wait in the menus
let rim = 7, LOOK = {};
// Only for a park that is not a plain rectangle. AREA: the rectangles you can be in, [x0, x1, z0, z1]. DROP: the mega ramp, see goldPipe
// LANE: a halfpipe seen from the side, where you only go up and down. top: height of the edge, edge: how far it is from the middle
export let AREA = null, DROP = null, LANE = null; const spot2 = { x: 0, z: 0 };
export const within = (x, z, m = 0) => { if (!AREA) return x >= -X + m && x <= X - m && z >= -Z + m && z <= Z - m; for (const r of AREA) if (x >= r[0] + m && x <= r[1] - m && z >= r[2] + m && z <= r[3] - m) return true; return false; };
export function nearest(x, z, m = 0, o = spot2) { if (within(x, z, m)) { o.x = x; o.z = z; return o; } let bd = 1e9; for (const r of AREA || [[-X, X, -Z, Z]]) { const a = Math.max(r[0] + m, Math.min(r[1] - m, x)), b = Math.max(r[2] + m, Math.min(r[3] - m, z)), d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; o.x = a; o.z = b; } } return o; }   // the closest place inside the park
let PACE = null, lay = null;    // PACE: faster spots. lay: the slope that new pieces are built on
export const PARKS = { city: 'City Park', bowl: 'Big Dog Bowl', pipe: 'Halfpipe', plaza: 'Hydrant Plaza', flow: 'Zoomie Run', yard: 'The Bone Yard', mega: 'Mega Woof', beach: 'Sunset Halfpipe', gold: 'Golden Halfpipe' };
export const pace = (x, z) => PACE ? PACE(x, z) : 1;
// two solid colours for the painted lines, one pair for each park that has them: warm, cool, cool
export const LINES = { city: ['#f0702a', '#a83a2c'], bowl: ['#24457e', '#22b3a6'], plaza: ['#1f4f94', '#6fc0e8'] };
export const C = { floor: '#efc2a4', cream: '#f6ead2', slate: '#7f9db4', slate2: '#5d7a99', wood: '#d9a877', wood2: '#c98f63', peach: '#f59a73', plum: '#7b5f7d', orange: '#ff8a2b', pink: '#ff4f9a', teal: '#27c4b6', yellow: '#ffd23e', brick: '#b8553f', ink: '#1d1830', white: '#fff6e6', steel: '#8fa3b5', leaf: '#e59a35' };

/* ---------- profile parts ---------- */
const arcUp = (y0, h, steep, o = {}) => { const r = h / steep, m = Math.acos(1 - steep), W = r * Math.sin(m);
  return { W, len: r * m, n: 12, y1: y0 + h, f: u => y0 + r - Math.sqrt(Math.max(1e-6, r * r - u * u)), d: u => u / Math.sqrt(Math.max(1e-6, r * r - u * u)),
    pt: a => { const p = a * m; return [r * Math.sin(p), y0 + r * (1 - Math.cos(p)), -Math.sin(p), Math.cos(p)]; }, color: C.wood, kind: 1, ...o }; };
const arcDown = (y0, h, steep, o = {}) => { const q = arcUp(y0, h, steep); return { ...q, y1: y0, f: u => q.f(q.W - u), d: u => -q.d(q.W - u), pt: a => { const p = q.pt(1 - a); return [q.W - p[0], p[1], -p[2], p[3]]; }, ...o }; };
const line = (y0, y1, W, o = {}) => { const k = (y1 - y0) / W, L = Math.hypot(1, k); return { W, len: W * L, n: 1, y1, f: u => y0 + k * u, d: () => k, pt: a => [a * W, y0 + k * a * W, -k / L, 1 / L], color: C.slate, kind: 0, ...o }; };
const curve = (y0, k0, k1, W, o = {}) => { const f = u => y0 + k0 * u + (k1 - k0) * u * u / (2 * W), d = u => k0 + (k1 - k0) * u / W; let len = 0; for (let i = 0; i < 20; i++) len += Math.hypot(W / 20, f(W * (i + 1) / 20) - f(W * i / 20)); return { W, len, n: 14, y1: f(W), f, d, pt: a => { const k = d(a * W), l = Math.hypot(1, k); return [a * W, f(a * W), -k / l, 1 / l]; }, color: C.wood, kind: 0, ...o }; };   // the slope changes evenly from k0 to k1
const flat = (y, W, o = {}) => line(y, y, W, { color: C.cream, ...o });
const profile = segs => { let u = 0; for (const s of segs) { s.u0 = u; u += s.W; } return { segs, W: u, at(v) { for (const s of segs) if (v <= s.u0 + s.W + 1e-9) return s; return segs[segs.length - 1]; } }; };

/* ---------- geometry collector ---------- */
const col = new T.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.k = []; this.uv = []; this.i = []; }
  v(p, n, c, e, k, u, v) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c.r, c.g, c.b); this.e.push(e[0], e[1], e[2], e[3]); this.k.push(k); this.uv.push(u, v); return this.k.length - 1; }
  tri(a, b, c) { const P = this.p, N = this.n, A = a * 3, B = b * 3, D = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[D] - P[A], vy = P[D + 1] - P[A + 1], vz = P[D + 2] - P[A + 2];
    const s = (uy * vz - uz * vy) * N[a * 3] + (uz * vx - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx) * N[a * 3 + 2]; s >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  grid(ni, nj, fn, color, kind) { const c = new T.Color(color), id = []; for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const q = fn(i / ni, j / nj); id.push(this.v(q.p, q.n, c, q.e || [9, 9, 9, 9], kind, q.u, q.v)); }
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = id[i * (nj + 1) + j], b = id[(i + 1) * (nj + 1) + j]; this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1); } }
  // flat upright or lying rectangle: origin, two edge vectors, normal
  rect(o, a, b, n, color, kind) { const la = Math.hypot(...a), lb = Math.hypot(...b); this.grid(1, 1, (s, t) => ({ p: [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t], n, e: [s * la, (1 - s) * la, t * lb, (1 - t) * lb], u: s * la, v: t * lb }), color, kind); }
  poly(pts, holes, y, color, kind) { const V = a => a.map(q => new T.Vector2(q[0], q[1])), P = V(pts), H = holes.map(V); if (T.ShapeUtils.isClockWise(P)) P.reverse(); H.forEach(h => { if (!T.ShapeUtils.isClockWise(h)) h.reverse(); });
    const f = T.ShapeUtils.triangulateShape(P, H), c = new T.Color(color), b = this.k.length; [P, ...H].flat().forEach(q => this.v([q.x, y, q.y], [0, 1, 0], c, [9, 9, 9, 9], kind, q.x, q.y)); f.forEach(t => this.tri(b + t[0], b + t[1], b + t[2])); }
  add(g, m, color, kind = 3) { const c = new T.Color(color), b = this.k.length, P = g.attributes.position, N = g.attributes.normal, p = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix4().copy(m).invert().transpose();
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(nm); this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.e.push(9, 9, 9, 9); this.k.push(kind); this.uv.push(p.x + p.z, p.y); }
    const I = g.index; for (let i = 0; i < (I ? I.count : P.count); i += 3) { const q = j => b + (I ? I.getX(j) : j); this.i.push(q(i), q(i + 1), q(i + 2)); } }
  tube(pts, r, color, closed = false, sides = 7) { const A = new T.Vector3(), B = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) { A.fromArray(pts[i]); B.fromArray(pts[(i + 1) % pts.length]); const L = A.distanceTo(B); if (L < 1e-4) continue; const m = new T.Matrix4().compose(A.clone().lerp(B, .5), q.setFromUnitVectors(up, B.clone().sub(A).normalize()), new T.Vector3(1, 1, 1)); this.add(new T.CylinderGeometry(r, r, L + r * .5, sides, 1), m, color, 3); } }
  build() { const g = new T.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('edge', this.e, 4); F('kind', this.k, 1); F('uv', this.uv, 2); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ---------- pieces ---------- */
const features = [];
// Journey only. decks: floors above the path, solid from above and open from below. walls: panels to ride along. gaps: jumps that pay a bonus
export const decks = [], walls = [], gaps = [];
export const rails = [];      // things you can grind: { pts:[[x,y,z]..], closed, kind }
const rail = (kind, pts, o = {}) => { if (lay) pts = pts.map(p => [p[0], p[1] + lay(p[0], p[2]), p[2]]); const r = { kind, pts, closed: false, ...o }; const n = r.closed ? pts.length : pts.length - 1; r.segs = []; r.len = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); r.segs.push({ a, b, L, s: r.len, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L] }); r.len += L; } rails.push(r); return r; };
const bend = (pts, n = 3) => { for (let k = 0; k < n; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = t => a.map((v, j) => v + (b[j] - v) * t); if (i) o.push(m(.25)); if (i < pts.length - 2) o.push(m(.75)); } o.push(pts[pts.length - 1]); pts = o; } return pts; };   // round off the corners of a path
const join = (...rs) => { let pts = rs[0].pts; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), end = l => l[l.length - 1]; if (Math.min(d(pts[0], rs[1].pts[0]), d(pts[0], end(rs[1].pts))) < .05) pts = [...pts].reverse(); for (const r of rs.slice(1)) { const q = d(end(pts), r.pts[0]) < d(end(pts), end(r.pts)) ? r.pts : [...r.pts].reverse(); if (d(end(pts), q[0]) > .05) throw new Error('rails do not meet'); pts = [...pts, ...q.slice(1)]; } for (const r of rs) rails.splice(rails.indexOf(r), 1); const keep = lay; lay = null; const out = rail(rs[0].kind, pts); lay = keep; return out; };   // several edges become one long grind
const D2 = Math.PI / 180;

class Extrude {            // a side profile pulled along a straight line. yaw is the uphill direction (0 = +x, 90 = +z)
  constructor(ox, oz, yaw, w0, w1, segs, o = {}) { Object.assign(this, { ox, oz, w0, w1, o }); this.c = Math.round(Math.cos(yaw * D2) * 1e6) / 1e6; this.s = Math.round(Math.sin(yaw * D2) * 1e6) / 1e6; this.pr = profile(segs); this.base = o.lay || lay; features.push(this); }
  P(u, w) { return [this.ox + u * this.c - w * this.s, this.oz + u * this.s + w * this.c]; }
  h(x, z, o) { const dx = x - this.ox, dz = z - this.oz, u = dx * this.c + dz * this.s, w = -dx * this.s + dz * this.c; if (u < 0 || u > this.pr.W || w < this.w0 || w > this.w1) return false;
    const s = this.pr.at(u), B = this.base, y = s.f(u - s.u0) + (B ? B(x, z) : 0); if (y <= o.h) return false; const d = s.d(u - s.u0); o.h = y; o.gx = d * this.c + (B ? B.gx : 0); o.gz = d * this.s; o.kind = s.stairs ? 'stairs' : s.kind; return true; }
  spot(i, a, b, off = 0) { const s = this.pr.segs[i], q = s.pt(a), p = this.P(s.u0 + q[0] + q[2] * off, b); return { p: [p[0], q[1] + q[3] * off, p[1]], n: [q[2] * this.c, q[3], q[2] * this.s] }; }
  lip(i, kind = 'coping') { const s = this.pr.segs[i], y = s.y1, a = this.P(s.u0 + s.W, this.w0), b = this.P(s.u0 + s.W, this.w1); return rail(kind, [[a[0], y, a[1]], [b[0], y, b[1]]]); }
  start(i, kind = 'coping') { const s = this.pr.segs[i], y = s.f(0), a = this.P(s.u0, this.w0), b = this.P(s.u0, this.w1); return rail(kind, [[a[0], y, a[1]], [b[0], y, b[1]]]); }
  side(is, w, kind = 'ledge') { const pts = []; for (const i of is) { const s = this.pr.segs[i]; if (!pts.length) { const p = this.P(s.u0, w); pts.push([p[0], s.f(0), p[1]]); } const p = this.P(s.u0 + s.W, w); pts.push([p[0], s.y1, p[1]]); } return rail(kind, pts); }
  mesh(G) { const { w0, w1, c, s: sn } = this, W = w1 - w0, sideCol = this.o.side || C.plum, wn = [-sn, 0, c];
    this.pr.segs.forEach((s, i) => {
      if (s.stairs) { const N = s.stairs, up = s.f(s.W) > s.f(0), lo = Math.min(s.f(0), s.f(s.W)), H = Math.abs(s.f(s.W) - s.f(0)) / N, D = s.W / N;
        for (let k = 0; k < N; k++) { const y = lo + H * (up ? k + 1 : N - k), a = this.P(s.u0 + k * D, w0), v = [c * D, 0, sn * D], w = [-sn * W, 0, c * W]; G.rect([a[0], y - .06, a[1]], v, w, [0, 1, 0], k % 2 ? C.cream : C.peach, 0);
          const f = this.P(s.u0 + (up ? k : k + 1) * D, w0); G.rect([f[0], y - H - .06, f[1]], [0, H, 0], w, up ? [-c, 0, -sn] : [c, 0, sn], C.plum, 0); } }
      else { const nj = 1; G.grid(s.n, nj, (a, b) => { const q = this.spot(i, a, w0 + b * W); return { p: q.p, n: q.n, e: [a * s.len, (1 - a) * s.len, b * W, (1 - b) * W], u: w0 + b * W, v: s.u0 + a * s.len }; }, s.color, s.kind); }
      for (const e of [0, 1]) { const w = e ? w1 : w0, n = e ? wn : wn.map(v => -v), U = this.pr.W; if (Math.max(s.f(0), s.y1) < .01) continue;
        G.grid(s.n, 1, (a, t) => { const q = s.pt(a), p = this.P(s.u0 + q[0], w), y = q[1] * t, u = s.u0 + q[0]; return { p: [p[0], y, p[1]], n, e: [u, U - u, y, q[1] - y], u, v: y }; }, sideCol, 0); }
    });
    const S = this.pr.segs, y0 = S[0].f(0), L = S[S.length - 1], y1 = L.y1, w = [-sn * W, 0, c * W];
    if (y0 > .01) { const a = this.P(0, w0); G.rect([a[0], 0, a[1]], w, [0, y0, 0], [-c, 0, -sn], sideCol, 0); }
    if (y1 > .01) { const a = this.P(this.pr.W, w0); G.rect([a[0], 0, a[1]], w, [0, y1, 0], [c, 0, sn], sideCol, 0); }
  }
}
class Radial {             // a profile swept around a centre. dir 1 = rises going outward, -1 = rises toward the centre
  constructor(cx, cz, r0, a0, segs, o = {}) { Object.assign(this, { cx, cz, r0, a0, o }); this.pr = profile(segs); this.dir = o.dir || 1; this.base = lay; features.push(this); }  // covers a quarter turn starting at a0 degrees
  h(x, z, o) { const dx = x - this.cx, dz = z - this.cz, a = this.a0 * D2, c = Math.cos(a), s = Math.sin(a), p = dx * c + dz * s, q = -dx * s + dz * c; if (p < 0 || q < 0) return false;
    const R = Math.hypot(dx, dz); let u = this.dir > 0 ? R - this.r0 : this.r0 - R; const B = this.o.box; if (u < 0) return false;
    if (u > this.pr.W) { if (!B || x < B[0] || x > B[1] || z < B[2] || z > B[3]) return false; u = this.pr.W; }
    if (B && (x < B[0] || x > B[1] || z < B[2] || z > B[3])) return false;
    const g = this.pr.at(u), S = this.base, y = g.f(u - g.u0) + (S ? S(x, z) : 0); if (y <= o.h) return false; const d = u >= this.pr.W ? 0 : g.d(u - g.u0) * this.dir; o.h = y; o.gx = (R > 1e-4 ? d * dx / R : 0) + (S ? S.gx : 0); o.gz = R > 1e-4 ? d * dz / R : 0; o.kind = g.kind; return true; }
  P(u, t) { const R = this.dir > 0 ? this.r0 + u : this.r0 - u, a = (this.a0 + t * 90) * D2; return [this.cx + Math.cos(a) * R, this.cz + Math.sin(a) * R, Math.cos(a), Math.sin(a)]; }
  spot(i, a, t, off = 0) { const s = this.pr.segs[i], q = s.pt(a), p = this.P(s.u0 + q[0], t), n = [q[2] * p[2] * this.dir, q[3], q[2] * p[3] * this.dir]; return { p: [p[0] + n[0] * off, q[1] + n[1] * off, p[1] + n[2] * off], n }; }
  lip(i) { const s = this.pr.segs[i], pts = []; for (let k = 0; k <= 10; k++) { const p = this.P(s.u0 + s.W, k / 10); pts.push([p[0], s.y1, p[1]]); } return rail('coping', pts); }
  mesh(G) { const M = 12; this.pr.segs.forEach((s, i) => { const R = Math.max(1, this.dir > 0 ? this.r0 + s.u0 + s.W / 2 : this.r0 - s.u0 - s.W / 2), L = R * Math.PI / 2;
      G.grid(s.n, M, (a, t) => { const q = this.spot(i, a, t); return { p: q.p, n: q.n, e: [a * s.len, (1 - a) * s.len, 9, 9], u: t * L, v: s.u0 + a * s.len }; }, s.color, s.kind);
      if (this.o.caps) for (const t of [0, 1]) { const an = (this.a0 + t * 90) * D2, n = t ? [-Math.sin(an), 0, Math.cos(an)] : [Math.sin(an), 0, -Math.cos(an)]; G.grid(s.n, 1, (a, b) => { const q = s.pt(a), p = this.P(s.u0 + q[0], t), y = q[1] * b; return { p: [p[0], y, p[1]], n, e: [9, 9, y, q[1] - y], u: s.u0 + q[0], v: y }; }, C.plum, 0); } });
    const B = this.o.box; if (B && this.dir > 0) { const pts = []; for (let k = 0; k <= M; k++) { const p = this.P(this.pr.W, k / M); pts.push([p[0], p[1]]); } const e = pts[M], f = pts[0]; // fill the deck out to the box corner
      const cx = Math.cos((this.a0 + 45) * D2) > 0 ? B[1] : B[0], cz = Math.sin((this.a0 + 45) * D2) > 0 ? B[3] : B[2]; const L = this.pr.segs[this.pr.segs.length - 1];
      const horizontal = Math.abs(Math.cos(this.a0 * D2)) > .5; pts.push(horizontal ? [e[0], cz] : [cx, e[1]], [cx, cz], horizontal ? [cx, f[1]] : [f[0], cz]); G.poly(pts, [], L.y1, C.cream, 0); } }
}

/* ----- the raised deck with the peanut bowl ----- */
const BOWL = { y: 2.25, x0: -X, x1: -3, z0: -Z, z1: -5, A: [-22, -14.7, 6.3], B: [-11, -14.4, 5.1], w: 2.9, deep: 3.3, shallow: 2.4 };
export function bowlSD(x, z) { const { A, B } = BOWL, p = x - A[0], q = z - A[1], r = x - B[0], s = z - B[1], a = Math.sqrt(p * p + q * q) - A[2], b = Math.sqrt(r * r + s * s) - B[2], k = 3.2, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }
const bowlH = (x, z) => { const d = -bowlSD(x, z); if (d <= 0) return BOWL.y; const t = T.MathUtils.smoothstep(x, -21, -12), D = BOWL.deep + (BOWL.shallow - BOWL.deep) * t, q = 1 - Math.min(1, d / BOWL.w), S = .8, m2 = 1 - (1 - S) ** 2; return BOWL.y - D * (1 - (1 - Math.sqrt(1 - q * q * m2)) / S); };
const bowl = { h(x, z, o) { if (x > BOWL.x1 || z > BOWL.z1) return false; o.h = bowlH(x, z); o.kind = 0; if (bowlSD(x, z) < 0) { const e = .004; o.gx = (bowlH(x + e, z) - bowlH(x - e, z)) / (2 * e); o.gz = (bowlH(x, z + e) - bowlH(x, z - e)) / (2 * e); } else o.gx = o.gz = 0; return true; },
  outline(d) { const pts = [], N = 72, { A, B } = BOWL; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = [(A[0] + B[0]) / 2 + Math.cos(a) * 14, -14.5 + Math.sin(a) * 11]; let x = c[0], z = c[1];
      for (let k = 0; k < 60; k++) { const s = bowlSD(x, z), e = .01, gx = (bowlSD(x + e, z) - bowlSD(x - e, z)) / .02, gz = (bowlSD(x, z + e) - bowlSD(x, z - e)) / .02, l = Math.hypot(gx, gz) || 1; x -= gx / l * s * .8; z -= gz / l * s * .8; }
      if (d) { const M = 24; for (let k = 0; k < M; k++) { const e = .01, gx = (bowlSD(x + e, z) - bowlSD(x - e, z)) / .02, gz = (bowlSD(x, z + e) - bowlSD(x, z - e)) / .02, l = Math.hypot(gx, gz) || 1; x -= gx / l * d / M; z -= gz / l * d / M; } }
      pts.push([x, z]); } return pts; },
  mesh(G) { const R = 11, rings = []; for (let k = 0; k <= R; k++) rings.push(this.outline(BOWL.w * k / R)); const N = rings[0].length, o = {};
    G.grid(R, N, (a, b) => { const p = rings[Math.round(a * R)][Math.round(b * N) % N]; o.h = -9; this.h(p[0] * .9999, p[1], o); const l = Math.hypot(o.gx, 1, o.gz), k = Math.round(a * R) === 0; if (k) { const q = rings[1][Math.round(b * N) % N], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); return { p: [p[0], BOWL.y, p[1]], n: [dx / L * .97, .24, dz / L * .97], u: b * 60, v: 0 }; } return { p: [p[0], o.h, p[1]], n: [-o.gx / l, 1 / l, -o.gz / l], u: b * 60, v: a * 4 }; }, C.slate, 0);
    const s = .55, q = (x, z) => { o.h = -9; this.h(x, z, o); const l = Math.hypot(o.gx, 1, o.gz); return { p: [x, o.h - .012, z], n: [-o.gx / l, 1 / l, -o.gz / l], u: x, v: z }; };
    for (let x = -30; x < -4; x += s) for (let z = -23; z < -6; z += s) if (bowlSD(x + s / 2, z + s / 2) < -BOWL.w + .75) G.grid(1, 1, (a, b) => q(x + a * s, z + b * s), C.slate, 0);
    G.poly([[BOWL.x0, BOWL.z0], [BOWL.x1, BOWL.z0], [BOWL.x1, BOWL.z1], [BOWL.x0, BOWL.z1]], [rings[0]], BOWL.y, C.cream, 0);
    G.rect([BOWL.x0, 0, BOWL.z1], [30, 0, 0], [0, BOWL.y, 0], [0, 0, 1], C.peach, 0); G.rect([BOWL.x1, 0, BOWL.z0], [0, 0, 19], [0, BOWL.y, 0], [1, 0, 0], C.peach, 0); } };

/* ----- a park-sized concrete bowl: round pods and channels melted together, with ramps out to the deck ----- */
const seg = (x, z, s) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1]; if (!dx && !dz) return { t: 0, d: Math.sqrt((x - s.a[0]) ** 2 + (z - s.a[1]) ** 2) }; const t = ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1), u = Math.min(1, Math.max(0, t)); return { t, d: Math.sqrt((x - s.a[0] - dx * u) ** 2 + (z - s.a[1] - dz * u) ** 2) }; };
const ss = T.MathUtils.smoothstep;
class Pool {
  constructor(o) { Object.assign(this, { top: () => o.Y, slope: 0 }, o); features.push(this); const pts = this.pts = []; let [x, z] = o.from; const n = {}; for (let i = 0; i < 80; i++) { this.g(x, z, n); const d = this.sd(x, z) * .8; x -= n.x * d; z -= n.z * d; }
    const x0 = x, z0 = z, st = .4; for (let i = 0; i < 2000; i++) { pts.push([x, z]); this.g(x, z, n); x += -n.z * st; z += n.x * st; for (let k = 0; k < 3; k++) { this.g(x, z, n); const d = this.sd(x, z) * .8; x -= n.x * d; z -= n.z * d; } if (i > 8 && Math.hypot(x - x0, z - z0) < st * .8) break; } }   // walk round the lip once
  // how far a place is from the lip, below 0 inside. Asked hundreds of thousands of times while a park is drawn, so the numbers are laid out once and it avoids Math.hypot, which is slow
  sd(x, z) { let F = this.fast; if (!F) { F = this.fast = new Float64Array(this.shapes.length * 6); this.shapes.forEach((s, i) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1]; F.set([s.a[0], s.a[1], dx, dz, dx * dx + dz * dz || 1, s.r], i * 6); }); }
    const K = this.k; let m = 1e9; for (let i = 0; i < F.length; i += 6) { const px = x - F[i], pz = z - F[i + 1], dx = F[i + 2], dz = F[i + 3]; let t = (px * dx + pz * dz) / F[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ez = pz - dz * t, d = Math.sqrt(ex * ex + ez * ez) - F[i + 5], g = m > d ? m - d : d - m; if (d < m) m = d; if (g < K) { const h = (K - g) / K; m -= h * h * K * .25; } } return m; }
  g(x, z, n) { const e = .01, a = this.sd(x + e, z) - this.sd(x - e, z), b = this.sd(x, z + e) - this.sd(x, z - e), l = Math.sqrt(a * a + b * b) || 1; n.x = a / l; n.z = b / l; return n; }
  depth(x, z) { let D = this.deep(x, z); for (const s of this.shapes) if (s.out) { const q = seg(x, z, s); if (q.t > 0) D *= 1 - ss(q.t, .25, 1) * (1 - ss(q.d, s.r + 1, s.r + 4)); } return D; }
  y(x, z) { const d = -this.sd(x, z); if (d <= 0) return this.top(x, z); const q = 1 - Math.min(1, d / this.w), S = .8, m2 = 1 - (1 - S) ** 2; let y = this.top(x, z) - this.depth(x, z) * (1 - (1 - Math.sqrt(1 - q * q * m2)) / S); for (const b of this.bumps) y += b.h * (1 - ss(Math.hypot(x - b.x, z - b.z), b.r0, b.r1)); return y; }
  h(x, z, o) { o.h = this.y(x, z); o.kind = 0; if (this.sd(x, z) < 0) { const e = .004; o.gx = (this.y(x + e, z) - this.y(x - e, z)) / (2 * e); o.gz = (this.y(x, z + e) - this.y(x, z - e)) / (2 * e); } else { o.gx = this.slope; o.gz = 0; } return true; }
  copings() { const N = this.pts.length, ok = this.pts.map(p => this.depth(p[0], p[1]) > 1.1), s = ok.findIndex((v, i) => v && !ok[(i + N - 1) % N]); let run = []; for (let i = 0; i <= N; i++) { const k = (s + i) % N; if (ok[k] && i < N) run.push([this.pts[k][0], this.top(...this.pts[k]), this.pts[k][1]]); else { if (run.length > 6) rail('coping', run); run = []; } } }
  inward(p, dist) { let x = p[0], z = p[1], last = 0; const n = {}, st = .05; for (let k = 0; k < dist / st - .01; k++) { this.g(x, z, n); const a = x - n.x * st, b = z - n.z * st, d = this.sd(a, b); if (d > last) break; x = a; z = b; last = d; } return [x, z]; }   // stops at the middle of narrow channels
  near(x, z) { let b = 0, bd = 1e9; this.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = i; } }); return b; }
  spot(i, along, down) { // a place on the wall: metres along the lip from point i, metres down the curve
    const N = this.pts.length, f = i + along / .4, a = Math.floor(f), t = f - a, p = this.pts[(a % N + N) % N], q = this.pts[((a + 1) % N + N) % N], o = {}, n = {}; let x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, y = this.top(x, z), done = 0, st = .03;
    for (let k = 0; k < 200 && done < down; k++) { this.g(x, z, n); x -= n.x * st; z -= n.z * st; const v = this.y(x, z); done += Math.hypot(st, v - y); y = v; } this.h(x, z, o); const l = Math.hypot(o.gx, 1, o.gz); return { p: [x - o.gx / l * .02, o.h + .02 / l, z - o.gz / l * .02], n: [-o.gx / l, 1 / l, -o.gz / l] }; }
  mesh(G) { const N = this.pts.length, R = 14, off = k => this.w * (k / R) ** 1.5, rings = Array.from({ length: R + 1 }, () => []), nn = {}; for (const p of this.pts) { let q = p, d = 0, stop = false; rings[0].push(p); for (let k = 1; k <= R; k++) { const n = Math.max(1, Math.round((off(k) - off(k - 1)) / .12)), st = (off(k) - off(k - 1)) / n; for (let i = 0; i < n && !stop; i++) { this.g(q[0], q[1], nn); const a = [q[0] - nn.x * st, q[1] - nn.z * st], e = this.sd(a[0], a[1]); if (e > d) stop = true; else { q = a; d = e; } } rings[k].push(q); } } const o = {}, at = (k, j) => { const p = rings[k][j % N], a = k ? p : this.inward(p, .012); this.h(a[0], a[1], o); const l = Math.hypot(o.gx, 1, o.gz); return { p: [p[0], k ? o.h : this.top(...p), p[1]], n: [-o.gx / l, 1 / l, -o.gz / l], u: j * .4, v: k * .35 }; };
    const band = (k0, k1, col) => G.grid(k1 - k0, N, (a, b) => at(k0 + Math.round(a * (k1 - k0)), Math.round(b * N)), col, 0); band(0, 1, this.tile || C.teal); band(1, R, C.slate);
    const s = .55, seen = new Map(), q = (x, z) => { const key = Math.round(x * 1000) * 1e6 + Math.round(z * 1000); let v = seen.get(key); if (!v) { this.h(x, z, o); const l = Math.hypot(o.gx, 1, o.gz); v = { p: [x, o.h - .012, z], n: [-o.gx / l, 1 / l, -o.gz / l], u: x, v: z }; seen.set(key, v); } return { ...v, p: [...v.p] }; };
    for (let x = -X; x < X; x += s) for (let z = -Z; z < Z; z += s) if (this.sd(x + s / 2, z + s / 2) < -this.w + .75) G.grid(1, 1, (a, b) => q(x + a * s, z + b * s), C.slate, 6);
    const t = .27, lay = (x, z) => { const v = q(x, z); v.p[1] -= .07; return v; }; for (let x = -X; x < X; x += t) for (let z = -Z; z < Z; z += t) { const a = x + t / 2, b = z + t / 2, d = this.sd(a, b); if (d > -this.w + .4 && (d < -.9 || d < -.45 && Math.hypot(this.sd(a + .05, b) - this.sd(a - .05, b), this.sd(a, b + .05) - this.sd(a, b - .05)) < .085)) G.grid(1, 1, (a, b) => lay(x + a * t, z + b * t), C.slate, 0); }   // a lining just under the walls, so nothing shows through where channels meet
    const k0 = G.k.length; G.poly([[-X, -Z], [X, -Z], [X, Z], [-X, Z]], [this.pts], 0, C.cream, 6); for (let i = k0; i < G.k.length; i++) G.p[i * 3 + 1] = this.top(G.p[i * 3], G.p[i * 3 + 2]); }
}

/* ----- a half-pipe whose walls grow taller in the middle ----- */
const STEEP = .85, TURN = Math.acos(1 - STEEP), SW = Math.sin(TURN);
class Pipe {               // cx: distance from the middle to the coping. lo, hi: wall heights. mid: half length of the tall part. run: length of the slopes up to it
  constructor(o) { Object.assign(this, o); features.push(this); }
  tall(z) { return 1 - ss(Math.abs(z), this.mid, this.mid + this.run); }
  H(z, s = -1) { const h = this.lo + (this.hi - this.lo) * this.tall(z); return this.wall ? this.wall(z, s, h) : h; }   // s: -1 left wall, 1 right wall. wall: other heights further on
  y(a, H) { const r = H / STEEP, u = a - this.cx + r * SW; return u <= 0 ? 0 : a >= this.cx ? H : r - Math.sqrt(Math.max(1e-6, r * r - u * u)); }
  h(x, z, o) { const a = Math.abs(x), s = x < 0 ? -1 : 1, H = this.H(z, s), y = this.y(a, H); if (y <= o.h && a > this.cx - H) return false; o.h = y; o.kind = a < this.cx ? 1 : 0; const r = H / STEEP, u = a - this.cx + r * SW, e = .01; o.gx = u > 0 && a < this.cx && H > .05 ? Math.sign(x) * u / Math.sqrt(Math.max(1e-6, r * r - u * u)) : 0; o.gz = y > 0 ? (this.y(a, this.H(z + e, s)) - this.y(a, this.H(z - e, s))) / (2 * e) : 0; return true; }
  len(z, s) { return this.H(z, s) / STEEP * TURN; }
  get z1() { return this.end || Z; }
  spot(s, a, z, off = 0) { const H = this.H(z, s), r = H / STEEP, t = a * TURN, n = [-s * Math.sin(t), Math.cos(t), 0]; return { p: [s * (this.cx - r * SW + r * Math.sin(t)) + n[0] * off, r * (1 - Math.cos(t)) + n[1] * off, z], n }; }
  lip(s) { const pts = []; const a = -(this.start || Z), b = this.z1, n = Math.round((b - a) / .8); for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n, h = this.H(z, s); if (h > 1.2) pts.push([s * this.cx, h, z]); } return rail('coping', pts); }
  mesh(G) { const N = this.end ? 110 : 72, z0 = -(this.start || Z), D = this.z1 - z0, out = this.out || X, zz = b => z0 + b * D; for (const s of [-1, 1]) {
      G.grid(14, N, (a, b) => { const z = zz(b), q = this.spot(s, a, z), L = this.len(z, s); return { ...q, e: [a * L, (1 - a) * L, b * D, (1 - b) * D], u: z, v: a * L }; }, this.col || C.wood, this.col ? 0 : 1);
      G.grid(1, N, (a, b) => { const z = zz(b), w = out - this.cx; return { p: [s * (this.cx + a * w), this.H(z, s), z], n: [0, 1, 0], e: [a * w, (1 - a) * w, 9, 9], u: z, v: a * w }; }, this.top || C.cream, 0); }
    G.grid(1, N, (a, b) => { const z = zz(b), l = -this.cx + this.H(z, -1) / STEEP * SW, r = this.cx - this.H(z, 1) / STEEP * SW, x = l + a * (r - l); return { p: [x, 0, z], n: [0, 1, 0], e: [9, 9, 9, 9], u: z, v: x }; }, this.col || C.wood, this.col ? 0 : 1); }
}
/* ----- a flat-topped pyramid ----- */
class Pyramid { constructor(x0, x1, z0, z1, H, s, o = {}) { Object.assign(this, { x0, x1, z0, z1, H, s, o }); this.base = lay; features.push(this); }
  h(x, z, o) { const k = this.H / this.s, S = [x - this.x0, this.x1 - x, z - this.z0, this.z1 - z], m = Math.min(...S); if (m < 0) return false; const B = this.base, y = Math.min(this.H, m * k) + (B ? B(x, z) : 0); if (y <= o.h) return false; o.h = y; const i = m * k >= this.H ? -1 : S.indexOf(m); o.gx = (i === 0 ? k : i === 1 ? -k : 0) + (B ? B.gx : 0); o.gz = i === 2 ? k : i === 3 ? -k : 0; o.kind = 0; return true; }
  mesh(G) { const { x0, x1, z0, z1, H, s } = this, l = Math.hypot(H, s), col = this.o.color || C.orange, side = (a, b, A, B2, n) => G.grid(1, 1, (u, v) => { const L = a.map((q, i) => q + (b[i] - q) * u), T2 = A.map((q, i) => q + (B2[i] - q) * u), w = Math.hypot(b[0] - a[0], b[1] - a[1]); return { p: [L[0] + (T2[0] - L[0]) * v, H * v, L[1] + (T2[1] - L[1]) * v], n, e: [u * w, (1 - u) * w, v * l, (1 - v) * l], u: u * w, v: v * l }; }, col, 0), a = [x0, z0], b = [x1, z0], c = [x1, z1], d = [x0, z1], A = [x0 + s, z0 + s], B = [x1 - s, z0 + s], E = [x1 - s, z1 - s], F = [x0 + s, z1 - s], h = H / l, g = s / l;
    side(a, b, A, B, [0, g, -h]); side(b, c, B, E, [h, g, 0]); side(c, d, E, F, [0, g, h]); side(d, a, F, A, [-h, g, 0]); G.rect([A[0], H, A[1]], [B[0] - A[0], 0, 0], [0, 0, F[1] - A[1]], [0, 1, 0], C.cream, 0); }
}
export const sit = (e, q) => e.base ? { ...q, p: [q.p[0], q.p[1] + e.base(q.p[0], q.p[2]), q.p[2]] } : q;   // a spot on a piece that stands on a slope

/* ---------- build the layouts ---------- */
export const M = {};          // named pieces, used for placing murals
const box = (x0, x1, z0, z1, y, o) => { const e = new Extrude(x0, 0, 0, z0, z1, [flat(y, x1 - x0, o)], o); e.box = [x0, x1, z0, z1, y]; return e; };
const boxEdges = (x0, x1, z0, z1, y, s = 'nsew') => { if (s.includes('n')) rail('ledge', [[x0, y, z0], [x1, y, z0]]); if (s.includes('s')) rail('ledge', [[x0, y, z1], [x1, y, z1]]); if (s.includes('w')) rail('ledge', [[x0, y, z0], [x0, y, z1]]); if (s.includes('e')) rail('ledge', [[x1, y, z0], [x1, y, z1]]); };
function city() {
  X = 33; Z = 24; rim = 7; LOOK = { back: 4.6, front: 2.9, side: 3.9, base: 0, lot: -4 };
  // Letter spots for B-A-R-K: over the bowl, on the platform rail, high above the half-pipe wall, on the front-right corner
  LETTERS = [['B', -16.5, 3.3, -14.5], ['A', -3, 2.8, 4.75], ['R', 31, 5.1, -19], ['K', 28.1, 3.9, 19.1]]; SPAWN = { x: 9, z: 16, dx: 0, dz: -1 }; MENU = { x: 8.85, z: 11.3 };
  features.push(bowl); bowl.own = true; M.bowl = bowl; rail('coping', bowl.outline(0).map(p => [p[0], BOWL.y, p[1]]), { closed: true });
  const q = 2.25, W = arcUp(0, q, .8).W;
  M.drops = new Extrude(0, 2.05, -90, -X, -21, [arcUp(0, 1.1, .5, { color: C.slate, kind: 0 }), flat(1.1, 3.2, { color: C.floor }), arcUp(1.1, 1.15, .5, { color: C.slate2, kind: 0 })]); M.drops.oz = -5 + M.drops.pr.W; M.drops.lip(0); M.drops.lip(2);
  M.stairs = new Extrude(0, -.5, -90, -19, -14, [line(0, q, 4.5, { stairs: 9 })]);
  M.hubba = new Extrude(0, -.3, -90, -14, -13.3, [line(.45, q + .45, 4.7, { color: C.orange })]); M.hubba.side([0], -13.3); M.hubba.side([0], -14);
  M.handrail = rail('rail', [[-16.5, q + .75, -6.4], [-16.5, q + .75, -5], [-16.5, .75, -.5], [-16.5, .75, .5]]);
  M.platform = new Extrude(-12, 0, 0, 3, 6.5, [line(0, .9, 3.5, { color: C.orange }), flat(.9, 11), line(.9, 0, 3.5, { color: C.orange })]); M.platform.side([0, 1, 2], 3); M.platform.side([0, 1, 2], 6.5);
  rail('rail', [[-11.6, .7, 4.75], [-8.5, 1.45, 4.75], [2.5, 1.45, 4.75], [5.6, .7, 4.75]]);
  M.wedge = new Extrude(3.5, 0, 180, 5.5, 9, [line(0, q, 6.5, { color: C.orange })]); M.wedge.side([0], 5.5); M.wedge.side([0], 9);
  M.roomLeft = new Extrude(-3 + W, 0, 180, 9, 17.25, [arcUp(0, q, .8)]); const rl = M.roomLeft.lip(0);
  M.roomBack = new Extrude(0, -22 + W, -90, 1.75, 15, [arcUp(0, q, .8), flat(q, 2)]); const rb = M.roomBack.lip(0);
  M.roomCorner = new Radial(1.75, -17.25, 4.75 - W, 180, [arcUp(0, q, .8, { color: C.wood2 })], { box: [-3, 1.75, -24, -17.25] }); join(rl, M.roomCorner.lip(0), rb);
  M.half = new Extrude(15, 0, 0, -24, -14, [flat(3.6, 1.5), arcDown(0, 3.6, .85), flat(0.001, 18 - 3 - 2 * arcUp(0, 3.6, .85).W, { color: C.wood, kind: 1 }), arcUp(0, 3.6, .85), flat(3.6, 1.5)], { side: C.orange }); M.half.start(1); M.half.lip(3);
  M.box = box(11, 16, -3, 1, .75, { side: C.slate2 }); boxEdges(11, 16, -3, 1, .75);
  M.low = box(-X, -26, 15, Z, .6, { side: C.orange }); rail('ledge', [[-X, .6, 15], [-26, .6, 15]]); rail('ledge', [[-26, .6, 15], [-26, .6, Z]]);
  M.hip = new Radial(-13, 23.99, 4.5, 180, [arcUp(0, 1.5, .5), flat(1.5, 1.4, { color: C.orange }), line(1.5, 0, 3.4)], { caps: true }); M.hip.lip(0); M.hip.lip(1);
  const f = 1.8, F = arcUp(0, f, .8).W, blk = { color: C.wood2 };
  M.block = new Extrude(0, 20 - F, 90, -7, 7, [arcUp(0, f, .8, blk), flat(f, 4, { color: C.orange })]); M.block.lip(0);
  M.blockL = new Extrude(-7 - F, 0, 0, 20, Z, [arcUp(0, f, .8, blk)]); M.blockL.lip(0); M.blockR = new Extrude(7 + F, 0, 180, -Z, -20, [arcUp(0, f, .8, blk)]); M.blockR.lip(0);
  new Radial(-7, 20, F, 180, [arcUp(0, f, .8, blk)], { dir: -1 }); new Radial(7, 20, F, 270, [arcUp(0, f, .8, blk)], { dir: -1 });
  rail('rail', bend([[0, .6, 15], [0, .6, 9.3], [-23, .6, 9.3], [-29.5, .6, 4]]), { bent: true });               // long rail past the platform to the drops
  rail('rail', bend([[15.6, .6, 14.6], [18, .6, 7], [18, .6, -11], [1.5, .6, -11]]), { bent: true });                  // long rail round the right side to the back ramps
  M.right = new Extrude(29.5 - W, 0, 0, 9, 15.25, [arcUp(0, q, .8), flat(q, 3.5, { color: C.orange })]); const fr = M.right.lip(0);
  M.front = new Extrude(0, 20.5 - W, 90, -24.25, -15, [arcUp(0, q, .8), flat(q, 3.5, { color: C.orange })]); const ff = M.front.lip(0);
  M.frontCorner = new Radial(24.25, 15.25, 5.25 - W, 0, [arcUp(0, q, .8, { color: C.wood2 })], { box: [24.25, X, 15.25, Z] }); join(fr, M.frontCorner.lip(0), ff);
  M.curb = box(32.1, X, -12, 6, .35, { side: C.yellow }); rail('ledge', [[32.1, .35, -12], [32.1, .35, 6]]);
  M.kicker = new Extrude(0, -9.5, 90, -28.5, -25, [line(0, 1, 2.8, { color: C.pink })], { side: C.plum });
  M.kicker2 = new Extrude(0, 4.2, -90, 20, 23.5, [line(0, 1, 2.8, { color: C.teal }), flat(1, 1.6), line(1, 0, 2.8, { color: C.teal })], { side: C.plum }); M.kicker2.side([0, 1, 2], 20); M.kicker2.side([0, 1, 2], 23.5);
  M.block2 = box(24.5, 28.5, 5.6, 6.2, .4, { side: C.yellow }); rail('ledge', [[24.5, .4, 5.9], [28.5, .4, 5.9]]);
}
function bigBowl() {
  X = 38; Z = 27; rim = 10; const Y = 3.4; LOOK = { back: Y + 3.4, front: Y + 2.2, side: Y + 2.8, base: Y - 1, lot: -.6 };
  const c = (x, z, r) => ({ a: [x, z], b: [x, z], r }), link = (a, b, r) => ({ a, b, r }), out = (a, b) => ({ a, b, r: 3.3, out: true });
  M.pool = new Pool({ own: true, Y, w: 2.9, k: 5, from: [2, 9], deep: x => 3.4 - .7 * ss(x, -13, -3), bumps: [{ x: 2, z: 0, h: 1, r0: 1.1, r1: 4.4 }],
    shapes: [c(2, 0, 9.5), c(-16, -5, 9), c(18, 6, 8), c(7, -14, 6.4), c(-8, 13, 6.4), link([2, 0], [-16, -5], 4.4), link([2, 0], [18, 6], 4.4), link([2, 0], [7, -14], 4.2), link([2, 0], [-8, 13], 4.2),   // five pods round a volcano
      out([20, 8], [33, 17]), out([-19, -8], [-32, -17]), out([9, -16], [24, -20]), out([-10, 14], [-26, 18])] });                                                                                 // four ramps out to the deck
  M.pool.copings(); rail('rail', bend([[-1, Y + .6, 22], [14, Y + .6, 18.5], [21, Y + .6, 22.5], [29, Y + .6, 22.5]]), { bent: true }); rail('rail', bend([[-3, Y + .6, -22.5], [-14, Y + .6, -22.5], [-20, Y + .6, -18.5], [-24, Y + .6, -21.5]]), { bent: true });
  LETTERS = [['B', -24.3, Y + 1.2, -5], ['A', 5, Y + 1.1, -19.6], ['R', 22, Y + 1.1, -.4], ['K', -7, Y + 1.1, 18.7]]; SPAWN = { x: 3, z: 5, dx: -.94, dz: -.34 }; MENU = { x: -16, z: -7 };
}
// level 30 and park 9: taller than the Halfpipe, all gold, above the clouds. Everything falls a little slower here
// The halfpipe of the finals. Its left wall goes on past the end and grows into a giant quarter pipe. A mega ramp drops in from a tower across from it: roll in, a gap, a landing, and up the wall. Turn right there and you are in the halfpipe.
// x: 0 is the middle of the halfpipe. The mega ramp comes from the right, at z = LANE
function goldPipe() { const tall = 22.2, gap = 24, long = 21; X = 97; Z = 41.6; rim = 34; const lo = 4.3, hi = 5.9, big = 9, W = 12.6, L = 24.6, cx = W - 2.7, lane = 34.5, w = 4.5; CFG.gravity = FALL * .86; LOOK = { back: 1.1, front: 1.1, side: hi + .5, base: 0, lot: -7 };
  AREA = [[-W, W, -L, Z], [W - 1, X, lane - w, lane + w]];
  const o = { color: '#ffc43a', side: '#fff0c4' }, P = M.pipe = new Pipe({ cx, lo, hi, mid: 8.6, run: 6.6, col: '#ffc43a', top: '#fff3cf', start: L, end: Z, out: W, wall: (z, s, h) => s < 0 ? h + (big - lo) * ss(z, 18.5, 28.5) : h * (1 - ss(z, 15.5, 25.5)) }); P.lip(-1); P.lip(1);
  // from the top of the tower, in riding order. y: tall down to 3.7, up again to the edge. The slope behind the gap is long, so every dog that ollies lands on it. Without an ollie nobody gets across
  const roll = [flat(tall, 9.5, { color: '#fff3cf' }), curve(tall, 0, -1, 3, o), line(tall - 1.5, 6.7, tall - 8.2, o), curve(6.7, -1, 0, 6, o), curve(3.7, 0, .72, 7, { ...o, color: '#ffd76a' })], len = roll.reduce((a, s) => a + s.W, 0), edge = X - len; M.roll = new Extrude(X, lane, 180, -w, w, roll, o);
  const down = [flat(0, edge - gap - long - 12.6, o), curve(0, 0, .3, 4.5, o), line(.675, 4.725, 13.5, o), curve(4.725, .3, .12, 3, o)]; M.landing = new Extrude(12.6, lane, 0, -w, w, down, o); const top = edge - gap;
  M.roll.lip(4); M.landing.lip(3);
  // gap: nobody stays in it. far: past here you are on the mega ramp. home: where you go on after a fall there. cloud: soft clouds stop you when you ride back up the landing. slope: where the slope behind the gap ends. early: how long before the edge an ollie may come, it then waits for the edge. speed: rolling in is the same for every dog
  DROP = { gap: [top, edge], slope: top - long, tall, early: 9, far: 12.6, lane, home: { x: 0, z: 0, dx: 1, dz: 0 }, cloud: 14, push: 26, max: 26, speed: y => Math.sqrt(45 + 2 * CFG.gravity * CFG.slopeGravity * (tall - y)) };
  PACE = (x, z) => 1.06 + .1 * P.tall(z) + .5 * ss(z, 22, 28);   // extra speed under the giant wall
  LETTERS = [['B', -cx + .5, 6, -18.8], ['A', cx - .5, 7.8, -4], ['R', -cx + .5, 7.8, 4], ['K', cx - .5, 6, 14]]; SPAWN = { x: X - 7, z: lane, dx: -1, dz: 0 }; MENU = { x: 0, z: -1.6 };
}
// what holds the mega ramp up, and its fences. The riding surface is drawn by its pieces
function megaRamp(G, fence) { const R = M.roll, D = M.landing, w = 4.5; for (const k of [-1, 1]) { const z = DROP.lane + k * (w - .1), run = (E, a, b) => { const pts = []; for (let i = 0; i <= 14; i++) { const u = a + (b - a) * i / 14, p = E.P(u, 0), s = E.pr.at(u); pts.push([p[0], s.f(u - s.u0), z]); } fence(pts, .8); }; run(R, .1, R.pr.W - .1); run(D, 8, D.pr.W - .1); }
  const H = DROP.tall; fence([[X - .1, H, DROP.lane - w + .1], [X - .1, H, DROP.lane + w - .1]], .8); for (const x of [X - 1.5, X - 8.5]) for (const k of [-1, 1]) { G.add(new T.CylinderGeometry(.7, .85, H + 11.8, 14), new T.Matrix4().setPosition(x, H / 2 - 4.6, DROP.lane + k * (w + .9)), '#fff6dc', 3); G.add(new T.SphereGeometry(1.05, 14, 10), new T.Matrix4().setPosition(x, H + 1.8, DROP.lane + k * (w + .9)), C.yellow, 3); } }
// around it: clouds, golden palms, giant golden boards, ramps on clouds, the open gates behind
function heaven(G) { const at = (x, y, z, m = new T.Matrix4()) => m.setPosition(x, y, z), ball = (x, y, z, r, c = '#ffffff', k = .72) => G.add(new T.SphereGeometry(r, 14, 10), new T.Matrix4().makeScale(1.35, k, 1.1).setPosition(x, y, z), c, 3); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, W = ['#ffffff', '#fff4dc', '#ffe6d2'], X = 12.6, Z = 24.6, free = (x, z, r) => x < -20 || z < 24 - r || z > 48 + r;   // free: not in the way of the mega ramp
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, k = 1 + rnd() * .5, x = Math.cos(a) * (X + 7) * k, z = Math.sin(a) * (Z + 7) * k, y = -4.5 + rnd() * 3, r = 3.6 + rnd() * 2.6; if (z < 24) ball(x, y, z, r, W[i % 3]); }
  for (let i = 0; i < 50; i++) { const k = i % 2 ? 1 : -1, x = -16 + i * 2.4, r = 3.4 + rnd() * 2.4; ball(x, -5.4 + rnd() * 2, 34.5 + k * (i < 16 ? 12.5 : 9.5 + rnd() * 3), r, W[i % 3]); } for (let i = 0; i < 13; i++) ball(20 + i * 6, -6.5, 34.5, 5, W[i % 3]);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + .1, d = 52 + rnd() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d, y = -3 + rnd() * 13, r = 4 + rnd() * 3.5; if (!free(x, z, r * 1.5)) continue; ball(x, y, z, r, W[i % 3]); ball(x + r, y - r * .2, z + 1, r * .7, W[(i + 1) % 3]); ball(x - r, y - r * .25, z - 1, r * .75, W[(i + 2) % 3]); }
  for (const k of [-1, 1]) for (const z of [-20, -7, 7, 20]) { const x = k * (X + (k < 0 ? 3.6 : 4.2)); G.add(new T.CylinderGeometry(.62, .72, 13, 14), at(x, .5, z), '#fff6dc', 3); G.add(new T.BoxGeometry(2, .5, 2), at(x, 7.2, z), C.yellow, 3); G.add(new T.SphereGeometry(.75, 14, 10), at(x, 8.2, z), C.yellow, 3); }
  for (const k of [-1, 1]) { const z = -Z - 7, x0 = k * 8.2; G.add(new T.CylinderGeometry(1.1, 1.25, 20, 16), at(x0, 2, z), '#fff6dc', 3); G.add(new T.BoxGeometry(3.4, .8, 3.4), at(x0, 12.3, z), C.yellow, 3); G.add(new T.SphereGeometry(1.4, 16, 12), at(x0, 14, z), C.yellow, 3); for (let i = 0; i < 7; i++) { const u = .8 + i * .95, x = x0 - k * u * .52, y = 8 + Math.sin(i / 6 * 1.5) * 2.4; G.tube([[x, -3, z + u * .85], [x, y, z + u * .85]], .12, '#ffc21a'); G.add(new T.SphereGeometry(.24, 8, 6), at(x, y + .15, z + u * .85), '#ffe27a', 3); } for (const y of [1.6, 6.8]) G.tube([[x0, y, z], [x0 - k * 3.5, y, z + 5.7]], .14, '#ffc21a'); }
  const M4 = (x, y, z, ry, s = 1) => new T.Matrix4().makeRotationY(ry).scale(new T.Vector3(s, s, s)).setPosition(x, y, z), part = (g, m, x, y, z, c, r = new T.Matrix4()) => G.add(g, m.clone().multiply(r.setPosition(x, y, z)), c, 3), RX = () => new T.Matrix4().makeRotationX(Math.PI / 2), RZ = () => new T.Matrix4().makeRotationZ(Math.PI / 2);
  const deck = (x, y, z, ry, s) => { const m = M4(x, y, z, ry, s); part(new T.BoxGeometry(3, 8, .35), m, 0, 0, 0, '#ffc83a'); for (const k of [-1, 1]) { part(new T.CylinderGeometry(1.5, 1.5, .35, 22), m, 0, k * 4, 0, '#ffc83a', RX()); part(new T.BoxGeometry(2.6, .5, .5), m, 0, k * 3, .5, '#fff6dc'); for (const j of [-1, 1]) part(new T.CylinderGeometry(.62, .62, .6, 16), m, j * 1.45, k * 3, .8, '#e59a1c', RZ()); } part(new T.BoxGeometry(2, 1.8, .1), m, 0, 0, .2, '#fff6dc'); };
  for (const k of [-1, 1]) { deck(k * 17, 7.5, -Z - 11, -k * .35, 1.5); deck(k * (X + 17), 8, 6, -k * 1.57, 1.35); }
  for (const k of [-1, 1]) for (const z of [-15, 14]) { const m = M4(k * (X + 16), 0, z, k > 0 ? 0 : Math.PI, 1.5); for (let i = 0; i < 9; i++) { const a = i / 9 * 1.45, b = (i + 1) / 9 * 1.45, p = [-3 + 3.4 * Math.sin((a + b) / 2), 3.4 - 3.4 * Math.cos((a + b) / 2)]; part(new T.BoxGeometry(.6, .22, 4), m, p[0], p[1], 0, '#ffcf4a', new T.Matrix4().makeRotationZ((a + b) / 2)); part(new T.BoxGeometry(.42, p[1] + 1.4, 3.9), m, p[0] + .1, (p[1] - 1.5) / 2, 0, '#e8a02a'); } part(new T.BoxGeometry(2.4, 4.6, 4), m, 1.6, .75, 0, '#fff0cc'); for (const q of [-1.8, .4, 2.6]) ball(k * (X + 16 + q * 1.5), -2.2, z + 3, 3); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1.15, .5], [-1, .28], [1, -.28]].map(([a, b]) => [a * (X + 7), b * (Z + 3)])) { const h = 11 + rnd() * 3, l = x > 0 ? 1.4 : -1.4; G.tube([[x, -4, z], [x + l * .3, h * .5, z], [x + l, h, z]], .32, '#d9932a'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, f = (r, y) => [x + l + Math.cos(a) * r, h + y, z + Math.sin(a) * r]; G.tube([f(0, 0), f(1.5, .8), f(3, .5), f(4.2, -1)], .2, ['#ffd23e', '#ffc02e', '#ffe58a'][i % 3]); } G.add(new T.SphereGeometry(.5, 10, 8), at(x + l, h - .2, z), '#e59a1c', 3); } }
function halfPipe() { // 150 feet long. The middle third is taller, with smooth slopes up to it
  X = 10.4; Z = 22.86; rim = 13; const lo = 3.6, hi = 4.8, cx = X - 2.5; LOOK = { back: lo + 2.6, front: lo + 1.4, side: hi + .7, base: 0, lot: -.3 };
  const P = M.pipe = new Pipe({ cx, lo, hi, mid: 7.62, run: 6.2 }); P.lip(-1); P.lip(1); PACE = (x, z) => 1 + .13 * P.tall(z);   // a bit more speed under the tall walls, so you still get big air there
  LETTERS = [['B', -cx + .5, 5, -17.5], ['A', cx - .5, 6.4, -3.6], ['R', -cx + .5, 6.4, 3.6], ['K', cx - .5, 5, 17.5]]; SPAWN = { x: 0, z: 0, dx: 1, dz: 0 }; MENU = { x: 0, z: -1.6 };
}
// park 8: a halfpipe on the beach, seen from the side like a Journey level. The dog stays on the line z = 0. How it skates: CFG.lane and lane... in skater.js
function sunsetPipe() { X = 26; Z = 10; rim = 16; const H = 4.4, W = 13.2, cx = 10; LOOK = { back: 0, front: 0, side: 0, base: 0, lot: -.45 }; AREA = [[-W, W, -7, 3]];
  const P = M.pipe = new Pipe({ cx, lo: H, hi: H, mid: 30, run: 1, start: 7, end: 3, out: W }); P.lip(-1); P.lip(1); LANE = { top: H, edge: cx };
  LETTERS = [['B', -9.6, 5.9, 0], ['A', 9.6, 5.9, 0], ['R', -9.6, 7.9, 0], ['K', 9.6, 8.6, 0]]; SPAWN = { x: -3, z: 0, dx: 1, dz: 0 }; MENU = { x: 0, z: -.6 };
}
// around it: sand, the sea, the sun, palms, parasols and surfboards. Warm colors only: orange and deep red
function sunset(G, fence) { const at = (x, y, z, m = new T.Matrix4()) => m.setPosition(x, y, z), put = (g, x, y, z, c, m) => G.add(g, at(x, y, z, m), c, 3), P = M.pipe, W = P.out, lo = LOOK.lot, RED = '#a8382c', DARK = '#6e2430', OR = '#f0702a', CR = '#ffe3c2', SAND = '#e6a066'; let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (const [z, n] of [[3, 1], [-7, -1]]) for (const s of [-1, 1]) { G.grid(30, 1, (a, t) => { const x = 3.6 + (W - 3.6) * a, y = P.y(x, P.lo); return { p: [s * x, lo + (y - .03 - lo) * t, z + n * .01], n: [0, 0, n], e: [9, 9, t ? 0 : y - lo, t ? y - lo : 0], u: x, v: y * t }; }, RED, 0); G.rect([-3.7, lo, z + n * .01], [7.4, 0, 0], [0, -lo - .03, 0], [0, 0, n], RED, 0);
    if (n > 0) { for (const x of [7.6, 9.4, 11.3, W - .1]) { const y = P.y(x, P.lo); G.tube([[s * x, lo, z + .08], [s * x, y - .1, z + .08]], .09, DARK); } G.tube([[s * 9.4, lo + .2, z + .1], [s * 11.3, 3.6, z + .1]], .07, DARK); G.tube([[s * 11.3, lo + .2, z + .1], [s * (W - .1), 3.6, z + .1]], .07, DARK); } }
  for (const s of [-1, 1]) { G.rect([s * W, lo, -7], [0, 0, 10], [0, P.lo - lo, 0], [s, 0, 0], RED, 0); fence([[s * (W - .15), P.lo, -6.9], [s * (W - .15), P.lo, 2.9]], .95); fence([[s * (P.cx + .3), P.lo, -6.9], [s * (W - .15), P.lo, -6.9]], .95); }
  G.rect([-150, lo + .04, -24], [300, 0, 0], [0, 0, -150], [0, 1, 0], '#b03c30', 0); for (let i = 0; i < 70; i++) { const z = -26 - rnd() ** 2 * 90, x = (rnd() - .5) * 120 * (1 - z / 90), w = 2 + rnd() * 7; G.rect([x, lo + .09, z], [w, 0, 0], [0, 0, -.25 - rnd() * .4], [0, 1, 0], Math.abs(x - 6) < 12 - z * .05 ? '#ffb070' : '#d8602e', 0); }   // the sea, and light on it
  G.rect([-150, lo + .06, -23], [300, 0, 0], [0, 0, -1.6], [0, 1, 0], CR, 0); put(new T.CylinderGeometry(15, 15, .4, 48), 6, 8, -128, '#ffd3a0', new T.Matrix4().makeRotationX(Math.PI / 2));   // surf and sun
  const palm = (x, z, h, l) => { const top = [x + l, lo + h, z]; G.tube(Array.from({ length: 7 }, (_, i) => [x + l * (i / 6) ** 2, lo + h * i / 6, z]), .26, DARK); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, f = (r, y) => [top[0] + Math.cos(a) * r, top[1] + y, z + Math.sin(a) * r]; for (const [p, q, w] of [[f(0, 0), f(1.3, .7), .16], [f(1.3, .7), f(2.7, .45), .26], [f(2.7, .45), f(3.9, -.9), .17]]) G.tube([p, q], w, ['#a8382c', '#8a2c2e', '#c4492e'][i % 3]); } put(new T.SphereGeometry(.34, 10, 8), top[0] + .3, top[1] - .3, z + .3, DARK); };
  for (const [x, z, h, l] of [[-22, -13, 10, 1.6], [-16.5, -17, 12.5, -1.4], [17, -15, 11.5, 1.8], [24, -12, 9.5, -1.2], [31, -18, 12, 1], [-31, -16, 11, 1.4], [-41, -14, 10, -1], [42, -15, 11, 1.3], [-3.4, -20, 9.5, -1.4]]) palm(x, z, h, l);
  const shade = (x, z, c, t) => { G.tube([[x, lo, z], [x + t * .5, lo + 2.6, z]], .06, CR); put(new T.ConeGeometry(1.7, .8, 10), x + t * .55, lo + 2.8, z, c, new T.Matrix4().makeRotationZ(-t * .22)); put(new T.BoxGeometry(.9, .06, 2), x + 1.5, lo + .06, z + .5, c === OR ? RED : OR); };
  for (const [x, z, c, t] of [[-19, -10, OR, 1], [20, -9.5, RED, -1], [27.5, -14, OR, 1], [-27, -11, RED, 1], [6.5, -17, RED, -1], [-10, -18, OR, 1], [13, -20, OR, 1], [-36, -10, OR, -1], [36, -10, RED, 1]]) shade(x, z, c, t);
  for (const [x, z, c, r] of [[-15.4, -8, OR, .1], [-16.6, -8.3, CR, -.06], [15.6, -8.4, CR, .08], [16.8, -8, DARK, -.1]]) { const m = new T.Matrix4().makeRotationZ(r).multiply(new T.Matrix4().makeScale(.42, 1.7, .09)); put(new T.SphereGeometry(1, 14, 12), x, lo + 1.65, z, c, m); }   // surfboards in the sand
  { const x = -24.5, z = -17; for (const a of [-1, 1]) for (const b of [-1, 1]) G.tube([[x + a * 1.7, lo, z + b * 1.7], [x + a * 1.2, lo + 3.2, z + b * 1.2]], .13, CR); put(new T.BoxGeometry(3.2, .25, 3.2), x, lo + 3.3, z, CR); put(new T.BoxGeometry(2.3, 1.9, 2.3), x, lo + 4.4, z, OR); put(new T.ConeGeometry(2.3, 1.2, 4), x, lo + 5.95, z, RED, new T.Matrix4().makeRotationY(Math.PI / 4)); put(new T.BoxGeometry(1.2, .8, .1), x, lo + 4.6, z + 1.17, DARK); }   // the lifeguard's hut
}
function plaza() { // a street spot on two levels: stairs, handrails and banks down, ledges and a pyramid in the middle, quarter pipes to send you back
  X = 36; Z = 22; rim = 10; LOOK = { back: 5, front: 4.2, side: 5.4, base: 0, lot: -4 }; const T1 = 1.6, W1 = arcUp(0, 2, .8).W, q = 2.25, W = arcUp(0, q, .8).W, o = { color: C.wood2 };
  // upper level: a quarter pipe at the far end and a pad to start on
  M.upper = box(-X, -12, -Z, Z, T1, { kind: 6, side: C.peach }); M.west = new Extrude(-34.5 + W1, 0, 180, -Z, Z, [arcUp(T1, 2, .8), flat(T1 + 2, 1.5, { color: C.orange })]); M.west.lip(0);
  M.pad1 = box(-26, -19, -1.8, 1.8, T1 + .35, { side: C.yellow }); boxEdges(-26, -19, -1.8, 1.8, T1 + .35);
  // the way down: bank, hubba, stairs, hubba, bank, hubba, stairs, hubba, bank
  const bank = (z0, z1) => new Extrude(-7, 0, 180, -z1, -z0, [line(0, T1, 5, { color: C.orange })]), stairs = (z0, z1) => new Extrude(-7, 0, 180, -z1, -z0, [line(0, T1, 5, { stairs: 8 })]);
  const hubba = z => { const e = new Extrude(-6.7, 0, 180, -z - .35, -z + .35, [line(.45, T1 + .45, 5.3, { color: C.teal }), flat(T1 + .45, 1.6, { color: C.teal })], { side: C.slate2 }); e.side([0, 1], -z - .35); e.side([0, 1], -z + .35); };
  M.bankN = bank(-Z, -13.6); M.stairs = stairs(-12.9, -7.1); M.bankC = bank(-6.4, 6.4); M.stairs2 = stairs(7.1, 12.9); M.bankS = bank(13.6, Z); for (const z of [-13.25, -6.75, 6.75, 13.25]) hubba(z);
  rail('rail', [[-14.5, T1 + .7, -10], [-12, T1 + .7, -10], [-7, .7, -10], [-4.6, .7, -10]], { bent: true }); rail('rail', [[-14.5, T1 + .7, 10], [-12, T1 + .7, 10], [-10, 1.62, 10], [-9, 1.62, 10], [-6.6, .7, 10], [-3.4, .7, 10]], { bent: true });
  // first lane: rail, manual pad, then a rail that turns you toward the corner. Middle lane: pyramid with a rail over it. Third lane: two ledges to hop between, then a jump
  M.pad2 = box(.5, 8, -12.3, -7.7, .35, { side: C.pink }); boxEdges(.5, 8, -12.3, -7.7, .35); rail('rail', bend([[12, .55, -10], [20, .55, -10], [27, .55, -13]]), { bent: true });
  M.pyramid = new Pyramid(3, 17, -5.6, 5.6, 1.05, 3.2); rail('rail', [[3.6, .75, 0], [6.4, 1.6, 0], [13.6, 1.6, 0], [16.4, .75, 0]], { bent: true });
  M.ledge1 = box(.5, 9, 8.6, 9.3, .5, { side: C.yellow }); boxEdges(.5, 9, 8.6, 9.3, .5, 'ns'); M.ledge2 = box(7, 16, 11.6, 12.3, .5, { side: C.teal }); boxEdges(7, 16, 11.6, 12.3, .5, 'ns');
  M.jump = new Extrude(19.5, 0, 0, 7.6, 11, [line(0, .95, 2.8, { color: C.pink }), flat(.95, 1.8), line(.95, 0, 2.8, { color: C.pink })], { side: C.plum }); M.jump.side([0, 1, 2], 7.6); M.jump.side([0, 1, 2], 11);
  M.box = box(21, 25, -2.6, 2.6, .5, { side: C.slate2 }); boxEdges(21, 25, -2.6, 2.6, .5);
  // quarter pipes round the low end, with rounded hips where they begin
  const cx = 34.5, cz = 20.5, R = 5.25, wrap = { color: C.wood2 };
  M.east = new Extrude(cx - W, 0, 0, R - cz, cz - R, [arcUp(0, q, .8), flat(q, 1.5, { color: C.orange })]); M.north = new Extrude(0, -cz + W, -90, 8, cx - R, [arcUp(0, q, .8), flat(q, 1.5, { color: C.orange })]); M.south = new Extrude(0, cz - W, 90, R - cx, -8, [arcUp(0, q, .8), flat(q, 1.5, { color: C.orange })]);
  M.ne = new Radial(cx - R, R - cz, R - W, 270, [arcUp(0, q, .8, wrap)], { box: [cx - R, X, -Z, R - cz] }); M.se = new Radial(cx - R, cz - R, R - W, 0, [arcUp(0, q, .8, wrap)], { box: [cx - R, X, cz - R, Z] });
  join(M.north.lip(0), M.ne.lip(0), M.east.lip(0), M.se.lip(0), M.south.lip(0));
  M.hipN = new Extrude(8 - W, 0, 0, -Z, -cz, [arcUp(0, q, .8, o)]); M.hipN.lip(0); M.hipS = new Extrude(8 - W, 0, 0, cz, Z, [arcUp(0, q, .8, o)]); M.hipS.lip(0); new Radial(8, -cz, W, 90, [arcUp(0, q, .8, o)], { dir: -1 }); new Radial(8, cz, W, 180, [arcUp(0, q, .8, o)], { dir: -1 });
  LETTERS = [['B', -9.5, 3, -10], ['A', 10, 3, 0], ['R', 33.6, 4.1, 4], ['K', -33.6, 5.4, 9]]; SPAWN = { x: -29, z: -10, dx: 1, dz: 0 }; MENU = { x: -21, z: -15.5 };
}
function flow() { // a hillside: a snake run winds down into a bowl, ramps lead out of it, and quarter pipes carry you back up and round
  X = 38; Z = 26; rim = 16; const k = -.07, Ym = 4.46, top = x => Ym + k * x; LOOK = { back: Ym + 5, front: Ym + 4.2, side: top(-X) + 3.4, side2: top(X) + 4.4, tilt: k, base: 2, lot: -.6 };
  const c = (x, z, r) => ({ a: [x, z], b: [x, z], r }), link = (a, b, r = 3.4) => ({ a, b, r }), out = (a, b, r = 3.4) => ({ a, b, r, out: true });
  M.pool = new Pool({ tile: '#33506e', w: 2.9, k: 5, from: [16, 8], slope: k, top, deep: x => 1.85 + (top(x) - 1.85) * ss(x, 2, 11), bumps: [{ x: 19, z: 0, h: .9, r0: 1, r1: 4.2 }],
    shapes: [link([-23, 3.4], [-14.5, -3.4]), link([-14.5, -3.4], [-6, 3.4]), link([-6, 3.4], [2.5, -2.6]), link([2.5, -2.6], [13, 0], 4), c(15, 0, 9), c(24, -6, 7.6), c(24, 6.5, 7.2), out([-23, 3.4], [-31.5, -2.6]), out([13, -7], [-1, -16.5]), out([13, 7], [-1, 16.5])] }); M.pool.copings();
  lay = Object.assign((x, z) => top(x), { gx: k }); const q = 1.9, W = arcUp(0, q, .8).W, cx = -36.5, cz = 24.5, R = 5.25, o = { color: C.wood2 }, E = 5;
  M.west = new Extrude(cx + W, 0, 180, R - cz, cz - R, [arcUp(0, q, .8), flat(q, 1.5, { color: C.orange })]); M.north = new Extrude(0, -cz + W, -90, cx + R, E, [arcUp(0, q, .8), flat(q, 1.5, { color: C.orange })]); M.south = new Extrude(0, cz - W, 90, -E, -cx - R, [arcUp(0, q, .8), flat(q, 1.5, { color: C.orange })]);
  M.nw = new Radial(cx + R, R - cz, R - W, 180, [arcUp(0, q, .8, o)], { box: [-X, cx + R, -Z, R - cz] }); M.sw = new Radial(cx + R, cz - R, R - W, 90, [arcUp(0, q, .8, o)], { box: [-X, cx + R, cz - R, Z] }); join(M.north.lip(0), M.nw.lip(0), M.west.lip(0), M.sw.lip(0), M.south.lip(0));
  M.hipN = new Extrude(E + W, 0, 180, cz, Z, [arcUp(0, q, .8, o)]); M.hipN.lip(0); M.hipS = new Extrude(E + W, 0, 180, -Z, -cz, [arcUp(0, q, .8, o)]); M.hipS.lip(0); new Radial(E, -cz, W, 0, [arcUp(0, q, .8, o)], { dir: -1 }); new Radial(E, cz, W, 270, [arcUp(0, q, .8, o)], { dir: -1 });
  // things to hit on the way back up, and a long rail round the bowl
  M.pyramid = new Pyramid(-22, -10, -18.4, -10.4, .9, 2.7); rail('rail', [[-21, .7, -14.4], [-19.2, 1.4, -14.4], [-12.8, 1.4, -14.4], [-11, .7, -14.4]], { bent: true });
  M.pad = box(-21, -12, 11.4, 14.6, .35, { side: '#33506e' }); boxEdges(-21, -12, 11.4, 14.6, .35); rail('rail', [[-22, .55, 18], [-10, .55, 18]], { bent: true });
  rail('rail', bend([[9, .55, -21.5], [22, .55, -21.5], [35, .55, -14], [35, .55, 14], [22, .55, 21.5], [9, .55, 21.5]], 4), { bent: true }); lay = null;
  LETTERS = [['B', -6.2, 4.7, 3], ['A', 19, 2.6, 0], ['R', -14, 8.8, -23.8], ['K', -35.8, 9.9, 10]]; SPAWN = { x: -33.2, z: -5.6, dx: .75, dz: .66 }; MENU = { x: -28.5, z: -14.5 };
}
// quarter pipe round one end of a park (side: -1 = left, 1 = right) with round corners, coming back along the walls as far as x = E, and round hips where it stops
function horseshoe(side, cx, cz, q, E, part, corner, deck) {
  const R = 5.25, A = o => arcUp(0, q, .8, o), W = A().W, k = side, lo = Math.min(E, k * (cx - R)), hi = Math.max(E, k * (cx - R)), top = () => flat(q, 1.5, deck), name = k < 0 ? 'west' : 'east';
  const end = M[name] = new Extrude(k * (cx - W), 0, k < 0 ? 180 : 0, R - cz, cz - R, [A(part), top()]), n = M[name + 'N'] = new Extrude(0, -cz + W, -90, lo, hi, [A(part), top()]), s = M[name + 'S'] = new Extrude(0, cz - W, 90, -hi, -lo, [A(part), top()]);
  const x0 = k < 0 ? -X : cx - R, x1 = k < 0 ? -cx + R : X, a = new Radial(k * (cx - R), R - cz, R - W, k < 0 ? 180 : 270, [A(corner)], { box: [x0, x1, -Z, R - cz] }), b = new Radial(k * (cx - R), cz - R, R - W, k < 0 ? 90 : 0, [A(corner)], { box: [x0, x1, cz - R, Z] });
  join(n.lip(0), a.lip(0), end.lip(0), b.lip(0), s.lip(0)); hips(E, -k, cz, q, corner, 'ns');
}
function hips(E, out, cz, q, corner, which) { // round off the end of a quarter pipe along the back (n) or front (s) wall. out: the way the open end faces
  const A = () => arcUp(0, q, .8, corner), W = A().W, ox = E + out * W, yaw = out > 0 ? 180 : 0;
  for (const f of which) { const z0 = f === 'n' ? -Z : cz, z1 = f === 'n' ? -cz : Z; new Extrude(ox, 0, yaw, out > 0 ? -z1 : z0, out > 0 ? -z0 : z1, [A()]).lip(0); new Radial(E, f === 'n' ? -cz : cz, W, f === 'n' ? (out > 0 ? 0 : 90) : (out > 0 ? 270 : 180), [A()], { dir: -1 }); }
}
function yard() { // a big open concrete park: room to push, a fun box in the middle, a lane of ledges and rails on each side, quarter pipes at both ends
  X = 38; Z = 27; rim = 10; LOOK = { back: 5, front: 4.2, side: 5.4, base: 0, lot: -4 }; const G1 = '#8e9aa3', G2 = '#a9aea9', NAVY = '#33506e', part = { color: G1, kind: 0 }, corner = { color: '#7b8994', kind: 0 }, deck = { color: '#e6dcc6' };
  horseshoe(-1, 36.5, 25.5, 2.25, -23, part, corner, deck); horseshoe(1, 36.5, 25.5, 2.25, 23, part, corner, deck);
  // middle: the fun box, with a ledge and a rail over it, and two street blocks before it
  M.fun = new Pyramid(-8.5, 8.5, -7, 7, 1.15, 3.4, { color: G2 }); M.ledge = box(-3.8, 3.8, -2.3, -1.5, 1.6, { side: C.orange }); boxEdges(-3.8, 3.8, -2.3, -1.5, 1.6, 'ns'); rail('rail', [[-8, .75, 1.9], [-5, 1.75, 1.9], [5, 1.75, 1.9], [8, .75, 1.9]], { bent: true });
  M.seat1 = box(-20, -15.5, -5.4, -4.4, .55, { side: NAVY }); boxEdges(-20, -15.5, -5.4, -4.4, .55, 'ns'); M.seat2 = box(-20, -15.5, 4.4, 5.4, .4, { side: C.orange }); boxEdges(-20, -15.5, 4.4, 5.4, .4, 'ns');
  M.pad = box(16.5, 24, -2.6, 2.6, .3, { side: NAVY }); boxEdges(16.5, 24, -2.6, 2.6, .3); rail('rail', [[17.5, .8, 0], [23, .8, 0]]);
  // back lane: manual pad, a table with a hubba beside it, then a flat rail
  M.pad2 = box(-22, -14.5, -16.6, -13, .35, { side: C.orange }); boxEdges(-22, -14.5, -16.6, -13, .35);
  M.table = new Extrude(-7, 0, 0, -18, -13, [line(0, 1.1, 3.3, { color: G2 }), flat(1.1, 4.6, deck), line(1.1, 0, 3.3, { color: G2 })], { side: NAVY }); M.hubba = new Extrude(-7, 0, 0, -13, -12.3, [line(.45, 1.55, 3.3, { color: C.orange }), flat(1.55, 4.6, { color: C.orange }), line(1.55, .45, 3.3, { color: C.orange })], { side: NAVY }); M.hubba.side([0, 1, 2], -13); M.hubba.side([0, 1, 2], -12.3);
  rail('rail', [[10, .5, -15.2], [19, .5, -15.2]]);
  // front lane: up-and-over rail, a gap between two wedges, then two ledges to hop between
  rail('rail', [[-21, .5, 15], [-18.4, 1.25, 15], [-14.6, 1.25, 15], [-12, .5, 15]], { bent: true });
  M.gapA = new Extrude(-5.2, 0, 0, 12.4, 17.6, [line(0, 1, 3, { color: G2 })], { side: C.orange }); M.gapB = new Extrude(4.6, 0, 180, -17.6, -12.4, [line(0, 1, 3.3, { color: G2 })], { side: C.orange });
  M.led1 = box(10, 17.5, 12.6, 13.4, .45, { side: NAVY }); boxEdges(10, 17.5, 12.6, 13.4, .45, 'ns'); M.led2 = box(14.5, 22, 16.6, 17.4, .45, { side: C.orange }); boxEdges(14.5, 22, 16.6, 17.4, .45, 'ns');
  rail('rail', bend([[27.6, .55, -14], [29, .55, -9], [29, .55, 9], [27.6, .55, 14]]), { bent: true });
  LETTERS = [['B', 0, 3.1, 0], ['A', -.4, 2.6, 15], ['R', 35.6, 4.1, -6], ['K', -35.6, 4.1, 10]]; SPAWN = { x: -31, z: 0, dx: 1, dz: 0 }; MENU = { x: -25.5, z: 9.6 };
}
function mega() { // a wooden mega park: drop in from a tower, clear the big gap, hit the next jump and fly off the tall wall at the far end
  X = 42; Z = 23; rim = 20; LOOK = { back: 8, front: 7.2, side: 10, side2: 6.6, tilt: -.05, base: 3, lot: -.6 }; PACE = () => 1.12;
  const T = 6, E = -31, S = '#8a5a3c', wood = (o = {}) => ({ color: C.wood, kind: 1, ...o }), pale = wood({ color: '#e6bd8c' }), side = { side: S }, slope = .6, st = 1 - Math.cos(Math.atan(slope)), foot = arcUp(0, 1, st), run = (T - 1) / slope;
  M.tower = box(-X, E, -Z, Z, T, { ...pale, ...side }); { const h = 1.8, W = arcUp(T, h, .8).W; M.west = new Extrude(-40.5 + W, 0, 180, -Z, Z, [arcUp(T, h, .8), flat(T + h, 1.5, { color: C.orange })], side); M.west.lip(0); }
  M.roll = new Extrude(E + run + foot.W, 0, 180, -Z, 6, [arcUp(0, 1, st), line(1, T, run, wood())], side);                                     // the big roll-in
  M.step = new Extrude(-14, 0, 180, 6, Z, [line(0, 3, 5.6, wood()), flat(3, 6.2, pale), line(3, T, 5.2, wood())], side); M.step.side([0, 1], 6);   // or down in two steps, with rails
  rail('rail', [[-34, T + .65, -10.5], [-31, T + .65, -10.5], [-25.8, 3.65, -10.5], [-24, 3.65, -10.5]], { bent: true }); rail('rail', [[-23, 3.65, -17], [-19.6, 3.65, -17], [-14, .65, -17], [-11.5, .65, -17]], { bent: true });
  // middle: the big gap. The back half has a bridge across it
  const H = 2.2, K = arcUp(0, H, 1 - Math.cos(Math.PI / 6)), x0 = -14.6, x1 = x0 + K.W, x2 = x1 + 6.2; M.kick = new Extrude(x0, 0, 0, -6, 6, [arcUp(0, H, 1 - Math.cos(Math.PI / 6))], side); M.bridge = box(x1, x2, -6, -2.2, H, { ...pale, ...side }); rail('ledge', [[x1, H, -2.2], [x2, H, -2.2]]); rail('rail', [[x1 - .4, H + .55, -4.2], [x2 + 1.2, H + .55, -4.2], [x2 + 6.4, .75, -4.2]], { bent: true });
  M.land = new Extrude(x2, 0, 0, -6, 6, [flat(H, 1.2, pale), line(H, 0, 5.6, wood())], side);
  M.jump2 = new Extrude(13.4, 0, 0, -6, 6, [line(0, 1.5, 4, wood()), flat(1.5, 3.4, pale), line(1.5, 0, 4, wood())], side); M.jump2.side([0, 1, 2], -6); M.jump2.side([0, 1, 2], 6);
  { const h = 4.8, W = arcUp(0, h, .85).W; M.big = new Extrude(40.2 - W, 0, 0, -Z, Z, [arcUp(0, h, .85), flat(h, 1.8, { color: C.orange })], side); M.big.lip(0); }   // the tall wall
  // back lane: two quarter pipes back to back, then a table with a rail
  M.spine = new Extrude(.6, 0, 0, -19.4, -9.6, [arcUp(0, 2.4, .8), flat(2.4, 1.2, { color: C.orange }), arcDown(0, 2.4, .8)], side); M.spine.lip(0); M.spine.start(2);
  M.table = new Extrude(15, 0, 0, -17.4, -11.6, [line(0, 1.2, 3.4, wood()), flat(1.2, 4, pale), line(1.2, 0, 3.4, wood())], side); M.table.side([0, 1, 2], -17.4); M.table.side([0, 1, 2], -11.6); rail('rail', [[15.4, .8, -14.5], [18.2, 1.8, -14.5], [22.6, 1.8, -14.5], [25.4, .8, -14.5]], { bent: true });
  // front lane: a small jump, a bigger jump, and a long quarter pipe on the wall
  M.jumpA = new Extrude(-12.5, 0, 0, 9, 15, [line(0, 1.1, 3.2, wood()), flat(1.1, 2.4, pale), line(1.1, 0, 3.2, wood())], side); M.jumpB = new Extrude(4.2, 0, 0, 9, 15, [line(0, 1.7, 4.2, wood()), flat(1.7, 3, pale), line(1.7, 0, 4.4, wood())], side); for (const j of [M.jumpA, M.jumpB]) { j.side([0, 1, 2], 9); j.side([0, 1, 2], 15); }
  { const q = 2.25, cz = 21.5, W = arcUp(0, q, .8).W, o = { color: C.wood2 }; M.south = new Extrude(0, cz - W, 90, -26, 11, [arcUp(0, q, .8), flat(q, 1.5, { color: C.orange })], side); M.south.lip(0); hips(26, 1, cz, q, o, 's'); hips(-11, -1, cz, q, o, 's'); }
  LETTERS = [['B', x1 + 3.4, 4.5, 1.4], ['A', 4.4, 4.3, -14.5], ['R', 39.4, 6.2, -9], ['K', 9.8, 3.7, 12]]; SPAWN = { x: -36, z: 0, dx: 1, dz: 0 }; MENU = { x: 30, z: 3 };
}
const BUILD = { beach: sunsetPipe, city, bowl: bigBowl, pipe: halfPipe, gold: goldPipe, plaza, flow, yard, mega };
// Journey courses and the world map are parks too. They live in levels.js and scenery.js and sign up here.
// The golden bone of each park: high over a ramp, right in the line of a straight air. Any dog gets it with a well timed ollie and comes back down into the ramp, none without an ollie, and nobody has to push out over the deck
const BONES = { city: [12, 6.95, -21.1], bowl: [-18.3, 7.45, -13.5], pipe: [-7.1, 8.9, -4.8], gold: [-8.8, 16.45, 34.5], plaza: [-33.6, 8.45, -10.8], flow: [-35.8, 13.1, -11], yard: [35.6, 7.05, 15.6], mega: [39.5, 8.55, -2.4], beach: [-9.6, 10.2, 0] };
export const addPark = (id, fn) => { BUILD[id] = fn; };
export function setPark(o) { X = o.X; Z = o.Z; rim = o.rim ?? 9; LOOK = { back: 0, front: 0, side: 0, base: 0, lot: -4, ...o.look }; LETTERS = o.letters || LETTERS; BONE = o.bone || null; SPAWN = o.spawn; MENU = o.menu || { x: SPAWN.x, z: 0 }; }
let INDEX = null; const CUT = 8;   // a long course is cut into short stretches, so finding the ground only looks at the pieces close by
function indexCourse() { INDEX = Array.from({ length: Math.ceil(2 * X / CUT) + 1 }, () => []); for (const f of features) { const a = f.x0 ?? f.ox, b = f.x1 ?? f.ox + f.pr.W; for (let i = Math.max(0, Math.floor((a + X) / CUT)); i <= Math.min(INDEX.length - 1, Math.floor((b + X) / CUT)); i++) INDEX[i].push(f); } }
export { Extrude, rail, features, line, flat, arcUp, bend };
const FALL = CFG.gravity;
export function loadPark(id) { CFG.gravity = FALL; parkId = BUILD[id] ? id : 'city'; features.length = rails.length = decks.length = walls.length = gaps.length = 0; for (const k in M) delete M[k]; PACE = lay = INDEX = AREA = DROP = LANE = null; BONE = BONES[parkId] || null; if (BUILD[parkId]({ index: indexCourse })) indexCourse(); MENU.y = heightAt(MENU.x, MENU.z); return parkId; }

/* ---------- height lookup: o = { h, gx, gz, nx, ny, nz, kind } ---------- */
export function ground(x, z, o, feet) {   // feet: how high the rider is. Only then do decks count, and only the ones below the feet
  o.h = 0; o.gx = o.gz = 0; o.kind = 0; o.deck = null;
  if (x < -X || x > X || z < -Z || z > Z || AREA && !within(x, z)) { o.h = rim; o.nx = o.nz = 0; o.ny = 1; return o; }
  const list = INDEX ? INDEX[Math.floor((x + X) / CUT)] : features; for (let i = 0; i < list.length; i++) if (list[i].h(x, z, o) && list[i].own) break;      // the bowl deck owns its area
  if (feet !== undefined) for (const d of decks) if (x >= d.x0 && x <= d.x1) { const h = d.y + d.k * (x - d.x0); if (h > o.h && h <= feet) { o.h = h; o.gx = d.k; o.gz = 0; o.kind = 0; o.deck = d; } }
  const l = 1 / Math.hypot(o.gx, 1, o.gz); o.nx = -o.gx * l; o.ny = l; o.nz = -o.gz * l; return o;
}
const tmp = {}; export const heightAt = (x, z) => ground(x, z, tmp).h;
const wallH = (x, z) => { const L = LOOK; return Math.abs(z) > Z ? (z < 0 ? L.back : L.front) + (L.tilt || 0) * x : x > 0 ? L.side2 ?? L.side : L.side; };   // drawn height of the brick walls
export const wallTop = (x, z) => AREA && !within(x, z) ? (Math.abs(x) > 12.5 && z < 27 || x < -12.5 ? M.pipe.H(z, x < 0 ? -1 : 1) + .5 : heightAt(nearest(x, z).x, spot2.z) + 1.1) : Math.abs(x) >= X || Math.abs(z) >= Z ? wallH(x, z) : heightAt(x, z);

/* ---------- drawing ---------- */
export function buildPark() {
  const G = new Geo(); features.forEach(f => { const k0 = G.k.length; f.mesh(G); if (f.base) for (let i = k0; i < G.k.length; i++) G.p[i * 3 + 1] += f.base(G.p[i * 3], G.p[i * 3 + 2]); });
  if (parkId === 'yard' || parkId === 'mega') G.grid(1, 1, (a, b) => ({ p: [-X + a * 2 * X, 0, -Z + b * 2 * Z], n: [0, 1, 0], u: -X + a * 2 * X, v: -Z + b * 2 * Z }), C.floor, 6);
  if (parkId === 'plaza') G.grid(1, 1, (a, b) => ({ p: [-12 + a * (X + 12), 0, -Z + b * 2 * Z], n: [0, 1, 0], u: -12 + a * (X + 12), v: -Z + b * 2 * Z }), C.floor, 6);
  if (parkId === 'city') { G.grid(1, 1, (a, b) => ({ p: [-3 + a * 36, 0, -Z + b * 48], n: [0, 1, 0], u: -3 + a * 36, v: -Z + b * 48 }), C.floor, 6); G.grid(1, 1, (a, b) => ({ p: [-X + a * 30, 0, -5 + b * 29], n: [0, 1, 0], u: -X + a * 30, v: -5 + b * 29 }), C.floor, 6); }
  for (const r of rails) { const post = (x, y, z) => G.tube([[x, heightAt(x, z), z], [x, y, z]], .045, C.ink);
    if (r.kind === 'coping') G.tube(r.pts, .075, parkId === 'gold' ? '#fffbe8' : C.orange, r.closed); else if (r.kind === 'ledge') G.tube(r.pts, .04, C.steel);
    else { G.tube(r.pts, .075, '#e8344e'); if (r.bent) { const n = Math.round(r.len / 2.3); for (let i = 0; i <= n; i++) { const at = Math.min(r.len - .05, Math.max(.05, i / n * r.len)), s = r.segs.find(s => at <= s.s + s.L), t = (at - s.s) / s.L; post(...s.a.map((v, k) => v + (s.b[k] - v) * t)); } } else for (const s of r.segs) { const n = Math.max(1, Math.round(s.L / 2.2)); for (let i = 0; i <= n; i++) { const t = Math.min(.98, Math.max(.02, i / n)), p = s.a.map((v, k) => v + (s.b[k] - v) * t); post(p[0], p[1], p[2]); } } } }
  const fence = (pts, h) => { G.tube(pts.map(p => [p[0], p[1] + h, p[2]]), .035, C.steel); G.tube(pts.map(p => [p[0], p[1] + h * .55, p[2]]), .025, C.steel); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.1)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[2] + (b[2] - a[2]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; G.tube([[x, y, z], [x, y + h, z]], .025, C.steel, false, 5); } } };
  if (parkId === 'city') { fence([[15.15, 3.6, -23.9], [15.15, 3.6, -14.1]], .95); fence([[32.85, 3.6, -23.9], [32.85, 3.6, -14.1]], .95); } if (M.pipe && !LANE) for (const k of [-1, 1]) fence(Array.from({ length: 21 }, (_, i) => { const P = M.pipe, a = -(P.start || Z) + .1, b = P.end ? k < 0 ? P.end - .1 : 21 : Z - .1, z = a + (b - a) * i / 20; return [k * ((P.out || X) - .15), P.H(z, k), z]; }), .95);
  // brick walls round the park, taller at the back
  const wall = (o, a, n, y0, y1 = y0) => { const [x0, , z0] = o, L = Math.hypot(...a), H = t => wallH(o[0] + a[0] * t - n[0], o[2] + a[2] * t - n[2]), h0 = y0 ?? H(0), h1 = y1 ?? H(1); G.grid(1, 1, (s, t) => { const h = h0 + (h1 - h0) * s; return { p: [x0 + a[0] * s, h * t, z0 + a[2] * s], n, e: [s * L, (1 - s) * L, t * h, (1 - t) * h], u: s * L, v: t * h }; }, ...(parkId === 'mega' ? ['#a8714a', 1] : parkId === 'gold' ? ['#ffe9b0', 0] : [C.brick, 2]));   // a plank fence round the wooden park
   
    G.add(new T.BoxGeometry(L + .5, .22, .55), new T.Matrix4().makeRotationY(-Math.atan2(a[2], a[0])).multiply(new T.Matrix4().makeRotationZ(Math.atan2(h1 - h0, L))).setPosition(x0 + a[0] / 2 - n[0] * .2, (h0 + h1) / 2 + .1, z0 + a[2] / 2 - n[2] * .2), C.cream, 0); };
  if (LANE) { sunset(G, fence); return G; }
  if (parkId === 'gold') { const W = 12.6, B = 24.6, n = [1, 0, 0]; wall([-W, 0, -B], [2 * W, 0, 0], [0, 0, 1], 1.1); wall([-W, 0, Z], [2 * W, 0, 0], [0, 0, -1], 1.1); wall([-W, 0, -B], [0, 0, 43.1], n, 6.4); wall([-W, 0, 18.5], [0, 0, 10], n, 6.4, 9.5); wall([-W, 0, 28.5], [0, 0, Z - 28.5], n, 9.5); wall([W, 0, -B], [0, 0, 40.1], [-1, 0, 0], 6.4); wall([W, 0, 15.5], [0, 0, 10], [-1, 0, 0], 6.4, 1.1); wall([W, 0, 25.5], [0, 0, 4.5], [-1, 0, 0], 1.1); wall([W, 0, 39], [0, 0, Z - 39], [-1, 0, 0], 1.1); megaRamp(G, fence); heaven(G); return G; }
  const L = LOOK, w = 2 * X, dp = 2 * Z; wall([-X, 0, -Z], [w, 0, 0], [0, 0, 1]); wall([-X, 0, Z], [w, 0, 0], [0, 0, -1]); wall([-X, 0, -Z], [0, 0, dp], [1, 0, 0]); wall([X, 0, -Z], [0, 0, dp], [-1, 0, 0]);
  if (parkId === 'plaza') { const x = X + 5.5, z = 0, R = '#ff3b5c', Y2 = '#ffb02e', put = (g, X0, y, Z0, c, m = new T.Matrix4()) => G.add(g, m.setPosition(X0, y, Z0), c, 3); put(new T.CylinderGeometry(3.2, 3.2, .9, 20), x, .45, z, '#d81f45'); put(new T.CylinderGeometry(2.3, 2.5, 9, 20), x, 5, z, R); put(new T.CylinderGeometry(2.9, 2.9, .8, 20), x, 9.4, z, '#d81f45'); put(new T.SphereGeometry(2.4, 20, 10, 0, 6.3, 0, 1.6), x, 9.7, z, R); put(new T.CylinderGeometry(.6, .8, 1.1, 8), x, 12.5, z, Y2);
    put(new T.CylinderGeometry(1.25, 1.25, 1.2, 14), x - 2.6, 7.2, z, Y2, new T.Matrix4().makeRotationZ(Math.PI / 2)); put(new T.CylinderGeometry(.5, .5, .5, 6), x - 3.3, 7.2, z, C.ink, new T.Matrix4().makeRotationZ(Math.PI / 2)); for (const k of [-1, 1]) put(new T.CylinderGeometry(.95, .95, 1.4, 12), x, 7.2, k * 2.7, Y2, new T.Matrix4().makeRotationX(Math.PI / 2)); }   // the giant hydrant behind the low end
  const put = (g, x, y, z, c, m = new T.Matrix4()) => G.add(g, m.setPosition(x, y, z), c, 3);
  if (parkId === 'yard') { const x = X + 7, c = '#f6ead2'; put(new T.CylinderGeometry(1.1, 1.1, 14, 16), x, 11, 0, c, new T.Matrix4().makeRotationX(1.25)); for (const k of [-1, 1]) for (const j of [-1, 1]) put(new T.SphereGeometry(2.1, 18, 12), x, 11 + k * 2.3 + j * 1.45, k * 6.9 - j * .55, c); for (const k of [-1, 1]) put(new T.CylinderGeometry(.35, .45, 9.5, 10), x, 4.7, k * 2.4, C.ink); }   // a giant bone over the far wall
  if (parkId === 'mega') { const x = X + 9, w = 14, h = 14, g = new T.CylinderGeometry(w * .72, w * .72, 9, 3); put(new T.BoxGeometry(8, h, w), x, h / 2, 0, '#c0392b'); put(new T.BoxGeometry(.2, 8, 5), x - 4.05, 7, 0, C.ink); put(new T.CylinderGeometry(2.5, 2.5, .2, 24), x - 4.05, 11, 0, C.ink, new T.Matrix4().makeRotationZ(Math.PI / 2)); put(g, x, h + 4.6, 0, '#5b3a2b', new T.Matrix4().makeRotationZ(Math.PI / 2).multiply(new T.Matrix4().makeRotationY(Math.PI / 2))); }   // a giant dog house past the tall wall
  // light poles, trees, buildings and small props outside the riding area
  const at = (x, y, z, ry = 0, s = 1) => new T.Matrix4().makeRotationY(ry).scale(new T.Vector3(s, s, s)).setPosition(x, y, z);
  const zl = Z + 1.5, xl = X * .72, by = L.base, ty = by + 11; for (const [x, z] of parkId === 'pipe' ? [[-xl, -zl], [xl, -zl], [-xl, zl], [xl, zl]] : [[-xl, -zl], [0, -zl], [xl * .92, -zl], [-xl, zl], [2, zl], [xl, zl]]) { G.tube([[x, 0, z], [x, ty, z]], .13, C.ink); G.tube([[x, ty, z], [x, ty + .2, z - Math.sign(z) * 1.6]], .08, C.ink); G.add(new T.BoxGeometry(1.2, .25, .6), at(x, ty + .15, z - Math.sign(z) * 1.8), C.yellow, 3); }
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; let x = Math.cos(a) * (X + 8 + rnd() * 6), z = Math.sin(a) * (Z + 8 + rnd() * 5); const h = by + 4 + rnd() * 2.5, out = Math.max(1, Math.min((X + 5) / Math.abs(x), (Z + 5) / Math.abs(z))); x *= out; z *= out;   /* out: the ring is an oval, so corner trees are pushed clear of the walls */ G.tube([[x, 0, z], [x + rnd() - .5, h, z]], .22, '#6b4336'); for (let k = 0; k < 4; k++) G.add(new T.IcosahedronGeometry(1.5 + rnd() * 1.1, 1), at(x + (rnd() - .5) * 2.6, h + .6 + rnd() * 1.8, z + (rnd() - .5) * 2.6, rnd() * 3), [C.leaf, '#f2b84b', '#d97b35', '#8fb35a'][(i + k) % 4], 4); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .15, x = Math.cos(a) * (X + 33), z = Math.sin(a) * (Z + 32), h = by + 11 + rnd() * 17, w = 11 + rnd() * 6, c = [C.plum, C.slate2, C.brick, '#c77a5a', '#4b5f86'][i % 5], m = at(x, 0, z, -Math.round(a / 1.5708) * 1.5708);
    const g = new Geo(); g.rect([-w / 2, 0, w / 2], [w, 0, 0], [0, h, 0], [0, 0, 1], c, 5); g.rect([-w / 2, 0, -w / 2], [w, 0, 0], [0, h, 0], [0, 0, -1], c, 5); g.rect([w / 2, 0, -w / 2], [0, 0, w], [0, h, 0], [1, 0, 0], c, 5); g.rect([-w / 2, 0, -w / 2], [0, 0, w], [0, h, 0], [-1, 0, 0], c, 5); g.rect([-w / 2, h, -w / 2], [w, 0, 0], [0, 0, w], [0, 1, 0], C.cream, 0);
    const b = G.k.length, v = new T.Vector3(); for (let j = 0; j < g.k.length; j++) { v.fromArray(g.p, j * 3).applyMatrix4(m); G.p.push(v.x, v.y, v.z); v.fromArray(g.n, j * 3).transformDirection(m); G.n.push(v.x, v.y, v.z); } G.c.push(...g.c); G.e.push(...g.e); G.k.push(...g.k); G.uv.push(...g.uv); G.i.push(...g.i.map(q => q + b));
    if (i % 3 === 0) { G.add(new T.CylinderGeometry(1.7, 1.7, 3, 10), at(x, h + 3, z), C.wood2, 3); G.add(new T.ConeGeometry(1.9, 1.3, 10), at(x, h + 5.1, z), C.plum, 3); for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) G.tube([[x + p, h, z + q], [x + p, h + 1.6, z + q]], .12, C.ink); } }
  return G;
}
export const lotY = () => LOOK.lot;
loadPark('city');
