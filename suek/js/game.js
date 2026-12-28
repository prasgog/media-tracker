// ตัวคุมเกม: ฉาก กล้อง ผู้เล่น สัตว์ขี่ คนเดินเรื่อง จุดกดทำ
import * as THREE from 'three';
import { createHuman, createHorse, createElephant, createAnimal, createProp } from './models.js';
import { createWorld } from './world.js';
import { audio } from './audio.js';
import { Combat, Fighter, angDiff, MIRROR, GAP_NAME } from './combat.js';
import { input, ui, view, resetInput } from './ui.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, V = new THREE.Vector3(), V2 = new THREE.Vector3();
export const TYPES = {
  ally: { role: 'soldier', weapon: 'sword', shield: true, armor: { head: 1, torso: 1, arms: 0, legs: 0 }, skill: .42 },
  spear: { role: 'soldier', weapon: 'spear', armor: { head: 1, torso: 1, arms: 0, legs: 0 }, skill: .4 },
  light: { role: 'soldier', weapon: 'sword', armor: { head: 0, torso: 1, arms: 0, legs: 0 }, skill: .3 },
  archer: { role: 'soldier', weapon: 'bow', armor: { head: 0, torso: 0, arms: 0, legs: 0 }, skill: .25 },
  heavy: { role: 'soldier', weapon: 'sword', shield: true, armor: { head: 2, torso: 2, arms: 1, legs: 1 }, skill: .52 },
  elite: { role: 'officer', weapon: 'ngao', armor: { head: 2, torso: 2, arms: 2, legs: 2 }, skill: .72, ai: 'elite' },
  bandit: { role: 'soldier', weapon: 'club', armor: { head: 0, torso: 0, arms: 0, legs: 0 }, skill: .2 },
};

// อาวุธหน้ากล้องสำหรับบุคคลที่ 1: [ตำแหน่งมือ, ทิศปลายอาวุธ] (x ขวา, y บน, z เข้าหาตัว)
const FP = {
  idle: [[.36, -.34, -.62], [-.18, .8, -.55]], windup: { up: [[.14, .1, -.55], [.15, .9, .3]], left: [[-.34, -.08, -.55], [-.85, .45, -.2]], right: [[.42, -.06, -.55], [.85, .45, -.2]], down: [[.3, -.36, -.55], [.6, -.35, -.7]] },
  mid: [[.02, -.14, -.7], [0, .1, -1]], guard: { up: [[.34, .06, -.62], [-1, .12, -.1]], down: [[.34, -.24, -.62], [-1, -.12, -.2]], left: [[-.27, -.32, -.62], [.05, 1, -.1]], right: [[.33, -.32, -.62], [-.05, 1, -.1]] },
  aim: [[.27, -.26, -.4], [-.12, .1, -1]], thrust: [[.06, -.14, -.95], [0, .04, -1]], stagger: [[.36, -.5, -.6], [.7, .1, -.5]],
}; const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const Q = new THREE.Quaternion(), A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), C3 = new THREE.Vector3();

