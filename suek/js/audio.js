// เสียงทั้งหมดสังเคราะห์ด้วย WebAudio (ไม่มีไฟล์เสียง) — ก่อนเรียก init() ทุกคำสั่งเงียบเฉยๆ

let ctx = null, master, sfxBus, ambBus, musBus, noiseBuf, verb;
let muted = false, ambName = 'none', musName = 'none';
let ambNode = null, musNode = null, timer = null;
const last = {};

const rnd = (a, b) => a + Math.random() * (b - a);

function gain(v, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
function filt(type, f, q, to) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; }

// ซองเสียง: ขึ้นเร็ว ดับแบบเอ็กซ์โพเนนเชียล
function env(to, t, peak, att, dec) {
  const g = gain(0, to);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec);
  return g;
}
function tone(to, t, { type = 'sine', f, f2, v = .2, a = .004, d = .2, detune = 0 }) {
  const o = ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  o.connect(env(to, t, v, a, d));
  o.start(t); o.stop(t + a + d + .05);
  return o;
}
function hiss(to, t, { f = 1000, f2, q = 1, type = 'bandpass', v = .2, a = .003, d = .15 }) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  const b = filt(type, f, q, env(to, t, v, a, d));
  if (f2) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + a + d); }
  s.connect(b);
  s.start(t, Math.random()); s.stop(t + a + d + .05);
}
// เสียงร้อง: ฟันเลื่อยผ่านช่องปาก (formant) สองย่าน
function voice(to, t, { f, f2, v = .2, a = .03, d = .5, F1 = 700, F2 = 1200, vib = 0, vibF = 6 }) {
  const out = env(to, t, v, a, d);
  const o = ctx.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  if (vib) {
    const l = ctx.createOscillator(); l.frequency.value = vibF;
    const lg = gain(vib, null); l.connect(lg); lg.connect(o.frequency);
    l.start(t); l.stop(t + a + d + .05);
  }
  o.connect(filt('bandpass', F1, 4, out)); o.connect(filt('bandpass', F2, 6, out));
  o.start(t); o.stop(t + a + d + .05);
}
function metal(to, t, base, v, d) {
  [1, 1.47, 2.09, 2.76, 3.9].forEach((r, i) => tone(to, t, { f: base * r * rnd(.985, 1.015), v: v / (i + 1.4), d: d / (1 + i * .45), a: .001 }));
  hiss(to, t, { f: 3800, q: .8, v: v * .6, d: .035 });
}

