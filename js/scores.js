// High scores. Everything goes through getTop / add, so an online board can replace this file's insides later.
import { CFG } from './config.js';
const KEY = 'jax-judge-skate-scores-v1', MAX = 10; let memory = {}, works = true, board = 'city'; const key = () => board === 'city' ? KEY : `${KEY}-${board}`;   // one list per park
const load = () => { try { const v = JSON.parse(localStorage.getItem(key()) || '[]'); return Array.isArray(v) ? v.filter(s => s && Number.isFinite(s.score)).slice(0, MAX) : []; } catch { works = false; return memory[board] || []; } };
const save = l => { memory[board] = l; try { localStorage.setItem(key(), JSON.stringify(l)); } catch { works = false; } };
const clean = s => (String(s || '').toUpperCase().replace(/[^A-Z]/g, '') + 'AAA').slice(0, 3);
export const Scores = {
  use(id) { board = id; },
  async getTop() { return load(); },
  async qualifies(score) { const l = load(); return score > 0 && (l.length < MAX || score > l[l.length - 1].score); },
  async add({ name, score, dog, rank }) { const e = { name: clean(name), score: Math.round(score), dog, rank, at: Date.now() }, l = [...load(), e].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, MAX); save(l); return { list: l, place: l.indexOf(e) + 1 }; },
  best(id) { const was = board; board = id; const l = load(); board = was; return l[0]?.score || 0; },
  get saved() { load(); return works; }
};
// Goals you keep for good, one set per park or level: three scores and the golden bone. An older saved best counts too.
const GOAL = 'bark-park-goals-v1'; let goals = null; const readGoals = () => { if (!goals) try { goals = JSON.parse(localStorage.getItem(GOAL) || '{}') || {}; } catch { goals = {}; } return goals; };
export const Goals = {
  of(id, best = 0) { const g = readGoals()[id] || {}; return { bone: !!g.bone, tiers: CFG.goals.map(([n], i) => i < (g.tier | 0) || best >= n), more: g.more || {}, place: g.place || 0 }; },   // more: the park goals (js/goals.js). place: the best place in a competition
  win(id, what) { const g = readGoals()[id] ||= {}; if (typeof what === 'string' && what !== 'bone') { g.more ||= {}; if (g.more[what]) return false; g.more[what] = 1; } else if (what === 'bone') { if (g.bone) return false; g.bone = 1; } else { if ((g.tier | 0) >= what) return false; g.tier = what; } try { localStorage.setItem(GOAL, JSON.stringify(goals)); } catch { /* private browsing */ } return true; },
  placed(id, n) { const g = readGoals()[id] ||= {}; if (g.place && g.place <= n) return false; g.place = n; try { localStorage.setItem(GOAL, JSON.stringify(goals)); } catch { /* private browsing */ } return true; } };
// Free Skate keeps one thing: your highest combo on each map
const COMBO = 'bark-park-combos-v1'; let combos = null; const readCombos = () => { if (!combos) try { combos = JSON.parse(localStorage.getItem(COMBO) || '{}') || {}; } catch { combos = {}; } return combos; };
export const Combos = { of: id => readCombos()[id] || 0, add(id, v) { if (v <= Combos.of(id)) return false; combos[id] = Math.round(v); try { localStorage.setItem(COMBO, JSON.stringify(combos)); } catch { /* private browsing */ } return true; } };
const PREF = 'jax-judge-skate-prefs-v1';
export const Prefs = { get() { try { return JSON.parse(localStorage.getItem(PREF) || '{}') || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(PREF, JSON.stringify({ ...this.get(), ...o })); } catch { /* private browsing: just forget */ } } };
