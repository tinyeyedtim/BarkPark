// The goals of the six street parks, only in a 2-minute run: what they are, the things that float in the park for them, and who notices that you did one.
// The three scores and the golden bone are older and live in main.js. x, z: where. h: how high above what is under it (a letter at 1.1 is taken by riding through it).
import * as T from '../lib/three.min.js';
import { Geo, C, heightAt } from './park.js';
import { letterTexture, toon, inkHull } from './art.js';
import { CFG } from './config.js';
const B = 1.1, L = 1.25;
// gap: jump right over the box from one end to the other with that trick in the air, and land it. axis: which way. way: 1 or -1, only in that direction. hill: jump off a hill instead [x, z, on it, clear of it]
// spot: that grind on a rail inside the box, or that lip trick within r of x, z
export const GOALS = {
  city: { word: 'FETCH', at: [[12, -8, B], [24, -19, B], [21.7, .7, B], [24, 11, B], [-9, 12, B]], whistle: [8.5, 5, B], combo: 15000,
    gap: { trick: 'Double Treat', text: 'down the 9 stairs', name: 'Down the Nine!', box: [-19, -14, -4.9, -.6], axis: 'z', way: 1 }, spot: { trick: 'Wheelbarrow', text: 'on the handrail', kind: 'rail', box: [-17.3, -15.7, -7, 1.2] },
    find: { what: 'frisbee', name: 'frisbees', at: [[-27, -2.6, L], [-18, -14.5, L], [-29.6, 19.4, L], [29.6, -3, L], [7, -17.5, L]] } },
  bowl: { word: 'SLURP', at: [[-16, -5, B], [-8, 13, B], [7, -14, B], [18, 6, B], [27, 13, B]], whistle: [9, -1.5, B], combo: 20000,
    gap: { trick: 'Roll Over', text: 'off the volcano', name: 'Eruption!', hill: [2, 0, 3.2, 4.4] }, spot: { trick: 'Lie Down', text: "on the edge by the brothers' wall", lip: true, x: -18.3, z: -13.6, r: 8 },
    find: { what: 'bowl', name: 'water bowls', at: [[33.5, -6, L], [-34, 3, L], [12, 23.5, L], [21, -18.7, L], [-22.5, 16.7, L]] } },
  plaza: { word: 'SNIFF', at: [[-9.5, 0, B], [4.2, -10, B], [22, -17, B], [29, 1.5, B], [13, 15.5, B]], whistle: [-15.5, 0, B], combo: 20000,
    gap: { trick: 'Fire Hydrant', text: 'down the 8 stairs', name: 'Put Out the Fire!', box: [-12, -7, -13.1, -6.9], both: [7.1, 12.9], axis: 'x', way: 1 }, spot: { trick: 'Belly Up', text: 'on a handrail', kind: 'rail', box: [-15, -3, -11, 11] },
    find: { what: 'hydrant', name: 'tiny hydrants', at: [[-29.5, -18, L], [-22, 17.5, L], [1.5, -18, L], [26, 14.5, L], [23, 0, L]] } },
  flow: { word: 'CHASE', at: [[-24, -1, B], [-13.5, -.5, B], [1.5, -1, B], [12, -15, B], [25, 7, B]], whistle: [-30, -3, B], combo: 25000,
    gap: { trick: 'Half Zoomies', text: 'over the pyramid', name: 'Pyramid Scheme!', box: [-18.6, -13.4, -17, -11.8], axis: 'x' }, spot: { trick: 'Helicopter', text: 'on the long rail round the bowl', kind: 'rail', box: [8.5, 41, -23, 23] },
    find: { what: 'squirrel', name: 'squirrels', at: [[-28, -18, L], [-4, -16.5, L], [-28, 16.5, L], [33.5, -17, L], [33.5, 17, L]] } },
  yard: { word: 'BONES', at: [[-18, 9.8, B], [-11.5, -9, B], [12, -9, B], [26, -5, B], [12.5, 8.5, B]], whistle: [-13, 0, B], combo: 30000,
    gap: { trick: 'Buried Treasure', text: 'between the two ramps', name: 'Dig This Gap!', box: [-2, 1, 12.4, 17.6], axis: 'x' }, spot: { trick: 'Tug of War', text: 'on the fun box ledge', kind: 'ledge', box: [-4.3, 4.3, -2.8, -1] },
    find: { what: 'bone', name: 'buried bones', at: [[-27, -20.5, L], [27.5, 20, L], [0, 22, L], [2, -21.5, L], [20.2, 1.4, L]] } },
  mega: { word: 'WOOF', at: [[-9, -13, B], [10, -9, B], [20.5, 12, B], [30, 0, B]], whistle: [-17.5, 0, B], combo: 40000,
    gap: { trick: 'Big Stretch', text: 'over the big gap', name: 'Mind the Gap!', box: [-5.9, -.6, -2.2, 6], axis: 'x', way: 1 }, spot: { trick: 'Head Out the Window', text: 'on the bridge', kind: '', box: [-7.4, 6.4, -4.6, -1.9] },
    find: { what: 'ball', name: 'tennis balls', at: [[-35.5, -17, L], [-35.5, 17, L], [8.5, -20, L], [32, -17, L], [32, 17, L]] } } };