const SFX = {
  clang(o, t) { metal(o, t, rnd(520, 620), .42, .7); tone(o, t, { f: 180, f2: 90, v: .25, d: .1 }); },
  parry(o, t) { metal(o, t, rnd(900, 1050), .3, .35); },
  deflect(o, t) { metal(o, t, rnd(700, 800), .2, .18); hiss(o, t + .02, { f: 4200, f2: 1600, q: 3, v: .14, d: .18 }); },
  flesh(o, t) { hiss(o, t, { type: 'lowpass', f: 900, f2: 180, v: .55, d: .14 }); tone(o, t, { f: 130, f2: 55, v: .4, d: .14 }); },
  sever(o, t) {
    hiss(o, t, { f: 2600, f2: 500, q: 1.5, v: .3, d: .12 });
    hiss(o, t + .05, { type: 'lowpass', f: 1400, f2: 150, v: .6, d: .3 });
    tone(o, t + .04, { f: 95, f2: 40, v: .45, d: .25 });
  },
  swing(o, t) { hiss(o, t, { f: 400, f2: 1700, q: 2.2, v: .22, a: .08, d: .12 }); },
  thud(o, t) { tone(o, t, { f: 95, f2: 38, v: .55, d: .28 }); hiss(o, t, { type: 'lowpass', f: 320, v: .35, d: .16 }); },
  step(o, t) { hiss(o, t, { type: 'lowpass', f: rnd(500, 800), v: .12, d: .07 }); },
  hoof(o, t) { tone(o, t, { type: 'triangle', f: rnd(150, 190), f2: 70, v: .25, d: .07 }); hiss(o, t, { f: 900, q: 2, v: .1, d: .04 }); },
  elephant(o, t) {
    voice(o, t, { f: 260, f2: 520, v: .5, a: .25, d: .25, F1: 800, F2: 1700, vib: 18, vibF: 11 });
    voice(o, t + .42, { f: 540, f2: 210, v: .55, a: .04, d: .9, F1: 750, F2: 1500, vib: 25, vibF: 9 });
    hiss(o, t, { f: 900, q: 1.5, v: .1, a: .2, d: .8 });
  },
  roar(o, t) {
    voice(o, t, { f: 95, f2: 58, v: .7, a: .15, d: 1.3, F1: 420, F2: 900, vib: 14, vibF: 23 });
    hiss(o, t, { type: 'lowpass', f: 700, f2: 250, v: .3, a: .12, d: 1.2 });
  },
  scream(o, t) { const f = rnd(330, 470); voice(o, t, { f, f2: f * .6, v: .3, a: .03, d: .55, F1: 850, F2: 1450, vib: 16 }); },
  horn(o, t) {
    for (const [dt, f] of [[0, 196], [.55, 262]]) {
      const l = filt('lowpass', 1100, 1, o);
      tone(l, t + dt, { type: 'sawtooth', f: f * .97, f2: f, v: .18, a: .1, d: .9 });
      tone(l, t + dt, { type: 'sawtooth', f, v: .12, a: .12, d: .9, detune: 9 });
    }
  },
  drum(o, t) { tone(o, t, { f: 150, f2: 62, v: .6, d: .45 }); hiss(o, t, { type: 'lowpass', f: 700, v: .2, d: .05 }); },
  fire(o, t) {
    hiss(o, t, { type: 'lowpass', f: 500, v: .2, a: .15, d: .8 });
    for (let i = 0; i < 7; i++) hiss(o, t + rnd(0, .8), { f: rnd(1500, 4000), q: 3, v: rnd(.05, .16), d: .02 });
  },
  water(o, t) {
    hiss(o, t, { f: 1500, f2: 500, q: .8, v: .24, a: .02, d: .45 });
    for (let i = 0; i < 4; i++) { const f = rnd(400, 900); tone(o, t + rnd(0, .3), { f, f2: f * 1.8, v: .07, d: .07 }); }
  },
  splash(o, t) { hiss(o, t, { type: 'lowpass', f: 3500, f2: 300, v: .5, a: .01, d: .7 }); tone(o, t, { f: 110, f2: 45, v: .25, d: .25 }); },
  arrow(o, t) { hiss(o, t, { f: 2600, f2: 1100, q: 6, v: .25, a: .02, d: .2 }); tone(o, t, { type: 'triangle', f: 220, f2: 140, v: .15, d: .08 }); },
  coin(o, t) { tone(o, t, { f: 1320, v: .14, d: .18 }); tone(o, t + .07, { f: 1760, v: .14, d: .35 }); },
  ui(o, t) { tone(o, t, { type: 'triangle', f: 620, f2: 780, v: .14, d: .07 }); },
  horse(o, t) { voice(o, t, { f: 700, f2: 260, v: .3, a: .05, d: .8, F1: 900, F2: 1900, vib: 90, vibF: 13 }); hiss(o, t + .85, { f: 500, v: .1, d: .2 }); },
  chicken(o, t) {
    for (let i = 0; i < 4; i++) voice(o, t + i * .11, { f: rnd(520, 640), f2: 400, v: .2, a: .008, d: i === 3 ? .25 : .06, F1: 1100, F2: 2300 });
  },
  cheer(o, t) {
    hiss(o, t, { f: 900, q: .7, v: .2, a: .3, d: 1.4 });
    for (let i = 0; i < 9; i++) { const f = rnd(160, 380); voice(o, t + rnd(0, .35), { f, f2: f * rnd(1.05, 1.3), v: .09, a: .12, d: rnd(.7, 1.3), F1: rnd(600, 850), F2: rnd(1100, 1600), vib: 6 }); }
  },
  laugh(o, t) {
    const f = rnd(150, 230);
    for (let i = 0; i < 6; i++) voice(o, t + i * .14, { f: f * (1.25 - i * .06), f2: f * (1.05 - i * .06), v: .28, a: .015, d: .09, F1: 750, F2: 1250 });
  },
  wind(o, t) { hiss(o, t, { f: 280, f2: 750, q: 1.2, v: .22, a: .8, d: 1.4 }); },
};

