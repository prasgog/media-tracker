// เนื้อเรื่อง 5 ด่าน เควสต์ย่อย ทางเลือก และผลที่ส่งต่อกัน
import * as THREE from 'three';
import { audio } from './audio.js';
import { ui } from './ui.js';
import { createBoat, createAnimal } from './models.js';

export const newState = () => ({ v: 1, chapter: 0, men: { inf: 10, horse: 6, boat: 6, eleph: 8 }, supplies: 2, morale: 1, honor: 0, leak: false, flags: {}, results: [], bandage: 2, armor: { head: 1, torso: 2, arms: 1, legs: 1 }, notes: [] });
const rep = (n, a) => Array.from({ length: Math.max(0, n) }, (_, i) => a[i % a.length]);
const note = (S, t) => { S.notes.push(t); };
const honor = (S, n, t) => { S.honor += n; ui.note(t || (n > 0 ? 'คนนับถือท่านมากขึ้น' : 'ชื่อเสียท่านแพร่ไปแล้ว'), 2200); };
function army(g, S, n, x, z, list = ['ally', 'spear', 'ally', 'archer']) { const a = g.squad(rep(n, list), 'ally', x, z, 4, { h: g.p.h }); g.showArmy = true; g.combat.morale.ally = S.morale; a.forEach((f, i) => f.slot = i); return a; }
const wake = g => { for (const f of g.combat.fighters) { f.asleep = false; f.alert = true; } };
const clearFoe = (g, n = 0) => g.until(() => g.enemies() <= n);