export const QUESTS = ['bark', 'word', 'gap', 'spot', 'combo', 'find'];
// what each one says in the list
export const questText = (id, k) => { const g = GOALS[id]; return { bark: 'Spell B-A-R-K', word: `Word Rush: ${g.word}`, gap: `${g.gap.trick} ${g.gap.text}`, spot: `${g.spot.trick} ${g.spot.text}`, combo: `${g.combo.toLocaleString()} in one combo`, find: `Find 5 ${g.find.name}` }[k]; };

const M = (x = 0, y = 0, z = 0) => new T.Matrix4().setPosition(x, y, z), lump = (G, c, x, y, z, a, b = a, d = a) => G.add(new T.SphereGeometry(1, 14, 10), new T.Matrix4().makeScale(a, b, d).setPosition(x, y, z), c), rod = (G, c, x, y, z, r0, r1, h, turn = 0) => G.add(new T.CylinderGeometry(r0, r1, h, 18), new T.Matrix4().makeRotationX(turn).setPosition(x, y, z), c);
const THINGS = {
  whistle: G => { const Y = '#ffd23e'; rod(G, Y, -.12, 0, 0, .24, .24, .26, Math.PI / 2); G.add(new T.BoxGeometry(.52, .17, .24), M(.2, .155, 0), Y); G.add(new T.BoxGeometry(.13, .06, .26), M(.08, .23, 0), C.ink); rod(G, C.ink, -.12, 0, 0, .1, .1, .28, Math.PI / 2); G.add(new T.TorusGeometry(.1, .025, 8, 16), M(-.38, .13, 0), '#c9ced8'); G.tube([[-.42, .2, 0], [-.5, .42, .05], [-.2, .62, .1], [.12, .5, .02]], .025, C.pink); },
  frisbee: G => { rod(G, C.pink, 0, 0, 0, .3, .36, .08); rod(G, '#fff6e6', 0, .045, 0, .2, .2, .02); rod(G, C.teal, 0, .06, 0, .1, .1, .02); },
  bowl: G => { rod(G, '#2f7fe0', 0, 0, 0, .28, .38, .24); rod(G, '#1d1830', 0, .115, 0, .24, .24, .02); rod(G, '#8fe6ff', 0, .13, 0, .225, .225, .02); G.add(new T.BoxGeometry(.24, .05, .02), M(0, 0, .335), '#fff6e6'); for (const x of [-.12, .12]) for (const y of [-.035, .035]) lump(G, '#fff6e6', x, y, .335, .04, .04, .02); },
  hydrant: G => { const R = '#ff3b4a'; rod(G, R, 0, -.05, 0, .17, .19, .5); rod(G, '#fff6e6', 0, -.3, 0, .25, .25, .07); rod(G, '#fff6e6', 0, .2, 0, .22, .22, .06); lump(G, R, 0, .24, 0, .18, .16, .18); rod(G, '#ffd23e', 0, .42, 0, .05, .06, .08); for (const k of [-1, 1]) rod(G, '#ffd23e', 0, .03, k * .2, .08, .08, .1, Math.PI / 2); },
  squirrel: G => { const b = '#b8622a', d = '#8a4218'; lump(G, b, 0, -.08, 0, .17, .22, .15); lump(G, '#f3d2a8', .09, -.08, 0, .1, .16, .1); lump(G, b, .1, .2, 0, .15, .13, .13); lump(G, '#1d1830', .19, .24, .09, .026); lump(G, '#1d1830', .19, .24, -.09, .026); lump(G, '#1d1830', .25, .19, 0, .022); for (const k of [-1, 1]) { lump(G, d, .06, .34, k * .08, .035, .07, .03); lump(G, d, .05, -.29, k * .08, .12, .045, .05); lump(G, b, .16, -.02, k * .07, .07, .04, .035); } lump(G, d, -.22, -.12, 0, .1, .14, .09); lump(G, d, -.28, .1, 0, .13, .2, .11); lump(G, d, -.2, .3, 0, .11, .1, .1); lump(G, '#8a5a2c', .25, -.01, 0, .05, .06, .05); },
  bone: G => { rod(G, '#fff6e6', 0, 0, 0, .085, .085, .5, Math.PI / 2); for (const x of [-1, 1]) for (const z of [-1, 1]) lump(G, '#fff6e6', x * .09, 0, z * .27, .12); for (const [x, y, z, r] of [[.03, -.06, -.08, .1], [-.05, -.07, .1, .09], [.02, -.1, .02, .12]]) lump(G, '#8a5a2c', x, y, z, r, r * .6, r); },
  ball: G => { lump(G, '#d3f23c', 0, 0, 0, .27); for (const k of [-1, 1]) G.add(new T.TorusGeometry(.19, .02, 6, 26), new T.Matrix4().makeRotationY(Math.PI / 2 + k * .25).setPosition(k * .19, 0, 0), '#fff6e6'); } };
