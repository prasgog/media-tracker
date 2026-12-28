// ระบบสู้: ทิศฟัน ปัด หลอก ช่องเกราะ แผล เสียหลัก ขวัญทัพ — ไม่มีเลขดาเมจ
import * as THREE from 'three';
import { audio } from './audio.js';

export const MIRROR = { up: 'up', down: 'down', left: 'right', right: 'left' };
const DIRS = ['up', 'left', 'right', 'down'];
const WEAPON = { // เวลา: เงื้อ ฟัน คืนตัว / ระยะ / น้ำหนัก
  sword: [.42, .24, .45, 2.1, 1], twin: [.36, .2, .38, 1.9, .9], spear: [.5, .22, .5, 2.9, 1],
  ngao: [.6, .28, .58, 3.0, 1.3], axe: [.75, .3, .75, 2.6, 1.7], club: [.65, .3, .65, 2.3, 1.4],
  bow: [.5, .2, .5, 1.6, .7], none: [.4, .2, .5, 1.3, .4],
};
export const GAP_NAME = { neck: 'คอ', neckBack: 'ท้ายทอย', armpitL: 'รักแร้', armpitR: 'รักแร้', elbowL: 'ข้อพับแขน', elbowR: 'ข้อพับแขน', groin: 'ขาหนีบ', kneeBackL: 'หลังเข่า', kneeBackR: 'หลังเข่า', eye: 'ช่องตา' };
const GAP_ZONE = { neck: 'head', neckBack: 'head', eye: 'head', armpitL: 'arms', armpitR: 'arms', elbowL: 'arms', elbowR: 'arms', groin: 'legs', kneeBackL: 'legs', kneeBackR: 'legs' };
const BACK = new Set(['neckBack', 'kneeBackL', 'kneeBackR']);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const V = new THREE.Vector3();

export class Fighter {
  constructor(o) {
    Object.assign(this, { x: 0, z: 0, h: 0, team: 'ally', name: '', skill: .4, weapon: 'sword', ai: 'soldier', lives: 1, courage: 1, isPlayer: false }, o);
    this.armor = { head: 1, torso: 1, arms: 0, legs: 0, ...(o.armor || {}) };
    this.armorHp = {}; for (const z in this.armor) this.armorHp[z] = this.armor[z] === 2 ? 3.2 : 2;
    this.scale = o.rig.scale || 1;
    this.alive = true; this.state = 'idle'; this.st = 0; this.dur = 0; this.dir = 'right'; this.guardDir = 'up'; this.guardT = 9;
    this.stamina = 1; this.balance = 1; this.blood = 1; this.bleed = 0; this.hurt = {};
    this.speed = 0; this.side = 0; this.vx = 0; this.vz = 0; this.y = 0; this.mount = null; this.target = null;
    this.think = rnd(.3); this.cool = rnd(.6, 2); this.seen = []; this.fear = 0; this.reactT = -1; this.orbit = Math.random() < .5 ? 1 : -1;
  }
  get w() { return WEAPON[this.weapon] || WEAPON.sword; }
  get reach() { return this.w[3] * (this.scale > 1.2 ? this.scale * .8 : 1) + (this.mount ? .7 : 0) + (this.duelReach || 0); }
  get busy() { return this.state !== 'idle' && this.state !== 'guard'; }
  get broken() { return ['dead', 'down', 'kneel', 'flee', 'cower'].includes(this.state); }
  set(s, dur = 0, dir) { this.state = s; this.st = 0; this.dur = dur; if (dir) this.dir = dir; this.hitDone = false; }
  slowArm() { return 1 + (this.hurt.armR ? .35 : 0) + (this.hurt.armL ? .12 : 0) + (this.stamina < .15 ? .45 : 0); }
  moveMul() { return (this.hurt.legL ? .72 : 1) * (this.hurt.legR ? .72 : 1); }
}

