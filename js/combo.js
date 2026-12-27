// Scoring for one run: the live combo, repeats, letters and totals. No drawing in here.
import { CFG } from './config.js';
import { SECRET } from './tricks.js';
const S = CFG.score;
export class Combo {
  constructor(on) { this.on = on; this.reset(); }
  reset() { this.score = 0; this.best = 0; this.used = {}; this.letters = {}; this.meter = 0; this.bonus = 1; this.clear(); }
  get last() { return this.list[this.list.length - 1]; }
  get full() { return this.meter >= 1; }
  charge(v) { const was = this.full; this.meter = Math.max(0, Math.min(1, this.meter + v)); if (this.full && !was) this.on('full', {}); }   // the Zoomies meter
  spend() { this.meter = 0; }
  clear() { this.list = []; this.points = 0; this.live = this.held = null; this.grace = 0; this.told = false; }
  get active() { return this.list.length > 0; }
  get mult() { return this.list.length; }
  get value() { return Math.round(this.points + (this.live ? this.live.pts : 0)) * this.mult; }
  repeat(name) { const n = this.used[name] = (this.used[name] || 0) + 1; return S.repeat[Math.min(n, S.repeat.length) - 1]; }
  add(name, pts) { const k = this.repeat(name) * this.bonus; this.charge(S.meterTrick); this.points += Math.round(pts * k); this.list.push(name); this.grace = 0; this.on('trick', { name, pts: Math.round(pts * k), stale: k < this.bonus }); this.secret(); }
  hold(name, start) { this.endHold(); const k = this.repeat(name) * this.bonus; this.charge(S.meterTrick); this.list.push(name); this.live = { name, k, pts: start * k }; this.grace = 0; this.on('trick', { name, pts: Math.round(start * k), stale: k < this.bonus }); this.secret(); }   // grinds, manuals and grabs keep paying while held
  again(name, start) { const o = this.live || this.held; if (o && this.last === o.name) { if (!this.live) this.points -= o.pts; this.live = null; this.list.pop(); this.used[o.name]--; } this.hold(name, start); }   // a double takes the place of the single it grew out of: one trick, worth more
  secret() { if (this.told || !SECRET.a.some(n => this.list.includes(n)) || !SECRET.b.some(n => this.list.includes(n))) return; this.told = true; this.points += SECRET.pts; this.on('secret', { name: SECRET.name, pts: SECRET.pts }); }
  tick(perSec, dt) { if (this.live) this.live.pts += perSec * this.live.k * dt; }
  endHold() { if (this.live) { this.points += this.live.pts; this.held = this.live; this.live = null; } }
  ground(dt) { if (!this.active) return; this.grace += dt; if (this.grace > S.comboGrace) this.bank(); }
  bank() { this.endHold(); if (!this.active) return 0; const v = this.value, n = this.mult; this.score += v; this.best = Math.max(this.best, v); this.charge(Math.min(S.meterBank[0], v / S.meterBank[1])); this.clear(); this.on('bank', { value: v, mult: n }); return v; }
  lose() { this.endHold(); const v = this.value; if (this.active) this.on('lost', { value: v }); this.meter *= .5; this.clear(); }
  letter(ch) { if (this.letters[ch]) return false; this.letters[ch] = true; this.score += S.letter; const all = 'BARK'.split('').every(c => this.letters[c]); if (all) this.score += S.allLetters; this.on('letter', { ch, all }); return true; }
}
export const rankFor = score => CFG.ranks.find(r => score >= r[0])[1];
