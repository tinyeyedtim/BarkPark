// Keyboard, controller and touch all end up as the same few actions.
import { CFG } from './config.js';
import { dir8 } from './tricks.js';
const coarse = matchMedia('(pointer: coarse)').matches;
export const input = { x: 0, y: 0, jump: false, grab: false, hold: false, fast: 0, turn: 0, look: 0, touch: false, scheme: 'buttons', side: false, events: [], device: coarse ? 'touch' : 'kb', menu: false, typing: () => false, balancing: () => false, keyX: false, keyY: false, air: () => false, nearRail: () => false, canRevert: () => false, onDevice() {}, onPause() {}, onNav() {}, onAny() {} };
const keys = new Set(), push = (type, dir) => { if (!input.menu) input.events.push({ type, dir, seq: recent() }); };
let hist = [], lastWay = 'none'; const track = (x, y, now) => { const d = Math.hypot(x, y) < .55 ? 'none' : dirOf(x, y); if (d !== lastWay && d !== 'none') { if (d === 'right' && input.side && !input.air() && !input.balancing()) push('push'); hist.push([d, now]); if (hist.length > 2) hist.shift(); } lastWay = d; }, recent = () => hist.length === 2 && performance.now() - hist[0][1] < 800 ? [hist[0][0], hist[1][0]] : null;   // the last two directions, for specials
const setDevice = d => { if (input.device !== d) { input.device = d; input.onDevice(d); } input.touch = d === 'touch'; };
const dirOf = (x, y) => Math.abs(x) > Math.abs(y) ? (x < -.35 ? 'left' : x > .35 ? 'right' : 'none') : (y > .35 ? 'up' : y < -.35 ? 'down' : 'none');

/* ---- keyboard ---- */
const K = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'] }, down = n => K[n].some(k => keys.has(k));
const kx = () => (down('right') ? 1 : 0) - (down('left') ? 1 : 0), ky = () => (down('up') ? 1 : 0) - (down('down') ? 1 : 0);
const senseKeys = () => { const now = performance.now(); track(kx(), ky(), now); senseManual(ky(), now); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (/^(Arrow|Space)/.test(c)) e.preventDefault(); if (e.repeat) return; keys.add(c); setDevice('kb'); input.onAny();
  if (input.menu && input.typing() && /^Key[A-Z]$/.test(c)) return input.onNav('letter', c[3]);
  if (c === 'Escape' || c === 'KeyP') return input.onPause();
  if (input.menu) { const n = Object.keys(K).find(n => K[n].includes(c)); if (n) input.onNav(n); else if (c === 'Enter' || c === 'Space' || c === 'KeyK') { e.preventDefault(); input.onNav('ok'); } else if (c === 'Backspace') input.onNav('back'); else if (/^Key[A-Z]$/.test(c)) input.onNav('letter', c[3]); return; }
  senseKeys(); const d = dir8(kx(), ky()); if (c === 'KeyJ') push('flip', d); else if (c === 'KeyL') push('grab', d); else if (c === 'KeyI') push('grind', d); else if (c === 'KeyO') push('switch'); else if (c === 'KeyU') { if (input.air()) push('over'); else keys.add('nollie'); }
});
addEventListener('keyup', e => { const c = e.code, was = keys.delete(c); if (was && (c === 'Space' || c === 'KeyK')) push('ollie'); if (c === 'KeyU' && keys.delete('nollie')) push('nollie'); if (was && !input.menu) senseKeys(); });
const drop = () => { keys.clear(); T.stick = T.act = null; T.x = T.y = T.rx = T.ry = 0; T.jump = T.grab = T.hold = false; T.btns.clear(); T.hide(); hist = []; }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); input.onPause(true); } });

