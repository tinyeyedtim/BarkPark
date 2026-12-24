// Scoring for one run: the live combo, repeats, letters and totals. No drawing in here.
import { CFG } from './config.js';
const S = CFG.score;
export class Combo {
  constructor(on) { this.on = on; this.reset(); }
  reset() { this.score = 0; this.best = 0; this.used = {}; this.letters = {}; this.clear(); }
  clear() { this.list = []; this.points = 0; this.live = null; this.grace = 0; }
  get active() { return this.list.length > 0; }
  get mult() { return this.list.length; }
  get value() { return Math.round(this.points + (this.live ? this.live.pts : 0)) * this.mult; }
  repeat(name) { const n = this.used[name] = (this.used[name] || 0) + 1; return S.repeat[Math.min(n, S.repeat.length) - 1]; }
  add(name, pts) { const k = this.repeat(name); this.points += Math.round(pts * k); this.list.push(name); this.grace = 0; this.on('trick', { name, pts: Math.round(pts * k), stale: k < 1 }); }
  hold(name, start) { this.endHold(); const k = this.repeat(name); this.list.push(name); this.live = { name, k, pts: start * k }; this.grace = 0; this.on('trick', { name, pts: Math.round(start * k), stale: k < 1 }); }   // grinds, manuals and grabs keep paying while held
  tick(perSec, dt) { if (this.live) this.live.pts += perSec * this.live.k * dt; }
  endHold() { if (this.live) { this.points += this.live.pts; this.live = null; } }
  ground(dt) { if (!this.active) return; this.grace += dt; if (this.grace > S.comboGrace) this.bank(); }
  bank() { this.endHold(); if (!this.active) return 0; const v = this.value, n = this.mult; this.score += v; this.best = Math.max(this.best, v); this.clear(); this.on('bank', { value: v, mult: n }); return v; }
  lose() { this.endHold(); const v = this.value; if (this.active) this.on('lost', { value: v }); this.clear(); }
  letter(ch) { if (this.letters[ch]) return false; this.letters[ch] = true; this.score += S.letter; const all = 'BARK'.split('').every(c => this.letters[c]); if (all) this.score += S.allLetters; this.on('letter', { ch, all }); return true; }
}
export const rankFor = score => CFG.ranks.find(r => score >= r[0])[1];