// ================= ด่าน 1 : ทหารราบ ป่าทึบ =================
async function forest(g, S) {
  g.load('forest'); const P = g.pt, F = S.flags; audio.ambience('forest'); audio.music('calm');
  const h = Math.atan2(P.oldman.x - P.start.x, P.oldman.z - P.start.z); const p = g.spawnPlayer(P.start.x, P.start.z, h, { armor: S.armor, bandage: S.bandage });
  const men = army(g, S, S.men.inf, P.start.x - Math.sin(h) * 5, P.start.z - Math.cos(h) * 5);
  const det = g.spawn('elite', 'ally', P.start.x + 2, P.start.z + 2, { name: 'ขุนเดช', loyal: true, immune: true, armor: { arms: 1 }, weapon: 'sword' });
  await g.say('ขุนเดช', 'ทหารราบพร้อมแล้วท่านแม่ทัพ เมืองหลวงถูกล้อม เราต้องฝ่าป่าไปสมทบ');
  if (!F.learned) {
    const r = await g.choice('ลองดาบกับขุนเดชก่อนไหม', [['ลองดาบ', 'สอนฟัน ปัด หลอก และแทง ราว 2 นาที'], ['ออกเดินทางเลย', 'รู้วิธีสู้แล้ว']]);
    if (r === 0) await training(g, det); F.learned = true;
  }
  g.combat.order = 'follow'; ui.objective('เดินตามทางป่า หาแหล่งน้ำ'); men.forEach(m => m.immune = false);
  // --- เควสต์: ตาแก่กับโจร
  const old = g.actor('oldman', P.oldman.x, P.oldman.z, { look: true });
  g.thing(old, 'คุยกับตา', async t => {
    g.unthing(t); await g.say('ตาบุญ', 'ท่านขุน! โจรลากลูกชายข้าไปหลังกอไผ่ ช่วยข้าที');
    const r = await g.choice('ตาบุญขอให้ช่วยลูกชาย', [['ไปช่วย', 'สู้โจร 3 คน'], ['ขอค่าจ้างก่อน', 'ได้เสบียง แต่เสียเกียรติ'], ['ชี้ทางมั่วๆ แล้วเดินหนี', 'ปั่นล้วนๆ']]);
    if (r === 2) { honor(S, -1); F.oldman = 'troll'; await g.say('ตาบุญ', 'ทางนั้นมันบึงจระเข้นี่! …ข้าจะจำหน้าท่านไว้'); return; }
    if (r === 1) { S.supplies++; S.honor--; await g.say('ตาบุญ', 'เอาข้าวกระบุงสุดท้ายของข้าไป แต่ช่วยลูกข้าด้วย'); }
    const bx = P.oldman.x + 11, bz = P.oldman.z + 7, son = g.actor('villager', bx + 1, bz + 1, { action: 'cower' }); const b = g.squad(['bandit', 'bandit', 'light'], 'enemy', bx, bz, 2.5);
    g.side = { x: bx, z: bz, label: 'โจร' }; await g.until(() => b.every(f => !f.alive || f.state === 'kneel' || f.state === 'flee' || f.gone)); g.side = null;
    son.action = 'idle'; son.follow = old; F.oldman = 'saved'; if (r === 0) honor(S, 1); await g.say('ตาบุญ', 'ขอบใจท่าน! ฟังนะ ข้าเห็นคนของท่านคนหนึ่งแอบคุยกับทหารศัตรู เขามีแผลที่แก้ม'); note(S, 'ตาบุญเตือนว่ามีคนทรยศในค่าย');
  });
  // --- เควสต์ปั่น: แข่งควาย
  const drunk = g.actor('villager', P.prank.x, P.prank.z, { look: true }), bufModel = createAnimal('buffalo'); const seat = new THREE.Object3D(); seat.position.set(0, 1.32, -.1); bufModel.root.add(seat); bufModel.seat = seat; const bp = bufModel.pose.bind(bufModel); bufModel.pose = (q, d) => bp({ speed: q.speed, action: Math.abs(q.speed) > .2 ? 'move' : 'idle' }, d);
  const buf = g.addMount('buffalo', P.prank.x + 3, P.prank.z + 1, 0, { model: bufModel, slow: true, noRide: true, sound: 'drum' });
  g.thing(drunk, 'คุยกับคนเมา', async t => {
    await g.say('ไอ้คง', 'เอิ๊ก! แม่ทัพรึ ขี่ควายเป็นไหมเล่า แข่งไปแตะต้นไม้โน้นแล้ววนกลับ ใน 40 อึดใจ!');
    const r = await g.choice('ไอ้คงท้าแข่งควาย', [['รับคำท้า', 'ชนะได้เหล้าป่า 1 ไห'], ['ขโมยควายหนีเลย', 'ได้ควายไปขี่ คนด่าลับหลัง'], ['ไม่ว่าง']]);
    if (r === 2) return; g.unthing(t); buf.noRide = false; g.rideOf(buf);
    if (r === 1) { honor(S, -1, 'ขโมยควายสำเร็จ! ไอ้คงวิ่งตามพร้อมด่า'); drunk.follow = p; drunk.run = true; drunk.brave = true; F.buffalo = 'stolen'; await g.wait(14); drunk.follow = null; return; }
    const a = Math.atan2(P.camp.x - P.prank.x, P.camp.z - P.prank.z), tx = P.prank.x + Math.sin(a) * 34, tz = P.prank.z + Math.cos(a) * 34, t0 = g.time; g.noDismount = true; 
    g.side = { x: tx, z: tz, label: 'ต้นไม้' }; ui.note('ไป!'); await g.until(() => g.dist({ x: tx, z: tz }) < 6 || g.time - t0 > 40); g.side = { x: P.prank.x, z: P.prank.z, label: 'กลับ' }; await g.until(() => g.dist(P.prank) < 7 || g.time - t0 > 40);
    g.side = null; g.noDismount = false; const win = g.time - t0 <= 40; if (win) { F.liquor = true; S.morale += .05; note(S, 'ชนะแข่งควาย ได้เหล้าป่า'); audio.sfx('cheer'); }
    await g.say('ไอ้คง', win ? 'โอ๊ย! แพ้คนใส่เกราะเหล็ก เอาเหล้าป่าข้าไป แรงขนาดช้างล้ม' : 'ฮ่าๆ! แม่ทัพขี่ควายยังแพ้ จะไปรบกับใครได้');
  });
  for (let i = 0; i < 4; i++) g.animal('chicken', P.prank.x + 4 + i, P.prank.z - 3 - i, { home: P.prank });
  // น้ำ
  await g.reach(P.stream.x, P.stream.z, 9, 'ลำธาร'); const jar = g.prop('waterjar', P.stream.x + 1.5, P.stream.z + 1); let water = false; ui.objective('ตักน้ำใส่ไห');
  g.thing({ x: P.stream.x, z: P.stream.z }, 'ตักน้ำ', async () => { audio.sfx('water'); water = true; S.supplies++; ui.note('ได้น้ำพอทั้งกอง'); }, { once: true, r: 7 }); await g.until(() => water);
  // เจ้าเงาะ
  const ngo = g.actor('ngo', P.stream.x + 6, P.stream.z - 4, { weapon: 'club', look: true });
  g.thing(ngo, 'คุยกับคนป่า', async t => {
    g.unthing(t); await g.say('เจ้าเงาะ', 'บ๊ะ! ใส่ทองทั้งตัวแต่มาตักน้ำเอง ข้าขอถาม ถ้าเพื่อนกับเมืองจมน้ำพร้อมกัน ท่านช่วยใคร');
    const r = await g.choice('จะตอบเจ้าเงาะว่าอะไร', [['ช่วยคนที่เอื้อมมือถึงก่อน'], ['ช่วยเมือง เพราะเป็นหน้าที่'], ['ผลักเจ้าลงไปแทน', 'กวนกลับ']]);
    F.ngo = r !== 1; await g.say('เจ้าเงาะ', r === 0 ? 'ตอบอย่างคนที่เคยเสียเพื่อน คืนนี้ถ้าได้ยินเสียงกบเงียบ ให้จับดาบ' : r === 1 ? 'ตอบอย่างคนท่องตำรา ลาก่อนท่านขุน' : 'ฮ่าๆๆ! ปากดี ข้าชอบ คืนนี้ข้าจะอยู่แถวนี้'); ngo.goal = { x: P.stream.x + 30, z: P.stream.z - 20 }; ngo.run = ngo.brave = true;
  });
  // ล่าสัตว์
  ui.objective('ล่ากวางหาเสบียง ย่องช้าๆ อย่าวิ่ง'); const deer = [0, 1, 2].map(i => g.animal('deer', P.deer.x + i * 3 - 3, P.deer.z + (i % 2) * 4, { prey: true, home: P.deer })); g.combat.order = 'hold';
  await g.reach(P.deer.x, P.deer.z, 27, 'ฝูงกวาง'); g.bow = true; ui.note('กด "ยิง" ค้าง ลากเล็ง แล้วปล่อย', 3000); let meat = 0; const t0 = g.time; g.onHunt = () => { meat++; ui.note(meat > 1 ? 'ได้เนื้อพอแล้ว' : 'ได้กวาง 1 ตัว'); };
  g.goal = null; g.updaters.push(() => { if (g.bow) { const d = deer.filter(a => a.alive).sort((a, b) => g.dist(a) - g.dist(b))[0]; g.goal = d ? { x: d.x, z: d.z, label: 'กวาง' } : null; } });
  await g.until(() => meat >= 2 || g.time - t0 > 75); g.bow = false; g.goal = null; g.onHunt = null; S.supplies += meat; g.combat.order = 'follow'; ui.note(meat ? 'คืนนี้มีเนื้อกิน' : 'กวางหนีหมด คืนนี้หิว', 2200);
  // ค่าย
  ui.objective('พาทัพไปตั้งค่าย'); await g.reach(P.camp.x, P.camp.z, 6, 'ที่ตั้งค่าย'); if (p.mount) { const m = p.mount; m.rider = null; m.speed = 0; p.mount = null; }
  const guard = await g.choice('ตะวันจะตกแล้ว จะจัดค่ายอย่างไร', [['วางยามหนาแน่น', 'รู้ตัวเร็ว แต่ทหารล้า'], ['ทำหุ่นหลอก แล้วซุ่มข้างนอก', 'ดักซ้อนคนที่จะลอบตี'], ['ให้ทุกคนพักเต็มที่', 'แรงดี แต่เสี่ยง']]);
  if (F.liquor) { const r = await g.choice('จะทำอะไรกับเหล้าป่า', [['แจกทหาร', 'ขวัญดีขึ้น'], ['เก็บไว้ก่อน', 'อาจใช้วางยาค่ายศัตรู']]); if (r === 0) { F.liquor = false; S.morale += .08; } }
  let accuse = false; if (F.oldman === 'saved') { accuse = (await g.choice('ขุนเดชมีแผลที่แก้ม ตรงกับที่ตาบุญบอก', [['จับมัดไว้ก่อน', 'ถ้าผิดตัว ทหารจะเสียขวัญ'], ['เฝ้าดูเงียบๆ']])) === 0; }
  await ui.fade(1); const C = P.camp; for (let i = 0; i < 5; i++) g.prop('tent', C.x + Math.sin(i * 1.25) * 9, C.z + Math.cos(i * 1.25) * 9, i * 1.25 + Math.PI); g.prop('campfire', C.x, C.z + 1); g.world.addFire(C.x, g.world.heightAt(C.x, C.z + 1) + .2, C.z + 1, 1); g.world.setNight(1); audio.ambience('night'); audio.music('none');
  p.x = C.x; p.z = C.z - 2.5; p.blood = Math.min(1, p.blood + .4); p.bleed = 0; p.hurt = {}; men.forEach((m, i) => { if (!m.alive) return; m.x = C.x + Math.sin(i * .7) * 5; m.z = C.z + Math.cos(i * .7) * 5; m.state = 'idle'; m.balance = 1; if (guard === 0) m.stamina = .5; }); g.combat.order = 'hold'; for (const m of men) m.holdX = undefined; g.snap = true;
  det.x = C.x + 4; det.z = C.z; ui.objective('พักในค่าย'); await ui.fade(0); await g.wait(1.5); await g.say('ทหารยาม', guard === 2 ? '…' : 'ท่านแม่ทัพ กบหยุดร้องทั้งป่า'); audio.music('tense');
  // ลอบตี + หักหลัง
  const A = P.ambushA, B = P.ambushB, near = Q => { const d = Math.hypot(Q.x - C.x, Q.z - C.z); return { x: C.x + (Q.x - C.x) / d * 19, z: C.z + (Q.z - C.z) / d * 19 }; }, a1 = near(A), b1 = near(B);
  if (guard === 2) { men.slice(0, 2).forEach(m => m.alive && g.combat.kill(m, null, false)); ui.note('ยามโดนเชือดเงียบๆ!', 2400); }
  audio.sfx('scream'); g.world.addFire(C.x + 8, g.world.heightAt(C.x + 8, C.z + 3) + 1, C.z + 3, 1.6);
  const w1 = g.squad(['archer', 'light', 'light', 'heavy', 'spear', ...(g.settings.hard ? ['light'] : []), ...(F.oldman === 'troll' ? ['light', 'spear'] : [])], 'enemy', a1.x, a1.z, 3); audio.music('battle'); if (F.oldman === 'troll') await g.say('ตาบุญ', 'ทางนี้! ค่ายมันอยู่นี่! …บอกแล้วว่าข้าจะจำหน้าท่านไว้'); ui.objective('ต้านการลอบตี'); if (guard === 1) { w1.forEach(f => { f.balance = .4; f.fear = .15; }); ui.note('พวกมันแทงหุ่นฟาง! บุก!', 2200); g.combat.order = 'charge'; } else ui.note('โดนลอบตี!', 2000);
  await clearFoe(g, 2); if (F.ngo) { const n = g.spawn('ally', 'ally', b1.x, b1.z, { role: 'ngo', name: 'เจ้าเงาะ', weapon: 'club', skill: .9, loyal: true, free: true, armor: { head: 1, torso: 1, arms: 1, legs: 1 } }); n.slot = 9; ui.note('เจ้าเงาะกระโจนออกจากพงไม้!', 2400); }
  g.squad(['light', 'spear', 'heavy'], 'enemy', b1.x, b1.z, 3);
  if (accuse) { note(S, 'จับคนทรยศได้ก่อนลงมือ'); await g.say('ขุนเดช', 'ปล่อยข้า! …แค้นที่ท่านทิ้งพี่ชายข้าที่ด่านเหนือ ข้าไม่ลืม'); g.combat.remove(det); honor(S, 1, 'คนทรยศถูกมัดอยู่'); }
  else {
    det.immune = false; g.combat.remove(det); const d = g.spawn('elite', 'enemy', det.x, det.z, { name: 'ขุนเดช', weapon: 'sword', skill: g.settings.hard ? .74 : .6, ai: 'boss', lives: 2, duelist: true, armor: { head: 1, torso: 2, arms: 2, legs: 1 } });
    await g.say('ขุนเดช', 'พี่ข้าตายที่ด่านเหนือเพราะท่านสั่งถอย คืนนี้ข้าขอหัวท่านไปเซ่น'); if (!g.settings.hard) { p.blood = Math.min(1, p.blood + .4); p.bleed = 0; p.stamina = p.balance = 1; } g.target = d; ui.objective('ขุนเดชหักหลัง! ล้มเขาให้ได้'); await g.until(() => !d.alive || d.gone || ['kneel', 'down', 'flee'].includes(d.state)); S.leak = true; note(S, 'ขุนเดชหักหลัง แผนทัพรั่ว');
  }
  ui.objective('กวาดล้างที่เหลือ'); await clearFoe(g); g.won(); audio.music('victory'); audio.sfx('cheer'); ui.note('รักษาค่ายไว้ได้', 2600); S.men.inf = g.combat.alive('ally').filter(f => f.name !== 'เจ้าเงาะ').length; await g.wait(3); return 'win';
}

