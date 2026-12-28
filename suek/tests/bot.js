// หุ่นทดสอบ: node tests/bot.js [ด่าน 0-4] [ทางเลือก] [รอบ] [โฟลเดอร์ภาพ] [god]   (รันจาก suek/)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [ch = '0', pickN = '0', runs = '1', out = '', god = ''] = process.argv.slice(2);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(__dirname, '..', q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let errs = 0;
  for (let n = 0; n < +runs; n++) {
    const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await p.route(/googleapis/, r => r.abort());
    p.on('pageerror', e => { errs++; console.log('ERR', e.stack?.slice(0, 500)); }); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) { errs++; console.log('CON', m.text().slice(0, 500)); } });
    await p.goto(url); await p.waitForSelector('[data-k=pick]'); if (out && n === 0) { await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/title.png` }); }
    await p.click('[data-k=pick]'); await p.click(`[data-k="${ch}"]`); await p.waitForFunction(() => { const c = document.getElementById('choice'); if (!c.hidden) { const o = c.querySelectorAll('button'); o[Math.random() * o.length | 0].click(); } return window.__g.p && !window.__g.paused; }, null, { timeout: 60000 });
    await p.evaluate(async ([pk, god, mode]) => {
      const g = window.__g; g.manual = true; const { input: I, ui } = await import('./js/ui.js'); ui.fast = true; const hu = mode === 'human'; const { MIRROR } = await import('./js/combat.js'); const $ = id => document.getElementById(id); const C0 = g.chapter; let tk = 0, stuckT = 0, detour = 0, lastD = 0; const L = window.__log = []; let lastObj = '';
      const go = (x, z, m = 1) => { const p = g.p, a = Math.atan2(x - p.x, z - p.z) + detour - g.camYaw; I.my = Math.cos(a) * m; I.mx = -Math.sin(a) * m; };
      window.__run = sec => { // เดินเวลาเกมเร็วกว่าจริง
        const N = sec * 30; for (let i = 0; i < N; i++) {
          if (g.chapter !== C0 || g.paused) return 'end'; const p = g.p; if (!p) return 'end'; if ($('obj')._t !== lastObj) { lastObj = $('obj')._t; L.push(Math.round(g.time) + 's ' + lastObj); }
          if (!$('say').hidden) { $('say').dataset.t = -1e9; $('say').click(); return 'talk'; } if (!$('choice').hidden) return 'choice';
          if (god && p.alive) { p.blood = 1; p.bleed = 0; p.hurt = {}; }
          tk++; I.mx = I.my = 0; const t = g.target, D = g.duel;
          if (D) { I.my = D.phase === 'tell' && D.t < .4 && !(hu && D.n % 3 === 1) && mode !== 'spam' ? -1 : D.phase === 'lock' ? .6 : 0; }
          const threat = g.combat.fighters.find(e => e.target === p && e.team === 'enemy' && ['windup', 'thrustWindup'].includes(e.state) && g.dist(e) < e.reach + 1); let gs = []; if (t) gs = g.gapsAt(p, g.thrustReach(p));
          if (threat && threat.st < .05) threat.miss = Math.random();
          if (mode === 'spam') { if (t && !p.busy) I.swipe = ['left', 'right'][tk % 2]; if (t && g.dist(t) > p.reach * .8 && !D) go(t.x, t.z, 1); } else if (threat && !I.aim && p.state !== 'strike' && !(hu && threat.miss < .28)) { const left = threat.dur - threat.st; if (left < (hu ? .2 + (threat.miss || .5) * .35 : .28 + (tk % 7) * .01)) { if (!I.guard) { I.guardPress = true; I.guard = true; } I.guardDir = Math.random() < .93 ? MIRROR[threat.dir] : 'up'; } } else if (I.guard && (!threat) && Math.random() < .3) I.guard = false;
          if (t && t.scale > 2) { if (t.state === 'windup') { go(p.x + Math.sin(g.combat.fighters.length + p.h + 1.5) * 3, p.z + Math.cos(p.h + 1.5) * 3); } }
          if (mode !== 'spam' && t && !I.guard && !/^ปัดดาบ/.test(lastObj)) { const d = g.dist(t); if (I.aim) { const k = gs.find(x => x.e === t) || gs[0]; if (k) { const sp = hu ? .11 : .3; I.ax += (k.x - 422 - I.ax) * sp; I.ay += (k.y - 195 - I.ay) * sp; if (p.st > (hu ? .5 : .3) && Math.hypot(k.x - 422 - I.ax, k.y - 195 - I.ay) < k.r * (hu ? 1.5 : .7)) { I.aim = false; I.thrust = true; } } else if (p.st > 1.1) { I.aim = false; } }
            else if (gs.length && p.state === 'idle' && p.stamina > .3 && (!hu || Math.random() < .12)) { I.aim = I.aimStart = true; } else if (p.state === 'idle' && d < p.reach * .95 && p.stamina > .5 && Math.random() < .05) { I.swipe = ['up', 'left', 'right', 'down'][Math.random() * 4 | 0]; }
            if (!D && t.scale < 2 && d > p.reach * .85 && d < 9 && !I.aim) go(t.x, t.z, .7); }
          const w = g.side || g.goal, act = g.act; const e = g.combat.fighters.filter(f => f.team === 'enemy' && f.alive && !f.hidden && f.state !== 'flee').sort((a, b) => g.dist(a) - g.dist(b))[0];
          if (g.bow) { const a = g.animals.filter(a => a.prey && a.alive).sort((a, b) => g.dist(a) - g.dist(b))[0]; if (a) { const h = Math.atan2(a.x - p.x, a.z - p.z); if (g.dist(a) > 22) go(a.x, a.z, .6); else { g.camYaw += Math.atan2(Math.sin(h - g.camYaw), Math.cos(h - g.camYaw)) * .3; if (!I.aim) { I.aim = I.aimStart = true; } else if (p.st > .7) { const q = g.project({ x: a.x, y: g.world.heightAt(a.x, a.z) + .8, z: a.z, isVector3: true }); if (q.z < 1) { I.ax = q.x - 422; I.ay = q.y - 195; } I.aim = false; I.thrust = true; } } } }
          else if (!t || g.dist(t) > 9) { const near = g.things.filter(x => x.on && !x.done && (!x.when || x.when()) && g.dist(x.pos) < 24 && x.pos !== p && (x.tries || 0) < 30).sort((a, b) => g.dist(a.pos) - g.dist(b.pos))[0]; if (near && act !== near) { go(near.pos.x, near.pos.z); near.T = (near.T || 0) + 1; if (near.T > 900) near.done = true; } else if (w) go(w.x, w.z); else if (e && !g.duel) go(e.x, e.z); }
          if (act && !(t && g.dist(t) < 6 && t.scale < 2) && tk % 20 === 0) { act.tries = (act.tries || 0) + 1; if (act.tries < 40 && act.label !== 'หยิบหัว' || act.label === 'ตัดสินเชลย') I.press.act = true; else if (act.label === 'หยิบหัว') I.press.act = true; } if (g.held && tk % 50 === 0) I.press.taunt = true; if (p.blood < .5 && !t) { I.press.heal = true; } if (g.healT > 0) { I.mx = I.my = 0; } if (!p.mount && !t && g.nearMount() && tk % 90 === 0 && g.mounts.find(m => m === g.nearMount() && m.kind !== 'buffalo')) I.press.mount = true;
          if (tk % 45 === 0) { const k = p.x + p.z; if (Math.hypot(I.mx, I.my) > .5 && Math.abs(k - lastD) < .6) { stuckT++; detour = (stuckT % 2 ? 1 : -1) * Math.min(2.2, .7 * stuckT); } else { stuckT = 0; detour = 0; } lastD = k; }
          g.step(1 / 30);
        } return 'ok'; };
      window.__pick = () => { const o = [...$('choice').querySelectorAll('button')], q = $('choice').querySelector('p').textContent; const i = pk === 'r' ? Math.random() * o.length | 0 : Math.min(+pk, o.length - 1); L.push('   [' + q.slice(0, 30) + '] → ' + o[i].firstChild.textContent); o[i].click(); };
    }, [pickN, god, process.env.BOT || 'pro']);
    let sim = 0, r, shots = 0, t0 = Date.now(), lastShot = 0; while (Date.now() - t0 < 230000) {
      r = await p.evaluate(() => window.__run(2)); if (r === 'end') break; if (r === 'choice') { await p.waitForTimeout(400); if (out && n === 0 && shots < 1) await p.screenshot({ path: `${out}/c${ch}-choice.png` }); await p.evaluate(() => window.__pick()); } sim += 2; if (sim > +(process.env.SIM || 700)) break;
      if (out && n === 0) { const tm = await p.evaluate(() => window.__g.time); if (tm - lastShot > 25 && shots < 9) { lastShot = tm; await p.evaluate(() => window.__g.render()); await p.screenshot({ path: `${out}/c${ch}-${++shots}.png` }); } }
    }
    const s = await p.evaluate(() => ({ t: Math.round(window.__g.time), alive: window.__g.p?.alive, blood: window.__g.p?.blood, ally: window.__g.combat.alive('ally').length, foe: window.__g.enemies(), calls: window.__g.renderer.info.render.calls, tri: window.__g.renderer.info.render.triangles, goal: window.__g.goal, foes: window.__g.combat.fighters.filter(f => f.team === "enemy").map(f => [f.name, f.state, f.ai, f.x | 0, f.z | 0, +f.st.toFixed(1), f.dur, !!f.target, f.tt]), pos: window.__g.p && [window.__g.p.x | 0, window.__g.p.z | 0], st: window.__g.p?.state, log: window.__log, last: window.__log.at(-1) }));
    if (n === 0 || r !== 'end') console.log(s.log.join('\n')); delete s.log; const pan = await p.evaluate(() => document.querySelector('#panel h2')?.textContent); if (r === 'end') await p.waitForFunction(() => document.querySelector('#panel h2'), null, { timeout: 15000 }).catch(() => {}); console.log(`รอบ ${n + 1}: [${s.last}]`, r === 'end' ? 'จบ → ' + await p.evaluate(() => document.querySelector('#panel h2')?.textContent) : 'ค้าง', JSON.stringify(s), ((Date.now() - t0) / 1000 | 0) + 's'); await p.close();
  } await b.close(); srv.close(); console.log('ข้อผิดพลาด', errs);
})();
