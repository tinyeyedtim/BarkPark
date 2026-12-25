// The skateparks: one list of pieces gives both the riding surface (height at any x,z) and the drawn shapes.
import * as T from '../lib/three.min.js';
export let X = 33, Z = 24, LETTERS = [], SPAWN = {}, MENU = {}, parkId = '';   // half size of the park, letter spots, start, where the dogs wait in the menus
let rim = 7, LOOK = {};
export const PARKS = { city: 'City Park', bowl: 'Big Dog Bowl', pipe: '50-Foot Pipe' };
export const C = { floor: '#efc2a4', cream: '#f6ead2', slate: '#7f9db4', slate2: '#5d7a99', wood: '#d9a877', wood2: '#c98f63', peach: '#f59a73', plum: '#7b5f7d', orange: '#ff8a2b', pink: '#ff4f9a', teal: '#27c4b6', yellow: '#ffd23e', brick: '#b8553f', ink: '#1d1830', white: '#fff6e6', steel: '#8fa3b5', leaf: '#e59a35' };

/* ---------- profile parts ---------- */
const arcUp = (y0, h, steep, o = {}) => { const r = h / steep, m = Math.acos(1 - steep), W = r * Math.sin(m);
  return { W, len: r * m, n: 12, y1: y0 + h, f: u => y0 + r - Math.sqrt(Math.max(1e-6, r * r - u * u)), d: u => u / Math.sqrt(Math.max(1e-6, r * r - u * u)),
    pt: a => { const p = a * m; return [r * Math.sin(p), y0 + r * (1 - Math.cos(p)), -Math.sin(p), Math.cos(p)]; }, color: C.wood, kind: 1, ...o }; };
const arcDown = (y0, h, steep, o = {}) => { const q = arcUp(y0, h, steep); return { ...q, y1: y0, f: u => q.f(q.W - u), d: u => -q.d(q.W - u), pt: a => { const p = q.pt(1 - a); return [q.W - p[0], p[1], -p[2], p[3]]; }, ...o }; };
const line = (y0, y1, W, o = {}) => { const k = (y1 - y0) / W, L = Math.hypot(1, k); return { W, len: W * L, n: 1, y1, f: u => y0 + k * u, d: () => k, pt: a => [a * W, y0 + k * a * W, -k / L, 1 / L], color: C.slate, kind: 0, ...o }; };
const flat = (y, W, o = {}) => line(y, y, W, { color: C.cream, ...o });
const profile = segs => { let u = 0; for (const s of segs) { s.u0 = u; u += s.W; } return { segs, W: u, at(v) { for (const s of segs) if (v <= s.u0 + s.W + 1e-9) return s; return segs[segs.length - 1]; } }; };