/* ---- touch: left thumb steers, right thumb does tricks ---- */
const T = { stick: null, act: null, x: 0, y: 0, rx: 0, ry: 0, jump: false, grab: false, hold: false, btns: new Map(), hide() {} };
export function bindTouch(layer, stickEl, knob, ring, pad) {
  const C = CFG.touch, at = (el, x, y) => { el.style.transform = `translate3d(${x}px,${y}px,0)`; };
  const rest = () => { stickEl.classList.remove('on'); if (input.scheme === 'buttons') { stickEl.style.transform = ''; at(knob, 0, 0); } };
  T.hide = () => { rest(); ring.classList.remove('on'); for (const b of pad.children) b.classList.remove('down'); };
  // on-screen buttons: the nearest one within reach counts, and a thumb can slide from one to the next
  const spots = () => [...pad.children].filter(b => b.dataset.b === 'push' ? input.side : b.dataset.b !== 'revert' || !input.side && b.classList.contains('show')).map(b => { const q = b.getBoundingClientRect(); return { b, id: b.dataset.b, x: q.x + q.width / 2, y: q.y + q.height / 2, r: q.width / 2 }; });
  const over = (list, x, y, reach) => { let best = null, bd = 1e9; for (const q of list) { const d = Math.hypot(x - q.x, y - q.y) / q.r; if (d < reach && d < bd) { bd = d; best = q; } } return best; };
  const press = q => { q.b.classList.add('down'); const d = dir8(T.rx, T.ry); if (q.id === 'ollie') T.jump = true; else if (q.id === 'flip') push('flip', d); else if (q.id === 'grab') { T.grab = true; push('grab', d); } else if (q.id === 'grind') { T.hold = true; push('grind', d); } else push(q.id === 'push' ? 'push' : 'revert'); };
  const let_go = (q, quiet) => { q.b.classList.remove('down'); if (q.id === 'ollie') { const was = T.jump; T.jump = false; if (was && !quiet) push('ollie'); } else if (q.id === 'grab') T.grab = false; else if (q.id === 'grind') T.hold = false; };
  const steer = (cx, cy) => { const s = T.stick; let dx = cx - s.x, dy = cy - s.y; const l = Math.hypot(dx, dy); if (l > C.radius) { const k = 1 - C.radius / l; s.x += dx * k; s.y += dy * k; at(stickEl, s.x, s.y); dx = cx - s.x; dy = cy - s.y; } at(knob, dx, dy);   // the stick follows the thumb, so turning back is instant
    const m = Math.min(1, l / C.radius), g = m < C.dead ? 0 : Math.min(1, (m - C.dead) / (C.full - C.dead)) / m; T.x = Math.max(-1, Math.min(1, dx / C.radius * g)); T.y = Math.max(-1, Math.min(1, -dy / C.radius * g)); T.rx = T.x; T.ry = T.y; if (Math.abs(T.x) > Math.abs(T.y) * 1.5 && !input.balancing()) T.y = 0; track(T.rx, T.ry, performance.now()); senseManual(T.y, performance.now()); };   // a slightly low or high thumb while steering is not a brake
  const trick = (a, cx, cy, now) => { a.path.push([cx, cy, now]); while (a.path.length > 2 && now - a.path[0][2] > C.flickMs) a.path.shift(); if (a.done) return;
    if (!a.air && input.air()) { a.air = true; a.x = a.path[0][0]; a.y = a.path[0][1]; }   // rolled off a ramp with the thumb still down: flicks work straight away
    if (!a.air) return; const dx = cx - a.x, dy = cy - a.y; if (Math.hypot(dx, dy) < C.flick) return; const d = dirOf(dx, -dy); a.done = true; T.jump = false; if (d === 'up') { T.grab = true; push('grab', dir8(T.rx, T.ry)); } else push('flip', d); };
  const moves = (e, f) => { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (l.length > 1) for (const q of l) f(q.clientX, q.clientY); f(e.clientX, e.clientY); };
  const dn = e => { if (e.pointerType === 'mouse') return; e.preventDefault(); setDevice('touch'); input.onAny(); if (input.menu) return; try { layer.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    if (input.side) { const list = spots().filter(s => s.id === 'push'), q = over(list, e.clientX, e.clientY, 1.2); if (q && ![...T.btns.values()].some(o => o.q.id === 'push')) { T.btns.set(e.pointerId, { q, list }); press(q); return; } }   // Journey: Push sits beside the stick
    if (e.clientX < innerWidth * .45) { if (T.stick) return; T.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; at(stickEl, e.clientX, e.clientY); at(knob, 0, 0); stickEl.classList.add('on'); }
    else if (input.scheme === 'buttons') { const list = spots().filter(s => s.id !== 'push'), q = over(list, e.clientX, e.clientY, C.reach); if (q && ![...T.btns.values()].some(o => o.q.id === q.id)) { T.btns.set(e.pointerId, { q, list }); press(q); } }
    else { if (T.act) return; const air = input.air(), now = performance.now(); T.act = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now, air, rev: input.canRevert(), done: false, path: [[e.clientX, e.clientY, now]] }; at(ring, e.clientX, e.clientY); ring.classList.add('on'); if (!air) T.jump = true; } };
  const mv = e => { const B = T.btns.get(e.pointerId); if (B) { const q = over(B.list, e.clientX, e.clientY, 1); if (q && q.id !== B.q.id && ![...T.btns.values()].some(o => o.q.id === q.id)) { let_go(B.q); B.q = q; press(q); } return; } if (T.stick && e.pointerId === T.stick.id) moves(e, steer); else if (T.act && e.pointerId === T.act.id) { const now = performance.now(); moves(e, (x, y) => T.act && trick(T.act, x, y, now)); } };
  const up = e => { const now = performance.now(), cancelled = e.type !== 'pointerup', B = T.btns.get(e.pointerId); if (B) { T.btns.delete(e.pointerId); let_go(B.q, cancelled); return; } if (T.stick && e.pointerId === T.stick.id) { if (!cancelled) steer(e.clientX, e.clientY); T.stick = null; T.x = T.y = T.rx = T.ry = 0; track(0, 0, now); senseManual(0, now); rest(); }
    const a = T.act; if (!a || e.pointerId !== a.id) return; if (!cancelled) trick(a, e.clientX, e.clientY, now); T.act = null; ring.classList.remove('on'); const held = T.jump, grabbed = T.grab; T.jump = T.grab = false; if (cancelled || grabbed || (a.done && !held)) return;
    const quick = now - a.t < 200, [x0, y0] = a.path[0], dx = e.clientX - x0, dy = e.clientY - y0, swipe = Math.hypot(dx, dy) >= C.flick ? dirOf(dx, -dy) : 'none';
    if (held) { if (swipe === 'none' && quick && (a.rev || input.canRevert())) return push('revert'); if (swipe === 'none' && quick && input.nearRail()) return push('grind', dir8(T.rx, T.ry)); push('ollie'); if (input.air()) { if (quick) push('grind', dir8(T.rx, T.ry)); } else if (swipe !== 'none' && swipe !== 'up') push('flip', swipe); }   // hold, then flick off the screen: ollie and trick in one move
    else if (a.air) push('grind', dir8(T.rx, T.ry)); };
  layer.addEventListener('pointerdown', dn); layer.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) layer.addEventListener(t, up);
  for (const t of ['touchstart', 'touchmove', 'touchend']) layer.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.cancelable && !e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });

/* ---- controller ---- */
const isPS = id => /054c|dualsh|dualse|playstation|wireless controller/i.test(id); export const usePad = f => { input.pad = f; setDevice(isPS(f()?.id || '') ? 'ps' : 'xbox'); };   // two players: this half only listens to its own controller
let last = [], flicked = false, navT = 0, navD = ''; const pad = { x: 0, y: 0, jump: false, grab: false, hold: false, fast: 0, look: 0, nollie: false }, calm = () => { pad.x = pad.y = pad.fast = pad.look = 0; pad.dx = pad.dy = false; pad.jump = pad.grab = pad.hold = pad.nollie = false; };
addEventListener('gamepaddisconnected', () => { if (input.pad || input.device !== 'xbox' && input.device !== 'ps') return; calm(); last = []; setDevice(coarse ? 'touch' : 'kb'); input.onPause(true); });
function pollPad(now) {
  const list = input.pad ? [input.pad()].filter(Boolean) : navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected) : [], g = list.find(g => g.buttons.some(b => b.pressed)) || list[0]; if (!g) { calm(); last = []; return; }
  const B = i => !!g.buttons[i]?.pressed || (i === 6 || i === 7) && g.buttons[i]?.value > .3, was = input.settle ? last = g.buttons.map((b, i) => B(i)) : last, hit = i => B(i) && !was[i], D = CFG.pad.dead, dz = v => Math.abs(v) < D ? 0 : (v - Math.sign(v) * D) / (1 - D); let x = dz(g.axes[0] || 0), y = -dz(g.axes[1] || 0); if (B(14)) x = -1; if (B(15)) x = 1; if (B(12)) y = 1; if (B(13)) y = -1; pad.dx = B(14) || B(15); pad.dy = B(12) || B(13);
  input.settle = false; const rx = g.axes[2] || 0, ry = -(g.axes[3] || 0), rl = Math.hypot(rx, ry); if (x || y || rl > .5 || g.buttons.some(b => b.pressed)) { setDevice(isPS(g.id) ? 'ps' : 'xbox'); if (g.buttons.some((b, i) => b.pressed && !last[i])) input.onAny(); }
  if (hit(9)) input.onPause(false, true);
  if (input.menu) { const d = dirOf(x, y); if (d !== 'none') { if (d !== navD || now - navT > 260) { navD = d; navT = now; input.onNav(d); } } else navD = ''; if (hit(0)) input.onNav('ok'); if (hit(1)) input.onNav('back'); calm(); }
  else { pad.x = x; pad.y = y; track(x, y, now); const way = dir8(x, y); if (hit(2)) push('flip', way); if (hit(1)) push('grab', way); if (hit(3)) push('grind', way); if (hit(7) && !input.side) push('switch'); pad.hold = B(3); const js = input.side; pad.fast = (B(5) || js && B(7) ? 1 : 0) - (B(4) || js && B(6) ? 1 : 0); /* Journey: the triggers spin, like the bumpers */ pad.look = input.air() ? 0 : rx;
    if (js) pad.nollie = false; else if (hit(6)) { if (input.air()) push('over'); else pad.nollie = true; } else if (!B(6) && pad.nollie) { pad.nollie = false; push('nollie'); } if (last[0] && !B(0) && pad.jump) push('ollie'); pad.jump = B(0) && (pad.jump || !last[0]); if (rl > .7 && !flicked) { flicked = true; const d = dirOf(rx, ry); if (d !== 'up' && input.air()) push('flip', d); } if (rl < .35) flicked = false; pad.grab = B(1) || (rl > .7 && dirOf(rx, ry) === 'up'); }
  last = g.buttons.map((b, i) => B(i));
}

