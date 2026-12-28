// จอสัมผัส ปุ่ม กล่องคุย
const $ = id => document.getElementById(id);
export const input = { mx: 0, my: 0, lookX: 0, lookY: 0, guard: false, guardDir: 'up', aim: false, ax: 0, ay: 0, swipe: null, thrust: false, press: {}, hasTarget: false, sens: 1 };
export const view = { W: 800, H: 400, rot: false };
const stage = $('stage');
let onSize = () => {};
function fit() {
  const w = innerWidth, h = innerHeight; view.rot = h > w; view.W = Math.max(w, h); view.H = Math.min(w, h);
  stage.style.width = view.W + 'px'; stage.style.height = view.H + 'px';
  stage.style.transform = view.rot ? `translateX(${w}px) rotate(90deg)` : ''; onSize();
}
addEventListener('resize', fit);
const pt = e => view.rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
const dir4 = (x, y) => Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
const FROM = { right: 'left', left: 'right', down: 'up', up: 'down' }; // ดาบวิ่งตามนิ้ว

let sId = null, sx = 0, sy = 0, lId = null, lx = 0, ly = 0, l0 = [0, 0], lt = 0, gId = null, g0, tId = null, t0;
const stick = $('stick'), knob = stick.firstElementChild;
function stickHome() { stick.style.left = '92px'; stick.style.top = view.H - 84 + 'px'; knob.style.transform = ''; stick.style.opacity = .55; }
const cap = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch {} };
$('cv').addEventListener('pointerdown', e => {
  const [x, y] = pt(e); cap($('cv'), e); ui.onTap?.();
  if (x < view.W * .42 && sId === null) { sId = e.pointerId; sx = x; sy = y; stick.style.left = x + 'px'; stick.style.top = y + 'px'; stick.style.opacity = 1; }
  else if (lId === null) { lId = e.pointerId; lx = x; ly = y; l0 = [x, y]; lt = performance.now(); }
});
$('cv').addEventListener('pointermove', e => {
  const [x, y] = pt(e);
  if (e.pointerId === sId) { let dx = (x - sx) / 50, dy = (y - sy) / 50; const n = Math.hypot(dx, dy); if (n > 1) { dx /= n; dy /= n; } input.mx = dx; input.my = -dy; knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; }
  else if (e.pointerId === lId) {
    if (input.hasTarget) { const dx = x - l0[0], dy = y - l0[1]; if (Math.hypot(dx, dy) > 34 && lt) { input.swipe = FROM[dir4(dx, dy)]; lt = 0; } }
    else { input.lookX += (x - lx) * input.sens; input.lookY += (y - ly) * input.sens; } lx = x; ly = y;
  }
});
const up = e => { if (e.pointerId === sId) { sId = null; input.mx = input.my = 0; stickHome(); } if (e.pointerId === lId) lId = null; };
$('cv').addEventListener('pointerup', up); $('cv').addEventListener('pointercancel', up);
const bG = $('bGuard'), bT = $('bThrust');
bG.addEventListener('pointerdown', e => { cap(bG, e); gId = e.pointerId; g0 = pt(e); input.guard = true; input.guardPress = true; bG.classList.add('on'); });
bG.addEventListener('pointermove', e => { if (e.pointerId !== gId) return; const [x, y] = pt(e), dx = x - g0[0], dy = y - g0[1]; if (Math.hypot(dx, dy) > 16) { input.guardDir = dir4(dx, dy); g0 = [x - Math.sign(dx) * Math.min(Math.abs(dx), 14), y - Math.sign(dy) * Math.min(Math.abs(dy), 14)]; } });
const gu = e => { if (e.pointerId !== gId) return; gId = null; input.guard = false; bG.classList.remove('on'); };
bG.addEventListener('pointerup', gu); bG.addEventListener('pointercancel', gu);
bT.addEventListener('pointerdown', e => { cap(bT, e); tId = e.pointerId; t0 = pt(e); input.aim = true; input.aimStart = true; bT.classList.add('on'); });
bT.addEventListener('pointermove', e => { if (e.pointerId !== tId) return; const [x, y] = pt(e); input.ax += (x - t0[0]) * 1.25 * input.sens; input.ay += (y - t0[1]) * 1.25 * input.sens; t0 = [x, y]; });
const tu = (e, go) => { if (e.pointerId !== tId) return; tId = null; input.aim = false; input.thrust = go; bT.classList.remove('on'); };
bT.addEventListener('pointerup', e => tu(e, true)); bT.addEventListener('pointercancel', e => tu(e, false));
for (const [id, k] of [['bPause', 'pause'], ['bView', 'view'], ['bMount', 'mount'], ['bHeal', 'heal'], ['bTarget', 'target'], ['bTaunt', 'taunt'], ['bAct', 'act'], ['bOrder', 'order']]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); input.press[k] = true; });
// คีย์บอร์ด (คอม)
const keys = {}; const KM = { KeyE: 'act', KeyV: 'view', KeyM: 'mount', KeyH: 'heal', Tab: 'target', KeyT: 'taunt', KeyO: 'order', Escape: 'pause' };
addEventListener('keydown', e => {
  if (e.repeat) return; keys[e.code] = 1; if (KM[e.code]) { input.press[KM[e.code]] = true; if (e.code === 'Tab') e.preventDefault(); }
  if (e.code.startsWith('Arrow')) { const d = e.code.slice(5).toLowerCase(); e.preventDefault(); if (keys.Space) input.guardDir = d; else input.swipe = FROM[d]; }
  if (e.code === 'Space') { input.guard = input.guardPress = true; e.preventDefault(); if (!$('say').hidden) $('say').click(); } if (e.code === 'KeyF') { input.aim = input.aimStart = true; } axes();
});
addEventListener('keyup', e => { delete keys[e.code]; if (e.code === 'Space') input.guard = false; if (e.code === 'KeyF') { input.aim = false; input.thrust = true; } axes(); });
function axes() { if (sId !== null) return; input.mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); input.my = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0); }
export function resetInput() { sId = lId = gId = tId = null; Object.assign(input, { mx: 0, my: 0, lookX: 0, lookY: 0, guard: false, aim: false, thrust: false, swipe: null, press: {} }); for (const k in keys) delete keys[k]; bG.classList.remove('on'); bT.classList.remove('on'); stickHome(); }
addEventListener('blur', resetInput);