/* ---------- geometry collector ---------- */
const col = new T.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.k = []; this.uv = []; this.i = []; }
  v(p, n, c, e, k, u, v) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c.r, c.g, c.b); this.e.push(e[0], e[1], e[2], e[3]); this.k.push(k); this.uv.push(u, v); return this.k.length - 1; }
  tri(a, b, c) { const P = this.p, N = this.n, q = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = q(a), B = q(b), D = q(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
    const s = (uy * vz - uz * vy) * N[a * 3] + (uz * vx - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx) * N[a * 3 + 2]; s >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  grid(ni, nj, fn, color, kind) { const c = new T.Color(color), id = []; for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const q = fn(i / ni, j / nj); id.push(this.v(q.p, q.n, c, q.e || [9, 9, 9, 9], kind, q.u, q.v)); }
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = id[i * (nj + 1) + j], b = id[(i + 1) * (nj + 1) + j]; this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1); } }
  // flat upright or lying rectangle: origin, two edge vectors, normal
  rect(o, a, b, n, color, kind) { const la = Math.hypot(...a), lb = Math.hypot(...b); this.grid(1, 1, (s, t) => ({ p: [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t], n, e: [s * la, (1 - s) * la, t * lb, (1 - t) * lb], u: s * la, v: t * lb }), color, kind); }
  poly(pts, holes, y, color, kind) { const V = a => a.map(q => new T.Vector2(q[0], q[1])), P = V(pts), H = holes.map(V); if (T.ShapeUtils.isClockWise(P)) P.reverse(); H.forEach(h => { if (!T.ShapeUtils.isClockWise(h)) h.reverse(); });
    const f = T.ShapeUtils.triangulateShape(P, H), c = new T.Color(color), b = this.k.length; [P, ...H].flat().forEach(q => this.v([q.x, y, q.y], [0, 1, 0], c, [9, 9, 9, 9], kind, q.x, q.y)); f.forEach(t => this.tri(b + t[0], b + t[1], b + t[2])); }
  add(g, m, color, kind = 3) { const c = new T.Color(color), b = this.k.length, P = g.attributes.position, N = g.attributes.normal, p = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix4().copy(m).invert().transpose();
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).transformDirection(nm); this.v(p.toArray(), n.toArray(), c, [9, 9, 9, 9], kind, p.x + p.z, p.y); }
    const I = g.index; for (let i = 0; i < (I ? I.count : P.count); i += 3) { const q = j => b + (I ? I.getX(j) : j); this.i.push(q(i), q(i + 1), q(i + 2)); } }
  tube(pts, r, color, closed = false, sides = 7) { const A = new T.Vector3(), B = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) { A.fromArray(pts[i]); B.fromArray(pts[(i + 1) % pts.length]); const L = A.distanceTo(B); if (L < 1e-4) continue; const m = new T.Matrix4().compose(A.clone().lerp(B, .5), q.setFromUnitVectors(up, B.clone().sub(A).normalize()), new T.Vector3(1, 1, 1)); this.add(new T.CylinderGeometry(r, r, L + r * .5, sides, 1), m, color, 3); } }
  build() { const g = new T.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('edge', this.e, 4); F('kind', this.k, 1); F('uv', this.uv, 2); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ---------- pieces ---------- */
const features = [];
export const rails = [];      // things you can grind: { pts:[[x,y,z]..], closed, kind }
const rail = (kind, pts, o = {}) => { const r = { kind, pts, closed: false, ...o }; const n = r.closed ? pts.length : pts.length - 1; r.segs = []; r.len = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); r.segs.push({ a, b, L, s: r.len, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L] }); r.len += L; } rails.push(r); return r; };
const bend = (pts, n = 3) => { for (let k = 0; k < n; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = t => a.map((v, j) => v + (b[j] - v) * t); if (i) o.push(m(.25)); if (i < pts.length - 2) o.push(m(.75)); } o.push(pts[pts.length - 1]); pts = o; } return pts; };   // round off the corners of a path
const join = (...rs) => { let pts = rs[0].pts; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), end = l => l[l.length - 1]; if (Math.min(d(pts[0], rs[1].pts[0]), d(pts[0], end(rs[1].pts))) < .05) pts = [...pts].reverse(); for (const r of rs.slice(1)) { const q = d(end(pts), r.pts[0]) < d(end(pts), end(r.pts)) ? r.pts : [...r.pts].reverse(); if (d(end(pts), q[0]) > .05) throw new Error('rails do not meet'); pts = [...pts, ...q.slice(1)]; } for (const r of rs) rails.splice(rails.indexOf(r), 1); return rail(rs[0].kind, pts); };   // several edges become one long grind
const D2 = Math.PI / 180;

