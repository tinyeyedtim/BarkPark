// The King's crew in a level: when they come, whether they hit you, and the boss who skates ahead. Numbers are in config.js (foes, bosses), how they look is in villains.js.
import * as T from '../lib/three.min.js';
import { CFG } from './config.js';
import { heightAt, Geo } from './park.js';
import { NOW } from './levels.js';
import { Villain, loadCrew } from './villains.js';
import { toon, inkHull } from './art.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), F = CFG.foes, WHO = { pup: ['pup'], conga: ['pup2', 'pup', 'pup2'], guard: ['guard'], wheel: ['wheel'] };
const shade = new T.MeshBasicMaterial({ color: '#1f1830', transparent: true, opacity: .28, depthWrite: false });
const solid = (G, thick = .02) => { const g = G.build(), m = new T.Mesh(g, toon(new T.MeshLambertMaterial({ vertexColors: true }), { rim: .2 })), h = new T.Mesh(g, inkHull(thick)); m.add(h); m.visible = false; return m; };
function mark() { const G = new Geo(); G.add(new T.CylinderGeometry(.11, .055, .4, 10), new T.Matrix4().setPosition(0, .34, 0), '#ffd23e'); G.add(new T.SphereGeometry(.075, 12, 9), new T.Matrix4().setPosition(0, 0, 0), '#ffd23e'); return solid(G); }
function wheel() { const G = new Geo(), r = Math.PI / 2; G.add(new T.TorusGeometry(.2, .1, 10, 22), new T.Matrix4(), '#8dff3a'); G.add(new T.CylinderGeometry(.17, .17, .1, 18), new T.Matrix4().makeRotationX(r), '#6d2be0'); G.add(new T.BoxGeometry(.3, .05, .12), new T.Matrix4(), '#fff6e6'); return solid(G); }
export class Foes {
  constructor(scene, open, tell) { this.scene = scene; this.open = open; this.tell = tell; this.box = new T.Group(); scene.add(this.box); this.list = []; this.boss = null; this.t = 0; }
  preload() { return loadCrew(this.open); }
  // called when a level opens. The dogs' pictures come in the background; until they are there nobody is on the course
  set(level) { for (const c of [...this.box.children]) this.box.remove(c); this.list = []; this.boss = null; this.level = level; this.wait = Promise.resolve(); if (!level) return; const jobs = [];
    this.list = NOW.foes.map(f => { const o = { ...f, F: F[f.kind], y: heightAt(f.x, 0), dogs: WHO[f.kind].map((k, i) => { const v = k === 'wheel' ? { root: wheel(), ready: true, wheel: true } : new Villain(k); this.box.add(v.root); v.dark = new T.Mesh(new T.CylinderGeometry(v.wheel ? .28 : .42, v.wheel ? .28 : .42, .01, 18), shade); this.box.add(v.dark); if (v.load) jobs.push(v.load(this.open)); v.off = (i - (WHO[f.kind].length - 1) / 2) * .95; return v; }), mark: mark() }; this.box.add(o.mark); return o; });
    const B = CFG.bosses[level.id]; if (B) { const v = new Villain(B.who); this.box.add(v.root); jobs.push(v.load(this.open)); this.boss = { ...B, v, x: NOW.start + B.lead, line: track() }; } this.wait = Promise.allSettled(jobs); this.reset(); }
  reset() { this.t = 0; for (const f of this.list) { f.state = 0; f.pop = 0; } if (this.boss) { this.boss.x = null; this.boss.act = 0; } }
  back(x) { for (const f of this.list) if (f.x > x) f.state = 0; }   // after a fall: whoever is still ahead comes again
  where(f, px) { const d = f.x - px, idle = clamp((d - f.F.from) / 6, 0, 1), roll = clamp(d, -6, f.F.from) * f.F.meet; return f.x + roll + Math.sin(this.t * 1.5 + f.x) * .9 * idle; }   // always f.x at the moment you get there
  tick(dt, sk) { this.t += dt; const p = sk.pos, K = F; for (const f of this.list) { const d = f.x - p.x; if (d > K.warn || d < -7 || f.state > 1 || !f.dogs.every(v => v.ready)) continue;
      if (f.state === 0) { f.state = 1; this.tell('warn', f); }
      if (sk.mode === 'bail') continue; const x = this.where(f, p.x), high = p.y - f.y; if (high < f.F.high && f.dogs.some(v => Math.abs(x + v.off - p.x) < .4)) { f.state = 2; this.tell('hit', f); continue; }
      if (d < -f.F.half - .4) { f.state = 2; if (sk.mode === 'air' || sk.mode === 'grind') this.tell('clear', f); } } }
  draw(dt, sk, pos, along, on) { this.box.visible = !!this.level; if (!this.level) return; const px = pos.x; for (const f of this.list) { const near = Math.abs(f.x - px) < 26, d = f.x - px, x = this.where(f, px); f.dogs.forEach((v, i) => { v.root.visible = v.dark.visible = near && v.ready; if (!v.root.visible) return; const X = x + v.off, hop = v.wheel ? Math.abs(Math.sin(clamp(d, 0, 30) * .42)) * 1.1 : 0; const Y = heightAt(X, 0); v.dark.position.set(X, Y + .012, 0); v.root.position.set(X, Y + (v.wheel ? .3 + hop : 0), 0); if (v.wheel) { v.root.rotation.z = -X * 3.2; return; } v.outline(on); v.root.rotation.y = Math.PI + .25; v.show('go', this.t * 1.1 + i * .33); v.root.rotation.z = 0; });
        f.mark.visible = near && f.state === 1 && d > 1.5; if (f.mark.visible) { f.mark.position.set(x, heightAt(x, 0) + (f.kind === 'guard' ? 2.15 : 1.5) + Math.abs(Math.sin(this.t * 7)) * .22, 0); f.mark.rotation.y = this.t * 3; } }
    const b = this.boss; if (!b || !b.v.ready) return; const want = Math.min(px + b.lead * (1 + .12 * Math.sin(this.t * .7)), NOW.finish + 14); if (b.x === null || Math.abs(want - b.x) > 22) b.x = want; b.x += (want - b.x) * (1 - Math.exp(-3.5 * dt)); b.act -= dt; const i = clamp((b.x + NOW.X) * 2, 0, b.line.length - 2), k = Math.floor(i), y = b.line[k] + (b.line[k + 1] - b.line[k]) * (i - k), slope = clamp((b.line[k + 1] - b.line[k]) * 2, -1, 1), wild = b.panic && along > b.panic;
    b.v.root.visible = true; b.v.outline(on); b.v.root.position.set(b.x, y, -1.75); b.v.root.rotation.set(0, wild || b.act <= 0 ? .12 + Math.sin(this.t * 3) * .12 : Math.PI + .5, Math.atan(slope) * .8, 'YXZ'); b.v.show(b.act > 0 ? 'point' : wild ? 'panic' : 'go', this.t * (wild ? 2.2 : .75)); } }
// the way a boss takes: along the far edge of the path, over every hole in one long jump
function track() { const n = Math.ceil(NOW.X * 4), L = new Float32Array(n), hole = x => NOW.pits.find(p => x > p[0] - .3 && x < p[1] + .3); let last = heightAt(-NOW.X + 1, -1.75); for (let i = 0; i < n; i++) { const x = -NOW.X + i / 2; if (!hole(x)) last = heightAt(clamp(x, -NOW.X + .1, NOW.X - .1), -1.75); L[i] = last; }
  for (const [a, b] of NOW.pits) { const i = Math.floor((a - .3 + NOW.X) * 2), j = Math.min(n - 1, Math.ceil((b + .3 + NOW.X) * 2)), w = j - i; for (let k = i; k <= j; k++) { const t = (k - i) / w; L[k] = L[i] + (L[j] - L[i]) * t + Math.min(2.2, w * .11) * 4 * t * (1 - t); } }
  for (let r = 0; r < 2; r++) { const o = L.slice(); for (let i = 2; i < n - 2; i++) L[i] = Math.max((o[i - 2] + o[i - 1] + o[i] + o[i + 1] + o[i + 2]) / 5, o[i] - .12); } return L; }