async function training(g, det) {
  g.combat.noBlood = true;
  const p = g.p; g.target = null; det.immune = false; det.team = 'enemy'; det.ai = 'none'; det.lives = 99; const men = g.combat.fighters.filter(f => f.team === 'ally' && !f.isPlayer); men.forEach(m => { m.hidden = true; m.wasAi = m.ai; m.ai = 'none'; }); const heal = () => { p.blood = 1; p.bleed = 0; p.hurt = {}; p.stamina = Math.max(p.stamina, .3); if (det.state === 'down') det.set('idle'); det.lives = 99; for (const z in det.armor) { det.armorHp[z] = 9; } }; g.updaters.push(heal);
  det.armor = { head: 2, torso: 2, arms: 2, legs: 2 }; det.x = p.x + Math.sin(p.h) * 2.4; det.z = p.z + Math.cos(p.h) * 2.4; det.h = p.h + Math.PI; let hits = 0, sw = p.swing || 0;
  await g.say('ขุนเดช', 'ปัดนิ้วฝั่งขวาของจอ ดาบจะวิ่งตามนิ้ว ลองฟันสามที แล้วดูว่าเกราะหนาเป็นอย่างไร'); ui.objective('ปัดนิ้วฟัน 3 ครั้ง'); await g.until(() => (p.swing || 0) - sw >= 3 && p.state === 'idle');
  await g.say('ขุนเดช', 'เห็นไหม ฟันรัวมีแต่เหนื่อย ทีนี้กดปุ่ม "ปัด" ค้าง แล้วลากไปทางเส้นเหลืองที่ข้าเงื้อ ปล่อยแล้วกดใหม่ใกล้ๆ ตอนดาบถึงตัว จะทำให้ข้าเสียหลัก'); ui.objective('ปัดดาบให้ถูกทิศ 3 ครั้ง'); let ok = 0; const D = ['up', 'left', 'right', 'down']; let i = 0; det.target = p;
  g.updaters.push(dt => { if (hits) return; if (det.state === 'idle' && ok < 3) { det.tt = (det.tt || 0) + dt; if (det.tt > 1.1) { det.tt = 0; det.h = Math.atan2(p.x - det.x, p.z - det.z); const dd = g.dist(det); if (dd > 2) { det.x += (p.x - det.x) * (1 - 1.9 / dd); det.z += (p.z - det.z) * (1 - 1.9 / dd); } g.combat.startSlash(det, D[i++ % 4]); det.dur = 1.15; } } }); const org = g.combat.slash; g.combat.slash = function (a, d, dir) { const wasG = d.isPlayer && d.state === 'guard'; const s = d.stamina; org.call(this, a, d, dir); if (wasG && d.stamina < s && d.state === 'guard') { ok++; ui.note(`ปัดได้ ${ok}/3`); } };
  await g.until(() => ok >= 3); g.combat.slash = org; delete g.combat.slash; hits = 1; det.set('idle');
  await g.say('ขุนเดช', 'ดีมาก ต่อไปคือหัวใจของการรบ กด "แทง" ค้าง ลากวงกลมไปที่จุดสว่างซึ่งเป็นช่องเกราะ แล้วปล่อย'); ui.objective('แทงช่องเกราะที่คอหรือรักแร้'); let done = false; const kl = g.combat.hooks.life; g.combat.hooks.life = () => { done = true; det.set('stagger', .6); }; g.updaters.push(() => { if (!done && det.state !== 'stagger') { det.set('stagger', 5); det.h = Math.atan2(p.x - det.x, p.z - det.z); } const dd = g.dist(det); if (!done && dd > 2.3) { det.x += (p.x - det.x) * .05; det.z += (p.z - det.z) * .05; } }); await g.until(() => done); g.combat.hooks.life = kl;
  await g.say('ขุนเดช', 'แทงเข้าแล้ว! อีกอย่าง เงื้อดาบแล้วแตะ "ปัด" คือการหลอก เขาจะเผลอกันผิดทาง จำไว้ว่าทุกครั้งที่เขาเงื้อ รักแร้เขาเปิด');
  g.updaters = []; g.combat.noBlood = false; det.team = 'ally'; det.ai = 'elite'; det.immune = true; det.lives = 1; det.armor = { head: 2, torso: 2, arms: 1, legs: 2 }; det.set('idle'); det.target = null; g.target = null; p.set('idle'); p.stamina = p.balance = 1; men.forEach(m => { m.hidden = false; m.ai = m.wasAi; });
}