const shapes = {}, textures = {};   // made once
function thing(k) { const g = shapes[k] ||= (() => { const G = new Geo(); THINGS[k](G); return G.build(); })(), m = new T.Mesh(g, shapes.mat ||= toon(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { rim: .25 })); m.add(new T.Mesh(g, shapes.ink ||= inkHull(.028))); return m; }
const sign = ch => { const m = new T.Mesh(shapes.plane ||= new T.PlaneGeometry(1.9, 1.9), textures[ch] ||= new T.MeshBasicMaterial({ map: letterTexture(ch, C.teal), transparent: true, alphaTest: .4, side: T.DoubleSide })); return m; };
export const crosses = (g, a, b) => { if (g.hill) { const [x, z, on, off] = g.hill; return Math.hypot(a.x - x, a.z - z) <= on && Math.hypot(b.x - x, b.z - z) >= off; }
  const [x0, x1, z0, z1] = g.box, [lo, hi, s0, s1, p, q, u, v] = g.axis === 'x' ? [x0, x1, z0, z1, a.x, b.x, a.z, b.z] : [z0, z1, x0, x1, a.z, b.z, a.x, b.x], side = w => g.both ? Math.abs(w) > g.both[0] - .5 && Math.abs(w) < g.both[1] + .5 : w > s0 - .5 && w < s1 + .5;
  return side(u) && side(v) && (g.way !== -1 && p <= lo + .35 && q >= hi - .35 || g.way !== 1 && p >= hi - .35 && q <= lo + .35); };