// ---------- บรรยากาศ ----------
function bed(to, type, f, q, v, lfoF, lfoAmt) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const b = filt(type, f, q), g = gain(v, to);
  s.connect(b); b.connect(g);
  const l = ctx.createOscillator(); l.frequency.value = lfoF;
  const lg = gain(lfoAmt); l.connect(lg); lg.connect(g.gain);
  s.start(0, Math.random()); l.start();
  return [s, l];
}
const AMB = {
  forest: {
    beds: o => [...bed(o, 'lowpass', 500, .5, .07, .11, .03), ...bed(o, 'bandpass', 5200, 9, .012, .37, .008)],
    every: [.5, 2.2],
    event(o, t) {
      if (Math.random() < .8) { // นกร้อง
        const f = rnd(1500, 3000), n = 1 + (Math.random() * 4 | 0);
        for (let i = 0; i < n; i++) tone(o, t + i * .13, { f, f2: f * rnd(.75, 1.35), v: rnd(.015, .045), a: .015, d: .08 });
      } else for (let i = 0; i < 2; i++) voice(o, t + i * .3, { f: 420, f2: 560, v: .04, d: .18, F1: 700, F2: 1100 }); // ชะนี
    },
  },
  night: {
    beds: o => [...bed(o, 'lowpass', 300, .5, .05, .07, .02), ...bed(o, 'bandpass', 4300, 16, .018, 7, .016)],
    every: [.25, 1.4],
    event(o, t) {
      const r = Math.random();
      if (r < .55) for (let i = 0; i < 4; i++) tone(o, t + i * .055, { f: 4100, v: .014, d: .03 });
      else if (r < .92) { const f = rnd(230, 330); voice(o, t, { f, f2: f * .9, v: .05, d: .15, F1: 600, F2: 1400, vib: 60, vibF: 28 }); } // กบ
      else for (let i = 0; i < 2; i++) tone(o, t + i * .45, { f: 420, f2: 360, v: .05, a: .08, d: .3 }); // นกฮูก
    },
  },
  river: {
    beds: o => [...bed(o, 'lowpass', 650, .5, .13, .19, .07), ...bed(o, 'bandpass', 1900, 1.2, .022, .53, .016)],
    every: [.4, 1.6],
    event(o, t) {
      const f = rnd(350, 800); tone(o, t, { f, f2: f * 1.7, v: .03, d: .09 });
      if (Math.random() < .12) tone(o, t + .3, { f: 1900, f2: 1300, v: .025, a: .05, d: .35 });
    },
  },
  city: {
    beds: o => [...bed(o, 'lowpass', 420, .7, .09, .23, .04)],
    every: [.6, 2.4],
    event(o, t) {
      const r = Math.random();
      if (r < .5) { const f = rnd(140, 320); voice(o, t, { f, f2: f * rnd(.8, 1.2), v: .035, a: .05, d: rnd(.15, .4), F1: rnd(500, 800), F2: rnd(1000, 1500) }); }
      else if (r < .65) SFX.chicken(gain(.18, o), t);
      else if (r < .85) tone(o, t, { type: 'triangle', f: rnd(250, 500), v: .04, d: .08 });
      else tone(o, t, { f: 880, v: .03, d: 1.6 }); // ระฆังวัด
    },
  },
  battle: {
    beds: o => [...bed(o, 'bandpass', 550, .6, .12, .31, .06), ...bed(o, 'lowpass', 140, .8, .16, .17, .09)],
    every: [.15, .8],
    event(o, t) {
      const far = filt('lowpass', 1800, .5, gain(.3, o)), r = Math.random();
      if (r < .45) metal(far, t, rnd(500, 1100), .25, .25);
      else if (r < .65) SFX.scream(far, t);
      else if (r < .82) SFX.drum(far, t);
      else if (r < .94) SFX.thud(far, t);
      else if (r < .97) SFX.elephant(far, t);
      else SFX.cheer(far, t);
    },
  },
};

// ---------- ดนตรีไทย: บันไดเสียงเจ็ดเสียงห่างเท่ากัน ----------
const hz = n => 293.66 * Math.pow(2, n / 7);
const PENTA = [0, 1, 2, 4, 5];
const deg = i => Math.floor(i / 5) * 7 + PENTA[((i % 5) + 5) % 5];