// ================= ด่าน 2 : ม้า บุกค่ายบนเขา =================
async function hill(g, S) {
  g.load('hill'); const P = g.pt, F = S.flags; audio.ambience('forest'); audio.music('tense'); const h = Math.atan2(P.hermit.x - P.start.x, P.hermit.z - P.start.z); const p = g.spawnPlayer(P.start.x, P.start.z, h, { armor: S.armor, weapon: 'ngao', bandage: S.bandage }); g.mountUp(p, 'horse');
  const men = army(g, S, S.men.horse, P.start.x - Math.sin(h) * 8, P.start.z - Math.cos(h) * 8, ['ally', 'spear']); men.forEach((m, i) => { if (i < 4) g.mountUp(m, 'horse'); });
  await g.say('หมื่นไกร', S.results[0] === 'win' ? 'ข่าวดี ทหารราบรอดจากป่าแล้ว ทีนี้ถึงตากองม้า เผาเสบียงบนเขาให้ได้' : 'ทหารราบแตกในป่า ศัตรูรู้ตัวแล้ว กองม้าต้องเผาเสบียงบนเขาให้ได้');
  if (S.leak || S.results[0] !== 'win') await g.say('หมื่นไกร', 'แผนเรารั่ว ในค่ายมันเพิ่มคนเฝ้าแล้ว');
  ui.objective('ขี่ม้าไปหาฤๅษีที่ตีนเขา'); const her = g.actor('monk', P.hermit.x, P.hermit.z, { look: true }), axe = g.actor('axe', P.hermit.x + 4, P.hermit.z + 3, { weapon: 'axe', look: true, armor: { head: 0, torso: 1, arms: 1, legs: 0 } }); let bee = false;
  g.thing(her, 'คุยกับฤๅษี', async t => { g.unthing(t); await g.say('ฤๅษี', 'ประตูหน้ามีคนเฝ้าแน่น หลังเขามีทางเล็กที่มันลืม แต่ถ้าอยากสนุก ข้ามีรังผึ้งป่าหนึ่งรัง'); const r = await g.choice('รับของจากฤๅษีไหม', [['ขอรังผึ้ง', 'ปาเข้าค่าย ให้วุ่นวายกันทั้งกอง'], ['ขอยาพันแผล', 'พันแผลได้เพิ่ม 2 ครั้ง']]); if (r === 0) bee = true; else g.bandage += 2; });
  await g.reach(P.hermit.x, P.hermit.z, 9, 'ฤๅษี'); await g.say('ขวานฟ้าหน้าดำ', 'หยุด! เขานี้ข้าอยู่มาก่อนค่ายไหนทั้งนั้น จะผ่านต้องชนะขวานข้า');
  const r = await g.choice('ขวานฟ้าหน้าดำขวางทาง', [['ลงม้ารับคำท้า', 'ชนะแล้วเขาอาจร่วมทัพ'], ['ชวนไปเผาค่ายด้วยกัน', S.honor > 0 ? 'เขาเคยได้ยินชื่อท่าน' : 'ชื่อท่านยังไม่ดังพอ'], ['ควบม้าผ่านไปเลย', 'เสียหน้านิดหน่อย']]); let axeAlly = false;
  if (r === 2) { S.honor--; axe.action = 'taunt'; } else if (r === 1 && S.honor > 0) { axeAlly = true; await g.say('ขวานฟ้าหน้าดำ', 'คนที่ช่วยชาวบ้านก่อนช่วยตัวเอง ข้าไปด้วย'); }
  else {
    if (r === 1) await g.say('ขวานฟ้าหน้าดำ', 'ข้าไม่รู้จักท่าน ให้ดาบแนะนำตัวแล้วกัน'); if (p.mount) { const m = p.mount; m.rider = null; p.mount = null; m.speed = 0; p.x += 1.5; } g.dropActor(axe); men.forEach(m => m.hidden = true); const old = g.combat.order; men.forEach(m => { m.wasAi = m.ai; m.ai = 'none'; });
    const a = g.spawn('elite', 'enemy', P.hermit.x + 4, P.hermit.z + 3, { role: 'axe', weapon: 'axe', name: 'ขวานฟ้าหน้าดำ', armor: { head: 1, torso: 2, arms: 1, legs: 1 }, skill: .68, ai: 'boss', lives: 3 }); g.target = a; ui.objective('ขวานหนักแต่ช้า แทงตอนเขาเงื้อ หรือหลังฟันวืด ให้โดน 2 ครั้ง'); let y = false; g.combat.hooks.life = () => { ui.note(a.lives > 1 ? 'เข้าแล้ว! อีกครั้งเดียว' : 'เขายกมือยอมแพ้'); if (a.lives <= 1) y = true; }; await g.until(() => y); g.combat.hooks.life = null; g.combat.remove(a); g.target = null; men.forEach(m => { m.hidden = false; m.ai = m.wasAi; }); g.combat.order = old; axeAlly = true; p.set('idle'); p.blood = Math.max(p.blood, .7); p.bleed = 0; await g.say('ขวานฟ้าหน้าดำ', 'ฮ่า! แทงรักแร้ข้าได้ ข้าติดค้างท่านหนึ่งศึก');
  }
  if (axeAlly) { g.actors.includes(axe) && g.dropActor(axe); F.axe = true; note(S, 'ขวานฟ้าหน้าดำร่วมทัพ'); const a = g.spawn('elite', 'ally', P.hermit.x + 3, P.hermit.z + 3, { role: 'axe', weapon: 'axe', name: 'ขวานฟ้าหน้าดำ', armor: { head: 1, torso: 2, arms: 1, legs: 1 }, skill: .85, loyal: true }); a.slot = 1; }
  const horse = g.mounts[0]; if (!p.mount && horse && !horse.dead) { ui.note('ขึ้นม้าได้ที่ปุ่ม "ขึ้นขี่"', 2400); }
  // ค่ายศัตรู
  const S0 = P.store, extra = (S.leak ? 2 : 0) + (S.results[0] !== 'win' ? 2 : 0), foe = [...g.squad(['heavy', 'spear', 'light', 'archer', ...rep(extra, ['light', 'heavy'])], 'enemy', P.camp.x, P.camp.z, 6, { asleep: true }), ...g.squad(['spear', 'light', 'heavy'], 'enemy', P.gateA.x, P.gateA.z, 2, { asleep: true })]; const cap = g.spawn('elite', 'enemy', S0.x + 2, S0.z + 2, { asleep: true, name: 'ขุนสิงห์', lives: 2, duelist: true, weapon: 'twin', armor: { arms: 1 } }); foe.push(cap);
  const plan = await g.choice('ค่ายมีสองทาง จะเข้าทางไหน', [['ประตูหน้า ควบม้าเข้าใส่', 'เสียงดัง ทุกคนบุกพร้อมกัน'], ['ทางลับหลังเขา', 'เข้าถึงเสบียงเงียบๆ แต่ทหารตามมาไม่ครบ'], ...(F.liquor ? [['ส่งเหล้าป่าเข้าไปก่อน', 'ปลอมเป็นคนส่งของ แล้วรอให้เมา']] : [])]);
  if (plan === 2) { F.liquor = false; await ui.fade(1); foe.forEach(f => { f.skill *= .45; f.balance = .5; f.stamina = .4; }); await ui.fade(0); ui.note('เสียงร้องเพลงดังลั่นค่าย พวกมันเมาแล้ว', 2600); note(S, 'มอมเหล้าทั้งค่าย'); }
  if (plan === 1) men.slice(2).forEach(m => { m.hidden = true; m.ai = 'none'; }); const G = plan === 1 ? P.gateB : P.gateA; ui.objective(plan === 1 ? 'อ้อมไปทางลับ' : 'บุกประตูหน้า'); if (plan !== 1) g.combat.order = 'follow'; let alarm = false;
  const wk = () => { if (alarm) return; alarm = true; wake(g); audio.sfx('horn'); audio.music('battle'); audio.ambience('battle'); men.forEach(m => { m.hidden = false; if (m.ai === 'none') m.ai = 'soldier'; }); ui.note('ศัตรูรู้ตัวแล้ว!', 1800); g.combat.order = 'charge'; }; g.combat.hooks.kill = () => { if (!alarm) wk(); };
  if (bee) g.thing({ x: G.x, z: G.z }, 'ปารังผึ้ง', () => { bee = false; for (const f of foe) if (f.alive && f !== cap) { f.fear += .3; f.set('stagger', 3 + Math.random() * 2); f.stamina = .3; } audio.sfx('scream'); ui.note('ผึ้งแตกรัง! ทั้งค่ายวิ่งพล่าน', 2600); note(S, 'ปารังผึ้งใส่ค่าย'); wk(); }, { once: true, r: 12 });
  await g.reach(G.x, G.z, plan === 1 ? 7 : 11, plan === 1 ? 'ทางลับ' : 'ประตูหน้า'); if (plan !== 1) wk();
  let burn = false; ui.objective('เผาคลังเสบียงศัตรู'); g.goal = { x: S0.x, z: S0.z, label: 'คลังเสบียง' }; g.thing(S0, 'จุดไฟเผา', () => { burn = true; for (let i = 0; i < 4; i++) g.world.addFire(S0.x + Math.sin(i * 1.6) * 2, g.world.heightAt(S0.x, S0.z) + .5, S0.z + Math.cos(i * 1.6) * 2, 2); audio.sfx('fire'); S.flags.burnt = true; note(S, 'เผาเสบียงศัตรู ทำให้ทัพใหญ่มันอ่อนลง'); wk(); }, { once: true, r: 4.5 });
  g.updaters.push(() => { if (!alarm && foe.some(f => f.alive && g.dist(f) < 4.5)) wk(); }); await g.until(() => burn); g.goal = null; g.target = cap; if (p.mount) { const m = p.mount; m.rider = null; m.speed = 0; p.mount = null; p.x = m.x + Math.cos(m.h) * 1.6; p.z = m.z - Math.sin(m.h) * 1.6; } await g.say('ขุนสิงห์', 'เผาข้าวข้าแล้วคิดจะควบม้าหนีรึ ลงมา ดาบต่อดาบ'); ui.objective('ล้มขุนสิงห์ผู้คุมค่าย ตัวต่อตัว'); await g.until(() => !cap.alive || cap.gone || ['kneel', 'down', 'flee'].includes(cap.state)); g.combat.morale.enemy -= .35; ui.objective('ไล่ศัตรูออกจากค่าย'); await clearFoe(g, 1); g.won(); audio.music('victory'); audio.sfx('cheer'); ui.note('ค่ายบนเขาเป็นของเรา', 2600); S.men.horse = g.combat.alive('ally').filter(f => f.name !== 'ขวานฟ้าหน้าดำ').length; await g.wait(3); return 'win';
}

