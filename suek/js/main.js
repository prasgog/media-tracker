import { Game } from './game.js';
import { ui, input, resetInput } from './ui.js';
import { audio } from './audio.js';
import { CHAPTERS, newState, ending } from './story.js';

const KEY = 'suek-save-1', OPT = 'suek-opt-1';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const g = new Game(); window.__g = g; let S = null, run = 0, opt = { hard: false, hints: true, mute: false, sens: 1, ...(get(OPT) || {}) };
const applyOpt = () => { g.settings.hard = opt.hard; g.settings.hints = opt.hints; input.sens = opt.sens; audio.mute(opt.mute); put(OPT, opt); };
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
g.combat.fxNote = ui.note;
let wake = null; const keepAwake = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch {} };

function backdrop() { // ฉากหลังหน้าแรก: ชนช้างกลางทุ่ง
  g.load('plain'); g.world.setNight(.25); const a = g.spawn('ally', 'ally', 0, -4, { role: 'hero', weapon: 'ngao', ai: 'none', h: 0, armor: { head: 1, torso: 2, arms: 1, legs: 1 } }), b = g.spawn('elite', 'enemy', 0, 4, { role: 'thotsakan', weapon: 'ngao', ai: 'none', h: Math.PI, scale: 1.3 }); g.mountUp(a, 'elephant'); g.mountUp(b, 'elephant');
  for (const [f, z] of [[a, -2.75], [b, 2.75]]) { f.mount.scripted = true; f.mount.z = z; f.mount.act = 'push'; f.immune = true; } a.x = b.x = 0; a.state = 'guard'; a.guardDir = 'up'; b.state = 'windup'; b.dir = 'right'; b.dur = 1e9; b.st = 9e8;
  g.squad(['spear', 'ally', 'spear'], 'ally', -5, -7, 3, { ai: 'none' }); g.squad(['spear', 'heavy', 'spear'], 'enemy', -5, 8, 3, { ai: 'none', h: Math.PI });
  g.camFix = (c, t) => { const y = g.world.heightAt(0, 0); c.position.set(9.4 + Math.sin(t * .12) * .8, y + 2.6, 1.2 + Math.cos(t * .12)); c.lookAt(-1, y + 2.5, 3.1); if (c.fov !== 56) { c.fov = 56; c.updateProjectionMatrix(); } };
  g.paused = false;
}
async function title() {
  run++; backdrop(); ui.$('fade').style.opacity = 0; const sv = get(KEY), ok = sv && sv.v === 1 && sv.chapter < CHAPTERS.length;
  const k = await ui.panel(`<h1>ศึกเจ้าพระยา</h1><p>นำทัพ 5 สนาม หาช่องเกราะให้เจอ แล้วเลือกว่าจะรับใช้บัลลังก์ หรือชิงมันมา</p><div class="menu">${ok ? `<button class="go" data-k="cont">เล่นต่อ: ${CHAPTERS[sv.chapter].name}</button>` : ''}<button class="${ok ? '' : 'go'}" data-k="new">เริ่มศึกใหม่</button><button data-k="pick">เลือกสนาม</button><button data-k="help">วิธีเล่น</button><button data-k="opt">ตั้งค่า</button></div>`, 'title');
  audio.init(); applyOpt(); keepAwake();
  if (k === 'help') { await help(); return title(); } if (k === 'opt') { await options(); return title(); }
  if (k === 'pick') { const c = await ui.panel(`<h2>เลือกสนาม</h2><p>ใช้ลองแต่ละส่วนได้เลย เกมจะสมมุติว่าสนามก่อนหน้าชนะมาแล้ว</p><div class="row">${CHAPTERS.map((c, i) => `<button data-k="${i}">${c.name}<br><small>${c.unit}</small></button>`).join('')}<button data-k="x">กลับ</button></div>`); if (c === 'x') return title(); S = newState(); S.practice = true; S.chapter = +c; S.results = Array(+c).fill('win'); S.flags = { learned: +c > 0, burnt: +c > 1, axe: +c > 1, ngo: +c > 0, rebel: +c > 3 ? false : undefined, askRebel: +c > 3 }; return play(); }
  if (k === 'new' && ok && sv.chapter > 0) { const y = await ui.panel(`<h2>เริ่มใหม่จะลบศึกที่เล่นค้างไว้</h2><p>ตอนนี้ค้างอยู่ที่ ${CHAPTERS[sv.chapter].name}</p><div class="row"><button data-k="n">กลับ</button><button data-k="y">ลบแล้วเริ่มใหม่</button></div>`); if (y !== 'y') return title(); }
  S = k === 'cont' ? sv : newState(); play();
}
const HELP = `<ul><li><b>เดิน:</b> ลากนิ้วฝั่งซ้าย ลากสุดคือวิ่ง</li><li><b>มอง:</b> ลากฝั่งขวาตอนไม่มีศัตรูใกล้</li><li><b>ฟัน:</b> ปัดนิ้วฝั่งขวา ดาบวิ่งตามนิ้ว 4 ทิศ</li><li><b>ปัด:</b> กดค้างแล้วลากไปทางเส้นเหลือง กดใหม่ให้พอดีตอนดาบถึงตัว เขาจะเสียหลัก</li><li><b>หลอก:</b> เงื้อแล้วแตะปุ่มปัด</li><li><b>แทง:</b> กดค้าง ลากวงกลมไปจุดสว่าง แล้วปล่อย</li></ul><p>ตอนเขาเงื้อ รักแร้เปิด ตอนฟันพลาด คอเปิด อยู่ข้างหลังเขา ท้ายทอยกับหลังเข่าเปิด ฟันทิศเดิมซ้ำๆ เขาจะจับทางได้ ฟันเกราะจุดเดิมหลายที เชือกเกราะจะขาด</p>`;
const help = () => ui.panel(`<h2>วิธีเล่น</h2>${HELP}<div class="row"><button class="go" data-k="ok">เข้าใจแล้ว</button></div>`);
async function options() { for (;;) { const k = await ui.panel(`<h2>ตั้งค่า</h2><div class="row"><button data-k="hard">ความยาก: ${opt.hard ? 'โหด' : 'ปกติ'}</button><button data-k="hints">ตัวช่วยบอกทิศและช่องเกราะ: ${opt.hints ? 'เปิด' : 'ปิด'}</button><button data-k="mute">เสียง: ${opt.mute ? 'ปิด' : 'เปิด'}</button><button data-k="sens">ความไวนิ้ว: ${opt.sens}</button><button class="go" data-k="ok">เสร็จ</button></div><p style="margin-top:12px">โหดคือ ศัตรูรุมพร้อมกันสองคน หลอกเก่งขึ้น และไม่บอกช่องเกราะ</p>`); if (k === 'ok') return; if (k === 'sens') opt.sens = opt.sens >= 1.6 ? .6 : +(opt.sens + .2).toFixed(1); else opt[k] = !opt[k]; applyOpt(); } }