export class Game {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: ui.$('cv'), antialias: true, powerPreference: 'high-performance' });
    this.dpr = Math.min(devicePixelRatio || 1, 1.75); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 2, .08, 900);
    this.combat = new Combat(this.scene); this.actors = []; this.things = []; this.animals = []; this.props = []; this.mounts = [];
    this.first = false; this.camYaw = 0; this.camPitch = .12; this.paused = true; this.time = 0; this.updaters = []; this.waits = []; this.chapter = 0; this.settings = { hard: false, hints: true };
    this.dots = ui.$('gapdots'); for (let i = 0; i < 4; i++) this.dots.append(document.createElement('i')); this.dots = [...this.dots.children];
    ui.onSize(() => { this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(view.W, view.H, false); this.cam.aspect = view.W / view.H; this.cam.updateProjectionMatrix(); });
    let last = performance.now(), acc = 0, n = 0;
    const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; if (this.manual || document.hidden) return; acc += dt; n++; if (acc > 3) { const fps = n / acc; if (fps < 33 && this.dpr > .8 && this.world) { this.dpr *= .85; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(view.W, view.H, false); } acc = n = 0; } this.step(dt); this.render(); };
    requestAnimationFrame(loop);
  }
  get p() { return this.player; }
  // ---------- ฉาก ----------
  load(name) {
    this.clear(); this.world = createWorld(name, { quality: 1 }); this.scene.add(this.world.group); this.world.apply(this.scene, this.renderer); this.combat.world = this.world; this.pt = this.world.points;
  }
  clear() {
    if (this.fpW) { this.cam.remove(this.fpW); this.fpW = null; }
    this.chapter++; this.waits = []; this.updaters = []; this.combat.clear(); this.combat.floor = this.combat.bound = null; for (const a of this.actors) { this.scene.remove(a.rig.root); a.rig.dispose?.(); }
    for (const a of [...this.animals, ...this.mounts]) this.scene.remove(a.model.root); for (const p of this.props) this.scene.remove(p);
    this.actors = []; this.animals = []; this.mounts = []; this.props = []; this.things = []; this.goal = this.side = null; this.player = this.combat.player = null; this.duel = null; this.bow = false; this.showArmy = false; this.held = null; this.noDismount = false; this.target = null; this.healT = 0; this.act = null; this.acting = false; this.onHunt = this.onTaunt = null; this.camFix = null; this.lockCam = null;
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose?.(); this.world = null; }
    ui.closeTalk(); ui.objective(''); audio.ambience('none');
  }
  spawnPlayer(x, z, h = 0, o = {}) {
    const armor = o.armor || { head: 1, torso: 2, arms: 1, legs: 1 }, weapon = o.weapon || 'sword';
    const p = new Fighter({ rig: createHuman({ role: 'hero', armor, weapon, shield: false, seed: 1, team: 'ally' }), x, z, h, team: 'ally', name: 'แม่ทัพ', weapon, armor, isPlayer: true, skill: 1, ai: 'player' });
    this.player = this.combat.player = this.combat.add(p); this.camYaw = h; this.bandage = o.bandage ?? 2; return p;
  }
  spawn(type, team, x, z, o = {}) {
    const T = TYPES[type], armor = { ...T.armor, ...(o.armor || {}) }, weapon = o.weapon || T.weapon, r = o.role || T.role;
    const rig = createHuman({ role: r, armor: o.bare ? { head: 0, torso: 0, arms: 0, legs: 0 } : armor, weapon, shield: o.shield ?? !!T.shield, seed: Math.random() * 1e5 | 0, team: team === 'ally' ? 'ally' : 'enemy', scale: o.scale });
    const f = new Fighter({ rig, x, z, h: o.h || 0, team, name: o.name || '', weapon, armor, skill: clamp((o.skill ?? T.skill) + (this.settings.hard ? .12 : 0), 0, .98), ai: o.ai || T.ai || 'soldier', lives: o.lives || 1 });
    f.slot = this.combat.fighters.filter(e => e.team === team).length; for (const k of ['goal', 'asleep', 'loyal', 'free', 'immune', 'fixed', 'sight', 'hidden', 'duelist']) if (o[k] !== undefined) f[k] = o[k]; return this.combat.add(f);
  }
  squad(list, team, x, z, spread = 5, o = {}) { return list.map((t, i) => { const a = i * 2.4, r = Math.sqrt(i + .3) / Math.sqrt(list.length) * spread; return this.spawn(t, team, x + Math.sin(a) * r, z + Math.cos(a) * r, o); }); }
  mountUp(f, kind, o = {}) {
    const model = o.model || (kind === 'elephant' ? createElephant({ team: f.team === 'ally' ? 'ally' : 'enemy', armored: true, howdah: false }) : createHorse({ team: f.team }));
    const m = { model, kind, x: f.x, z: f.z, h: f.h, speed: 0, hp: kind === 'elephant' ? 40 : f.isPlayer ? 5 : 2.4, act: 'idle', rider: f }; f.mount = m; this.mounts.push(m); this.scene.add(model.root); return m;
  }
  rideOf(m) { this.p.mount = m; m.rider = this.p; m.speed = 0; m.runaway = false; audio.sfx(m.kind === 'elephant' ? 'elephant' : m.sound || 'horse', { vol: .7 }); }
  addMount(kind, x, z, h = 0, o = {}) { const model = o.model || (kind === 'elephant' ? createElephant({ team: 'ally', armored: true }) : createHorse({})); const m = { model, kind, x, z, h, speed: 0, hp: 5, act: 'idle', rider: null, ...o }; this.mounts.push(m); this.scene.add(model.root); return m; }
  actor(role, x, z, o = {}) {
    const rig = createHuman({ role, armor: o.armor || { head: 0, torso: 0, arms: 0, legs: 0 }, weapon: o.weapon || 'none', seed: Math.random() * 1e5 | 0, team: o.team || 'neutral', scale: o.scale });
    const a = { rig, x, z, h: o.h || 0, speed: 0, action: o.action || 'idle', ...o, role }; a.rig = rig; this.actors.push(a); this.scene.add(rig.root); return a;
  }
  dropActor(a) { this.scene.remove(a.rig.root); a.rig.dispose?.(); this.actors = this.actors.filter(x => x !== a); }
  animal(kind, x, z, o = {}) { const a = { kind, model: createAnimal(kind), x, z, h: Math.random() * 6, speed: 0, alive: true, ...o }; this.animals.push(a); this.scene.add(a.model.root); return a; }
  prop(name, x, z, h = 0, dy = 0) { const o = createProp(name); o.position.set(x, this.combat.groundY(x, z) + dy, z); o.rotation.y = h; this.scene.add(o); this.props.push(o); return o; }
  // จุดกดทำ: pos เป็นวัตถุที่มี x,z
  thing(pos, label, fn, o = {}) { const t = { pos, label, fn, r: 2.6, on: true, ...o }; this.things.push(t); return t; }
  unthing(t) { this.things = this.things.filter(x => x !== t); }
  // ---------- รอเหตุการณ์ (หยุดเองเมื่อเปลี่ยนด่าน) ----------
  until(fn) { const c = this.chapter; return new Promise(r => this.waits.push({ fn, r, c })); }
  wait(s) { let t = 0, c = this.time; return this.until(() => this.time - c >= s); }
  reach(x, z, r = 5, label) { this.goal = { x, z, label }; return this.until(() => this.p && Math.hypot(this.p.x - x, this.p.z - z) < r).then(() => { this.goal = null; }); }
  async say(who, text) { const c = this.chapter; await ui.say(who, text); if (c !== this.chapter) return new Promise(() => {}); }
  async choice(q, o) { const c = this.chapter; const r = await ui.choice(q, o); if (c !== this.chapter) return new Promise(() => {}); return r; }
  won() { const p = this.p; if (p?.alive) { p.immune = true; p.bleed = 0; } }
  enemies() { return this.combat.alive('enemy').length; }
  dist(a, b = this.p) { return Math.hypot(a.x - b.x, a.z - b.z); }

  // ---------- ก้าวเวลา ----------
  step(real) {
    if (!this.world) return; const c = this.combat, p = this.p; let dt = real;
    if (this.paused || ui.talking()) dt = 0; else { if (c.slow > 0) { c.slow -= real; dt *= .3; } else if (p?.state === 'thrustWindup' && !this.bow) dt *= this.settings.hard ? .85 : .55; }
    this.time += dt;
    if (dt > 0) {
      if (p?.alive) this.control(p, dt, real); else if (p) p.vx = p.vz = 0;
      c.hard = this.settings.hard; c.tokens = this.settings.hard ? 2 : 1;
      if (this.duel) this.stepDuel(dt); c.update(dt); this.stepOthers(dt); for (const u of this.updaters) u(dt);
      for (const w of [...this.waits]) if (w.c === this.chapter && w.fn()) { this.waits = this.waits.filter(x => x !== w); w.r(); }
      if (!this.world) return;
    } else if (p) c.place(p, 0);
    this.world.update(dt || real * .3, this.time, this.cam.position); this.camera(real); this.hud(real);
  }
  render() { if (this.world) this.renderer.render(this.scene, this.cam); }

  control(p, dt, real) {
    const c = this.combat, I = input, pr = I.press; I.press = {};
    // เลือกเป้า
    const ok = e => !e.gone && e.team !== p.team && e.alive && !e.hidden && e.state !== 'flee' && !(e.asleep && !e.alert), lim = p.mount ? 11 : 9;
    if (this.target && (!ok(this.target) || this.dist(this.target) > lim + 4 + this.target.scale * 2)) this.target = null;
    const cand = c.fighters.filter(e => ok(e) && this.dist(e) < lim + (e.scale > 2 ? 9 : 0)).sort((a, b) => this.dist(a) - this.dist(b) + (a.state === 'kneel' || a.state === 'down' ? 5 : 0) - (b.state === 'kneel' || b.state === 'down' ? 5 : 0));
    if (pr.target && cand.length) { const i = cand.indexOf(this.target); this.target = cand[(i + 1) % cand.length]; }
    if (!this.target || (this.target.state === 'kneel' || this.target.state === 'down') && cand[0] && cand[0] !== this.target && this.dist(cand[0]) < 5) this.target = cand[0] || null;
    if (this.bow) this.target = null; const t = p.target = this.target; I.hasTarget = !!t && !this.bow;
    if (pr.view) { this.first = !this.first; } if (pr.order) this.toggleOrders();
    // เดิน
    const sy = Math.sin(this.camYaw), cy = Math.cos(this.camYaw); let vx = sy * I.my - cy * I.mx, vz = cy * I.my + sy * I.mx; const mag = Math.min(1, Math.hypot(vx, vz));
    if (p.mount) {
      const m = p.mount, el = m.kind === 'elephant', max = (el ? 4.2 : m.slow ? 6.3 : 9.5) * (this.world.inWater?.(m.x, m.z) ? .5 : 1);
      if (!m.scripted) { if (mag > .15) { m.h += clamp(angDiff(Math.atan2(vx, vz), m.h), -(el ? 1.1 : 2.3) * dt, (el ? 1.1 : 2.3) * dt); m.speed += (max * mag - m.speed) * dt * (el ? .9 : 1.3); } else m.speed *= Math.exp(-dt * 1.8); this.camYaw += angDiff(m.h, this.camYaw) * dt * (this.lookT > 0 || t && !el ? .2 : 1.4) * Math.min(1, Math.abs(m.speed) / 3); }
      m.squeeze = (m.squeeze || 0) - dt; if (mag > .5 && !m.scripted && Math.hypot(m.x - (m.lx ?? 1e9), m.z - (m.lz ?? 0)) < .012) { m.jam = (m.jam || 0) + dt; if (m.jam > 1.4) { m.squeeze = 1.2; m.jam = 0; } } else m.jam = 0; m.lx = m.x; m.lz = m.z;
      p.h = t && this.dist(t) < 8 ? Math.atan2(t.x - p.x, t.z - p.z) : m.h; p.vx = p.vz = 0;
    } else {
      const run = mag > .85 && p.stamina > .1 && !p.busy, sp = (t && this.dist(t) < 6 ? 2.9 : run ? 5.4 : 2.7) * p.moveMul() * (this.held ? .9 : 1); p.vx = vx * sp; p.vz = vz * sp; if (run && !t) p.stamina -= dt * .175;
      const want = t ? Math.atan2(t.x - p.x, t.z - p.z) : this.bow && I.aim ? this.camYaw : mag > .1 ? Math.atan2(vx, vz) : this.first ? this.camYaw : p.h;
      if (!['strike', 'stagger', 'down'].includes(p.state)) p.h += clamp(angDiff(want, p.h), -11 * dt, 11 * dt);
    }
    // โจมตี ปัด หลอก แทง
    if (I.swipe) { if (!p.busy && !this.held) c.startSlash(p, I.swipe); I.swipe = null; }
    if (I.guardPress) { I.guardPress = false; if (p.state === 'windup' && p.st < p.dur * .85) { p.set('idle'); p.stamina = Math.min(1, p.stamina + .1); p.feinted = 1.1; } }
    if (I.guard && (p.state === 'idle' || p.state === 'guard')) { if (p.state !== 'guard' || p.guardDir !== I.guardDir) { const was = p.state === 'guard'; p.set('guard'); p.guardDir = I.guardDir; p.guardT = was ? .05 : 0; } }
    else if (p.state === 'guard' && !I.guard) p.set('idle');
    if (I.aimStart) { I.aimStart = false; const q = t ? this.project(c.at(t, 'neck')) : null; I.ax = q ? clamp(q.x - view.W / 2, -300, 300) : 0; I.ay = q ? clamp(q.y - view.H / 2 + 24, -150, 150) : 0; }
    if (I.aim && p.state === 'idle' && !this.held) p.set(this.bow ? 'aimBow' : 'thrustWindup', 99);
    if ((p.state === 'thrustWindup' || p.state === 'aimBow')) { I.ax = clamp(I.ax, -view.W * .42, view.W * .42); I.ay = clamp(I.ay, -view.H * .44, view.H * .44); p.stamina -= dt * .1; if (this.bow) { this.camYaw -= I.ax * dt * .0022; this.camPitch = clamp(this.camPitch + I.ay * dt * .0014, -.5, .7); } }
    if (p.state === 'aimBow' && !I.aim) { if (I.thrust && p.st > .35) this.shootBow(p); else p.set('idle'); }
    if (p.state === 'thrustWindup' && !I.aim) { if (I.thrust && p.st > .26) { p.stamina -= .15; p.set('thrust', .2); c.sfx('swing', p, .7); } else p.set('idle'); } I.thrust = false;
    // บาดแผล
    if (p.bleed > 0) { p.blood -= p.bleed * dt * .5; if (p.blood <= 0) c.kill(p, null, false); }
    if (this.healT > 0) { this.healT -= dt; if (p.busy || I.guard || mag > .3) { this.healT = 0; ui.note('พันแผลไม่เสร็จ'); } else if (this.healT <= 0) { this.bandage--; p.bleed = 0; p.blood = Math.min(1, p.blood + .4); p.hurt = {}; ui.note('พันแผลแล้ว'); } }
    if (pr.heal && !this.healT && this.bandage > 0) { this.healT = 2.2; ui.note('กำลังพันแผล อย่าขยับ', 2200); }
    // หัวศัตรู
    if (this.held) { const o = this.held.o, f = p.rig.handL || p.rig.parts.foreL; f.updateWorldMatrix(true, false); o.position.copy(f.getWorldPosition(V)); o.position.y -= .16; o.rotation.set(0, p.h, 0); if (pr.taunt && !p.busy) { p.set('taunt', 1.3); audio.sfx('roar'); const [n, r] = c.taunt(p); ui.note(n + r ? `ชูหัวข่มขวัญ! ${n ? 'พวกขวัญอ่อนเริ่มถอย' : ''}${r ? ' แต่พวกเก่งโกรธจัด' : ''}` : 'ชูหัวประกาศชัย', 2400); this.onTaunt?.(); const h = this.held; this.held = null; p.holding = false; setTimeout(() => { if (h.o.parent) { h.held = false; h.rest = false; h.vx = Math.sin(p.h) * 5; h.vz = Math.cos(p.h) * 5; h.vy = 4; } }, 900); } }
    // ขึ้นลงสัตว์
    if (pr.mount) { if (p.mount) { if (!this.duel && !this.noDismount) { const m = p.mount; m.rider = null; m.speed = 0; p.mount = null; p.x = m.x + Math.cos(m.h) * 1.6; p.z = m.z - Math.sin(m.h) * 1.6; } } else { const m = this.nearMount(); if (m) this.rideOf(m); } }
    // กดทำ
    let act = null, bd = 9; if (!this.duel) for (const x of this.things) { if (!x.on || (x.when && !x.when())) continue; const d = this.dist(x.pos) - (p.mount ? 1.5 : 0); if (d < x.r && d < bd) { bd = d; act = x; } }
    if (!act && !p.mount && !this.held) { const g = c.gibs.find(g => g.kind === 'head' && g.rest && g.team === 'enemy' && Math.hypot(g.x - p.x, g.z - p.z) < 1.5); if (g) act = { label: 'หยิบหัว', fn: () => { this.held = g; g.held = true; p.holding = true; if (!this.toldHead) { this.toldHead = 1; ui.note('กด "ชูหัว" เพื่อหยามศัตรู', 2600); } } }; }
    if (!act) { const k = c.fighters.find(e => e.state === 'kneel' && e.team === 'enemy' && this.dist(e) < 2.4); if (k) act = { label: 'ตัดสินเชลย', fn: async () => { const r = await this.choice('ศัตรูทิ้งอาวุธ คุกเข่าขอชีวิต', [['ไว้ชีวิต', 'ได้เกียรติ และข่าวจากเชลย'], ['ประหาร', 'ศัตรูกลัว แต่คนของเราเริ่มหวั่นใจ']]); if (r) { p.h = Math.atan2(k.x - p.x, k.z - p.z); p.set('strike', .25, 'left'); p.hitDone = true; c.kill(k, p, true); } else { k.set('flee'); k.team = 'neutral'; c.morale.enemy -= .04; } this.onPrisoner?.(r === 0); } }; }
    this.act = act; if (pr.act && act && !this.acting) { this.acting = true; const r = act.fn(act); if (act.once) this.unthing(act); Promise.resolve(r).finally(() => this.acting = false); if (r?.then) setTimeout(() => this.acting = false, 1200); }
    if (pr.pause) this.onPause?.();
  }
  nearMount() { return this.mounts.find(m => !m.rider && !m.dead && !m.noRide && Math.hypot(m.x - this.p.x, m.z - this.p.z) < 2.8); }
  toggleOrders() {
    const o = ui.$('orders'); if (!o.hidden) { o.hidden = true; return; } o.replaceChildren(); o.hidden = false;
    for (const [k, t] of [['charge', 'บุก!'], ['hold', 'ยันไว้'], ['flank', 'โอบข้าง'], ['follow', 'ตามข้า']]) { const b = document.createElement('button'); b.textContent = t; b.className = this.combat.order === k ? 'on' : ''; b.onpointerdown = () => { this.combat.order = k; for (const f of this.combat.fighters) f.holdX = undefined; o.hidden = true; audio.sfx(k === 'hold' ? 'drum' : 'horn', { vol: .7 }); ui.note(t); this.onOrder?.(k); }; o.append(b); }
  }
  // ---------- เล็งแทง ----------
  project(v) { V2.copy(v).project(this.cam); return { x: (V2.x + 1) / 2 * view.W, y: (1 - V2.y) / 2 * view.H, z: V2.z }; }
  gapsAt(p, lim) {
    const c = this.combat, out = [], foc = view.H / 2 / Math.tan(this.cam.fov * Math.PI / 360);
    for (const e of c.fighters) if (e.team !== p.team && e.alive && !e.hidden && !e.immune && this.dist(e) < lim + e.scale * (e.scale > 2 ? 2 : .3)) for (const g in GAP_NAME) { if (e.rig.severed?.has(g.startsWith('elbow') ? 'fore' + g.slice(-1) : '-')) continue; if (!c.gapOpen(e, g, p)) continue; const w = c.at(e, g), q = this.project(w); if (q.z > 1) continue; out.push({ e, g, x: q.x, y: q.y, r: Math.max(13, (this.settings.hard ? .1 : .145) * Math.max(1, e.scale * .7) * (this.duel ? 1.5 : 1) / w.distanceTo(this.cam.position) * foc) }); }
    return out;
  }
  thrustReach(p) { return p.reach + (p.mount ? 1.6 : .35); }
  playerThrust() {
    const p = this.p, c = this.combat, rx = view.W / 2 + input.ax, ry = view.H / 2 + input.ay; let best = null, bd = 1e9;
    for (const g of this.gapsAt(p, this.thrustReach(p))) { const d = Math.hypot(g.x - rx, g.y - ry); if (d < g.r && d < bd) { bd = d; best = g; } }
    if (best) { c.thrust(p, best.e, best.g); return; }
    let e2 = null, z = 'torso'; bd = 75; for (const e of c.fighters) if (e.team !== p.team && e.alive && this.dist(e) < this.thrustReach(p) + e.scale * .3) for (const [g, zz] of [['neck', 'head'], ['armpitL', 'torso'], ['armpitR', 'torso'], ['elbowL', 'arms'], ['elbowR', 'arms'], ['groin', 'legs'], ['kneeBackL', 'legs']]) { const q = this.project(c.at(e, g)), d = Math.hypot(q.x - rx, q.y - ry); if (d < bd) { bd = d; e2 = e; z = zz; } }
    if (e2) c.thrust(p, e2, null, z); else { p.balance -= .12; ui.note('แทงวืด'); }
  }
  shootBow(p) {
    const rx = view.W / 2 + input.ax, ry = view.H / 2 + input.ay; p.set('recover', .5); audio.sfx('arrow'); let hit = null, bd = 34;
    for (const a of this.animals) if (a.alive && a.prey) { const d3 = this.dist(a); if (d3 > 42) continue; const q = this.project(V.set(a.x, this.world.heightAt(a.x, a.z) + .8, a.z)); if (q.z > 1) continue; const d = Math.hypot(q.x - rx, q.y - ry), lim = Math.max(15, 300 / d3); if (d < lim && d < bd) { bd = d; hit = a; } }
    const fx = p.x + Math.sin(this.camYaw) * 25, fz = p.z + Math.cos(this.camYaw) * 25; this.combat.shoot(p, hit ? hit.x : fx, hit ? hit.z : fz, null);
    if (hit) { hit.alive = false; hit.speed = 0; this.combat.burst(V.set(hit.x, this.world.heightAt(hit.x, hit.z) + .7, hit.z).clone(), 14, 0x9c0f0f, 1.6); this.onHunt?.(hit); } else for (const a of this.animals) if (a.prey && this.dist(a) < 40) a.scare = 5;
  }
  // ---------- ชนช้าง: ดันหน้า ผ่อนหลัง ให้เขาเบนข้าง ----------
  startDuel(b) { const p = this.p, m = p.mount, n = b.mount; p.duelReach = b.duelReach = 2.2; this.duel = { b, x: (p.x + b.x) / 2, z: (p.z + b.z) / 2, h: Math.atan2(b.x - p.x, b.z - p.z), phase: 'lock', t: 1.5, skew: 0, mySkew: 0, n: 0 }; m.scripted = n.scripted = true; m.speed = n.speed = 0; audio.sfx('elephant'); this.target = b; b.ai = 'boss'; ui.note('ชนช้าง! ดันไปข้างหน้าเพื่อเบียด', 2600); }
  endDuel() { const d = this.duel; if (!d) return; this.duel = null; this.p.duelReach = d.b.duelReach = 0; if (this.p.mount) this.p.mount.scripted = false; d.b.shut = false; if (d.b.mount) d.b.mount.scripted = false; }
  stepDuel(dt) {
    const d = this.duel, p = this.p, b = d.b; if (!p.mount || !b.mount || !b.alive || !p.alive) return this.endDuel(); const m = p.mount, n = b.mount, I = input; d.t -= dt; b.shut = !(d.res === 'yield' && d.phase !== 'lock' && d.phase !== 'tell');
    let push = 0; const fwd = I.my > .4, back = I.my < -.35;
    if (d.phase === 'lock') { push = fwd ? .5 : back ? -.5 : -.12; if (fwd) p.stamina -= dt * .1; m.act = fwd ? 'push' : 'idle'; n.act = 'push'; if (d.t <= 0) { d.phase = 'tell'; d.t = this.settings.hard ? .8 : 1.15; audio.sfx('elephant'); n.act = 'rear'; ui.note('ช้างเขากำลังจะโถม!'); } }
    else if (d.phase === 'tell') { n.act = 'rear'; if (d.t <= 0) { d.phase = 'surge'; d.t = 1; d.res = back ? 'yield' : fwd ? 'crash' : 'none'; d.n++; if (d.res === 'yield') { ui.note('ผ่อนถูกจังหวะ! ช้างเขาเบนข้าง — ฟัน!', 2300); b.set('stagger', 4); b.balance = .5; p.stamina = Math.min(1, p.stamina + .35); this.combat.slow = .3; } else { p.balance -= d.res === 'crash' ? .5 : .25; this.combat.shake = .5; audio.sfx('thud'); if (p.balance <= 0) this.combat.stagger(p, 1.1); ui.note(d.res === 'crash' ? 'ดันสวนไม่ไหว! ต้องผ่อนถอยตอนเขาโถม' : 'ช้างเราโดนกระแทก'); } } }
    else { n.act = 'push'; m.act = d.res === 'yield' ? 'idle' : 'fall0'; push = -1.3; if (d.t <= 0) { d.phase = d.res === 'yield' ? 'open' : 'lock'; d.t = d.res === 'yield' ? 3 : 2 + Math.random() * 2.5; } if (d.phase === 'lock' && d.res === 'yield') d.t = 3; }
    if (d.phase === 'open' && d.t <= 0) { d.phase = 'lock'; d.t = 2.5 + Math.random() * 2; }
    const ws = d.res === 'yield' && (d.phase === 'surge' || d.phase === 'open') ? 1.15 : 0, wm = d.phase === 'surge' && d.res !== 'yield' ? .4 : 0; d.skew += (ws - d.skew) * dt * 4; d.mySkew += (wm - d.mySkew) * dt * 4;
    const lim = this.world.size - 25; d.x = clamp(d.x + Math.sin(d.h) * push * dt, -lim, lim); d.z = clamp(d.z + Math.cos(d.h) * push * dt, -lim, lim); const L = 2.75 - d.skew * .45;
    m.x = d.x - Math.sin(d.h) * L; m.z = d.z - Math.cos(d.h) * L; m.h = d.h + d.mySkew; n.x = d.x + Math.sin(d.h) * L; n.z = d.z + Math.cos(d.h) * L; n.h = d.h + Math.PI + d.skew; b.wantH = b.h = d.h + Math.PI + (d.skew > .4 ? .8 : 0); this.target = b;
    if (b.state === 'idle') { b.duelC = (b.duelC || 1.6) - dt; if (b.duelC <= 0 && d.phase === 'lock') { b.target = p; this.combat.startSlash(b, ['up', 'left', 'right'][Math.random() * 3 | 0]); b.duelC = 1.7 + Math.random() * 1.6; } }
  }
  // ---------- สิ่งอื่นที่เดินได้ ----------
  stepOthers(dt) {
    const H = (x, z) => this.combat.groundY(x, z);
    for (const a of this.actors) {
      let g = a.goal; if (a.follow) { const f = a.follow; g = this.dist(a, f) > 2.6 ? f : null; } a.speed = 0;
      if (g) { const dx = g.x - a.x, dz = g.z - a.z, d = Math.hypot(dx, dz); if (d > .8) { const s = Math.min((a.run ? 4.4 : 1.7) * (a.follow && d > 6 ? 1.5 : 1), d * 2.5); a.x += dx / d * s * dt; a.z += dz / d * s * dt; a.h += clamp(angDiff(Math.atan2(dx, dz), a.h), -7 * dt, 7 * dt); a.speed = s; if (!a.ghost) { const q = { x: a.x, z: a.z }; this.combat.collide(q, .3); a.x = q.x; a.z = q.z; } } else { a.goal = null; a.arrive?.(a); } }
      else if (a.look && this.p) a.h += clamp(angDiff(Math.atan2(this.p.x - a.x, this.p.z - a.z), a.h), -3 * dt, 3 * dt);
      a.rig.root.position.set(a.x, H(a.x, a.z) + (a.lift || 0), a.z); a.rig.root.rotation.y = a.h; a.rig.pose({ action: a.speed > .1 && a.run && !a.brave ? 'run_panic' : a.speed > .1 && a.action === 'cower' ? 'idle' : a.action, dir: 'up', t: (this.time % 1), speed: a.speed, side: 0, mounted: false }, dt);
    }
    for (const a of this.animals) {
      if (a.alive) {
        const d = this.p ? this.dist(a) : 99; if (a.scare > 0) a.scare -= dt; if (!a.tame && this.p && d < (this.p.speed > 3.4 || this.p.mount ? 14 : 6)) a.scare = 2.5; let w = 0;
        if (a.scare > 0 && this.p) { w = a.kind === 'chicken' ? 3.5 : 8; const h = Math.atan2(a.x - this.p.x, a.z - this.p.z) + Math.sin(this.time * 2 + a.x) * .5; a.h += clamp(angDiff(h, a.h), -5 * dt, 5 * dt); } else if (!a.still) { a.wt = (a.wt || 0) - dt; if (a.wt < 0) { a.wt = 2 + Math.random() * 4; a.wh = Math.random() * 6; a.go = Math.random() < .5; } if (a.go) { w = .7; a.h += clamp(angDiff(a.wh, a.h), -dt, dt); } }
        a.speed += (w - a.speed) * Math.min(1, dt * 4); a.x += Math.sin(a.h) * a.speed * dt; a.z += Math.cos(a.h) * a.speed * dt; this.combat.collide(a, .4); if (a.home && Math.hypot(a.x - a.home.x, a.z - a.home.z) > 22) a.h = Math.atan2(a.home.x - a.x, a.home.z - a.z);
      }
      a.model.root.position.set(a.x, H(a.x, a.z), a.z); a.model.root.rotation.y = a.h; a.model.pose({ speed: a.speed, action: a.alive ? a.speed > .1 ? 'move' : 'idle' : 'dead' }, dt);
    }
    for (const m of this.mounts) {
      if (m.runaway && !m.rider) { m.speed += (6 - m.speed) * dt; m.x += Math.sin(m.h) * m.speed * dt; m.z += Math.cos(m.h) * m.speed * dt; m.life = (m.life || 0) + dt; this.combat.collide(m, .7); if (m.life > 5) { m.runaway = false; m.speed = 0; } }
      if (!m.rider) { m.model.root.position.set(m.x, H(m.x, m.z), m.z); m.model.root.rotation.y = m.h; }
      if (m.dead) m.fallT = Math.min(1, (m.fallT || 0) + dt * 1.6); const a = m.dead ? 'fall' : m.act === 'push' ? 'push' : m.act === 'rear' ? 'rear' : Math.abs(m.speed) > .25 ? 'move' : 'idle'; m.t = a === m.pa ? (m.t || 0) + dt : 0; m.pa = a; m.model.pose({ speed: m.speed, action: a, t: m.dead ? m.fallT : clamp(m.t / .9, 0, 1) }, dt);
    }
    const p = this.p; if (p) { this.stepD = (this.stepD || 0) + (p.mount ? Math.abs(p.mount.speed) : p.speed) * dt; if (this.stepD > (p.mount ? 2.3 : 1.5)) { this.stepD = 0; audio.sfx(p.mount && p.mount.kind !== 'elephant' ? 'hoof' : 'step', { vol: p.mount ? .5 : .22 }); } }
  }
  // ---------- กล้อง ----------
  camera(dt) {
    const c = this.cam, p = this.p; if (this.camFix) { this.camFix(c, this.time, dt); return; } if (!p) return;
    const t = this.target, H = p.rig.height || 1.7, seat = p.rig.root.position.y - p.y, el = p.mount?.kind === 'elephant';
    if (input.lookX || input.lookY) { if (!t || p.mount) { this.camYaw -= input.lookX * .0062; this.camPitch = clamp(this.camPitch + input.lookY * .0042, -.55, .95); this.lookT = 2; } input.lookX = input.lookY = 0; } this.lookT = (this.lookT || 0) - dt;
    if (t && (!p.mount || el)) this.camYaw += angDiff(Math.atan2(t.x - p.x, t.z - p.z) + (this.first || el ? 0 : .07), this.camYaw) * Math.min(1, dt * 6);
    const s = Math.sin(this.camYaw), k = Math.cos(this.camYaw), aim = p.state === 'thrustWindup' || p.state === 'aimBow' || p.state === 'thrust'; const fp = this.first && p.alive; if (this.fpOn !== fp) { this.fpOn = fp; } p.rig.setEye?.(fp); this.fpWeapon(p, fp, dt);
    const big = t && t.scale > 2, sh = this.combat.shake, r = () => (Math.random() - .5) * sh * .22;
    let tx, ty, tz, lx, ly, lz;
    if (fp) { const y = p.y + seat + H * (p.mount ? .47 : .93); tx = p.x + s * .16; ty = y; tz = p.z + k * .16; if (p.mount) { tx = p.rig.root.position.x + s * .2; tz = p.rig.root.position.z + k * .2; } let pit = this.camPitch * -1; if (t) { const d = this.dist(t); pit = Math.atan2(t.y + (t.rig.root.position.y - t.y) + (big ? 5 : 1.25) - y, d) * (big ? .75 : 1); } lx = tx + s * 5; lz = tz + k * 5; ly = ty + Math.tan(clamp(pit, -1.2, 1.2)) * 5; }
    else { const D = (p.mount ? el ? 6.2 : 5 : t ? 3.1 : 3.9) * (aim ? .74 : 1) * (big ? 1.35 : 1), off = p.mount ? .7 : t ? 1.02 : .62, pit = t && !p.mount ? .25 : this.camPitch + .08; const cp = Math.cos(pit), sp = Math.sin(pit), by = p.y + seat + H * (p.mount ? .42 : .86); tx = p.x - s * D * cp - k * off; tz = p.z - k * D * cp + s * off; ty = by + .3 + sp * D; ty = Math.max(ty, this.combat.groundY(tx, tz) + .35, this.world.heightAt(tx, tz) + .35); lx = p.x + s * 3 - k * off * .8; lz = p.z + k * 3 + s * off * .8; ly = by - .05 + (big ? 1.7 : 0) - (t || p.mount ? 0 : sp * 1); }
    const q = this.snap ? 1 : fp ? 1 : Math.min(1, dt * 11); this.snap = false; if (!this.cp) { this.cp = new THREE.Vector3(tx, ty, tz); this.cl = new THREE.Vector3(lx, ly, lz); } const far = Math.hypot(this.cp.x - tx, this.cp.z - tz) > 12; this.cp.lerp(V.set(tx, ty, tz), far ? 1 : q); this.cl.lerp(V.set(lx, ly, lz), far ? 1 : fp ? 1 : Math.min(1, dt * 14));
    c.position.copy(this.cp); c.position.x += r(); c.position.y += r(); c.position.z += r(); c.lookAt(this.cl); const f = fp ? 72 : aim ? 52 : 62; if (Math.abs(c.fov - f) > .2) { c.fov += (f - c.fov) * Math.min(1, dt * 9); c.updateProjectionMatrix(); } c.updateMatrixWorld();
    for (const e of this.combat.fighters) if (e !== p) { const r = e.rig.root, d = Math.hypot(r.position.x - c.position.x, r.position.y + 1 - c.position.y, r.position.z - c.position.z); r.visible = d > 1.5; if (e.mount) e.mount.model.root.visible = d > 2.4; }
  }
  fpWeapon(p, on, dt) {
    const w = p.rig.weapon; if (this.fpW && (!on || this.fpOf !== w)) { this.cam.remove(this.fpW); this.fpW = null; if (this.fpOf) this.fpOf.visible = p.weapon !== 'none'; } if (!on || !w || p.weapon === 'none') return;
    if (!this.fpW) { if (!this.cam.parent) this.scene.add(this.cam); w.updateWorldMatrix(true, true); const tip = w.worldToLocal(p.rig.weaponTip.getWorldPosition(new THREE.Vector3())).normalize(); this.fpW = w.clone(); this.fpW.visible = true; this.fpW.traverse(o => o.frustumCulled = false); this.fpOf = w; this.fpTip = tip; this.cam.add(this.fpW); this.fpP = new THREE.Vector3(.36, -.6, -.6); this.fpD = new THREE.Vector3(0, 1, -.3); }
    w.visible = false; const s = p.state, k = p.dur ? clamp(p.st / p.dur, 0, 1) : 0; let P = FP.idle, r = 14;
    if (s === 'windup') { P = FP.windup[p.dir]; r = 10; } else if (s === 'strike') { P = k < .5 ? FP.mid : FP.windup[OPP[p.dir]]; r = 22; } else if (s === 'recover') { P = k < .45 ? null : FP.idle; r = 8; } else if (s === 'guard') { P = FP.guard[p.guardDir]; r = 24; } else if (s === 'thrustWindup' || s === 'aimBow') P = FP.aim; else if (s === 'thrust') { P = FP.thrust; r = 28; } else if (s === 'stagger') P = FP.stagger;
    if (P) { const a = 1 - Math.exp(-r * dt); this.fpP.lerp(A3.fromArray(P[0]), a); this.fpD.lerp(B3.fromArray(P[1]).normalize(), a).normalize(); } const bob = Math.sin(this.time * 8) * .012 * Math.min(1, p.speed / 3);
    this.fpW.position.copy(this.fpP); this.fpW.position.y += bob; if (s === 'thrustWindup') { C3.set(input.ax / view.H * 1.4, -input.ay / view.H * 1.4, -1).normalize(); Q.setFromUnitVectors(this.fpTip, C3); } else Q.setFromUnitVectors(this.fpTip, this.fpD); this.fpW.quaternion.copy(Q);
  }
  // ---------- หน้าจอ ----------
  hud(dt) {
    const p = this.p, on = !!p && !this.paused && !ui.talking() && !this.camFix; ui.show('hud', on); this.hurtA = Math.max(0, (this.hurtA || 0) - dt * .8); const low = p ? clamp((.45 - p.blood) * 1.6, 0, .6) : 0; const ho = Math.max(this.hurtA, low).toFixed(2); if (this._ho !== ho) { this._ho = ho; ui.$('hurt').style.opacity = on ? ho : 0; } if (!on) { if (p) ui.show('orders', false); return; }
    const $ = ui.$, set = (id, k) => { const e = $(id); const w = Math.round(clamp(k, 0, 1) * 50) * 2; if (e._w !== w) { e._w = w; e.style.width = w + '%'; } }; set('stam', p.stamina); set('bal', p.balance);
    const cl = (id, k) => { const e = $(id), v = k ? 'w' + k : ''; if (e._c !== v) { e._c = v; e.setAttribute('class', v); } }; cl('b-torso', p.blood < .35 ? 2 : p.blood < .75 ? 1 : 0); cl('b-head', p.bleed > 0 ? 1 : 0); for (const l of ['armL', 'armR', 'legL', 'legR']) cl('b-' + l, p.hurt[l] ? 2 : 0);
    const t = this.target; ui.show('bMount', !this.duel && !this.noDismount && (!!p.mount || !!this.nearMount())); ui.text('bMount', p.mount ? 'ลง' : 'ขึ้นขี่'); ui.show('bHeal', this.bandage > 0 && (p.bleed > 0 || p.blood < .8)); ui.text('bHeal', `พันแผล ${this.bandage}`); ui.show('bTarget', !!t && this.enemies() > 1 && !this.duel); ui.show('bTaunt', !!this.held); ui.show('bOrder', !!this.showArmy); ui.show('bAct', !!this.act); if (this.act) ui.text('bAct', this.act.label); ui.show('bGuard', !this.bow); $('bThrust').firstElementChild.textContent = this.bow ? 'ยิง' : 'แทง';
    if (this._gd !== input.guardDir) { this._gd = input.guardDir; $('bGuard').dataset.d = input.guardDir; }
    const b = $('banner'); b.classList.toggle('on', !!this.showArmy); if (this.showArmy) { ui.text('mA', `ทัพเรา ${this.combat.alive('ally').length}`); ui.text('mE', `ศัตรู ${this.enemies()}`); }
    // เส้นบอกทิศที่ศัตรูเงื้อ
    const th = $('threat'); let w = null; for (const e of this.combat.fighters) if (e.target === p && e.team !== p.team && (e.state === 'windup' || e.state === 'thrustWindup') && this.dist(e) < e.reach + 2.4 && (!w || e.dur - e.st < w.dur - w.st)) w = e;
    if (w && this.settings.hints) { const q = this.project(this.combat.at(w, 'neck')); if (q.z < 1) { th.style.display = 'block'; th.style.left = q.x + 'px'; th.style.top = q.y + 'px'; const now = w.dur - w.st < .3 ? ' now' : ''; th.className = (w.state === 'thrustWindup' ? 'thrust' : MIRROR[w.dir]) + now; } else th.style.display = 'none'; } else th.style.display = 'none';
    // เป้าเล็ง + ช่องเกราะที่เปิด
    const aim = p.state === 'thrustWindup' || p.state === 'aimBow', ret = $('ret'); ret.style.display = aim ? 'block' : 'none'; let hot = false; const gs = aim && !this.bow ? this.gapsAt(p, this.thrustReach(p) + .8) : [];
    if (aim) { const rx = view.W / 2 + input.ax, ry = view.H / 2 + input.ay; ret.style.left = rx + 'px'; ret.style.top = ry + 'px'; gs.sort((a, b) => Math.hypot(a.x - rx, a.y - ry) - Math.hypot(b.x - rx, b.y - ry)); hot = gs[0] && Math.hypot(gs[0].x - rx, gs[0].y - ry) < gs[0].r; ret.className = hot ? 'on' : ''; }
    this.dots.forEach((d, i) => { const g = this.settings.hints && !this.settings.hard && gs[i]; d.style.display = g ? 'block' : 'none'; if (g) { d.style.left = g.x + 'px'; d.style.top = g.y + 'px'; } });
    // หมุดบอกทาง
    const mk = $('mark'), g = this.side || this.goal; if (g) { const q = this.project(V.set(g.x, (g.y ?? this.world.heightAt(g.x, g.z)) + 2.6, g.z)); const bk = q.z > 1; let x = bk ? view.W - q.x : q.x, y = bk ? view.H * .5 : q.y; if (bk) x = x < view.W / 2 ? 50 : view.W - 50; x = clamp(x, 50, view.W - 50); y = clamp(y, 60, view.H - 120); mk.style.display = 'block'; mk.style.transform = `translate(${x}px,${y}px)`; mk.lastElementChild.textContent = `${g.label || ''} ${Math.round(this.dist(g))} ก้าว`; } else mk.style.display = 'none';
  }
}