// ================= ด่าน 3 : เรือ =================
async function river(g, S) {
  g.load('river'); const P = g.pt, F = S.flags; audio.ambience('river'); audio.music('calm'); const h = Math.atan2(P.dock.x - P.start.x, P.dock.z - P.start.z); const p = g.spawnPlayer(P.start.x, P.start.z, h, { armor: S.armor, weapon: 'spear', bandage: S.bandage }); const men = army(g, S, S.men.boat, P.start.x, P.start.z - 5, ['spear', 'ally', 'archer']);
  await g.say('พันท้าย', 'เรือพร้อมออกแล้ว แต่ชาวเลว่าปากอ่าวมีนางยักษ์ ใครผ่านไม่เคยกลับ'); let flute = false; const kid = g.actor('villager', P.dock.x + 2.5, P.dock.z - 11, { look: true });
  g.thing(kid, 'คุยกับคนหาปลา', async t => { g.unthing(t); await g.say('คนหาปลา', 'ข้ามีปี่เก่า เป่าแล้วนางยักษ์จะเคลิ้ม แต่ข้าอยากได้อะไรแลกหน่อย'); const r = await g.choice('จะแลกปี่ด้วยอะไร', [['ให้เสบียงหนึ่งส่วน', S.supplies > 0 ? 'แลกกันตรงๆ' : 'เสบียงหมดแล้ว ต้องขอเชื่อ'], ['ขู่เอามา', 'ได้ของ แต่เสียเกียรติ'], ['บอกว่าปี่นี้ผีสิง', 'หลอกให้เขารีบทิ้ง'], ['ไม่เอา']]); if (r === 3) return; flute = true; if (r === 0) { S.supplies = Math.max(0, S.supplies - 1); honor(S, 1, 'ได้ปี่มาแล้ว'); } else if (r === 1) honor(S, -1, 'ได้ปี่มา พร้อมคำสาปแช่ง'); else await g.say('คนหาปลา', 'ผ…ผีเหรอ! เอาไปเลย เอาไปไกลๆ!'); });
  ui.objective('ไปลงเรือที่ท่า คุยกับคนหาปลาก่อนก็ได้'); await g.reach(P.dock.x, P.dock.z, 5, 'ท่าเรือ');
  // ลงเรือ
  await ui.fade(1); const B = createBoat({ team: 'ally', length: 22 }); g.scene.add(B.root); g.props.push(B.root); const b = { x: P.dock.x, z: P.dock.z + 16, h: Math.atan2(P.sea.x - P.dock.x, P.sea.z - P.dock.z), v: 0 }; const wy = 0, deck = wy + B.deckY; g.combat.floor = (x, z) => { const dx = x - b.x, dz = z - b.z, l = dx * Math.sin(b.h) + dz * Math.cos(b.h), s = dx * Math.cos(b.h) - dz * Math.sin(b.h); return Math.abs(l) < B.halfL + 1 && Math.abs(s) < B.halfW + .8 ? deck : wy - .2; };
  g.combat.bound = f => { if (f.fixed || f.boarding) return; const dx = f.x - b.x, dz = f.z - b.z, S1 = Math.sin(b.h), C1 = Math.cos(b.h); let l = dx * S1 + dz * C1, s = dx * C1 - dz * S1; l = Math.max(-B.halfL, Math.min(B.halfL, l)); const w = B.halfW * Math.max(.35, 1 - Math.pow(Math.abs(l) / (B.halfL * 1.15), 3)); s = Math.max(-w, Math.min(w, s)); f.x = b.x + l * S1 + s * C1; f.z = b.z + l * C1 - s * S1; };
  const onDeck = (l, s) => ({ x: b.x + l * Math.sin(b.h) + s * Math.cos(b.h), z: b.z + l * Math.cos(b.h) - s * Math.sin(b.h) }); Object.assign(p, onDeck(2, 0)); p.h = b.h; men.forEach((m, i) => { Object.assign(m, onDeck(-1.5 - i * .9, i % 2 ? .8 : -.8)); m.h = b.h; }); g.combat.order = 'hold'; let to = null;
  g.updaters.push(dt => { if (to) { const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz); b.v += ((d > 4 ? 6 : 0) - b.v) * dt * .7; let a = Math.atan2(dx, dz) - b.h; a = Math.atan2(Math.sin(a), Math.cos(a)); const dh = Math.max(-.25 * dt, Math.min(.25 * dt, a)); const mx = Math.sin(b.h) * b.v * dt, mz = Math.cos(b.h) * b.v * dt; for (const f of g.combat.fighters) if (!f.fixed && !f.boarding) { const rx = f.x - b.x, rz = f.z - b.z, c = Math.cos(dh), s = Math.sin(dh); f.x = b.x + rx * c + rz * s + mx; f.z = b.z - rx * s + rz * c + mz; f.h += dh; f.holdX = f.holdX === undefined ? undefined : f.x; f.holdZ = f.z; } b.h += dh; g.camYaw += dh; b.x += mx; b.z += mz; if (d < 5) { to = null; } } else b.v *= Math.exp(-dt); B.root.position.set(b.x, wy + Math.sin(g.time * 1.3) * .05, b.z); B.root.rotation.set(0, b.h, Math.sin(g.time * .9) * .012); B.pose(dt, b.v); });
  g.snap = true; g.camYaw = b.h; await ui.fade(0); ui.objective('ล่องเรือออกปากน้ำ'); to = P.sea; audio.sfx('drum'); await g.until(() => !to);
  // เรือศัตรูประชิด
  const E = createBoat({ team: 'enemy', length: 14 }); g.scene.add(E.root); g.props.push(E.root); let k = 1; const side = B.halfW + 2.2; g.updaters.push(dt => { k = Math.max(0, k - dt * .35); const q = onDeck(0, side + k * 26); E.root.position.set(q.x, wy, q.z); E.root.rotation.y = b.h; E.pose(dt, k > 0 ? 4 : 0); }); ui.note('เรือศัตรูเข้าประชิด!', 2200); audio.sfx('horn'); audio.music('battle'); await g.until(() => k <= 0); audio.sfx('thud'); g.combat.shake = .6; const n = 4 + (S.flags.burnt ? 0 : 1); g.combat.order = 'charge'; rep(n, ['light', 'spear', 'heavy']).forEach((t, i) => g.spawn(t, 'enemy', ...Object.values(onDeck(i * 1.6 - 3, B.halfW)))); ui.objective('ไล่พวกบุกเรือลงน้ำ'); await clearFoe(g); g.combat.order = 'hold'; men.forEach(m => m.holdX = undefined); ui.note('เรือเราปลอดภัย', 1600);
  // ผีเสื้อสมุทร
  E.root.visible = false; ui.objective('ฝ่าออกปากอ่าว'); audio.music('tense'); to = { x: P.lair.x, z: P.lair.z - 14 }; await g.until(() => !to); g.world.setNight(.55); audio.sfx('water'); audio.sfx('roar'); g.combat.shake = .8;
  const q = onDeck(1, -(B.halfW + 2.5)), u = g.spawn('elite', 'enemy', q.x, q.z, { role: 'samut', name: 'ผีเสื้อสมุทร', weapon: 'none', armor: { head: 2, torso: 2, arms: 2, legs: 2 }, skill: .9, ai: 'none', lives: 4, fixed: true, shield: false, bare: true, scale: 3.7 }); u.lift = -7; u.h = Math.atan2(p.x - u.x, p.z - u.z); u.immune = true; g.updaters.push(dt => { u.lift += ((u.sink ? -9 : -2.7) - u.lift) * dt * 1.6; }); await g.wait(1.8); await g.say('ผีเสื้อสมุทร', 'คนรักข้าข้ามทะเลหนีไปกับเรือแบบนี้! ข้าจะจมให้หมดทุกลำ'); u.immune = false; let end = null; g.combat.order = 'hold';
  if (flute) g.thing(p, 'เป่าปี่', async () => { audio.music('sad'); u.immune = true; end = 'song'; }, { once: true, when: () => u.state !== 'strike' });
  ui.objective('วิ่งหลบตอนนางเงื้อ แล้วแทงข้อพับแขนหรือช่องตาตอนมือฟาดลงมา' + (flute ? ' หรือเป่าปี่' : '')); audio.music('battle'); g.target = u; let c = 2, aim = null; g.combat.hooks.life = () => { ui.note('นางร้องลั่น! ' + (u.lives > 1 ? 'อีก ' + (u.lives - 1) + ' แผล' : ''), 2000); if (u.lives <= 1) end = 'dead'; };
  const base = g.combat.slash; g.updaters.push(dt => {
    if (end) return; const tr = u.state === 'windup' ? 0 : 2; u.h += Math.max(-tr * dt, Math.min(tr * dt, Math.atan2(Math.sin(Math.atan2(p.x - u.x, p.z - u.z) - u.h), Math.cos(Math.atan2(p.x - u.x, p.z - u.z) - u.h)))); u.x = onDeck(1, -(B.halfW + 2.5)).x; u.z = onDeck(1, -(B.halfW + 2.5)).z; c -= dt;
    if (u.state === 'idle' && c <= 0) { u.set('windup', g.settings.hard ? 1.05 : 1.4, 'up'); aim = { x: p.x, z: p.z }; audio.sfx('roar', { vol: .7 }); }
    if (u.state === 'strike' && !u.slam && u.st > u.dur * .4) { u.slam = true; u.hitDone = true; audio.sfx('splash'); audio.sfx('thud'); g.combat.shake = .7; if (Math.hypot(p.x - aim.x, p.z - aim.z) < 1.5) { p.balance -= .5; g.combat.hurtPlayer(u, 'torso', null, 1, 2); } const m = men.filter(x => x.alive && Math.hypot(x.x - aim.x, x.z - aim.z) < 1.4)[0]; if (m) g.combat.kill(m, u, false); }
    if (u.state === 'recover' && u.slam) { u.slam = false; u.set('stagger', 2.6); c = 3.6 + Math.random() * 1.5; }
  });
  await g.until(() => end); g.combat.hooks.life = null; u.immune = true; g.target = null; u.set('idle');
  const r = await g.choice(end === 'song' ? 'นางหลับตาฟังเสียงปี่ น้ำตาไหล' : 'นางเกาะกาบเรือ หมดแรง', [['ปล่อยนางไป', 'ชาวเลว่านางจำบุญคุณแม่น'], ['ปลิดชีวิต', 'ทะเลปลอดภัย ชื่อเสียงดังไกล']]); if (r === 0) { F.samut = 'spared'; honor(S, 1, 'นางมองท่านนิ่ง แล้วจมหายไป'); note(S, 'ไว้ชีวิตผีเสื้อสมุทร'); } else { F.samut = 'dead'; S.morale += .1; g.combat.bloodAt(u, 'neck', 60); audio.sfx('scream'); note(S, 'ปราบผีเสื้อสมุทร'); } u.sink = true; audio.sfx('splash'); g.won(); audio.music('victory'); S.men.boat = g.combat.alive('ally').length; await g.wait(3.5); return 'win';
}