class Extrude {            // a side profile pulled along a straight line. yaw is the uphill direction (0 = +x, 90 = +z)
  constructor(ox, oz, yaw, w0, w1, segs, o = {}) { Object.assign(this, { ox, oz, w0, w1, o }); this.c = Math.round(Math.cos(yaw * D2) * 1e6) / 1e6; this.s = Math.round(Math.sin(yaw * D2) * 1e6) / 1e6; this.pr = profile(segs); features.push(this); }
  P(u, w) { return [this.ox + u * this.c - w * this.s, this.oz + u * this.s + w * this.c]; }
  h(x, z, o) { const dx = x - this.ox, dz = z - this.oz, u = dx * this.c + dz * this.s, w = -dx * this.s + dz * this.c; if (u < 0 || u > this.pr.W || w < this.w0 || w > this.w1) return false;
    const s = this.pr.at(u), y = s.f(u - s.u0); if (y <= o.h) return false; const d = s.d(u - s.u0); o.h = y; o.gx = d * this.c; o.gz = d * this.s; o.kind = s.stairs ? 'stairs' : s.kind; return true; }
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
  constructor(cx, cz, r0, a0, segs, o = {}) { Object.assign(this, { cx, cz, r0, a0, o }); this.pr = profile(segs); this.dir = o.dir || 1; features.push(this); }  // covers a quarter turn starting at a0 degrees
  h(x, z, o) { const dx = x - this.cx, dz = z - this.cz, a = this.a0 * D2, c = Math.cos(a), s = Math.sin(a), p = dx * c + dz * s, q = -dx * s + dz * c; if (p < 0 || q < 0) return false;
    const R = Math.hypot(dx, dz); let u = this.dir > 0 ? R - this.r0 : this.r0 - R; const B = this.o.box; if (u < 0) return false;
    if (u > this.pr.W) { if (!B || x < B[0] || x > B[1] || z < B[2] || z > B[3]) return false; u = this.pr.W; }
    if (B && (x < B[0] || x > B[1] || z < B[2] || z > B[3])) return false;
    const g = this.pr.at(u), y = g.f(u - g.u0); if (y <= o.h) return false; const d = u >= this.pr.W ? 0 : g.d(u - g.u0) * this.dir; o.h = y; o.gx = R > 1e-4 ? d * dx / R : 0; o.gz = R > 1e-4 ? d * dz / R : 0; o.kind = g.kind; return true; }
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
export function bowlSD(x, z) { const { A, B } = BOWL, a = Math.hypot(x - A[0], z - A[1]) - A[2], b = Math.hypot(x - B[0], z - B[1]) - B[2], k = 3.2, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }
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
const seg = (x, z, s) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1]; if (!dx && !dz) return { t: 0, d: Math.hypot(x - s.a[0], z - s.a[1]) }; const t = ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1), u = Math.min(1, Math.max(0, t)); return { t, d: Math.hypot(x - s.a[0] - dx * u, z - s.a[1] - dz * u) }; };
const ss = T.MathUtils.smoothstep;
class Pool {
  constructor(o) { Object.assign(this, o); features.push(this); const pts = this.pts = []; let [x, z] = o.from; const n = {}; for (let i = 0; i < 80; i++) { this.g(x, z, n); const d = this.sd(x, z) * .8; x -= n.x * d; z -= n.z * d; }
    const x0 = x, z0 = z, st = .4; for (let i = 0; i < 2000; i++) { pts.push([x, z]); this.g(x, z, n); x += -n.z * st; z += n.x * st; for (let k = 0; k < 3; k++) { this.g(x, z, n); const d = this.sd(x, z) * .8; x -= n.x * d; z -= n.z * d; } if (i > 8 && Math.hypot(x - x0, z - z0) < st * .8) break; } }   // walk round the lip once
  sd(x, z) { let m = 1e9; for (const s of this.shapes) { const d = seg(x, z, s).d - s.r, h = Math.max(this.k - Math.abs(m - d), 0) / this.k; m = Math.min(m, d) - h * h * this.k * .25; } return m; }
  g(x, z, n) { const e = .01, a = this.sd(x + e, z) - this.sd(x - e, z), b = this.sd(x, z + e) - this.sd(x, z - e), l = Math.hypot(a, b) || 1; n.x = a / l; n.z = b / l; return n; }
  depth(x, z) { let D = this.deep(x, z); for (const s of this.shapes) if (s.out) { const q = seg(x, z, s); if (q.t > 0) D *= 1 - ss(q.t, .25, 1) * (1 - ss(q.d, s.r + 1, s.r + 4)); } return D; }
  y(x, z) { const d = -this.sd(x, z); if (d <= 0) return this.Y; const q = 1 - Math.min(1, d / this.w), S = .8, m2 = 1 - (1 - S) ** 2; let y = this.Y - this.depth(x, z) * (1 - (1 - Math.sqrt(1 - q * q * m2)) / S); for (const b of this.bumps) y += b.h * (1 - ss(Math.hypot(x - b.x, z - b.z), b.r0, b.r1)); return y; }
  h(x, z, o) { o.h = this.y(x, z); o.kind = 0; if (this.sd(x, z) < 0) { const e = .004; o.gx = (this.y(x + e, z) - this.y(x - e, z)) / (2 * e); o.gz = (this.y(x, z + e) - this.y(x, z - e)) / (2 * e); } else o.gx = o.gz = 0; return true; }
  copings() { const N = this.pts.length, ok = this.pts.map(p => this.depth(p[0], p[1]) > 1.1), s = ok.findIndex((v, i) => v && !ok[(i + N - 1) % N]); let run = []; for (let i = 0; i <= N; i++) { const k = (s + i) % N; if (ok[k] && i < N) run.push([this.pts[k][0], this.Y, this.pts[k][1]]); else { if (run.length > 6) rail('coping', run); run = []; } } }
  inward(p, dist) { let x = p[0], z = p[1], last = 0; const n = {}, st = .05; for (let k = 0; k < dist / st - .01; k++) { this.g(x, z, n); const a = x - n.x * st, b = z - n.z * st, d = this.sd(a, b); if (d > last) break; x = a; z = b; last = d; } return [x, z]; }   // stops at the middle of narrow channels
  near(x, z) { let b = 0, bd = 1e9; this.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = i; } }); return b; }
  spot(i, along, down) { // a place on the wall: metres along the lip from point i, metres down the curve
    const N = this.pts.length, f = i + along / .4, a = Math.floor(f), t = f - a, p = this.pts[(a % N + N) % N], q = this.pts[((a + 1) % N + N) % N], o = {}, n = {}; let x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, y = this.Y, done = 0, st = .03;
    for (let k = 0; k < 200 && done < down; k++) { this.g(x, z, n); x -= n.x * st; z -= n.z * st; const v = this.y(x, z); done += Math.hypot(st, v - y); y = v; } this.h(x, z, o); const l = Math.hypot(o.gx, 1, o.gz); return { p: [x - o.gx / l * .02, o.h + .02 / l, z - o.gz / l * .02], n: [-o.gx / l, 1 / l, -o.gz / l] }; }
  mesh(G) { const N = this.pts.length, R = 14, off = k => this.w * (k / R) ** 1.5, rings = Array.from({ length: R + 1 }, () => []), nn = {}; for (const p of this.pts) { let q = p, d = 0, stop = false; rings[0].push(p); for (let k = 1; k <= R; k++) { const n = Math.max(1, Math.round((off(k) - off(k - 1)) / .12)), st = (off(k) - off(k - 1)) / n; for (let i = 0; i < n && !stop; i++) { this.g(q[0], q[1], nn); const a = [q[0] - nn.x * st, q[1] - nn.z * st], e = this.sd(a[0], a[1]); if (e > d) stop = true; else { q = a; d = e; } } rings[k].push(q); } } const o = {}, at = (k, j) => { const p = rings[k][j % N], a = k ? p : this.inward(p, .012); this.h(a[0], a[1], o); const l = Math.hypot(o.gx, 1, o.gz); return { p: [p[0], k ? o.h : this.Y, p[1]], n: [-o.gx / l, 1 / l, -o.gz / l], u: j * .4, v: k * .35 }; };
    const band = (k0, k1, col) => G.grid(k1 - k0, N, (a, b) => at(k0 + Math.round(a * (k1 - k0)), Math.round(b * N)), col, 0); band(0, 1, C.teal); band(1, R, C.slate);
    const s = .55, seen = new Map(), q = (x, z) => { const key = Math.round(x * 1000) * 1e6 + Math.round(z * 1000); let v = seen.get(key); if (!v) { this.h(x, z, o); const l = Math.hypot(o.gx, 1, o.gz); v = { p: [x, o.h - .012, z], n: [-o.gx / l, 1 / l, -o.gz / l], u: x, v: z }; seen.set(key, v); } return { ...v, p: [...v.p] }; };
    for (let x = -X; x < X; x += s) for (let z = -Z; z < Z; z += s) if (this.sd(x + s / 2, z + s / 2) < -this.w + .75) G.grid(1, 1, (a, b) => q(x + a * s, z + b * s), C.slate, 6);
    const t = .27, lay = (x, z) => { const v = q(x, z); v.p[1] -= .07; return v; }; for (let x = -X; x < X; x += t) for (let z = -Z; z < Z; z += t) { const d = this.sd(x + t / 2, z + t / 2); if (d < -.9 && d > -this.w + .4) G.grid(1, 1, (a, b) => lay(x + a * t, z + b * t), C.slate, 0); }   // a lining just under the walls, so nothing shows through where channels meet
    G.poly([[-X, -Z], [X, -Z], [X, Z], [-X, Z]], [this.pts], this.Y, C.cream, 6); }
}