/* ---- quick up-down (or down-up) starts a manual ---- */
let side = 0, lastSide = 0, sideT = 0, fresh = false;
function senseManual(y, now) {
  const s = y > .55 ? 1 : y < -.55 ? -1 : 0; if (s && s !== side) { if (lastSide === -s && now - sideT < CFG.manual.window * 1000) { push('manual', s > 0 ? 'up' : 'down'); lastSide = 0; } else lastSide = s; sideT = now; } side = s;
}
export function pollInput(now) {
  pollPad(now); if (input.menu) { input.x = input.y = input.fast = input.look = 0; input.jump = input.grab = input.hold = false; input.events.length = 0; return; }
  const a = T.act; if (a && a.air && !input.air()) { if (!a.landed) a.landed = now; if (!T.grab && (!a.done || now - a.landed > 150)) { a.air = a.done = false; a.landed = 0; T.jump = true; a.t = now; } } else if (a) a.landed = 0;   // landed with the thumb still down: start the next ollie
  const px = pad.x, py = pad.y, k1 = kx(), k2 = ky(); input.keyX = !!k1 || (!!px && pad.dx); input.keyY = !!k2 || (!!py && pad.dy); input.x = k1 || px || T.x; input.y = k2 || py || T.y; input.jump = keys.has('Space') || keys.has('KeyK') || keys.has('nollie') || pad.jump || pad.nollie || T.jump; input.hold = keys.has('KeyI') || pad.hold || T.hold; input.fast = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0) || pad.fast; input.look = pad.look; input.grab = keys.has('KeyL') || pad.grab || T.grab;
  if (!input.air()) fresh = false; else if (Math.abs(T.x) < .3) fresh = true; input.turn = fresh ? T.x : 0;   // Journey on a touch screen: only a new push of the stick in the air spins, not one still held from pushing
  track(input.x, T.stick ? T.ry : input.y, now); senseManual(input.y, now);
}
export const resetInput = drop;
export function rumble(power, ms) { if (input.device === 'touch') navigator.vibrate?.(ms); else if (input.device !== 'kb') for (const g of input.pad ? [input.pad()] : navigator.getGamepads?.() || []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, weakMagnitude: power, strongMagnitude: power * .5 })?.catch?.(() => {}); }