export class Combat {
  constructor(scene) {
    this.scene = scene; this.fighters = []; this.gibs = []; this.arrows = []; this.corpses = [];
    this.order = 'follow'; this.morale = { ally: 1, enemy: 1 }; this.kills = { ally: 0, enemy: 0 };
    this.tokens = 1; this.hard = false; this.world = null; this.hooks = {}; this.shake = 0; this.slow = 0;
    this.N = 220; this.pi = 0; this.p = Array.from({ length: this.N }, () => ({ t: 0, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, s: .04 }));
    this.pm = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial(), this.N);
    this.pm.frustumCulled = false; this.M = new THREE.Object3D(); this.C = new THREE.Color();
    for (let i = 0; i < this.N; i++) this.pm.setColorAt(i, this.C.set(0x8a1010));
    this.ND = 70; this.di = 0;
    this.decals = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4a0707, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), this.ND);
    this.decals.frustumCulled = false; this.blank(this.decals, this.ND); this.blank(this.pm, this.N);
    this.shadow = new THREE.InstancedMesh(new THREE.CircleGeometry(.5, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), 60);
    this.shadow.frustumCulled = false; this.blank(this.shadow, 60);
    scene.add(this.pm, this.decals, this.shadow);
    this.arrowGeo = new THREE.CylinderGeometry(.015, .015, .8, 4).rotateX(Math.PI / 2); this.arrowMat = new THREE.MeshBasicMaterial({ color: 0x3b2a16 });
  }
  blank(m, n) { this.M.position.set(0, -99, 0); this.M.scale.setScalar(.001); this.M.updateMatrix(); for (let i = 0; i < n; i++) m.setMatrixAt(i, this.M.matrix); m.instanceMatrix.needsUpdate = true; }
  clear() {
    for (const f of [...this.fighters, ...this.corpses]) this.free(f);
    for (const g of this.gibs) this.scene.remove(g.o); for (const a of this.arrows) this.scene.remove(a.o);
    this.fighters = []; this.corpses = []; this.gibs = []; this.arrows = []; this.order = 'follow'; this.morale = { ally: 1, enemy: 1 }; this.kills = { ally: 0, enemy: 0 };
    this.blank(this.decals, this.ND); this.hooks = {}; this.slow = 0; this.noBlood = false;
  }
  free(f) { this.scene.remove(f.rig.root); f.rig.dispose?.(); if (f.mount && !f.mount.keep) this.scene.remove(f.mount.model.root); f.gone = true; }
  add(f) { f.y = this.world.heightAt(f.x, f.z); this.fighters.push(f); this.scene.add(f.rig.root); return f; }
  remove(f) { this.fighters = this.fighters.filter(x => x !== f); this.free(f); }
  alive(team) { return this.fighters.filter(f => f.alive && f.team === team && !['flee', 'kneel'].includes(f.state)); }
  near(f) { return this.player ? Math.hypot(f.x - this.player.x, f.z - this.player.z) : 99; }
  sfx(name, f, vol = 1) { const v = vol * clamp(1.1 - this.near(f) / 30, 0, 1); if (v > .04) audio.sfx(name, { vol: v }); }

  // ---------- เอฟเฟกต์ ----------
  burst(pos, n, col, sp = 2.5, s = .035) {
    for (let i = 0; i < n; i++) {
      const k = this.pi = (this.pi + 1) % this.N, p = this.p[k];
      p.t = rnd(.35, .8); p.x = pos.x; p.y = pos.y; p.z = pos.z; p.vx = rnd(-sp, sp); p.vy = rnd(.3, sp); p.vz = rnd(-sp, sp); p.s = s * rnd(.6, 1.5);
      this.pm.setColorAt(k, this.C.set(col));
    } this.pm.instanceColor.needsUpdate = true;
  }
  decal(x, z, s) { const i = this.di = (this.di + 1) % this.ND; this.M.position.set(x, this.groundY(x, z) + .03, z); this.M.rotation.set(0, rnd(6), 0); this.M.scale.set(s, 1, s * rnd(.6, 1)); this.M.updateMatrix(); this.M.rotation.set(0, 0, 0); this.decals.setMatrixAt(i, this.M.matrix); this.decals.instanceMatrix.needsUpdate = true; }
  groundY(x, z) { return this.floor ? this.floor(x, z) : this.world.heightAt(x, z); }
  at(f, gap) { const a = f.rig.gaps[gap] || f.rig.gaps.neck; return a.getWorldPosition(new THREE.Vector3()); }
  bloodAt(f, gap, n = 14) { if (this.noBlood) { this.sparks(f, gap); return; } const p = this.at(f, gap); this.burst(p, n, 0x9c0f0f, 2.6); this.decal(f.x + rnd(-.5, .5), f.z + rnd(-.5, .5), rnd(.25, .55)); this.sfx('flesh', f); }
  sparks(f, gap) { this.burst(this.at(f, gap), 9, 0xffd27a, 3.5, .02); }
  throwPart(o, f, kind) {
    if (!o) return; this.scene.add(o);
    this.gibs.push({ o, kind, vx: rnd(-1.6, 1.6), vy: rnd(2.4, 4.2), vz: rnd(-1.6, 1.6), rx: rnd(-8, 8), rz: rnd(-8, 8), rest: false, name: f.name, team: f.team, x: o.position.x, z: o.position.z });
    if (this.gibs.length > 26) { const i = this.gibs.findIndex(g => !g.held); if (i >= 0) this.scene.remove(this.gibs.splice(i, 1)[0].o); }
  }
  sever(f, part) {
    if (f.rig.severed?.has(part)) return false;
    const o = f.rig.sever(part); if (!o) return false;
    this.throwPart(o, f, part); this.sfx('sever', f);
    const g = part === 'head' ? 'neck' : part.startsWith('arm') || part.startsWith('fore') ? (part.endsWith('L') ? 'elbowL' : 'elbowR') : (part.endsWith('L') ? 'kneeBackL' : 'kneeBackR');
    this.bloodAt(f, g, 30); return true;
  }

  // ---------- กติกาช่องเกราะ ----------
  behind(a, d) { return Math.abs(angDiff(Math.atan2(a.x - d.x, a.z - d.z), d.h)) > 1.9; }
  gapOpen(d, gap, a) {
    if (d.shut || d.shutT > 0) return false;
    const bk = this.behind(a, d); if (BACK.has(gap)) return bk || d.state === 'down';
    if (bk) return false; const s = d.state, dr = d.dir;
    if (s === 'down' || s === 'stagger') return true;
    if (d.armor[GAP_ZONE[gap]] === 0) return s !== 'guard' || gap === 'elbowL';
    switch (gap) {
      case 'neck': return s === 'recover' || (s === 'guard' && d.guardDir === 'down') || (s === 'windup' && dr === 'down');
      case 'armpitR': return (s === 'windup' || s === 'strike') && (dr === 'up' || dr === 'right');
      case 'armpitL': return (s === 'windup' && dr === 'left') || (s === 'guard' && d.guardDir === 'up');
      case 'elbowL': return s === 'strike' || s === 'recover';
      case 'elbowR': return s === 'recover' || (s === 'guard' && d.guardDir === 'left');
      case 'groin': return (s === 'guard' && d.guardDir === 'up') || (s === 'windup' && dr === 'up');
    } return false;
  }
  facing(d, a) { return Math.abs(angDiff(Math.atan2(a.x - d.x, a.z - d.z), d.h)) < 1.25; }

  slash(a, d, dir) {
    if (!d.alive || d.immune) return;
    const heavy = a.w[4] * (a.stamina < .15 ? .55 : 1), side = MIRROR[dir], bk = this.behind(a, d);
    if (d.rig.stage) return;
    if (d.state === 'guard' && this.facing(d, a) && d.guardDir === side) {
      const perfect = d.guardT < (d.isPlayer ? (this.hard ? .2 : .28) : .12);
      this.sparks(d, 'elbowR'); d.stamina -= .1 * heavy;
      if (perfect) { this.sfx('parry', d, 1.2); this.stagger(a, 1.35); if (d.isPlayer) { this.slow = .35; this.hooks.note?.('ปัดพอดี! เขาเปิดช่องแล้ว'); } }
      else { this.sfx('clang', d); if (a.isPlayer && !d.isPlayer) { d.cool = 0; d.stamina = Math.min(1, d.stamina + .15); d.holdG = .05; } a.balance -= .16; a.set('recover', a.w[2] * 1.35, dir); if (a.balance <= 0) this.stagger(a, 1); }
      if (d.stamina <= 0) { d.stamina = .1; this.stagger(d, 1.1); if (d.isPlayer) this.hooks.note?.('หมดแรงตั้งรับ!'); }
      if (d.isPlayer || a.isPlayer) this.shake = Math.max(this.shake, .15);
      return;
    }
    // ฟันม้า
    if (d.mount && dir === 'down' && d.mount.kind === 'horse') { d.mount.hp -= heavy; if (d.mount.hp <= 0) { this.unhorse(d); this.sfx('horse', d); } return; }
    let zone, limb, gap;
    const s = side === 'left' ? 'L' : 'R';
    if (d.state === 'down') { zone = 'head'; gap = 'neck'; }
    else if (dir === 'up') { zone = 'head'; gap = 'neck'; }
    else if (dir === 'down') { zone = 'legs'; limb = 'leg' + (Math.random() < .5 ? 'L' : 'R'); gap = 'groin'; }
    else if (d.state === 'stagger' || bk) { zone = 'head'; gap = bk ? 'neckBack' : 'neck'; }
    else if (Math.random() < .68) { zone = 'arms'; limb = 'arm' + s; gap = 'elbow' + s; }
    else { zone = 'torso'; gap = 'armpit' + s; }
    this.cut(a, d, zone, limb, gap, heavy, dir);
  }
  cut(a, d, zone, limb, gap, power, dir) {
    let L = d.armor[zone]; const open = d.state === 'stagger' || d.state === 'down';
    if (open && L === 1) L = 0;
    if (d.isPlayer) return this.hurtPlayer(a, zone, limb, L, power);
    if (a.isPlayer || d.near) this.shake = Math.max(this.shake, .12);
    if (L === 2) {
      this.sfx('deflect', d); this.sparks(d, gap); d.balance -= .24 * power; a.balance -= .06; d.armorHp[zone] -= power * (open ? 1.5 : 1);
      if (d.armorHp[zone] <= 0) { d.armor[zone] = 0; this.throwPart(d.rig.dropArmor(zone), d, 'armor'); if (a.isPlayer) this.hooks.note?.('เชือกเกราะขาด! ' + ({ head: 'หัว', torso: 'อก', arms: 'แขน', legs: 'ขา' })[zone] + 'โล่งแล้ว'); }
      else if (a.isPlayer && !this.toldArmor) { this.toldArmor = 1; this.hooks.note?.('เกราะหนา ฟันไม่เข้า — หาช่องแล้วแทง'); }
      if (d.balance <= 0) this.stagger(d, 1.2); return;
    }
    if (L === 1) {
      this.bloodAt(d, gap, 5); d.balance -= .36 * power; d.armorHp[zone] -= power; if (limb) d.hurt[limb] = 1; d.bleed += .012;
      if (d.armorHp[zone] <= 0) { d.armor[zone] = 0; this.throwPart(d.rig.dropArmor(zone), d, 'armor'); }
      if (d.balance <= 0) this.stagger(d, 1.2); else if (d.state === 'windup') d.set('recover', .35); return;
    }
    // เข้าเนื้อ
    if (zone === 'head') { this.kill(d, a, dir === 'up' && d.state !== 'down' ? Math.random() < .35 : true); return; }
    if (zone === 'torso') { this.bloodAt(d, gap, 20); d.torsoHit = (d.torsoHit || 0) + power; if (d.torsoHit > 1.6) this.kill(d, a, false); else { d.bleed += .05; this.stagger(d, .9); } return; }
    if ((d.hurt[limb] || power >= 1.25 || open) && a.stamina > .05) return this.cripple(d, a, limb, true);
    d.hurt[limb] = 1; d.bleed += .02; this.bloodAt(d, gap, 16); this.stagger(d, .7);
  }
  cripple(d, a, limb, off) {
    if (d.lives > 1 || d.duelist || d.ai === 'boss') return this.kill(d, a, d.lives <= 1);
    const S = limb.endsWith('L') ? 'L' : 'R', arm = limb.startsWith('arm');
    if (off) this.sever(d, (arm ? (Math.random() < .6 ? 'fore' : 'arm') : (Math.random() < .6 ? 'shin' : 'thigh')) + S);
    d.hurt[limb] = 2; d.bleed += .07; this.sfx('scream', d);
    if (!arm) { this.unhorse(d); d.set('down', 99); }
    else if (S === 'R') { d.weapon = 'none'; if (d.rig.weapon) d.rig.weapon.visible = false; d.armed = false; if (Math.random() < .5 && d.ai !== 'boss') d.set('kneel'); else d.set('flee'); }
    else this.stagger(d, 1.1);
    this.fearNear(d, .12);
  }
  thrust(a, d, gap, zone = 'torso') {
    if (!d.alive || d.immune) return 'miss';
    if (gap && this.gapOpen(d, gap, a)) {
      if (d.isPlayer) { this.hurtPlayer(a, GAP_ZONE[gap], null, -1, 1); return 'hit'; }
      this.bloodAt(d, gap, 26); if (a.isPlayer) { this.slow = .3; this.hooks.note?.('เข้า' + GAP_NAME[gap] + '!'); }
      if (gap === 'neck' || gap === 'neckBack' || gap === 'eye') this.kill(d, a, gap !== 'eye' && Math.random() < .45);
      else if (gap.startsWith('armpit')) this.kill(d, a, false);
      else if (gap.startsWith('elbow')) this.cripple(d, a, 'arm' + gap.slice(-1), true);
      else if (gap === 'groin') { if (d.lives > 1) this.kill(d, a, false); else { d.bleed += .16; d.set('down', 99); this.unhorse(d); this.sfx('scream', d); } }
      else this.cripple(d, a, 'leg' + gap.slice(-1), Math.random() < .35);
      return 'hit';
    }
    if (d.state === 'guard' && this.facing(d, a)) { this.sfx('clang', d); this.sparks(d, 'elbowR'); a.balance -= .2; if (a.balance <= 0) this.stagger(a, 1); return 'block'; }
    const L = d.armor[zone];
    if (d.isPlayer) { this.hurtPlayer(a, zone, null, L, .8); return 'body'; }
    if (L >= 1) { this.sfx('deflect', d); this.sparks(d, 'neck'); a.balance -= .14; d.balance -= .12; if (a.isPlayer) this.hooks.note?.('ติดเกราะ!'); return 'armor'; }
    this.bloodAt(d, 'armpitL', 18); d.bleed += .06; d.torsoHit = (d.torsoHit || 0) + 1; if (d.torsoHit >= 2) this.kill(d, a, false); else this.stagger(d, .9); return 'hit';
  }
  hurtPlayer(a, zone, limb, L, power) {
    const p = this.player; this.shake = .4;
    if (L === 2) { this.sfx('deflect', p); this.sparks(p, 'neck'); p.balance -= .3 * power; p.armorHp[zone] -= power * .6; if (p.armorHp[zone] <= 0) { p.armor[zone] = 1; p.armorHp[zone] = 2; } this.hooks.hurt?.(.25); }
    else {
      const k = L < 0 ? .38 : L === 1 ? .13 : zone === 'head' ? .5 : .24;
      p.blood -= k * power * (this.hard ? 1.05 : .5); p.bleed += (L < 0 ? .016 : L === 1 ? .003 : .01) * (this.hard ? 1 : .6); p.balance -= .3 * power;
      if (limb) p.hurt[limb] = 1; else if (L < 0 && zone === 'arms') p.hurt.armR = 1; else if (L < 0 && zone === 'legs') p.hurt.legL = 1;
      if (L === 1) { p.armorHp[zone] -= power * .7; if (p.armorHp[zone] <= 0) p.armor[zone] = 0; }
      this.bloodAt(p, 'neck', 12); this.hooks.hurt?.(k * 2.4); if (p.state === 'windup' || p.state === 'thrustWindup') p.set('recover', .4);
    }
    if (p.blood <= 0) { p.killer = a; this.kill(p, a, zone === 'head' && Math.random() < .6); }
    else if (p.balance <= 0) { this.stagger(p, .95); this.hooks.note?.('เสียหลัก! ถอยก่อน'); }
  }
  stagger(f, t) { if (!f.alive || f.state === 'down') return; f.balance = .55; f.set('stagger', t); }
  unhorse(f) { if (!f.mount) return; const m = f.mount; m.speed = 0; m.dead = m.hp <= 0; m.rider = null; f.mount = null; f.x += Math.cos(m.h) * 1.3; f.z -= Math.sin(m.h) * 1.3; if (!m.dead) m.runaway = !f.isPlayer; this.hooks.unhorse?.(f, m); if (f.alive && f.state !== 'dead') f.set('stagger', 1.4); }
  kill(d, a, head) {
    if (d.lives > 1) { d.lives--; d.bleed = 0; d.torsoHit = 0; d.hurt = {}; this.bloodAt(d, 'neck', 24); this.sfx('roar', d); d.set('recover', .9); d.cool = .8; d.shutT = 2.6; this.hooks.life?.(d, a); return; }
    if (!d.alive) return; d.alive = false; d.killer = a;
    if (head) this.sever(d, 'head'); this.bloodAt(d, 'neck', 14);
    if (d.mount) this.unhorse(d); d.set('dead'); d.speed = 0; this.sfx(Math.random() < .5 ? 'scream' : 'thud', d);
    this.kills[d.team]++; this.morale[d.team] = clamp(this.morale[d.team] - (d.ai === 'boss' ? .45 : d.ai === 'elite' ? .16 : .045), 0, 1.3);
    const o = d.team === 'ally' ? 'enemy' : 'ally'; this.morale[o] = clamp(this.morale[o] + .02, 0, 1.3); this.fearNear(d, head ? .16 : .07);
    this.hooks.kill?.(d, a, head);
    if (!d.isPlayer) { this.fighters = this.fighters.filter(f => f !== d); this.corpses.push(d); if (this.corpses.length > 14) { const c = this.corpses.shift(); this.free(c); } }
  }
  fearNear(d, k) { for (const f of this.fighters) if (f !== d && f.team === d.team && !f.isPlayer && Math.hypot(f.x - d.x, f.z - d.z) < 9) f.fear += k; }
  // ชูหัวหยาม: พวกอ่อนหนี พวกเก่งโกรธจนเปิดช่อง
  taunt(p) { let n = 0, r = 0; for (const f of this.fighters) if (f.team !== p.team && Math.hypot(f.x - p.x, f.z - p.z) < 16) { if (f.skill > .6) { f.rage = 9; r++; } else { f.fear += .45; n++; } } this.morale.enemy = clamp(this.morale.enemy - .13, 0, 1.3); this.morale.ally = clamp(this.morale.ally + .1, 0, 1.3); return [n, r]; }

  // ---------- ทหารคิดเอง ----------
  chooseTarget(f) {
    if (f.duelist && this.player?.alive && this.near(f) < (f.sight || 45)) return this.player;
    let best = null, bd = 1e9;
    for (const e of this.fighters) {
      if (e.duelist && !f.isPlayer) continue;
      if (e.team === f.team || !e.alive || e.state === 'flee' || e.state === 'kneel' || e.hidden) continue;
      const d = Math.hypot(e.x - f.x, e.z - f.z) + (e.crowd || 0) * 1.7 + (e === f.target ? -1.5 : 0) + (e.state === 'down' ? 3 : 0);
      if (d < bd) { bd = d; best = e; }
    } return bd < (f.sight || 45) ? best : null;
  }
  ai(f, dt) {
    f.vx = f.vz = 0; if (f.ai === 'none') return; if (f.busy && f.state !== 'flee') return;
    if (f.state === 'flee') {
      let ax = 0, az = 0; for (const e of this.fighters) if (e.team !== f.team) { const d = Math.hypot(f.x - e.x, f.z - e.z) + .5; if (d < 25) { ax += (f.x - e.x) / (d * d); az += (f.z - e.z) / (d * d); } }
      const n = Math.hypot(ax, az); if (n < 1e-4) { ax = Math.sin(f.h); az = Math.cos(f.h); } else { ax /= n; az /= n; }
      f.vx = ax * 4.6; f.vz = az * 4.6; f.wantH = Math.atan2(ax, az);
      if (f.st > 6 && this.near(f) > 26) { this.hooks.fled?.(f); this.remove(f); } return;
    }
    if (f.fear * (1.35 - this.morale[f.team]) * (1.25 - f.skill) > .34 && f.ai !== 'boss' && !f.loyal && !f.mount) { f.set('flee'); this.sfx('scream', f, .5); this.morale[f.team] -= .02; return; }
    f.think -= dt; if (f.think <= 0) { f.think = rnd(.25, .5); f.target = this.chooseTarget(f); if (f.target) f.target.crowdN = (f.target.crowdN || 0) + 1; }
    const t = f.target && f.target.alive ? f.target : null, pl = this.player, run = f.mount ? 7 : 4.1;
    const go = (x, z, sp, stop = .6) => { const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz); if (d < stop) return false; const s = Math.min(sp, d * 2.2) * f.moveMul(); f.vx = dx / d * s; f.vz = dz / d * s; f.wantH = Math.atan2(dx, dz); return true; };
    const td = t ? Math.hypot(t.x - f.x, t.z - f.z) : 99;
    if (f.team === 'ally' && pl && !f.free) { // คำสั่งแม่ทัพ
      const o = this.order, sl = f.slot || 0, engage = o === 'charge' || o === 'flank' ? 40 : 5.2;
      if (o === 'flank' && t && td > 7) { const a = Math.atan2(pl.x - t.x, pl.z - t.z) + (sl % 2 ? 1.9 : -1.9); if (Math.abs(angDiff(Math.atan2(f.x - t.x, f.z - t.z), a)) > .5) { go(t.x + Math.sin(a) * 9, t.z + Math.cos(a) * 9, run + .5); return; } }
      if (td > engage) {
        if (o === 'hold') { if (f.holdX === undefined) { f.holdX = f.x; f.holdZ = f.z; } if (!go(f.holdX, f.holdZ, 2.4)) { if (t && td < 20) { f.state = 'guard'; f.guardT = 9; f.wantH = Math.atan2(t.x - f.x, t.z - f.z); } else if (f.state === 'guard') f.set('idle'); } return; }
        const row = 1 + (sl / 5 | 0), col = sl % 5 - 2, s = Math.sin(pl.h), c = Math.cos(pl.h);
        const d = Math.hypot(pl.x - f.x, pl.z - f.z); go(pl.x - s * (1.4 + row * 1.7) + c * col * 1.5, pl.z - c * (1.4 + row * 1.7) - s * col * 1.5, d > 9 ? 6.4 : Math.max(1.6, Math.min(6, (pl.mount?.speed || pl.speed) + 1)), 1.1); return;
      }
    }
    if (f.team === 'ally' && this.order !== 'hold') f.holdX = undefined;
    if (!t) { if (f.goal && go(f.goal.x, f.goal.z, f.goal.run ? run : 1.6, 1.5)) return; if (f.state === 'guard') f.set('idle'); return; }
    if (f.asleep && !f.alert) return;
    const rc = f.reach * .86, toH = Math.atan2(t.x - f.x, t.z - f.z); f.wantH = toH;
    // ธนู
    if (f.weapon === 'bow') { if (td > 30) return void go(t.x, t.z, run); if (td < 5) { f.weapon = 'sword'; return; } if (f.cool <= 0) { f.set('aimBow', rnd(1.2, 1.7)); f.aimAt = t; f.ax = t.x; f.az = t.z; f.cool = rnd(1.5, 3.5); } return; }
    // ตั้งรับเมื่อเห็นเขาเงื้อ
    if (t.target === f || t.isPlayer) {
      if (t.state === 'windup' && td < t.reach + .8 && this.facing(f, t)) {
        if (f.seenId !== t.swing) { f.seenId = t.swing; f.seen.push(t.dir); if (f.seen.length > 4) f.seen.shift(); const rep = f.seen.filter(x => x === t.dir).length; const gap = (this.clock || 0) - (f.lastSee ?? -9); f.lastSee = this.clock || 0; const quick = t.feinted > 0 ? .34 : gap < 1.5 ? -.3 : 0; f.willGuard = Math.random() < clamp(.36 + f.skill * .42 + (rep >= 3 ? .45 : rep === 2 ? .12 : 0) - quick - (f.rage > 0 ? .4 : 0) - (f.stamina < .25 ? .25 : 0), .05, .97); f.reactT = rnd(.34, .16) - f.skill * .06; }
        f.reactT -= dt; if (f.willGuard && f.reactT <= 0) { const want = MIRROR[t.dir]; if (f.state !== 'guard' || f.guardDir !== want) { f.set('guard'); f.guardDir = want; f.guardT = 0; } f.holdG = rnd(.45, .8); }
      }
    }
    if (f.state === 'guard') { f.holdG = (f.holdG || .3) - dt; if (f.holdG <= 0) f.set('idle'); else if (td < rc) return; }
    f.cool -= 0;
    const mine = t.isPlayer ? this.takeToken(f, t.mount ? 1 : 0) : true;
    if (f.mount) { if (td > rc) go(t.x, t.z, run); else { go(f.x + Math.sin(f.h) * 6, f.z + Math.cos(f.h) * 6, run); if (f.cool <= 0) this.startSlash(f, pick(['left', 'right', 'up'])); } return; }
    if (!mine) { const R = 3.6 + (f.slot || 0) % 3 * .7; if (td > R + 1.2) go(t.x, t.z, run); else { const s = f.orbit * 1.1; f.vx = Math.cos(toH) * s - Math.sin(toH) * (td < R ? 1 : -.2); f.vz = -Math.sin(toH) * s - Math.cos(toH) * (td < R ? 1 : -.2); if (f.state === 'idle' && Math.random() < dt * .7) { f.set('guard'); f.guardDir = pick(DIRS); f.holdG = rnd(.6, 1.5); f.guardT = 1; } } return; }
    if (td > rc) { const slow = td < rc + 2.2; go(t.x, t.z, slow ? 2.3 : run, rc * .6); f.wantH = toH; return; }
    if (td < rc * .5) { f.vx = -Math.sin(toH) * 1.6; f.vz = -Math.cos(toH) * 1.6; } else { f.vx = Math.cos(toH) * f.orbit * .7; f.vz = -Math.sin(toH) * f.orbit * .7; if (Math.random() < dt * .4) f.orbit *= -1; }
    if (f.cool <= 0 && f.stamina > .22) {
      const open = Object.keys(GAP_NAME).filter(g => this.gapOpen(t, g, f));
      if (t.state === 'down' || (open.length && Math.random() < .3 + f.skill * .5)) { f.set('thrustWindup', f.w[0] * (t.isPlayer ? 1.15 : 1)); f.gapAim = pick(open) || 'neck'; }
      else { let d = pick(DIRS); if (t.state === 'guard' && d === MIRROR[t.guardDir] && Math.random() < f.skill + .2) d = pick(DIRS.filter(x => x !== MIRROR[t.guardDir])); this.startSlash(f, d); f.willFeint = f.skill > .55 && Math.random() < .28 * f.skill * (this.hard ? 1.5 : 1); }
      f.cool = rnd(.9, 2.3) - f.skill * .5 - (f.rage > 0 ? .5 : 0);
    }
  }
  takeToken(f, ex = 0) { const h = this.fighters.filter(e => e.hasTok && e.alive && !e.broken && e.target?.isPlayer && e.tokT > 0); if (h.includes(f)) return true; if (h.length < this.tokens + ex || f.ai === 'boss') { f.hasTok = true; f.tokT = rnd(4, 8); return true; } return false; }
  startSlash(f, dir) { if (f.isPlayer && f.stamina < .08) { f.balance -= .12; f.set('recover', .7, dir); this.hooks.note?.('หมดแรง! ถอยพักหายใจก่อน'); if (f.balance <= 0) this.stagger(f, 1); return; } const k = f.slowArm() * (f.isPlayer ? 1 : f.target?.isPlayer ? (this.hard ? 1.25 : 1.7) - f.skill * .2 : 1.2); f.set('windup', f.w[0] * k, dir); f.swing = (f.swing || 0) + 1; f.stamina -= f.isPlayer ? .19 : .13; if (f.isPlayer || this.near(f) < 5) this.sfx('swing', f, .35); }

  victim(a) { // หาเป้าของดาบ
    let b = null, bs = 1e9; const lim = a.mount ? 3.1 : 1.05;
    for (const e of this.fighters) { if (e.team === a.team || !e.alive || e.hidden || (e.duelist && !a.isPlayer)) continue; const d = Math.hypot(e.x - a.x, e.z - a.z) - (e.scale > 1.2 ? .4 * e.scale : 0) - (e.mount ? .5 : 0); if (d > a.reach) continue; const an = Math.abs(angDiff(Math.atan2(e.x - a.x, e.z - a.z), a.h)); if (an > lim) continue; const s = d + an * 1.4 - (e === a.target ? 2 : 0) + (e.state === 'kneel' ? 3 : 0); if (s < bs) { bs = s; b = e; } }
    return b;
  }
  states(f, dt) {
    f.st += dt; f.guardT += dt; f.cool -= dt; f.tokT = (f.tokT || 0) - dt; if (f.tokT < -2) f.hasTok = false; if (f.rage > 0) f.rage -= dt; if (f.shutT > 0) f.shutT -= dt; if (f.feinted > 0) f.feinted -= dt; f.fear = Math.max(0, f.fear - dt * .02);
    if (f.bleed && !f.isPlayer) { f.blood -= f.bleed * dt * .8; if (f.blood <= 0) return this.kill(f, null, false); }
    f.stamina = Math.min(1, f.stamina + dt * (f.state === 'guard' ? .05 : f.state === 'idle' ? .15 : .04) * (f.isPlayer ? 1 : 1.1)); f.balance = Math.min(1, f.balance + dt * .11);
    const T = f.st >= f.dur;
    switch (f.state) {
      case 'windup': if (f.willFeint && f.st > f.dur * .6) { f.willFeint = false; const d = f.dir; this.startSlash(f, pick(DIRS.filter(x => x !== d))); f.st = f.dur * .25; break; } if (T) { f.set('strike', f.w[1], f.dir); this.sfx('swing', f, .8); } break;
      case 'strike': if (!f.hitDone && f.st > f.dur * .45) { f.hitDone = true; const d = this.victim(f); if (d) { this.slash(f, d, f.dir); if (f.state !== 'strike') break; } else if (f.isPlayer) f.balance -= .08; } if (T) f.set('recover', f.w[2] * f.slowArm(), f.dir); break;
      case 'thrustWindup': if (!f.isPlayer && T) f.set('thrust', .2); break;
      case 'thrust': if (!f.hitDone && f.st > f.dur * .5) { f.hitDone = true; if (f.isPlayer) this.hooks.playerThrust?.(); else { const d = f.target; if (d?.alive && Math.hypot(d.x - f.x, d.z - f.z) < f.reach + .4) this.thrust(f, d, Math.random() < .4 + f.skill * .5 ? f.gapAim : null); } } if (T && f.state === 'thrust') f.set('recover', f.w[2] * .9 * f.slowArm(), 'down'); break;
      case 'recover': case 'stagger': case 'taunt': if (T) f.set('idle'); break;
      case 'aimBow': if (f.aimAt && f.st < f.dur - .45) { f.ax = f.aimAt.x; f.az = f.aimAt.z; } if (!f.isPlayer) f.wantH = Math.atan2(f.ax - f.x, f.az - f.z); if (T) { this.shoot(f, f.ax + rnd(-.5, .5), f.az + rnd(-.5, .5), f.aimAt); f.set('recover', .5); } break;
      case 'down': if (f.bleed < .03) f.bleed = .03; break;
    }
  }
  shoot(f, x, z, t) {
    const o = new THREE.Mesh(this.arrowGeo, this.arrowMat), y = f.y + 1.4, ty = (t ? t.y : this.groundY(x, z)) + (t?.mount ? 2 : 1.1), d = Math.hypot(x - f.x, z - f.z) || 1, T = d / 24;
    o.position.set(f.x, y, f.z); this.scene.add(o); this.arrows.push({ o, vx: (x - f.x) / T, vz: (z - f.z) / T, vy: (ty - y) / T + 4.9 * T, team: f.team, t: 0, f }); this.sfx('arrow', f);
  }
  stepArrows(dt) {
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i], p = a.o.position; a.t += dt; if (a.stuck) { if (a.t > 6) { this.scene.remove(a.o); this.arrows.splice(i, 1); } continue; }
      p.x += a.vx * dt; p.y += a.vy * dt; p.z += a.vz * dt; a.vy -= 9.8 * dt; a.o.lookAt(p.x + a.vx, p.y + a.vy, p.z + a.vz);
      for (const f of this.fighters) if (f.team !== a.team && f.alive && !f.immune && !f.duelist && Math.hypot(f.x - p.x, f.z - p.z) < .5 && p.y > f.y && p.y < f.y + 2 + (f.mount ? 1.2 : 0)) {
        if (f.state === 'guard' && this.facing(f, a.f)) { this.sfx('clang', f, .6); f.stamina -= .06; } else if (f.isPlayer) { const L = f.armor.torso; if (L === 2 && Math.random() < (f.mount ? .35 : .55)) { this.sfx('deflect', f); this.hooks.hurt?.(.2); } else this.hurtPlayer(a.f, 'arms', null, 1, 1); } else if (Math.random() < .4) this.thrust(a.f, f, 'armpitL', 'arms'); else this.thrust(a.f, f, null, pick(['arms', 'legs', 'torso']));
        this.scene.remove(a.o); this.arrows.splice(i, 1); a.hit = 1; break;
      }
      if (!a.hit && p.y < this.groundY(p.x, p.z)) { a.stuck = 1; a.t = 0; }
    }
  }
  // ช้าง/ม้าชนคน
  trample(f) {
    const m = f.mount; if (!m) return; const el = m.kind === 'elephant', min = el ? 1.6 : 4.8; if (Math.abs(m.speed) < min) return; const fx = m.x + Math.sin(m.h) * (el ? 2 : 1.2), fz = m.z + Math.cos(m.h) * (el ? 2 : 1.2);
    for (const e of [...this.fighters]) if (e.team !== f.team && e.alive && !e.mount && e.scale < 1.3 && e.state !== 'down' && Math.hypot(e.x - fx, e.z - fz) < (el ? 1.7 : 1)) {
      this.sfx('thud', e); this.shake = Math.max(this.shake, f.isPlayer ? .2 : 0);
      if (!el && e.weapon === 'spear' && this.facing(e, f) && Math.random() < .35) { m.hp -= 1; m.speed *= .2; if (m.hp <= 0) { this.sfx('horse', f); this.unhorse(f); return; } }
      e.x += Math.sin(m.h) * .9; e.z += Math.cos(m.h) * .9; if (el && Math.random() < .38 && e.ai !== 'boss' && !e.duelist) this.kill(e, f, false); else if (e.ai === 'boss') this.stagger(e, .8); else { e.set('stagger', 1.6); e.balance = .3; e.fear += .25; } if (!el) m.speed *= .75;
    }
  }
  move(f, dt) {
    if (f.mount) { const m = f.mount; if (!f.isPlayer && !m.scripted) { const sp = Math.hypot(f.vx, f.vz); if (sp > .2) { m.h += clamp(angDiff(Math.atan2(f.vx, f.vz), m.h), -1.9 * dt, 1.9 * dt); } m.speed += (sp - m.speed) * dt * 1.5; f.h = f.target ? f.wantH ?? m.h : m.h; } if (!m.scripted) { m.x += Math.sin(m.h) * m.speed * dt; m.z += Math.cos(m.h) * m.speed * dt; this.collide(m, m.squeeze > 0 ? .15 : m.kind === 'elephant' ? 1.2 : .7); } f.x = m.x; f.z = m.z; f.y = this.groundY(m.x, m.z); this.trample(f); return; }
    const k = f.state === 'guard' ? .55 : f.busy && f.state !== 'flee' ? (f.isPlayer && ['windup', 'strike', 'thrustWindup'].includes(f.state) ? .45 : 0) : 1, wet = this.world.inWater?.(f.x, f.z) && !this.floor ? .55 : 1;
    const vx = f.vx * k * wet, vz = f.vz * k * wet; f.x += vx * dt; f.z += vz * dt;
    if ((f.state === 'strike' || f.state === 'thrust') && f.target) { const d = Math.hypot(f.target.x - f.x, f.target.z - f.z); if (d > 1.5) { f.x += Math.sin(f.h) * 2.2 * dt; f.z += Math.cos(f.h) * 2.2 * dt; } }
    f.speed = Math.hypot(vx, vz); f.side = f.speed > .1 ? clamp((vx * -Math.cos(f.h) + vz * Math.sin(f.h)) / f.speed, -1, 1) : 0; f.fwd = f.speed > .1 ? (vx * Math.sin(f.h) + vz * Math.cos(f.h)) / f.speed : 1;
    if (f.wantH !== undefined && !f.isPlayer && f.state !== 'stagger' && f.state !== 'down') { const r = f.state === 'strike' ? 1 : f.state === 'windup' ? 3.5 : 8; f.h += clamp(angDiff(f.wantH, f.h), -r * dt, r * dt); }
    const ox = f.x, oz = f.z; this.collide(f, .35 * Math.min(f.scale, 1.5)); if (!f.isPlayer && f.speed > .8) this.unstick(f, ox, oz, vx, vz, dt); f.y = this.groundY(f.x, f.z);
  }
  // ติดกำแพง: เลาะออกด้านข้าง
  unstick(f, ox, oz, vx, vz, dt) { if (Math.hypot(f.x - ox, f.z - oz) > .3 * f.speed * dt) { f.stuck = (f.stuck || 0) + dt; f.detour = f.stuck > .4 ? 1.2 : f.detour; if (f.stuck > 3) { f.orbit *= -1; f.stuck = .4; } } else f.stuck = Math.max(0, (f.stuck || 0) - dt); if (f.detour > 0) { f.detour -= dt; const k = f.orbit * dt * 1.2; f.x += vz * k; f.z -= vx * k; this.collide(f, .35); } }
  collide(f, r) {
    if (this.bound) this.bound(f); else { const S = this.world.size - 2; f.x = clamp(f.x, -S, S); f.z = clamp(f.z, -S, S); }
    if (!this.floor) for (const o of this.world.obstacles) { const dx = f.x - o.x, dz = f.z - o.z, R = o.r + r; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.hypot(dx, dz) || .01; if (d < R) { f.x = o.x + dx / d * R; f.z = o.z + dz / d * R; } }
  }
  separate() {
    const F = this.fighters; for (const f of F) { f.crowd = f.crowdN || 0; f.crowdN = 0; }
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j]; if (a.mount || b.mount || a.fixed || b.fixed) continue; const dx = b.x - a.x, dz = b.z - a.z, R = .42 * (a.scale + b.scale); if (Math.abs(dx) > R || Math.abs(dz) > R) continue; const d = Math.hypot(dx, dz) || .01; if (d < R) { const k = (R - d) / d / 2; if (!a.isPlayer) { a.x -= dx * k; a.z -= dz * k; } else { b.x += dx * k; b.z += dz * k; } if (!b.isPlayer) { b.x += dx * k; b.z += dz * k; } } }
  }
  poseOf(f) {
    let action = f.state, dir = f.dir, t = f.dur ? clamp(f.st / f.dur, 0, 1) : clamp(f.st, 0, 1);
    if (action === 'guard') dir = f.guardDir; if (action === 'flee') action = 'run_panic'; if (f.holding && (action === 'idle')) action = 'holdHead'; if (action === 'idle' && f.poseAs) action = f.poseAs;
    return { action, dir, t, speed: f.mount ? 0 : f.speed * (f.fwd < -.3 ? -1 : 1), side: f.side, mounted: f.mount ? (f.mount.kind === 'elephant' ? 'elephant' : 'horse') : false };
  }
  place(f, dt) {
    const r = f.rig.root;
    if (f.mount) { const m = f.mount, M = m.model.root; M.position.set(m.x, f.y, m.z); M.rotation.y = m.h; M.updateMatrixWorld(true); m.model.seat.getWorldPosition(V); r.position.copy(V); r.rotation.y = f.h; }
    else { r.position.set(f.x, f.y + (f.lift || 0), f.z); r.rotation.y = f.h; }
    f.rig.pose(this.poseOf(f), dt);
  }
  update(dt) {
    if (!this.world) return; this.clock = (this.clock || 0) + dt; this.separate();
    for (const f of [...this.fighters]) { if (f.gone) continue; if (!f.isPlayer && f.alive) this.ai(f, dt); if (f.alive) this.states(f, dt); if (f.gone) continue; if (f.alive && f.state !== 'down') this.move(f, dt); }
    let n = 0; for (const f of this.fighters) { this.place(f, dt); if (n < 60) { this.M.position.set(f.x, f.y + .04, f.z); const s = f.mount ? (f.mount.kind === 'elephant' ? 4 : 2) : f.scale; this.M.scale.set(s, 1, s); this.M.updateMatrix(); this.shadow.setMatrixAt(n++, this.M.matrix); } }
    this.shadow.count = n; this.shadow.instanceMatrix.needsUpdate = true;
    for (const f of this.corpses) if (f.st < 2.5) { f.st += dt; this.place(f, dt); }
    this.stepArrows(dt); this.effects(dt);
  }
  effects(dt) {
    let dirty = false;
    for (let i = 0; i < this.N; i++) { const p = this.p[i]; if (p.t <= 0) continue; dirty = true; p.t -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; this.M.position.set(p.x, p.t > 0 ? p.y : -99, p.z); this.M.scale.setScalar(p.s); this.M.updateMatrix(); this.pm.setMatrixAt(i, this.M.matrix); }
    if (dirty) this.pm.instanceMatrix.needsUpdate = true;
    for (const g of this.gibs) { if (g.rest || g.held) continue; const o = g.o; g.vy -= 10 * dt; o.position.x += g.vx * dt; o.position.y += g.vy * dt; o.position.z += g.vz * dt; o.rotation.x += g.rx * dt; o.rotation.z += g.rz * dt; const y = this.groundY(o.position.x, o.position.z) + .13; if (o.position.y < y) { o.position.y = y; if (Math.abs(g.vy) < 1.5) { g.rest = true; if (g.kind !== 'armor') this.decal(o.position.x, o.position.z, .3); } g.vy *= -.35; g.vx *= .5; g.vz *= .5; g.rx *= .4; g.rz *= .4; } g.x = o.position.x; g.z = o.position.z; }
    this.shake = Math.max(0, this.shake - dt * 1.4);
  }
}