// ================= ด่าน 4 : ช้าง เมืองโดนเผา =================
async function city(g, S) {
  g.load('city'); const P = g.pt, F = S.flags; g.world.setNight(.8); audio.ambience('city'); audio.music('tense'); const h = Math.atan2(P.gate.x - P.start.x, P.gate.z - P.start.z); const p = g.spawnPlayer(P.start.x, P.start.z, h, { armor: S.armor, weapon: 'ngao', bandage: S.bandage }); g.mountUp(p, 'elephant'); army(g, S, S.men.eleph, P.start.x - Math.sin(h) * 8, P.start.z - Math.cos(h) * 8);
  let left = [...(g.world.houses || [])].sort((a, b) => Math.hypot(a.x - P.market.x, a.z - P.market.z) - Math.hypot(b.x - P.market.x, b.z - P.market.z)); const light = n => { for (let i = 0; i < n && left.length; i++) { const w = left.splice(Math.random() * Math.min(6, left.length) | 0, 1)[0]; g.world.addFire(w.x, g.world.heightAt(w.x, w.z) + (w.h || 4) * .85, w.z, 3); } }; light(6);
  let ft = 0; g.updaters.push(dt => { ft += dt; if (ft > 22) { ft = 0; light(1); audio.sfx('fire', { vol: .5 }); } }); await g.say('นายกองช้าง', 'มีคนลอบวางเพลิงในเมือง! ศัตรูปนอยู่กับชาวบ้าน คนหนีตายกันเต็มถนน');
  const run = []; const flee = (x, z) => { const a = g.actor(['villager', 'woman', 'oldman'][Math.random() * 3 | 0], x + Math.random() * 8 - 4, z + Math.random() * 8 - 4, { run: true }); a.goal = { x: P.start.x + Math.random() * 10 - 5, z: P.start.z + Math.random() * 6 }; a.arrive = () => run.push(a); return a; }; for (let i = 0; i < 6; i++) flee(P.market.x, P.market.z); g.updaters.push(() => { while (run.length) g.dropActor(run.pop()); });
  let saved = 0, lost = 0; const stuck = [P.refugeesA, P.refugeesB, P.well].filter(Boolean).map((q, i) => { const a = g.actor(i === 1 ? 'oldman' : 'woman', q.x, q.z, { action: 'cower' }), t0 = 100 + i * 45; g.thing(a, 'ช่วยพาหนี', t => { g.unthing(t); saved++; a.done = true; a.action = 'idle'; a.run = true; a.goal = { x: P.start.x, z: P.start.z }; a.arrive = () => run.push(a); ui.note(`ช่วยชาวบ้านแล้ว ${saved} คน`); }, { r: 3.6 }); let T = 0; g.updaters.push(dt => { if (a.done) return; T += dt; if (T > t0) { a.done = true; a.action = 'dead'; lost++; g.things = g.things.filter(x => x.pos !== a); ui.note('ช่วยไม่ทัน… ไฟคลอกไปหนึ่งคน', 2600); audio.sfx('scream'); } }); return a; });
  // ปั่น: บ้านเศรษฐี
  g.thing({ x: P.market.x + 5, z: P.market.z }, 'หีบทองของเศรษฐี', async t => { const r = await g.choice('หีบทองถูกทิ้งไว้กลางตลาด', [['แจกชาวบ้านที่หนี', 'ได้ใจคน'], ['เก็บไว้ซื้อเกราะ', 'เกราะแขนและขาดีขึ้น แต่มีคนเห็น'], ['ไม่แตะ']]); g.unthing(t); audio.sfx('coin'); if (r === 0) honor(S, 1); if (r === 1) { honor(S, -1); S.armor.arms = S.armor.legs = 2; p.armor.arms = p.armor.legs = 2; note(S, 'เอาทองเศรษฐีไปซื้อเกราะ'); } }); g.prop('cart', P.market.x + 5, P.market.z + 1.5);
  ui.objective('บุกฝ่าประตูเมือง ช้างเหยียบทหารราบได้'); g.squad(['spear', 'light', 'light', 'archer'], 'enemy', P.gate.x, P.gate.z, 4); audio.music('battle'); await g.reach(P.gate.x, P.gate.z, 7, 'ประตูเมือง'); g.squad(['spear', 'heavy', 'spear', 'archer', ...(F.burnt ? [] : ['heavy', 'light'])], 'enemy', P.market.x, P.market.z, 5); ui.objective('ไปที่ตลาด ช่วยคนที่ติดไฟตามทาง'); g.combat.order = 'charge'; await g.reach(P.market.x, P.market.z, 8, 'ตลาด'); await clearFoe(g, 1);
  const w = g.actor('woman', P.market.x + 3, P.market.z + 5, { look: true }); await g.say('นางข้าหลวง', 'ท่านแม่ทัพ! พระสนมจันทร์ถูกขังในตำหนัก พวกมันจะเอาตัวไปส่งทศกัณฐ์'); w.run = true; w.goal = { x: P.start.x, z: P.start.z }; w.arrive = () => run.push(w); ui.objective('ช่วยพระสนมจันทร์ที่ตำหนัก');
  const G = P.concubine, con = g.actor('concubine', G.x, G.z, { action: 'cower' }); const cp = g.spawn('elite', 'enemy', G.x + 3, G.z - 2, { name: 'หัวหน้าองครักษ์', lives: 2, duelist: true, sight: 15, armor: { arms: 2 }, weapon: 'sword', shield: true }); g.squad(g.settings.hard ? ['heavy', 'spear'] : ['spear'], 'enemy', G.x - 2, G.z - 3, 2, { sight: 15 }); await g.reach(P.palace.x, P.palace.z, 9, 'หน้าวัง'); if (p.mount) { const m = p.mount; m.rider = null; m.speed = 0; p.mount = null; p.x = m.x + Math.cos(m.h) * 2.4; p.z = m.z - Math.sin(m.h) * 2.4; ui.note('ช้างเข้าตำหนักไม่ได้ ลงเดิน', 2400); } g.goal = { x: G.x, z: G.z, label: 'ตำหนัก' }; let free = false; const dead = () => !cp.alive || cp.gone || ['kneel', 'down', 'flee'].includes(cp.state); g.thing(con, 'ช่วยพระสนม', () => { free = true; }, { once: true, r: 3.6, when: dead }); await g.until(dead); ui.objective('พาพระสนมออกมา'); await g.until(() => free); g.goal = null; con.action = 'idle'; con.follow = p; audio.music('sad'); note(S, 'ช่วยพระสนมจันทร์');
  await g.say('พระสนมจันทร์', 'อย่าส่งข้ากลับไปหาพระราชา คนที่สั่งเผาเมืองไม่ใช่ศัตรู… เป็นพระองค์เอง'); await g.say('พระสนมจันทร์', 'พระองค์ตกลงยกเมืองให้ทศกัณฐ์ แลกกับชีวิตตัวเอง ข้าเก็บตราสัญญาไว้ที่นี่');
  const r = await g.choice('ตราสัญญาอยู่ในมือท่าน', [['ภักดีต่อราชา', 'บ้านเมืองแตกแยกตอนนี้ไม่ได้ ต้องหยุดทศกัณฐ์ก่อน'], ['กบฏ ชิงบัลลังก์', 'ราชาที่เผาเมืองตัวเอง ไม่ใช่ราชา']]); F.rebel = r === 1; note(S, r ? 'เลือกกบฏ' : 'เลือกภักดี'); if (r && S.honor < 0) { S.morale -= .15; await g.say('นายกองช้าง', 'ทหารบางส่วนไม่ไว้ใจท่าน แต่ข้าจะตามไป'); } else await g.say('นายกองช้าง', r ? 'ทัพช้างอยู่ข้างท่าน ไม่ใช่ข้างบัลลังก์' : 'ท่านกลืนเลือดเพื่อบ้านเมือง ข้านับถือ');
  ui.objective('พาพระสนมออกจากเมือง ก่อนไฟปิดทาง'); audio.music('tense'); const late = g.squad(['light', 'spear', 'light'], 'enemy', (P.exit.x + G.x) / 2, (P.exit.z + G.z) / 2, 3); await g.reach(P.palace.x, P.palace.z - 6, 9, 'หน้าวัง'); await g.reach(0, -8, 8, 'สี่แยก'); await g.reach(P.exit.x, P.exit.z, 9, 'ทางออก'); S.flags.saved = saved; S.morale += (saved - lost) * .04; if (saved >= 2) S.honor++; note(S, `ช่วยชาวบ้านได้ ${saved} จาก 3 คน`); g.won(); audio.music('victory'); S.men.eleph = g.combat.alive('ally').length; await g.wait(1.5); return 'win';
}