// เลื่อนแผ่นข้อความตอนจอถูกหมุน
let pY = null; const pan = $('panel'); pan.addEventListener('pointerdown', e => { pY = pt(e)[1]; }); pan.addEventListener('pointermove', e => { if (pY === null || !view.rot) return; const y = pt(e)[1]; pan.scrollTop += pY - y; pY = y; }); for (const k of ['pointerup', 'pointercancel']) pan.addEventListener(k, () => pY = null);
let noteT, sayDone = null, cDone = null;
export const ui = {
  $, onSize(f) { onSize = f; fit(); stickHome(); },
  show(id, v) { const e = $(id); if (e.hidden === !!v) e.hidden = !v; },
  text(id, t) { const e = $(id); if (e._t !== t) { e._t = t; e.textContent = t; } },
  note(t, ms = 1600) { $('note').textContent = t; $('note').style.opacity = 1; clearTimeout(noteT); noteT = setTimeout(() => $('note').style.opacity = 0, ms); },
  objective(t) { ui.text('obj', t); },
  fade(k) { $('fade').style.opacity = k; return new Promise(r => setTimeout(r, ui.fast ? 5 : 720)); },
  talking() { return !!(sayDone || cDone); },
  say(who, text) { resetInput(); $('say').hidden = false; $('say').querySelector('b').textContent = who; $('say').querySelector('p').textContent = text; $('say').dataset.t = performance.now(); return new Promise(r => sayDone = r); },
  choice(q, opts) {
    resetInput(); const c = $('choice'); c.replaceChildren(); const p = document.createElement('p'); p.textContent = q; c.append(p); c.hidden = false;
    return new Promise(r => { cDone = r; const t = performance.now(); opts.forEach((o, i) => { const b = document.createElement('button'), [m, s] = [].concat(o); b.textContent = m; if (s) { const k = document.createElement('small'); k.textContent = s; b.append(k); } b.onclick = () => { if (performance.now() - t < 350) return; c.hidden = true; cDone = null; r(i); }; c.append(b); }); });
  },
  closeTalk() { sayDone = cDone = null; $('say').hidden = $('choice').hidden = true; },
  panel(html, cls) { const p = $('panel'); p.className = html ? 'on' : ''; p.innerHTML = html ? `<div class="${cls || 'sheet'}">${html}</div>` : ''; p.scrollTop = 0; return new Promise(r => p.querySelectorAll('[data-k]').forEach(b => b.onclick = () => r(b.dataset.k))); },
};
$('say').addEventListener('click', () => { if (performance.now() - $('say').dataset.t < 250) return; const r = sayDone; sayDone = null; $('say').hidden = true; r?.(); });