function ranat(o, t, n, v) { // ระนาด: ไม้เคาะ
  const f = hz(n);
  tone(o, t, { f, v, a: .002, d: .34 });
  tone(o, t, { f: f * 3.01, v: v * .22, a: .001, d: .08 });
  hiss(o, t, { f: f * 4, q: 2, v: v * .18, d: .012 });
}
function pi(o, t, n, len, v) { // ปี่: เสียงลิ้น มีลูกคอ
  const l = filt('lowpass', 2200, .7, o), b = filt('peaking', 1100, 2, l);
  b.gain.value = 8;
  const g = gain(0, b);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + .07);
  g.gain.setValueAtTime(v * .85, t + len * .8);
  g.gain.linearRampToValueAtTime(0, t + len);
  const x = ctx.createOscillator(); x.type = 'sawtooth';
  x.frequency.setValueAtTime(hz(n - 1), t); x.frequency.exponentialRampToValueAtTime(hz(n), t + .07);
  const vib = ctx.createOscillator(); vib.frequency.value = 5.5;
  const vg = gain(0); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(hz(n) * .012, t + len * .6);
  vib.connect(vg); vg.connect(x.frequency);
  x.connect(g); x.start(t); vib.start(t); x.stop(t + len + .02); vib.stop(t + len + .02);
}
function taphon(o, t, kind, v) { // ตะโพน: "เท่ง" ต่ำ / "ติง" สูง
  if (kind === 'T') { tone(o, t, { f: 135, f2: 82, v, d: .3 }); hiss(o, t, { type: 'lowpass', f: 500, v: v * .25, d: .04 }); }
  else if (kind === 't') { tone(o, t, { f: 250, f2: 205, v: v * .6, d: .13 }); }
  else if (kind === 'k') hiss(o, t, { f: 1300, q: 1.5, v: v * .35, d: .04 });
}
const ching = (o, t, open, v) => { tone(o, t, { f: 2650, v, d: open ? .5 : .06 }); tone(o, t, { f: 3980, v: v * .4, d: open ? .3 : .04 }); };

// step = ความยาวหนึ่งจังหวะย่อย (วินาที), 16 จังหวะต่อห้อง
const MUS = {
  calm: { step: .26, drum: 'T.....t...T.t...', tick(o, t, i, s) {
    if (i % 2 === 0 && Math.random() < .82) { s.p = walk(s.p, 0, 9); ranat(o, t, deg(s.p), .085); if (i % 8 === 0) ranat(o, t, deg(s.p) - 7, .05); }
    if (i % 8 === 4) ching(o, t, i === 12, .016);
    if (s.bar % 4 === 3 && i === 0) pi(o, t, deg(walk(s.p, 2, 7)), 3.2, .035);
  } },
  tense: { step: .22, drum: 'T..T............', tick(o, t, i, s) {
    if (i === 0 && s.bar % 2 === 0) { pi(o, t, -7, 6.8, .04); pi(o, t + .1, -3, 6.4, .018); }
    if ((i === 6 || i === 14) && Math.random() < .7) ranat(o, t, [-7, -6, -5, -3][Math.random() * 4 | 0], .09);
    if (i >= 12 && s.bar % 4 === 3) taphon(o, t, 't', .1 + (i - 12) * .05);
  } },
  battle: { step: .125, drum: 'T.kkt.k.T.TkT.tk', tick(o, t, i, s) {
    s.p = walk(s.p, 1, 11); ranat(o, t, deg(s.p), i % 4 === 0 ? .1 : .06);
    if (i % 4 === 0) ching(o, t, i % 8 === 4, .018);
    if (i === 0) pi(o, t, deg(walk(s.p, 4, 9)), 1.0, .05);
    if (i === 8) pi(o, t, deg(walk(s.p, 4, 9)), .95, .04);
    if (i === 0 && s.bar % 2 === 0) tone(o, t, { f: 78, f2: 46, v: .4, d: .6 }); // กลองทัด
  } },
  sad: { step: .42, drum: 'T...............', tick(o, t, i, s) {
    const line = [5, 4, 3, 4, 2, 1, 2, 0];
    if (i % 4 === 0) pi(o, t, deg(line[(s.bar * 4 + i / 4) % 8]), 1.6, .06);
    if (i % 4 === 2 && Math.random() < .6) ranat(o, t, deg(line[(s.bar * 4 + (i - 2) / 4) % 8] - 5), .05);
    if (i === 8) ching(o, t, true, .012);
  } },
  victory: { step: .16, drum: 'T.t.T.tkT.t.TTtk', tick(o, t, i, s) {
    const line = [0, 2, 4, 5, 4, 5, 7, 5, 7, 8, 7, 5, 4, 5, 4, 2];
    const n = line[i] + (s.bar % 2 ? 2 : 0);
    ranat(o, t, deg(n), .1); if (i % 2 === 0) ranat(o, t, deg(n) + 7, .045);
    if (i % 4 === 0) ching(o, t, i % 8 === 4, .022);
    if (i === 0 || i === 8) pi(o, t, deg(line[i] + 5), 1.2, .045);
  } },
};
function walk(p, lo, hi) {
  let n = p + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0];
  if (n < lo) n = lo + (lo - n); if (n > hi) n = hi - (n - hi);
  return n;
}