// ================= ด่าน 5 : รวมทัพ =================
async function plain(g, S) {
  g.load('plain'); const P = g.pt, F = S.flags, reb = F.rebel; audio.ambience('battle'); audio.music('tense'); const h = Math.atan2(P.enemy.x - P.start.x, P.enemy.z - P.start.z), sh = Math.sin(h), ch = Math.cos(h); const p = g.spawnPlayer(P.start.x, P.start.z, h, { armor: S.armor, weapon: 'ngao', bandage: S.bandage + 1 }); g.mountUp(p, 'elephant');
  const total = S.men.inf + S.men.horse + S.men.boat + S.men.eleph, n = Math.max(5, Math.min(12, Math.round(total * .42))); const men = army(g, S, n, P.start.x - sh * 7, P.start.z - ch * 7, ['ally', 'spear', 'ally', 'archer', 'heavy']);
  if (F.axe) g.spawn('elite', 'ally', P.start.x + 4, P.start.z, { role: 'axe', weapon: 'axe', name: 'ขวานฟ้าหน้าดำ', skill: .85, loyal: true, armor: { head: 1, torso: 2, arms: 1, legs: 1 } }).slot = 1;
  if (F.ngo) { g.spawn('elite', 'ally', P.start.x - 4, P.start.z, { role: 'sang', weapon: 'sword', name: 'พระสังข์', skill: .9, loyal: true, armor: { head: 1, torso: 2, arms: 1, legs: 1 } }).slot = 2; await g.say('พระสังข์', 'จำข้าไม่ได้รึ รูปเงาะนั่นข้าถอดทิ้งแล้ว ท่านตอบคำถามข้าดี ข้าจึงมา'); }
  await g.say('ม้าเร็ว', `ทุกหน่วยมารวมแล้ว เหลือ ${total} กอง ${S.results.filter(x => x === 'win').length >= 3 ? 'ขวัญดีมาก' : 'บอบช้ำแต่ยังยืนไหว'}`);
  if (F.buffalo === 'stolen') await g.say('ไอ้คง', 'เจอตัวแล้ว! เอาควายข้าคืนมา! …เดี๋ยว นี่สนามรบรึ งั้นข้าไปก่อน');
  if (F.saved >= 2) { g.bandage++; await g.say('ชาวเมือง', 'พวกเรารอดเพราะท่าน เอาผ้าพันแผลกับน้ำไปเถิด'); }
  const plan = await g.choice('จัดกระบวนทัพอย่างไร', [['ปะทะตรงกลาง', 'ทุกคนบุกพร้อมช้างแม่ทัพ'], ['โอบสองข้าง', 'ได้ผลถ้าทหารเหลือมาก'], ['ล่อให้ไล่ แล้วหันกลับ', 'ศัตรูเสียขบวน แต่คนเราต้องนิ่งพอ']]);
  const base = 8 - (F.burnt ? 2 : 0) + (S.leak ? 1 : 0) + (F.samut === 'spared' ? -1 : 0), mk = (k, x, z, o) => g.squad(rep(k, ['heavy', 'spear', 'light', 'archer', 'light']), 'enemy', x, z, 7, o); if (F.samut === 'spared') ui.note('คลื่นยักษ์ซัดเรือเสบียงศัตรู… นางไม่ลืมท่าน', 3000);
  const mid = { x: P.start.x + (P.enemy.x - P.start.x) * .42, z: P.start.z + (P.enemy.z - P.start.z) * .42 }, w = mk(base, mid.x, mid.z, { goal: { x: P.start.x, z: P.start.z, run: true } }); audio.sfx('horn'); audio.sfx('drum'); audio.music('battle'); g.combat.order = plan === 1 ? 'flank' : plan === 0 ? 'charge' : 'follow'; if (plan === 2) w.forEach(f => { f.stamina = .3; f.balance = .5; }); if (plan === 1 && n >= 8) g.combat.morale.enemy -= .2; ui.objective('ตีทัพหน้าให้แตก สั่งทัพได้ที่ปุ่มบนขวา'); await clearFoe(g, 2); await g.wait(1.5); audio.sfx('horn'); ui.note('ระลอกสองมาแล้ว! ระวังปีกข้าง', 2400); g.combat.morale.enemy = .8; const sg = plan === 1 ? 1 : -1; mk(base - 2, p.x + sh * 17 + ch * 14 * sg, p.z + ch * 17 - sh * 14 * sg, {}); g.spawn('elite', 'enemy', p.x + sh * 22, p.z + ch * 22, { name: 'นายทัพหน้า' }); await clearFoe(g, 2); g.combat.morale.enemy = .7;
  // กลางศึก: ทางเลือกราชา
  if (reb) { await g.say('พระราชา', 'แม่ทัพคิดคด! องครักษ์ จับมัน!'); g.squad(['heavy', 'heavy', 'spear'], 'enemy', p.x - sh * 16, p.z - ch * 16, 3); ui.objective('ต้านองครักษ์ราชาที่ตีหลัง'); await clearFoe(g, 1); }
  // ทศกัณฐ์
  audio.sfx('roar'); const T = g.spawn('elite', 'enemy', p.x + sh * 26, p.z + ch * 26, { role: 'thotsakan', name: 'ทศกัณฐ์', weapon: 'ngao', armor: { head: 2, torso: 2, arms: 2, legs: 2 }, skill: .82, ai: 'none', lives: 6, duelist: true, h: h + Math.PI, scale: 1.3 }); g.mountUp(T, 'elephant'); T.mount.act = 'idle'; await g.say('ทศกัณฐ์', 'สิบหน้าข้าเห็นทุกทิศ แล้วเจ้าจะซ่อนดาบไว้ตรงไหน ออกมาชนช้างกัน'); await g.say('ม้าเร็ว', 'ช้างมันตัวใหญ่กว่า อย่าดันสวน รอมันโถมแล้วผ่อนถอย มันจะเบนข้างให้ท่านฟัน');
  if (!p.mount) { const m = g.mounts.find(m => m.kind === 'elephant' && !m.dead && !m.rider); if (m) { m.x = p.x; m.z = p.z; g.rideOf(m); } else g.mountUp(p, 'elephant'); } p.mount.dead = false; p.stamina = p.balance = 1; p.blood = Math.max(p.blood, .75);
  T.x = T.mount.x = p.x + Math.sin(p.mount.h) * 12; T.z = T.mount.z = p.z + Math.cos(p.mount.h) * 12; g.combat.order = 'hold'; men.forEach(m => m.holdX = undefined); g.startDuel(T); ui.objective('ชนช้าง: ผ่อนคันบังคับถอยตอนเขาโถม แล้วฟันหรือแทงช่องเกราะ');
  let lvl = 6; g.combat.hooks.life = f => { if (f !== T) return; lvl = T.lives; ui.note(['', 'เศียรสุดท้าย!', 'เหลืออีกสองเศียร', 'เขาตกจากคอช้าง!', 'อีกแผลเดียว เขาจะตกช้าง', 'เข้าแล้ว! เศียรหนึ่งดับลง'][lvl] || '', 2400); if (lvl === 3) g.combat.slow = .5; }; await g.until(() => lvl <= 3); g.endDuel(); g.combat.unhorse(T); T.ai = 'boss'; T.cool = 2; for (const z in T.armor) T.armor[z] = z === 'torso' ? 2 : 1; g.noDismount = false; ui.objective('ลงจากช้าง ปิดฉากทศกัณฐ์'); const pd = mk(3, T.x + sh * 14, T.z + ch * 14, {}); g.combat.order = 'charge'; await g.until(() => !T.alive || T.gone); g.won(); g.combat.hooks.life = null; g.combat.morale.enemy = 0; for (const f of g.combat.fighters) if (f.team === 'enemy') f.fear = 9; audio.sfx('cheer'); g.won(); audio.music('victory'); ui.note('ทศกัณฐ์ล้มแล้ว!', 3000); await g.wait(4);
  if (reb) { const K = P.king, k = g.actor('king', p.x + 4, p.z + 3, { action: 'kneel' }); await g.say('พระราชา', 'ข้าทำเพื่ออยู่รอด… เจ้าก็จะทำเหมือนข้า สักวันหนึ่ง'); F.king = (await g.choice('พระราชาคุกเข่าอยู่ตรงหน้า', [['เนรเทศ', 'เริ่มแผ่นดินใหม่โดยไม่มีเลือด'], ['ประหาร', 'ปิดปัญหาให้จบ แต่คนจะจดจำ']])) ? 'dead' : 'exile'; if (F.king === 'dead') k.action = 'dead'; await g.wait(1.5); }
  return 'win';
}