async function play() {
  const me = ++run; ui.panel('');
  while (S.chapter < CHAPTERS.length) {
    const i = S.chapter, C = CHAPTERS[i], start = structuredClone(S); save(); g.camFix = null; g.paused = true; ui.show('hud', false);
    await ui.fade(1); if (me !== run) return; g.clear(); if (S.flags.askRebel) { S.flags.askRebel = false; S.flags.rebel = !!(await ui.choice('ก่อนศึกสุดท้าย ท่านยืนอยู่ข้างไหน', [['ภักดีต่อราชา'], ['กบฏ ชิงบัลลังก์']])); }
    const res = await new Promise(async done => {
      g.onRetry = () => done('retry'); g.onSkip = () => done('win'); ui.panel(''); g.combat.hooks.note = null;
      const p = C.run === undefined ? null : C.run(g, S); g.combat.hooks.note = ui.note; g.combat.hooks.hurt = k => g.hurtA = Math.min(1, (g.hurtA || 0) + k); g.combat.hooks.playerThrust = () => g.playerThrust(); g.paused = false; g.snap = true; g.cp = null; ui.fade(0); ui.note(`${C.unit} — ${C.name}`, 3000);
      g.until(() => g.p && !g.p.alive).then(() => { g.combat.slow = 1.2; audio.sfx('scream'); audio.music('sad'); ui.note('ท่านล้มลง', 3000); g.wait(2.4).then(() => done('lose')); }); p?.then(done).catch(e => { console.error(e); done('win'); });
    });
    if (me !== run) return; if (res === 'retry') { S = start; continue; }
    g.paused = true; ui.closeTalk(); S.results[i] = res; if (res === 'lose') { C.onLose(S); if (C.key) S.men[C.key] = Math.max(2, Math.round(S.men[C.key] * .35)); S.morale -= .12; }
    await ui.fade(1); if (me !== run) return; g.clear(); ui.fade(0);
    if (i === CHAPTERS.length - 1) { if (!S.practice) put(KEY, null); return finale(res === 'win'); }
    if (S.flags.needChoice || (i === 3 && S.flags.rebel === undefined)) { S.flags.needChoice = false; const k = await ui.panel(`<h2>ข่าวจากพระสนม</h2><p>พระสนมจันทร์หนีออกมาเองได้ และเอาตราสัญญามาให้ท่าน พระราชาคือคนที่สั่งเผาเมือง</p><div class="row"><button data-k="0">ภักดีต่อราชา</button><button data-k="1">กบฏ ชิงบัลลังก์</button></div>`); S.flags.rebel = k === '1'; }
    const N = CHAPTERS[i + 1], total = Object.values(S.men).reduce((a, b) => a + b, 0), eat = S.supplies > 0;
    const k = await ui.panel(`<h2>${res === 'win' ? 'ชนะ' : 'แพ้'}: ${C.name}</h2><p>${res === 'win' ? C.win : C.lose}</p>${S.notes.length ? `<ul>${S.notes.slice(-4).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<p>กำลังพลเหลือ ${total} · เสบียง ${S.supplies}${eat ? '' : ' (หมดแล้ว ทหารหิว)'}</p><p><b>ตั้งค่ายคืนนี้ จะทำอะไรก่อนสลับไป${N.unit}</b></p><div class="row"><button data-k="heal">รักษาคนเจ็บ<br><small>${N.key ? N.unit + 'ได้คนเพิ่ม 2' : 'ทุกหน่วยได้คนเพิ่ม'}</small></button><button data-k="fix">ซ่อมเกราะ<br><small>เกราะแม่ทัพหนาขึ้นหนึ่งจุด</small></button><button data-k="feast">เลี้ยงทหาร<br><small>${eat ? 'ใช้เสบียง 1 ขวัญดีขึ้น' : 'ไม่มีเสบียง ได้แค่ร้องเพลง'}</small></button></div>`);
    if (k === 'heal') S.men[N.key || 'inf'] += 2; if (k === 'fix') { const z = ['head', 'arms', 'legs'].find(z => S.armor[z] < 2); if (z) S.armor[z] = 2; } if (k === 'feast') { S.morale += eat ? .12 : .03; } S.supplies = Math.max(0, S.supplies - (k === 'feast' ? 2 : 1)); if (!eat) S.morale -= .06; S.morale = Math.max(.5, Math.min(1.25, S.morale)); S.notes = []; S.chapter++; save();
  }
}
const save = () => { if (!S.practice) put(KEY, S); };
async function finale(win) {
  const [h, t] = ending(S, win); audio.music(win ? 'victory' : 'sad'); const w = S.results.filter(x => x === 'win').length;
  await ui.panel(`<h2>${h}</h2><p>${t}</p><p>ชนะ ${w} จาก ${S.results.length} สนาม · ${S.honor > 1 ? 'คนทั้งแผ่นดินนับถือท่าน' : S.honor < -1 ? 'คนทั้งแผ่นดินกลัวท่าน' : 'คนพูดถึงท่านทั้งดีและร้าย'}</p><p>เกมนี้มี 4 ตอนจบ</p><div class="row"><button class="go" data-k="ok">กลับหน้าแรก</button></div>`); title();
}
g.onPause = async () => {
  if (g.paused) return; g.paused = true; resetInput(); const me = run;
  for (;;) { const k = await ui.panel(`<h2>พักทัพ</h2><div class="row"><button class="go" data-k="go">สู้ต่อ</button><button data-k="help">วิธีเล่น</button><button data-k="opt">ตั้งค่า</button><button data-k="retry">เริ่มสนามนี้ใหม่</button><button data-k="skip">ข้ามสนาม (นับว่าชนะ)</button><button data-k="home">กลับหน้าแรก</button></div>`); if (me !== run) return; if (k === 'help') { await help(); continue; } if (k === 'opt') { await options(); continue; } ui.panel(''); if (k === 'home') return title(); if (k === 'retry') return g.onRetry(); if (k === 'skip') return g.onSkip(); g.paused = false; return; }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && g.p && !g.paused) g.onPause(); });
document.addEventListener('contextmenu', e => e.preventDefault());
setTimeout(() => { try { applyOpt(); title(); } finally { ui.$('load').remove(); } }, 30);
