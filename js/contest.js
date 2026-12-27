// The 2-minute run on the Halfpipe and the Golden Halfpipe: a competition of eight dogs. The other seven stand on the deck; only their scores move.
import * as T from '../lib/three.min.js';
import { DOGS } from './config.js';
import { heightAt } from './park.js';
import { Villain, rivalKey } from './villains.js';
const NAMES = { king: 'The King', duke: 'Duke', athena: 'Athena' };
export const dogName = k => NAMES[k] || DOGS[k].name;
// style. total: how much the final score changes from time to time (.1 is 10%). hits: combos in 2 minutes. burst: 0 is even, 3 is a few huge ones. bails: how often nothing comes of it
const STYLE = { steady: { total: .06, hits: 15, burst: .3, bails: .02, line: 'Slow and steady' }, smooth: { total: .1, hits: 11, burst: 1, bails: .06, line: 'Smooth, few mistakes' }, wild: { total: .3, hits: 8, burst: 3, bails: .35, line: 'Huge combos, big bails' }, busy: { total: .14, hits: 17, burst: .8, bails: .12, line: 'Never stops' }, late: { total: .15, hits: 9, burst: 1.6, bails: .1, line: 'Saves the best for last' }, royal: { total: .07, hits: 10, burst: 1.4, bails: .02, line: 'Does not miss' } };
// who, about how many points, style. brother: Jax or Judge, whoever you are not. Third place on the Halfpipe is for a new player
export const CONTEST = {
  pipe: { title: 'Halfpipe Contest', prize: 'gold medal', wear: ['extra', 'medal'], field: [['brother', 60000, 'smooth'], ['jackrussell', 44000, 'wild'], ['dachshund', 27000, 'steady'], ['collie', 20000, 'busy'], ['beagle', 14500, 'late'], ['pomeranian', 9500, 'wild'], ['boxer', 6500, 'smooth']] },
  gold: { title: 'Golden Halfpipe Final', prize: "champion's belt", wear: ['extra', 'belt'], field: [['king', 185000, 'royal'], ['athena', 162000, 'smooth'], ['duke', 138000, 'late'], ['brother', 124000, 'smooth'], ['jackrussell', 105000, 'wild'], ['collie', 84000, 'busy'], ['dachshund', 66000, 'steady']] } };
const SPARE = ['husky', 'golden', 'labrador'];
const SPOTS = { pipe: [[-1, -17], [-1, -4], [-1, 4], [-1, 17], [1, -16.5], [1, 0], [1, 16.5]], gold: [[-1, -20], [-1, -16.6], [-1, -5], [-1, 4], [1, -17.5], [1, -5], [1, 5]] }, DECK = { pipe: 9.6, gold: 11.5 };
export const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
export function plan(style, points, rnd = Math.random) { // when this dog's combos come, and what each is worth
  const S = STYLE[style], total = points * (1 + (rnd() + rnd() - 1) * S.total * 1.4), n = S.hits, L = []; for (let i = 0; i < n; i++) { const last = i === n - 1; L.push({ t: last ? 113 + rnd() * 9 : 5 + (i + rnd() * .9) * 104 / (n - 1), w: !last && rnd() < S.bails ? 0 : (.6 + rnd() ** (1 + S.burst) * (1 + S.burst * 2)) * (last && style === 'late' ? 3 : 1) }); }
  const sum = L.reduce((a, e) => a + e.w, 0) || 1; return L.map(e => ({ t: e.t, pts: Math.round(total * e.w / sum / 10) * 10 })); }
export class Contest {
  constructor(scene, open, tell) { this.scene = scene; this.open = open; this.tell = tell; this.box = new T.Group(); this.box.visible = false; scene.add(this.box); this.dogs = {}; this.on = false; }
  // who is in it, for this map and your dog
  field(park, dog) { const spare = SPARE.filter(k => k !== dog), used = CONTEST[park].field.map(f => f[0]); return CONTEST[park].field.map(([k, points, style]) => ({ who: k === 'brother' ? (dog === 'jax' ? 'judge' : 'jax') : k === dog ? spare.find(q => !used.includes(q)) : k, points, style, line: STYLE[style].line })); }
  // the shapes of the seven dogs, one after the other, so the game keeps moving meanwhile. Without internet some may be missing on the deck; their scores still count
  ready(park, dog) { const want = this.field(park, dog).map(f => f.who); return this.busy = (async () => { for (const k of want) if (!this.dogs[k]) { const v = new Villain(rivalKey(k)); try { await v.load(this.open); this.dogs[k] = v; this.box.add(v.root); if (this.on) this.place(); } catch { /* next time */ } await new Promise(r => setTimeout(r, 30)); } })(); }
  start(park, dog) { this.on = true; this.park = park; this.me = dog; this.t = 0; this.wait = 0; this.box.visible = true; this.rivals = this.field(park, dog).map((f, i) => ({ ...f, name: dogName(f.who), score: 0, todo: plan(f.style, f.points), at: SPOTS[park][i], cheer: 0, sad: 0 })); this.place(); }
  stop() { this.on = false; this.box.visible = false; }
  place() { for (const k in this.dogs) this.dogs[k].root.visible = false; for (const r of this.rivals) { const v = r.v = this.dogs[r.who]; if (!v) continue; const x = r.at[0] * DECK[this.park]; v.root.visible = true; v.root.position.set(x, heightAt(x, r.at[1]), r.at[1]); v.root.rotation.y = r.at[0] > 0 ? Math.PI : 0; } }
  tick(dt) { this.t += dt; for (const r of this.rivals) while (r.todo.length && r.todo[0].t <= this.t) { const e = r.todo.shift(); r.score += e.pts; if (e.pts) { r.cheer = 1.6; r.up = 1.6; } else r.sad = 1.6; this.tell(r, e.pts); } }
  close() { for (const r of this.rivals) { for (const e of r.todo) r.score += e.pts; r.todo = []; } }
  cheer() { for (const r of this.rivals) r.cheer = 1.2 + Math.random(); }   // you did something great
  board(score) { return [...this.rivals.map(r => ({ who: r.who, name: r.name, score: r.score, up: r.up > 0 })), { who: this.me, name: 'You', me: true, score }].sort((a, b) => b.score - a.score || (b.me ? 1 : 0) - (a.me ? 1 : 0)); }
  draw(dt, time, ink) { if (!this.on) return; this.rivals.forEach((r, i) => { r.up = Math.max(0, (r.up || 0) - dt); r.cheer = Math.max(0, r.cheer - dt); r.sad = Math.max(0, r.sad - dt); if (!r.v) return; r.v.outline(ink); r.v.show(r.cheer ? 'cheer' : r.sad ? 'sad' : 'wait', r.cheer ? time * 2.6 + i * .3 : time * .32 + i * .29); }); }
}