function fadeOut(node, sec) {
  if (!node) return;
  const t = ctx.currentTime;
  node.out.gain.cancelScheduledValues(t);
  node.out.gain.setValueAtTime(node.out.gain.value, t);
  node.out.gain.linearRampToValueAtTime(0, t + sec);
  setTimeout(() => { node.out.disconnect(); for (const s of node.sources || []) s.stop(); }, sec * 1000 + 100);
}
function fadeIn(to, sec) {
  const g = gain(0, to);
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(1, ctx.currentTime + sec);
  return g;
}
function startAmb() {
  fadeOut(ambNode, 1.2); ambNode = null;
  const a = AMB[ambName];
  if (!a) return;
  const out = fadeIn(ambBus, 1.2);
  ambNode = { out, def: a, sources: a.beds(out), next: ctx.currentTime + .5 };
}
function startMusic() {
  fadeOut(musNode, .9); musNode = null;
  const m = MUS[musName];
  if (!m) return;
  const out = fadeIn(musBus, .6);
  out.connect(verb);
  musNode = { out, def: m, i: 0, bar: 0, p: 4, next: ctx.currentTime + .15 };
}
// ตั้งคิวเสียงล่วงหน้าเล็กน้อย
function pump() {
  if (ctx.state !== 'running' || muted) return;
  const now = ctx.currentTime;
  if (ambNode && ambNode.next < now + .3) {
    ambNode.def.event(ambNode.out, Math.max(ambNode.next, now + .02));
    ambNode.next = now + rnd(...ambNode.def.every);
  }
  const s = musNode;
  if (!s) return;
  if (s.next < now) s.next = now + .05; // กลับจากพักหน้าจอ ไม่ต้องไล่ตาม
  while (s.next < now + .35) {
    taphon(s.out, s.next, s.def.drum[s.i], musName === 'battle' ? .3 : .18);
    s.def.tick(s.out, s.next, s.i, s);
    s.next += s.def.step;
    if (++s.i === 16) { s.i = 0; s.bar++; }
  }
}

export const audio = {
  init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch { return; }
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2;
    comp.connect(ctx.destination);
    master = gain(muted ? 0 : .8, comp);
    const soft = filt('lowpass', 7500, .3, master); // ตัดแหลมบาดหู
    sfxBus = gain(.8, soft); ambBus = gain(.75, soft); musBus = gain(.6, soft);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ก้องเบาๆ แบบศาลา
    verb = gain(.22);
    const delay = ctx.createDelay(1); delay.delayTime.value = .19;
    const fb = gain(.32), damp = filt('lowpass', 2200, .5);
    verb.connect(delay); delay.connect(damp); damp.connect(fb); fb.connect(delay); damp.connect(soft);
    if (ctx.state === 'suspended') ctx.resume();
    timer = setInterval(pump, 90);
    startAmb(); startMusic();
  },
  sfx(name, { vol = 1, pan = 0 } = {}) {
    if (!ctx || muted || ctx.state !== 'running' || !SFX[name] || !(vol > 0)) return;
    const t = ctx.currentTime + .005;
    if (t - (last[name] || 0) < .035) return; // กันซ้อนจนแตก
    last[name] = t;
    let to = gain(Math.min(vol, 1.5), null);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
      to.connect(p); p.connect(sfxBus);
    } else to.connect(sfxBus);
    SFX[name](to, t);
  },
  ambience(name = 'none') {
    if (name === ambName) return;
    ambName = name;
    if (ctx) startAmb();
  },
  music(name = 'none') {
    if (name === musName) return;
    musName = name;
    if (ctx) startMusic();
  },
  mute(b = true) {
    muted = !!b;
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : .8, ctx.currentTime, .05);
  },
};
export default audio;
