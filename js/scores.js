// High scores. Everything goes through getTop / add, so an online board can replace this file's insides later.
const KEY = 'jax-judge-skate-scores-v1', MAX = 10; let memory = {}, works = true, board = 'city'; const key = () => board === 'city' ? KEY : `${KEY}-${board}`;   // one list per park
const load = () => { try { const v = JSON.parse(localStorage.getItem(key()) || '[]'); return Array.isArray(v) ? v.filter(s => s && Number.isFinite(s.score)).slice(0, MAX) : []; } catch { works = false; return memory[board] || []; } };
const save = l => { memory[board] = l; try { localStorage.setItem(key(), JSON.stringify(l)); } catch { works = false; } };
const clean = s => (String(s || '').toUpperCase().replace(/[^A-Z]/g, '') + 'AAA').slice(0, 3);
export const Scores = {
  use(id) { board = id; },
  async getTop() { return load(); },
  async qualifies(score) { const l = load(); return score > 0 && (l.length < MAX || score > l[l.length - 1].score); },
  async add({ name, score, dog, rank }) { const e = { name: clean(name), score: Math.round(score), dog, rank, at: Date.now() }, l = [...load(), e].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, MAX); save(l); return { list: l, place: l.indexOf(e) + 1 }; },
  get saved() { load(); return works; }
};
const PREF = 'jax-judge-skate-prefs-v1';
export const Prefs = { get() { try { return JSON.parse(localStorage.getItem(PREF) || '{}') || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(PREF, JSON.stringify({ ...this.get(), ...o })); } catch { /* private browsing: just forget */ } } };