export class Quest { // tell(what, more): 'take' the whistle, 'letter', 'late', 'found', and 'goal' when one is done
  constructor(scene, tell) { this.tell = tell; this.box = new T.Group(); scene.add(this.box); this.park = ''; this.g = null; this.from = new T.Vector3(); }
  // park: the goals start fresh. Nothing: they are put away
  set(park) { const g = this.g = GOALS[park] || null; this.box.visible = !!g; if (!g) return; this.done = {}; this.left = 0; this.air = false; this.held = 0; this.found = 0; this.t = 0;
    if (this.park !== park) { this.park = park; this.box.clear(); const put = (m, [x, z, h], scale = 1) => { m.scale.setScalar(scale); this.box.add(m); return { m, x, z, y: heightAt(x, z) + h, on: false }; };
      this.whistle = put(thing('whistle'), g.whistle, 1.25); this.signs = g.at.map((p, i) => ({ ...put(sign(g.word[i]), p), ch: g.word[i] })); this.items = g.find.at.map(p => put(thing(g.find.what), p, 1.15)); }
    this.show([this.whistle, ...this.items], true); this.show(this.signs, false); }
  show(l, on) { for (const q of l) q.m.visible = q.on = on; }
  take(l, p) { for (const q of l) if (q.on && Math.hypot(p.x - q.x, p.z - q.z) < 1.7 && Math.abs(p.y + .5 - q.y) < 1.6) { q.on = q.m.visible = false; return q; } return null; }
  goal(k) { if (this.done[k]) return; this.done[k] = true; this.tell('goal', k); }
  bank(v) { if (this.g && v >= this.g.combo) this.goal('combo'); }
  get word() { return this.left > 0 ? this.signs.map(q => [q.ch, !q.on]) : null; }
  tick(dt, sk, combo) { const g = this.g; if (!g) return; const p = sk.pos, up = sk.mode === 'air';
    if (this.left > 0) { if ((this.left -= dt) <= 0) { this.left = 0; this.show(this.signs, false); this.show([this.whistle], true); this.tell('late'); } }
    if (sk.mode !== 'bail') { let q; if (this.take([this.whistle], p)) { this.left = CFG.word; this.show(this.signs, true); this.tell('take', g.word); } if (this.left > 0 && (q = this.take(this.signs, p))) { const more = this.signs.some(s => s.on); if (!more) this.left = 0; this.tell('letter', { ch: q.ch, all: !more }); if (!more) this.goal('word'); }
      if (q = this.take(this.items, p)) { this.found++; this.tell('found', { n: this.found, name: g.find.name, at: q }); if (this.found === this.items.length) this.goal('find'); } }
    if (up && !this.air) { this.from.copy(p); this.used = combo.used[g.gap.trick] || 0; } else if (!up && this.air && sk.mode !== 'bail' && !this.done.gap && (combo.used[g.gap.trick] || 0) > this.used && crosses(g.gap, this.from, p)) this.goal('gap'); this.air = up;
    const s = g.spot, on = s.lip ? sk.mode === 'lip' && sk.lip?.def.name === s.trick && Math.hypot(p.x - s.x, p.z - s.z) < s.r : sk.mode === 'grind' && sk.g?.type === s.trick && (!s.kind || sk.g.r.kind === s.kind) && p.x > s.box[0] && p.x < s.box[1] && p.z > s.box[2] && p.z < s.box[3]; this.held = on ? this.held + dt : 0; if (this.held > .3) this.goal('spot'); }
  draw(dt, cam) { if (!this.g) return; const t = this.t += dt; for (const q of [this.whistle, ...this.items]) if (q.on) { q.m.position.set(q.x, q.y + Math.sin(t * 2.2 + q.x) * .12, q.z); q.m.rotation.set(.18, t * 1.7 + q.x, 0); } for (const q of this.signs) if (q.on) { q.m.position.set(q.x, q.y + Math.sin(t * 2.4 + q.x) * .14, q.z); q.m.quaternion.copy(cam.quaternion); q.m.rotateZ(Math.sin(t * 1.7 + q.z) * .16); } }
}