export const CHAPTERS = [
  { name: 'ป่าทึบ', unit: 'ทหารราบ', key: 'inf', run: forest, win: 'กองราบรอดจากการลอบตี และเดินทัพต่อได้', lose: 'กองราบแตกกลางป่า ท่านถูกหามหนีออกมา ศัตรูรู้เส้นทางของทุกหน่วย', onLose: S => { S.leak = true; S.supplies = Math.max(0, S.supplies - 2); } },
  { name: 'ค่ายบนเขา', unit: 'กองม้า', key: 'horse', run: hill, win: 'เสบียงศัตรูไหม้หมด ทัพใหญ่ของมันเริ่มหิว', lose: 'กองม้าถอยร่นลงเขา เสบียงศัตรูยังเต็มคลัง ทัพมันจะแน่นกว่าเดิม', onLose: S => { S.flags.burnt = false; } },
  { name: 'ปากอ่าว', unit: 'กองเรือ', key: 'boat', run: river, win: 'ทางน้ำเปิดแล้ว กองเรือไปสมทบได้', lose: 'เรือแตก ผู้รอดเกาะซากไม้ขึ้นฝั่ง กองเรือไปสมทบได้ไม่กี่คน', onLose: S => { S.bandage = Math.max(1, S.bandage - 1); } },
  { name: 'เมืองในกองเพลิง', unit: 'กองช้าง', key: 'eleph', run: city, win: 'ท่านพาคนออกจากเมืองทันก่อนไฟปิดทาง', lose: 'ท่านล้มลงกลางเปลวไฟ ทหารลากท่านออกมา ข่าวลือว่าราชาเป็นคนสั่งเผาแพร่ไปทั่วทัพ', onLose: S => { S.flags.needChoice = S.flags.rebel === undefined; } },
  { name: 'ทุ่งรวมทัพ', unit: 'ทุกหน่วย', key: null, run: plain, win: '', lose: '', onLose: () => {} },
];
export function ending(S, win) {
  const r = S.flags.rebel, h = S.honor;
  if (r && win) return ['บัลลังก์ใหม่', h > 1 ? 'ท่านขึ้นครองเมืองจากกองเถ้า ชาวบ้านช่วยกันสร้างบ้านหลังแรกก่อนสร้างวัง ' + (S.flags.king === 'exile' ? 'ราชาองค์เก่าหายไปทางเหนือ และไม่มีใครตาม' : 'แต่เลือดของราชาองค์เก่ายังติดพื้นท้องพระโรง') : 'ท่านได้บัลลังก์ แต่ในตลาดไม่มีใครยิ้มให้ คำของราชาองค์เก่าดังอยู่ในหัวทุกคืน'];
  if (r) return ['กบฏที่ไม่มีหลุมศพ', 'ทัพท่านแตกกลางทุ่ง ราชาสั่งลบชื่อท่านจากทุกบันทึก แต่พระสนมจันทร์ซ่อนตราสัญญาไว้ และเด็กในเมืองเริ่มร้องเพลงถึงแม่ทัพที่ไม่มีชื่อ'];
  if (win) return ['ดาบของแผ่นดิน', h > 1 ? 'ทศกัณฐ์สิ้นชื่อ ชาวเมืองแห่มารับท่าน ไม่ใช่ราชา พระองค์เห็นดังนั้นจึงสละบัลลังก์ในคืนเดียวกัน' : 'ทศกัณฐ์สิ้นชื่อ ราชารับความชอบไปทั้งหมด ท่านกลับไปเฝ้าด่านเหนือ พร้อมตราสัญญาที่ยังไม่ได้ใช้'];
  return ['ผู้ยืนคนสุดท้าย', 'ท่านล้มลงหน้าช้างทศกัณฐ์ แต่ถ่วงเวลาให้คนทั้งเมืองข้ามแม่น้ำได้ หลายปีต่อมา ลูกหลานพวกเขากลับมาพร้อมธงผืนเดิม'];
}