/* ---------- build the layouts ---------- */
export const M = {};          // named pieces, used for placing murals
const box = (x0, x1, z0, z1, y, o) => { const e = new Extrude(x0, 0, 0, z0, z1, [flat(y, x1 - x0, o)], o); e.box = [x0, x1, z0, z1, y]; return e; };
const boxEdges = (x0, x1, z0, z1, y, s = 'nsew') => { if (s.includes('n')) rail('ledge', [[x0, y, z0], [x1, y, z0]]); if (s.includes('s')) rail('ledge', [[x0, y, z1], [x1, y, z1]]); if (s.includes('w')) rail('ledge', [[x0, y, z0], [x0, y, z1]]); if (s.includes('e')) rail('ledge', [[x1, y, z0], [x1, y, z1]]); };
function city() {
  X = 33; Z = 24; rim = 7; LOOK = { back: 4.6, front: 2.9, side: 3.9, base: 0, lot: -4 };
  // Letter spots for B-A-R-K: over the bowl, on the platform rail, high above the half-pipe wall, on the front-right corner
  LETTERS = [['B', -16.5, 3.3, -14.5], ['A', -3, 2.8, 4.75], ['R', 31, 5.1, -19], ['K', 28.1, 3.9, 19.1]]; SPAWN = { x: 9, z: 16, dx: 0, dz: -1 }; MENU = { x: 8.85, z: 11.3 };
  features.push(bowl); M.bowl = bowl; rail('coping', bowl.outline(0).map(p => [p[0], BOWL.y, p[1]]), { closed: true });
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
  M.small = box(4, 8, -16.5, -13, .6, { side: C.teal }); boxEdges(4, 8, -16.5, -13, .6, 'sew'); M.small2 = box(4, 8, -16.5, -15.2, 1.05, { side: C.pink }); boxEdges(4, 8, -16.5, -15.2, 1.05, 'ns');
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
  M.pool = new Pool({ Y, w: 2.9, k: 5, from: [2, 9], deep: x => 3.4 - .7 * ss(x, -13, -3), bumps: [{ x: 2, z: 0, h: 1, r0: 1.1, r1: 4.4 }],
    shapes: [c(2, 0, 9.5), c(-16, -5, 9), c(18, 6, 8), c(7, -14, 6.4), c(-8, 13, 6.4), link([2, 0], [-16, -5], 4.4), link([2, 0], [18, 6], 4.4), link([2, 0], [7, -14], 4.2), link([2, 0], [-8, 13], 4.2),   // five pods round a volcano
      out([20, 8], [33, 17]), out([-19, -8], [-32, -17]), out([9, -16], [24, -20]), out([-10, 14], [-26, 18])] });                                                                                 // four ramps out to the deck
  M.pool.copings(); rail('rail', bend([[-1, Y + .6, 22], [14, Y + .6, 18.5], [21, Y + .6, 22.5], [29, Y + .6, 22.5]]), { bent: true }); rail('rail', bend([[-3, Y + .6, -22.5], [-14, Y + .6, -22.5], [-20, Y + .6, -18.5], [-24, Y + .6, -21.5]]), { bent: true });
  LETTERS = [['B', -24.3, Y + 1.2, -5], ['A', 5, Y + 1.1, -19.6], ['R', 22, Y + 1.1, -.4], ['K', -7, Y + 1.1, 18.7]]; SPAWN = { x: 3, z: 5, dx: -.94, dz: -.34 }; MENU = { x: -16, z: -7 };
}
function halfPipe() { // 50 feet of the City Park half-pipe
  X = 10.4; Z = 7.62; rim = 12; const H = 3.6, d = 2.5, W = arcUp(0, H, .85).W; LOOK = { back: H + 2.6, front: H + 1.4, side: H + .3, base: 0, lot: -.3 };
  M.pipe = new Extrude(-X, 0, 0, -Z, Z, [flat(H, d), arcDown(0, H, .85), flat(.001, 2 * X - 2 * d - 2 * W, { color: C.wood, kind: 1 }), arcUp(0, H, .85), flat(H, d)], { side: C.orange }); M.pipe.start(1); M.pipe.lip(3);
  LETTERS = [['B', -X + d + .5, 5, -4.4], ['A', X - d - .5, 5, -1.6], ['R', -X + d + .5, 5.9, 1.6], ['K', X - d - .5, 5.9, 4.4]]; SPAWN = { x: 0, z: 0, dx: 1, dz: 0 }; MENU = { x: 0, z: -1.6 };
}
const BUILD = { city, bowl: bigBowl, pipe: halfPipe };
export function loadPark(id) { parkId = BUILD[id] ? id : 'city'; features.length = rails.length = 0; for (const k in M) delete M[k]; BUILD[parkId](); MENU.y = heightAt(MENU.x, MENU.z); return parkId; }

