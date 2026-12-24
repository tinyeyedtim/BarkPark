// Keyboard, controller and touch all end up as the same few actions.
import { CFG } from './config.js';
export const input = { x: 0, y: 0, jump: false, grab: false, touch: false, events: [], device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'kb', menu: false, air: () => false, nearRail: () => false, onDevice() {}, onPause() {}, onNav() {}, onAny() {} };
const keys = new Set(), push = (type, dir) => { if (!input.menu) input.events.push({ type, dir }); };
const setDevice = d => { if (input.device !== d) { input.device = d; input.onDevice(d); } input.touch = d === 'touch'; };
const dirOf = (x, y) => Math.abs(x) > Math.abs(y) ? (x < -.35 ? 'left' : x > .35 ? 'right' : 'none') : (y > .35 ? 'up' : y < -.35 ? 'down' : 'none');
const flickDir = (x, y) => x < -.35 && Math.abs(x) >= Math.abs(y) * .9 ? 'left' : x > .35 && Math.abs(x) >= Math.abs(y) * .9 ? 'right' : dirOf(x, y);

/* ---- keyboard ---- */
const K = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'] }, down = n => K[n].some(k => keys.has(k));
const kx = () => (down('right') ? 1 : 0) - (down('left') ? 1 : 0), ky = () => (down('up') ? 1 : 0) - (down('down') ? 1 : 0);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (/^(Arrow|Space)/.test(c)) e.preventDefault(); if (e.repeat) return; keys.add(c); setDevice('kb'); input.onAny();
  if (c === 'Escape' || c === 'KeyP') return input.onPause();
  if (input.menu) { const n = Object.keys(K).find(n => K[n].includes(c)); if (n) input.onNav(n); else if (c === 'Enter' || c === 'Space' || c === 'KeyK') { e.preventDefault(); input.onNav('ok'); } else if (c === 'Backspace') input.onNav('back'); else if (/^Key[A-Z]$/.test(c)) input.onNav('letter', c[3]); return; }
  if (c === 'KeyJ') push('flip', flickDir(kx(), ky())); else if (c === 'KeyI') push('grind');
});
addEventListener('keyup', e => { const c = e.code, was = keys.delete(c); if (was && (c === 'Space' || c === 'KeyK')) push('ollie'); });
const drop = () => { keys.clear(); T.stick = T.act = null; T.x = T.y = 0; T.jump = T.grab = false; }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); input.onPause(true); } });

/* ---- touch: left thumb steers, right thumb does tricks ---- */
const T = { stick: null, act: null, x: 0, y: 0, jump: false, grab: false }, FLICK = 30, R = 56;
export function bindTouch(layer, stickEl, knob, ring) {
  const show = (x, y) => { stickEl.style.transform = `translate(${x}px,${y}px)`; stickEl.classList.add('on'); };
  const dn = e => { if (e.pointerType === 'mouse') return; e.preventDefault(); setDevice('touch'); input.onAny(); if (input.menu) return; try { layer.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    if (e.clientX < innerWidth * .45) { if (T.stick) return; T.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; show(e.clientX, e.clientY); knob.style.transform = ''; }
    else { if (T.act) return; const air = input.air(); T.act = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), air, done: false }; ring.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; ring.classList.add('on'); if (!air) T.jump = true; } };
  const mv = e => { if (T.stick && e.pointerId === T.stick.id) { let dx = e.clientX - T.stick.x, dy = e.clientY - T.stick.y; const l = Math.hypot(dx, dy); if (l > R) { T.stick.x += dx * (1 - R / l) * .5; T.stick.y += dy * (1 - R / l) * .5; show(T.stick.x, T.stick.y); dx *= R / l; dy *= R / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; const f = v => Math.abs(v) < .14 ? 0 : v; T.x = f(dx / R); T.y = f(-dy / R); }
    const a = T.act; if (a && e.pointerId === a.id && a.air && !a.done) { const dx = e.clientX - a.x, dy = e.clientY - a.y; if (Math.hypot(dx, dy) > FLICK) { a.done = true; const d = dirOf(dx, -dy); if (d === 'up') T.grab = true; else push('flip', d); } } };
  const up = e => { if (T.stick && e.pointerId === T.stick.id) { T.stick = null; T.x = T.y = 0; stickEl.classList.remove('on'); }
    const a = T.act; if (a && e.pointerId === a.id) { T.act = null; ring.classList.remove('on'); const quick = performance.now() - a.t < 200; if (T.grab) T.grab = false; else if (T.jump) { T.jump = false; if (quick && input.nearRail()) push('grind'); else push('ollie'); } else if (a.air && !a.done && !a.ground) push('grind'); } };
  layer.addEventListener('pointerdown', dn); layer.addEventListener('pointermove', mv); layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
  for (const t of ['touchstart', 'touchmove', 'touchend']) layer.addEventListener(t, e => e.preventDefault(), { passive: false });
}
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });

/* ---- controller ---- */
let last = [], flicked = false, navT = 0, navD = ''; const pad = { x: 0, y: 0, jump: false, grab: false };
function pollPad(now) {
  const list = navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected) : [], g = list.find(g => g.buttons.some(b => b.pressed)) || list[0]; if (!g) { pad.x = pad.y = 0; pad.jump = pad.grab = false; last = []; return; }
  const B = i => !!g.buttons[i]?.pressed, hit = i => B(i) && !last[i], dz = v => Math.abs(v) < .2 ? 0 : (v - Math.sign(v) * .2) / .8; let x = dz(g.axes[0] || 0), y = -dz(g.axes[1] || 0); if (B(14)) x = -1; if (B(15)) x = 1; if (B(12)) y = 1; if (B(13)) y = -1;
  const rx = g.axes[2] || 0, ry = -(g.axes[3] || 0), rl = Math.hypot(rx, ry); if (x || y || rl > .5 || g.buttons.some(b => b.pressed)) { setDevice(/054c|dualsh|dualse|playstation|wireless controller/i.test(g.id) ? 'ps' : 'xbox'); if (g.buttons.some((b, i) => b.pressed && !last[i])) input.onAny(); }
  if (hit(9)) input.onPause();
  if (input.menu) { const d = dirOf(x, y); if (d !== 'none') { if (d !== navD || now - navT > 260) { navD = d; navT = now; input.onNav(d); } } else navD = ''; if (hit(0)) input.onNav('ok'); if (hit(1)) input.onNav('back'); pad.x = pad.y = 0; pad.jump = pad.grab = false; }
  else { pad.x = x; pad.y = y; if (hit(2)) push('flip', flickDir(x, y)); if (hit(3)) push('grind'); if (last[0] && !B(0) && pad.jump) push('ollie'); pad.jump = B(0) && (pad.jump || !last[0]); if (rl > .7 && !flicked) { flicked = true; const d = dirOf(rx, ry); if (d !== 'up' && input.air()) push('flip', d); } if (rl < .35) flicked = false; pad.grab = B(1) || (rl > .7 && dirOf(rx, ry) === 'up'); }
  last = g.buttons.map(b => b.pressed);
}

/* ---- quick up-down (or down-up) starts a manual ---- */
let side = 0, lastSide = 0, sideT = 0;
export function pollInput(now) {
  pollPad(now); if (input.menu) { input.x = input.y = 0; input.jump = input.grab = false; input.events.length = 0; return; }
  if (T.act && T.act.air && !T.act.done && !input.air()) { T.act.air = false; T.act.ground = true; T.jump = true; T.act.t = now; }   // landed while still holding: start the next ollie
  const px = pad.x, py = pad.y, k1 = kx(), k2 = ky(); input.x = k1 || px || T.x; input.y = k2 || py || T.y; input.jump = keys.has('Space') || keys.has('KeyK') || pad.jump || T.jump; input.grab = keys.has('KeyL') || pad.grab || T.grab;
  const s = input.y > .55 ? 1 : input.y < -.55 ? -1 : 0; if (s && s !== side) { if (lastSide === -s && now - sideT < CFG.manual.window * 1000) { push('manual'); lastSide = 0; } else lastSide = s; sideT = now; } side = s;
}
export const resetInput = drop;
