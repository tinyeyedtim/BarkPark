// Two players, one screen: a top and a bottom half. Each half is this same game in its own frame, played with its own controller.
// This file runs in the page around them: joining, picking, countdown, pause, sound, who won, and saving: the best score of the two, and what either of them found, count like a game alone.
// From the menu it is for the parks (battle and free skate). From the Journey map it plays the whole journey, level after level.
import { CFG, DOGS } from './config.js';
import { PARKS } from './park.js';
import { LEVELS } from './levels.js';
import { Goals } from './scores.js';
import { Progress } from './journey.js';
const $ = id => document.getElementById(id), KEYS = Object.keys(DOGS), clamp = (v, n) => (v % n + n) % n;
export const MODES = [['score', '2-minute battle', 'Best score wins'], ['free', 'Free skate', 'No clock, just skate'], ['race', 'Journey race', 'First to the finish wins'], ['level', 'Journey battle', 'Best score wins']];
const RACE_LEFT = 30, isPad = g => !!g && g.connected && g.buttons.length >= 10 && g.axes.length >= 2, all = () => { try { return [...navigator.getGamepads()].filter(isPad); } catch { return []; } };
const isPS = g => /054c|dualsh|dualse|playstation|wireless controller/i.test(g?.id || '');
export class Duo {
  constructor({ show, Sound, toMap, qualifies, bone, scene }) { this.scene = scene; this.show = show; this.sound = Sound; this.toMap = toMap; this.qualifies = qualifies; this.bone = bone; this.trip = false; this.top = null; this.phase = ''; this.slots = [this.seat(), this.seat()]; this.mode = 0; this.park = 0; this.level = 0; this.frames = []; this.wins = [0, 0]; this.noise = [[0, 'none'], [0, 'none']]; this.done = [null, null]; this.last = {}; this.round = 0; this.choosing = false; }
  seat() { return { pad: -1, dog: 0, ready: false }; }
  get on() { return this.phase !== ''; }   // the two halves are on the screen
  get found() { return all().length; }   // browsers only show a controller after a button is pressed on it
  pad(s) { const g = navigator.getGamepads?.()[this.slots[s].pad]; return isPad(g) ? g : null; }
  // what was pressed on each controller since the last look
  look(now) { const out = [], pads = all(); for (const i in this.last) if (!pads.some(g => g.index === +i)) delete this.last[i]; for (const g of pads) { const was = this.last[g.index] || { b: null, d: '', t: 0 }, b = g.buttons.map(q => q.pressed), x = b[14] ? -1 : b[15] ? 1 : g.axes[0], y = b[12] ? -1 : b[13] ? 1 : g.axes[1], d = Math.max(Math.abs(x), Math.abs(y)) < .5 ? '' : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down'; let go = ''; if (d && was.b && (d !== was.d || now - was.t > 260)) { go = d; was.t = now; } out.push({ i: g.index, g, go, hit: i => !!was.b && b[i] && !was.b[i], any: b.some((v, i) => v && !was.b?.[i]) }); this.last[g.index] = { b, d, t: was.t }; } return out; }

  /* ---- joining and picking ---- */
  open(dog, park, level = -1) { this.trip = level >= 0; if (this.trip) this.level = level; this.mode = this.modes[0]; this.slots = [this.seat(), this.seat()]; this.slots[0].dog = Math.max(0, KEYS.indexOf(dog)); this.slots[1].dog = dog === 'judge' ? 0 : 1; this.park = Math.max(0, Object.keys(PARKS).indexOf(park)); this.wins = [0, 0]; this.look(0); const g = all(), first = g.find(q => q.buttons.some(b => b.pressed)); if (first) this.slots[0].pad = first.index; this.pick(); }
  pick() { this.phase = ''; this.round++; for (const s of this.slots) s.ready = false; $('duoStage').hidden = true; this.look(0); /* the press that led here is not a ready */ this.show('duo'); this.draw(); }
  // the parks: player 1 picks one from the pictures, when both are ready or from the result
  get place() { return Object.keys(PARKS)[this.park]; }
  get free() { return MODES[this.mode][0] === 'free'; }
  choose() { this.choosing = true; this.show('parks'); }
  chosen(id) { this.park = Object.keys(PARKS).indexOf(id); this.start(); }
  unchoose() { this.phase === 'end' ? this.show('duoEnd') : this.pick(); }
  watch() { if (this.phase === 'end' ? !this.has(this.slots[0]) : this.slots.some(q => !this.has(q))) this.unchoose(); }   // a controller got lost
  get modes() { return this.trip ? [3, 2] : [0, 1]; }   // which of MODES are on offer
  get levels() { return LEVELS.map((l, i) => i).filter(i => Progress.open(i)); }
  get journey() { return this.mode > 1; }
  get kind() { return this.journey && LEVELS[this.level].park ? 'level' : MODES[this.mode][0]; }   // the golden halfpipe has no finish line, so there the best score wins
  get following() { const n = this.level + 1; return this.trip && LEVELS[n] && Progress.open(n) ? n : -1; }
  setup(now) { for (const p of this.look(now)) { let s = this.slots.findIndex(q => q.pad === p.i);
      if (s < 0) { if (p.any) { s = this.slots.findIndex(q => !this.has(q)); if (s >= 0) { this.slots[s].pad = p.i; this.slots[s].ready = false; this.sound.ui(); this.draw(); } } continue; }
      const me = this.slots[s]; if (p.hit(1)) { this.sound.ui(); if (!me.ready) return this.quit(); me.ready = false; this.draw(); continue; } if (me.ready) continue;
      if (p.hit(0)) { me.ready = true; this.sound.bark(1, DOGS[KEYS[me.dog]].bark, true); this.draw(); if (this.slots.every(q => q.ready && this.has(q))) return this.trip ? this.start() : this.choose(); }
      else if (p.hit(2)) { if (s) continue; /* player 1 picks the mode and the map */ this.mode = this.modes[clamp(this.modes.indexOf(this.mode) + 1, 2)]; this.changed(); } else if (p.go === 'left' || p.go === 'right') { me.dog = clamp(me.dog + (p.go === 'left' ? -1 : 1), KEYS.length); this.sound.ui(); this.draw(); }
      else if (p.go && !s && this.trip) { const L = this.levels; this.level = L[clamp(L.indexOf(this.level) + (p.go === 'up' ? -1 : 1), L.length)]; this.changed(); } }
    let lost = false; for (const q of this.slots) if (q.pad >= 0 && !this.has(q)) { q.pad = -1; q.ready = false; lost = true; } if (lost || this.count !== this.found) this.draw(); }
  changed() { for (const s of this.slots) s.ready = false; this.sound.ui(); this.draw(); }   // the other player gets to see a new map or mode before it starts
  has(q) { return isPad(navigator.getGamepads?.()[q.pad]); }
  draw() { this.slots.forEach((q, s) => { const e = $('duo' + s), d = DOGS[KEYS[q.dog]], ps = isPS(navigator.getGamepads?.()[q.pad]); e.classList.toggle('on', q.ready); q.pad < 0 ? delete e.dataset.dog : e.dataset.dog = KEYS[q.dog]; e.querySelector('em').textContent = `Player ${s + 1}, ${s ? 'bottom' : 'top'}`; e.querySelector('b').textContent = q.pad < 0 ? 'Press a button' : `← ${d.name} →`; e.querySelector('small').textContent = q.pad < 0 ? 'on this player\'s controller' : 'Special: ' + d.trick.name; e.querySelector('.stats').innerHTML = q.pad < 0 ? '' : Object.entries(d.stats).map(([n, v]) => `${n}<i style="--v:${v * 20}%"></i>`).join(''); e.querySelector('p').textContent = q.pad < 0 ? '' : q.ready ? 'Ready!' : `${ps ? 'Cross' : 'A'}: ready`; });
    $('duoTitle').textContent = this.trip ? '2 Player Journey' : '2 Players'; const m = MODES[this.mode], ps = this.slots.some(q => isPS(navigator.getGamepads?.()[q.pad])); $('duoMode').textContent = m[1]; $('duoRule').textContent = m[2]; $('duoMap').textContent = this.trip ? `${this.level + 1}. ${LEVELS[this.level].name}` : ''; this.count = this.found; $('duoHint').textContent = this.count < 1 ? 'Connect two controllers, then press any button on each one' : this.count < 2 ? '1 controller found. Connect another one and press any button on it' : `← → dog  •  Player 1: ${this.trip ? '↑ ↓ map, ' : ''}${ps ? 'X or Square' : 'X'} mode${this.trip ? '' : ', then the park'}  •  ${ps ? 'B or Circle' : 'B'}: back`; }

  /* ---- skating ---- */
  say(t, dark) { const e = $('duoSay'); e.textContent = t; $('duoPlay').classList.toggle('dark', !!dark); }
  frame0(s) { return this.frames[s]?.contentWindow; }
  build() { if (this.frames.length) return; const q = new URLSearchParams(location.search).get('q'); this.wait = [0, 1].map(s => new Promise(ok => { (this.hi ||= [])[s] = ok; }));
    for (const s of [0, 1]) { const f = document.createElement('iframe'); f.title = 'Player ' + (s + 1); f.tabIndex = -1; f.allow = 'gamepad'; f.src = `?duo=${s}&park=${Object.keys(PARKS)[this.park]}&dog=${KEYS[this.slots[s].dog]}${q === null ? '' : '&q=' + q}`; $('duoStage').append(f); this.frames.push(f); } }
  hello(s) { this.hi?.[s]?.(); }
  async start(again) { const id = ++this.round, sleep = ms => new Promise(r => setTimeout(r, ms)), off = () => id !== this.round; this.phase = 'load'; this.done = [null, null]; this.limit = 0; $('duoLeft').textContent = ''; $('duoStage').hidden = false; this.top = null; for (const b of document.querySelectorAll('.duoOut')) b.textContent = this.trip ? 'Map' : 'Menu'; this.show('duoPlay'); this.say(this.journey ? `${this.level + 1}. ${LEVELS[this.level].name}` : 'Here boys...', true);
    try { this.build(); await Promise.race([Promise.all(this.wait).then(() => Promise.all([0, 1].map(s => this.frame0(s).SKATE.duo.setup({ mode: MODES[this.mode][0], park: Object.keys(PARKS)[this.park], level: this.journey ? this.level : -1, dog: KEYS[this.slots[s].dog], rival: KEYS[this.slots[1 - s].dog] })))), sleep(45000).then(() => { throw Error('slow'); })]); }
    catch (e) { if (off()) return; console.warn('two players', e); this.clear(); this.pick(); $('duoRule').textContent = 'That did not load. A new dog needs the internet the first time.'; return; }
    if (off()) return; if (!again && this.journey && await this.scene('before', this.level, {})) { if (off()) return; this.show('duoPlay'); } this.sound.duck(false); for (const t of ['3', '2', '1']) { this.say(t); this.sound.tick(); await sleep(650); if (off()) return; } this.say('Skate!'); this.phase = 'play'; for (const s of [0, 1]) this.frame0(s).SKATE.duo.go(); await sleep(700); if (!off() && this.phase === 'play') this.say(''); }
  next() { if (this.following < 0) return; this.level = this.following; this.start(); }   // the same dogs go on to the next level
  mate(s) { try { return this.frame0(1 - s)?.SKATE?.duo.me; } catch { return null; } }
  drive(s, a) { this.noise[s] = a; }
  hum() { const [a, b] = this.noise, k = q => (q[1] === 'grind' ? 100 : q[1] === 'ground' ? 1 : 0) * (1 + q[0]); this.sound.drive(...(k(a) >= k(b) ? a : b)); }
  hush() { this.noise = [[0, 'none'], [0, 'none']]; this.sound.drive(0, 'none'); }
  // once per picture, while the halves are on the screen
  frame(now) { const pads = this.look(now); if (this.phase === 'play') { this.hum(); const gone = this.slots.findIndex(q => !this.has(q)); if (gone >= 0) return this.pause(); if (pads.some(p => p.hit(9) && this.slots.some(q => q.pad === p.i))) return this.pause();
      if (this.limit) { const l = Math.ceil(this.limit -= Math.min(.05, (now - this.was) / 1000)); $('duoLeft').textContent = l > 0 ? l : ''; if (l <= 0) { this.limit = 0; const s = this.done.findIndex(d => !d); if (s >= 0) this.frame0(s).SKATE.duo.stop(); } } }
    else if (this.phase === 'pause') { for (const p of pads) if (p.any && !this.slots.some(q => q.pad === p.i)) { const q = this.slots.find(o => !this.has(o)); if (q) q.pad = p.i; } this.lost(); if (pads.some(p => p.hit(9) && this.slots.some(q => q.pad === p.i))) this.resume(); } this.was = now; }
  lost() { const s = this.slots.findIndex(q => !this.has(q)), t = s < 0 ? '' : `Player ${s + 1}: controller lost. Turn it on and press a button.`; if ($('duoLost').textContent !== t) $('duoLost').textContent = t; return s >= 0; }
  pause() { if (this.phase !== 'play') return; this.phase = 'pause'; for (const s of [0, 1]) this.frame0(s).SKATE.duo.pause(); this.hush(); this.sound.duck(true); this.say(''); this.lost(); this.show('duoPause'); }
  resume() { if (this.phase !== 'pause' || this.lost()) return; this.phase = 'play'; this.sound.duck(false); this.show('duoPlay'); for (const s of [0, 1]) this.frame0(s).SKATE.duo.resume(); }
  toggle(auto) { this.phase === 'play' ? this.pause() : !auto && this.resume(); }
  over(s, r) { if (this.phase !== 'play' || this.done[s]) return; this.done[s] = r; this.noise[s] = [0, 'none']; if (this.done.every(Boolean)) return this.end(); if (this.kind === 'race') this.limit = RACE_LEFT; }
  win(id, what) { return Goals.win(id, what); }   // a goal or a golden bone, by either player: kept right away
  took(s, what) { this.frame0(1 - s)?.SKATE?.duo.taken(what, DOGS[KEYS[this.slots[s].dog]].name); }   // one set of letters and one bone for both: the first one there gets it
  who(s) { return `Player ${s + 1}, ${DOGS[KEYS[this.slots[s].dog]].name}`; }
  // the best score of the two is the one that counts, whoever won. A level only counts for those who reached the finish
  async keep() { const D = this.done, s = D[1].finished && (!D[0].finished || D[1].score > D[0].score) ? 1 : 0, r = D[s]; if (!r.finished) return '';
    if (!this.journey) { const park = Object.keys(PARKS)[this.park]; if (await this.qualifies(park, r.score)) this.top = { score: r.score, best: r.best, letters: r.letters, park, dog: KEYS[this.slots[s].dog], who: this.who(s) }; return ''; }
    const by = D.every(q => q.finished && q.score === r.score) ? 'both players' : this.who(s), l = LEVELS[this.level], stars = [0, 1, 2].map(i => D.some(q => q.finished && this.stars(q)[i])), better = Progress.finish(l.id, r.score, stars, by), now = Progress.of(l.id);
    return better ? `New high score for this level: ${by}!` : `High score: ${now.best.toLocaleString()}${now.by && ` by ${now.by}`}`; }
  stars(r) { return [r.finished && r.bails === 0, r.finished && r.score >= LEVELS[this.level].goal, r.finished && this.done.reduce((n, q) => n + q.letters, 0) >= 4]; }   // the letters of both together spell B-A-R-K
  saved() { this.top = null; $('duoSave').hidden = true; $('duoNew').textContent = 'High score saved!'; this.show('duoEnd'); }
  static winner(mode, [a, b]) { const v = mode === 'race' ? [a.finished ? -a.time : -1e9, b.finished ? -b.time : -1e9] : [a.score, b.score]; return Math.abs(v[0] - v[1]) < .004 ? -1 : v[0] > v[1] ? 0 : 1; }
  async end() { const id = this.round, m = this.kind, w = Duo.winner(m, this.done); if (w >= 0) this.wins[w]++; this.phase = 'end'; this.limit = 0; $('duoLeft').textContent = ''; this.hush(); this.sound.end(); const news = await this.keep(); setTimeout(async () => { if (id !== this.round) return; if (this.journey && this.done.some(q => q.finished)) { await this.scene('after', this.level, { win: this.done.some(q => q.finished && q.score >= LEVELS[this.level].goal), tier: CFG.goals.filter(([n]) => this.done.some(q => q.score >= n)).length }); if (id !== this.round) return; } this.sound.duck(true);
      $('duoWho').textContent = w < 0 ? 'It\'s a tie!' : `Player ${w + 1} wins!`; $('duoTable').innerHTML = this.done.map((r, s) => { const d = DOGS[KEYS[this.slots[s].dog]], time = !r.finished ? 'Did not finish' : `${Math.floor(r.time / 60)}:${(r.time % 60).toFixed(1).padStart(4, '0')}`; return `<div data-dog="${KEYS[this.slots[s].dog]}" class="${w === s ? 'on' : ''}"><em>Player ${s + 1}, ${d.name}</em><b>${m === 'race' ? time : r.score.toLocaleString()}</b><small>${m === 'race' ? r.score.toLocaleString() + ' points' : 'Best combo ' + r.best.toLocaleString()}</small><small class="got stars">${this.journey ? this.stars(r).map(v => `<i class="${v ? 'on' : ''}">★</i>`).join('') + ' ' : ''}<span>${r.letters} of 4 letters${r.boned ? ' ' + this.bone : ''}</span></small></div>`; }).join(''); $('duoWins').textContent = `Wins: ${this.wins[0]} - ${this.wins[1]}`; $('duoNew').textContent = this.top ? `${this.top.who}: that is a high score!` : this.trip && this.level === LEVELS.length - 1 ? news + ' You skated the whole journey. Good dogs!' : news; $('duoSave').hidden = !this.top; $('duoNext').hidden = this.following < 0; $('duoPark').hidden = this.trip; $('duoDogs').textContent = this.trip ? 'Change dogs or map' : 'Change dogs or mode'; this.show('duoEnd'); }, 1100); }
  clear() { for (const f of this.frames) f.remove(); this.frames = []; this.hi = this.wait = null; $('duoStage').hidden = true; }
  quit() { const trip = this.trip; this.phase = ''; this.round++; this.hush(); this.sound.duck(false); this.clear(); trip ? this.toMap(this.level) : this.show('title'); }
}