/* ---------- height lookup: o = { h, gx, gz, nx, ny, nz, kind } ---------- */
export function ground(x, z, o) {
  o.h = 0; o.gx = o.gz = 0; o.kind = 0;
  if (x < -X || x > X || z < -Z || z > Z) { o.h = rim; o.nx = o.nz = 0; o.ny = 1; return o; }
  for (let i = 0; i < features.length; i++) if (features[i].h(x, z, o) && i === 0) break;      // the bowl deck owns its area
  const l = 1 / Math.hypot(o.gx, 1, o.gz); o.nx = -o.gx * l; o.ny = l; o.nz = -o.gz * l; return o;
}
const tmp = {}; export const heightAt = (x, z) => ground(x, z, tmp).h;

/* ---------- drawing ---------- */
export function buildPark() {
  const G = new Geo(); features.forEach(f => f.mesh(G));
  if (parkId === 'city') { G.grid(1, 1, (a, b) => ({ p: [-3 + a * 36, 0, -Z + b * 48], n: [0, 1, 0], u: -3 + a * 36, v: -Z + b * 48 }), C.floor, 6); G.grid(1, 1, (a, b) => ({ p: [-X + a * 30, 0, -5 + b * 29], n: [0, 1, 0], u: -X + a * 30, v: -5 + b * 29 }), C.floor, 6); }
  for (const r of rails) { const post = (x, y, z) => G.tube([[x, heightAt(x, z), z], [x, y, z]], .045, C.ink);
    if (r.kind === 'coping') G.tube(r.pts, .075, C.orange, r.closed); else if (r.kind === 'ledge') G.tube(r.pts, .04, C.steel);
    else { G.tube(r.pts, .075, '#e8344e'); if (r.bent) { const n = Math.round(r.len / 2.3); for (let i = 0; i <= n; i++) { const at = Math.min(r.len - .05, Math.max(.05, i / n * r.len)), s = r.segs.find(s => at <= s.s + s.L), t = (at - s.s) / s.L; post(...s.a.map((v, k) => v + (s.b[k] - v) * t)); } } else for (const s of r.segs) { const n = Math.max(1, Math.round(s.L / 2.2)); for (let i = 0; i <= n; i++) { const t = Math.min(.98, Math.max(.02, i / n)), p = s.a.map((v, k) => v + (s.b[k] - v) * t); post(p[0], p[1], p[2]); } } } }
  const fence = (pts, h) => { G.tube(pts.map(p => [p[0], p[1] + h, p[2]]), .035, C.steel); G.tube(pts.map(p => [p[0], p[1] + h * .55, p[2]]), .025, C.steel); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.1)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[2] + (b[2] - a[2]) * k / n; G.tube([[x, a[1], z], [x, a[1] + h, z]], .025, C.steel, false, 5); } } };
  if (parkId === 'city') { fence([[15.15, 3.6, -23.9], [15.15, 3.6, -14.1]], .95); fence([[32.85, 3.6, -23.9], [32.85, 3.6, -14.1]], .95); } if (parkId === 'pipe') for (const k of [-1, 1]) fence([[k * (X - .15), 3.6, -Z + .1], [k * (X - .15), 3.6, Z - .1]], .95);
  // brick walls round the park, taller at the back
  const wall = (o, a, n, h) => { G.rect(o, a, [0, h, 0], n, C.brick, 2); const L = Math.hypot(...a), ux = a[0] / L, uz = a[2] / L; G.add(new T.BoxGeometry(L + .5, .22, .55), new T.Matrix4().makeRotationY(-Math.atan2(uz, ux)).setPosition(o[0] + a[0] / 2 - n[0] * .2, h + .1, o[2] + a[2] / 2 - n[2] * .2), C.cream, 0); };
  const L = LOOK, w = 2 * X, dp = 2 * Z; wall([-X, 0, -Z], [w, 0, 0], [0, 0, 1], L.back); wall([-X, 0, Z], [w, 0, 0], [0, 0, -1], L.front); wall([-X, 0, -Z], [0, 0, dp], [1, 0, 0], L.side); wall([X, 0, -Z], [0, 0, dp], [-1, 0, 0], L.side);
  // light poles, trees, buildings and small props outside the riding area
  const at = (x, y, z, ry = 0, s = 1) => new T.Matrix4().makeRotationY(ry).scale(new T.Vector3(s, s, s)).setPosition(x, y, z);
  const zl = Z + 1.5, xl = X * .72, by = L.base, ty = by + 11; for (const [x, z] of parkId === 'pipe' ? [[-xl, -zl], [xl, -zl], [-xl, zl], [xl, zl]] : [[-xl, -zl], [0, -zl], [xl * .92, -zl], [-xl, zl], [2, zl], [xl, zl]]) { G.tube([[x, 0, z], [x, ty, z]], .13, C.ink); G.tube([[x, ty, z], [x, ty + .2, z - Math.sign(z) * 1.6]], .08, C.ink); G.add(new T.BoxGeometry(1.2, .25, .6), at(x, ty + .15, z - Math.sign(z) * 1.8), C.yellow, 3); }
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = Math.cos(a) * (X + 8 + rnd() * 6), z = Math.sin(a) * (Z + 8 + rnd() * 5), h = by + 4 + rnd() * 2.5; G.tube([[x, 0, z], [x + rnd() - .5, h, z]], .22, '#6b4336'); for (let k = 0; k < 4; k++) G.add(new T.IcosahedronGeometry(1.5 + rnd() * 1.1, 1), at(x + (rnd() - .5) * 2.6, h + .6 + rnd() * 1.8, z + (rnd() - .5) * 2.6, rnd() * 3), [C.leaf, '#f2b84b', '#d97b35', '#8fb35a'][(i + k) % 4], 4); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .15, x = Math.cos(a) * (X + 33), z = Math.sin(a) * (Z + 32), h = by + 11 + rnd() * 17, w = 11 + rnd() * 6, c = [C.plum, C.slate2, C.brick, '#c77a5a', '#4b5f86'][i % 5], m = at(x, 0, z, -Math.round(a / 1.5708) * 1.5708);
    const g = new Geo(); g.rect([-w / 2, 0, w / 2], [w, 0, 0], [0, h, 0], [0, 0, 1], c, 5); g.rect([-w / 2, 0, -w / 2], [w, 0, 0], [0, h, 0], [0, 0, -1], c, 5); g.rect([w / 2, 0, -w / 2], [0, 0, w], [0, h, 0], [1, 0, 0], c, 5); g.rect([-w / 2, 0, -w / 2], [0, 0, w], [0, h, 0], [-1, 0, 0], c, 5); g.rect([-w / 2, h, -w / 2], [w, 0, 0], [0, 0, w], [0, 1, 0], C.cream, 0);
    const b = G.k.length, v = new T.Vector3(); for (let j = 0; j < g.k.length; j++) { v.fromArray(g.p, j * 3).applyMatrix4(m); G.p.push(v.x, v.y, v.z); v.fromArray(g.n, j * 3).transformDirection(m); G.n.push(v.x, v.y, v.z); } G.c.push(...g.c); G.e.push(...g.e); G.k.push(...g.k); G.uv.push(...g.uv); G.i.push(...g.i.map(q => q + b));
    if (i % 3 === 0) { G.add(new T.CylinderGeometry(1.7, 1.7, 3, 10), at(x, h + 3, z), C.wood2, 3); G.add(new T.ConeGeometry(1.9, 1.3, 10), at(x, h + 5.1, z), C.plum, 3); for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) G.tube([[x + p, h, z + q], [x + p, h + 1.6, z + q]], .12, C.ink); } }
  return G;
}
export const lotY = () => LOOK.lot;
loadPark('city');
