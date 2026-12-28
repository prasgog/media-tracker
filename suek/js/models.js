// โมเดลคน สัตว์ เรือ และของประกอบฉาก (สร้างด้วยโค้ดทั้งหมด) — สัญญาอยู่ใน ../CLAUDE.md
// Forward = +Z, the model's RIGHT hand is at -X. Geometry is cached and shared: never dispose it per rig.
import * as THREE from 'three';
import { mergeGeometries } from 'three/utils';

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// ---------------------------------------------------------------- geometry kit
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
function paint(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  _m.compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), V(sx, sy, sz));
  g.applyMatrix4(_m);
  _c.set(color);
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const box = (w, h, d, c, ...t) => paint(new THREE.BoxGeometry(w, h, d), c, ...t);
const cyl = (rt, rb, h, s, c, ...t) => paint(new THREE.CylinderGeometry(rt, rb, h, s), c, ...t);
const cone = (r, h, s, c, ...t) => paint(new THREE.ConeGeometry(r, h, s), c, ...t);
const ball = (r, c, ...t) => paint(new THREE.SphereGeometry(r, 8, 6), c, ...t);
const gem = (r, c, ...t) => paint(new THREE.IcosahedronGeometry(r, 0), c, ...t);
const ring = (r, tube, c, ...t) => paint(new THREE.TorusGeometry(r, tube, 4, 10), c, ...t);
/** rod from point a to point b */
function rod(a, b, r0, r1, c, s = 6) {
  const d = V(...b).sub(V(...a)), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, s);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  return paint(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
const cache = new Map();
function cached(key, fn) {
  let g = cache.get(key);
  if (g === undefined) {
    const list = fn();
    g = list && list.length ? mergeGeometries(list) : null;
    if (g) { g.computeBoundingBox(); g.computeBoundingSphere(); }
    cache.set(key, g);
  }
  return g;
}
function mesh(key, fn, parent) {
  const g = cached(key, fn);
  if (!g) return null;
  const m = new THREE.Mesh(g, MAT);
  if (parent) parent.add(m);
  return m;
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
}

// ---------------------------------------------------------------- palettes
const GOLD = 0xe2ab2c, SILVER = 0xb9bfc9, IRON = 0x585d66, STEEL = 0xd5dbe2, WOOD = 0x6e4424, DWOOD = 0x3c2413,
  LEATHER = 0x8a5a30, BLOOD = 0xa80f0f, HAIR = 0x17110d, WHITE = 0xeee6d2, BLACK = 0x0e0c0c, RED = 0xc22a1d, SAFFRON = 0xe07b12;
const TEAMS = {
  ally: { main: 0xb8271c, dark: 0x6e140f, trim: GOLD, cloth: [0xa62a22, 0x8d1f2c, 0xb4431f, 0x93301a] },
  enemy: { main: 0x2c3f8c, dark: 0x171c33, trim: SILVER, cloth: [0x263566, 0x1e2a4c, 0x35306a, 0x22384f] },
  neutral: { main: 0x6f7a3a, dark: 0x4a3b28, trim: 0xc9a86a, cloth: [0x7a5c38, 0x52683f, 0x9a7b4f, 0x6b4a52] },
};
const SKINS = [0xc98d5c, 0xb87a4b, 0xd29a69, 0xa96c41];
const ROLE = {
  hero: { weapon: 'sword' }, soldier: { weapon: 'sword' }, officer: { weapon: 'sword' }, villager: {}, oldman: {},
  woman: { female: true, bulk: 0.88, scale: 0.95 }, concubine: { female: true, bulk: 0.86, scale: 0.95 },
  king: { weapon: 'none' }, monk: {},
  axe: { weapon: 'axe', bulk: 1.3, scale: 1.25, skin: 0xa0643c },
  ngo: { weapon: 'club', skin: 0x4a2c1c },
  sang: { skin: 0xf0b526 },
  samut: { female: true, bulk: 1.35, scale: 2.4, skin: 0x5f8f86 },
  thotsakan: { weapon: 'club', bulk: 1.18, scale: 1.6, skin: 0x2f8f4e },
};

// ---------------------------------------------------------------- human body parts
function headGeo(o) {
  const { role, skin, female } = o, g = [];
  const face = role === 'axe' ? 0x141012 : skin;
  g.push(cyl(0.052, 0.062, 0.1, 7, skin, 0, 0.03, 0));
  g.push(ball(0.115, face, 0, 0.135, 0, 0, 0, 0, 0.96, 1.08, 1));
  g.push(box(0.14, 0.05, 0.08, face, 0, 0.075, 0.055));                       // jaw
  const eye = role === 'axe' || role === 'samut' || role === 'thotsakan' ? 0xff3b1f : BLACK;
  for (const s of [-1, 1]) {
    g.push(box(0.034, 0.018, 0.012, eye, s * 0.042, 0.15, 0.112));
    g.push(box(0.05, 0.012, 0.014, role === 'oldman' ? WHITE : BLACK, s * 0.043, 0.172, 0.11, 0, 0, s * 0.22));
    g.push(box(0.018, 0.04, 0.03, face, s * 0.114, 0.13, 0));                  // ears
    if (female || role === 'king' || role === 'thotsakan') g.push(gem(0.018, GOLD, s * 0.12, 0.1, 0));
  }
  g.push(box(0.028, 0.045, 0.035, face, 0, 0.122, 0.115));
  g.push(box(0.06, 0.014, 0.012, female ? 0xa6323a : 0x6d2b22, 0, 0.078, 0.098));
  if (role === 'axe') g.push(box(0.15, 0.025, 0.01, RED, 0, 0.2, 0.1), box(0.1, 0.04, 0.02, HAIR, 0, 0.055, 0.094));
  if (role === 'samut' || role === 'thotsakan')
    for (const s of [-1, 1]) g.push(cone(0.012, 0.055, 4, WHITE, s * 0.032, 0.09, 0.107), cone(0.01, 0.035, 4, WHITE, s * 0.02, 0.064, 0.107, PI));

  if (role === 'monk') return g;
  if (role === 'ngo') {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4, h = 1 - (i / 46) * 1.35, r = Math.sqrt(1 - h * h);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 0.55 && h < 0.6) continue;
      g.push(gem(0.042, HAIR, x * 0.122, 0.148 + h * 0.13, z * 0.122, a, a, 0));
    }
  } else if (role === 'samut') {
    g.push(ball(0.135, 0x0f2b30, 0, 0.17, -0.035));
    for (let i = 0; i < 22; i++) {
      const a = PI * 0.12 + (i / 21) * PI * 0.76, out = 0.2 + (i % 3) * 0.06;
      g.push(rod([Math.cos(a) * 0.09, 0.17 + Math.sin(a) * 0.1, -0.05], [Math.cos(a) * out * 1.25, 0.16 + Math.sin(a) * out - (i % 2) * 0.06, -0.08 - (i % 2) * 0.05], 0.04, 0.004, i % 4 ? 0x0f2b30 : 0x1f6a63, 4));
    }
    for (const s of [-1, 1]) g.push(rod([s * 0.09, 0.08, -0.07], [s * 0.19, -0.2, -0.08], 0.045, 0.006, 0x0f2b30, 4));
  } else if (female) {
    g.push(ball(0.122, HAIR, 0, 0.158, -0.022), box(0.22, 0.2, 0.06, HAIR, 0, 0.09, -0.09), gem(0.075, HAIR, 0, 0.27, -0.045));
    if (role === 'concubine') g.push(cyl(0.05, 0.075, 0.035, 8, GOLD, 0, 0.255, -0.035), cone(0.03, 0.11, 6, GOLD, 0, 0.34, -0.045));
  } else if (role === 'oldman') {
    g.push(ball(0.117, 0xcfcabd, 0, 0.158, -0.026), box(0.09, 0.09, 0.03, WHITE, 0, 0.038, 0.095), box(0.1, 0.018, 0.02, WHITE, 0, 0.093, 0.11));
  } else {
    // ผมทรงมหาดไทย: top tuft, shaved sides
    g.push(ball(0.108, HAIR, 0, 0.18, -0.018, 0, 0, 0, 1, 0.8, 1));
    if (role !== 'thotsakan') g.push(gem(0.052, HAIR, 0, 0.275, -0.01, 0, 0, 0, 1, 1.1, 1), ring(0.035, 0.008, o.team.trim, 0, 0.255, -0.01, PI / 2));
    if (role === 'hero' || role === 'villager') g.push(box(0.09, 0.016, 0.012, HAIR, 0, 0.096, 0.112));
  }
  if (role === 'king' || role === 'sang') {
    let y = 0.235, r = 0.12;
    for (let i = 0; i < 4; i++) { g.push(cyl(r * 0.8, r, 0.05, 8, GOLD, 0, y, -0.015), ring(r * 0.93, 0.008, RED, 0, y - 0.022, -0.015, PI / 2)); y += 0.05; r *= 0.72; }
    g.push(cone(r, 0.2, 6, GOLD, 0, y + 0.075, -0.015));
    for (const s of [-1, 1]) g.push(cone(0.022, 0.13, 4, GOLD, s * 0.128, 0.19, -0.01, 0, 0, -s * 0.25));
  }
  if (role === 'thotsakan') {
    // second tier: faces on a ring, third tier, then tall chada
    const tier = (y, rad, fr, n) => {
      g.push(cyl(rad * 1.25, rad * 1.25, 0.022, 10, GOLD, 0, y - fr, 0));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2, sx = Math.sin(a), sz = Math.cos(a);
        g.push(box(fr * 1.5, fr * 1.8, fr * 1.3, skin, sx * rad, y, sz * rad, 0, a));
        for (const s of [-1, 1]) g.push(box(fr * 0.35, fr * 0.28, 0.01, WHITE, sx * (rad + fr * 0.68) + sz * s * fr * 0.36, y + fr * 0.2, sz * (rad + fr * 0.68) - sx * s * fr * 0.36, 0, a));
        g.push(box(fr * 0.8, fr * 0.22, 0.01, RED, sx * (rad + fr * 0.68), y - fr * 0.45, sz * (rad + fr * 0.68), 0, a));
      }
    };
    tier(0.3, 0.075, 0.052, 5);
    tier(0.41, 0.045, 0.042, 4);
    g.push(cyl(0.05, 0.075, 0.06, 8, GOLD, 0, 0.485, 0), cyl(0.028, 0.05, 0.07, 8, GOLD, 0, 0.545, 0), cone(0.028, 0.24, 6, GOLD, 0, 0.7, 0), ring(0.06, 0.008, RED, 0, 0.51, 0, PI / 2));
    for (const s of [-1, 1]) g.push(cone(0.028, 0.17, 4, GOLD, s * 0.14, 0.2, -0.01, 0, 0, -s * 0.3));
  }
  return g;
}

function helmetGeo(o, level) {
  const t = o.team, g = [];
  if (level === 1) {
    g.push(cyl(0.09, 0.128, 0.085, 10, LEATHER, 0, 0.228, -0.008), ring(0.122, 0.014, t.main, 0, 0.196, -0.008, PI / 2),
      box(0.05, 0.14, 0.015, t.main, 0.05, 0.12, -0.125, 0.25, 0, -0.2), ball(0.05, LEATHER, 0, 0.27, -0.008));
  } else {
    g.push(cyl(0.155, 0.19, 0.022, 12, t.trim, 0, 0.21, -0.005),            // brim
      cyl(0.085, 0.135, 0.095, 12, t.dark, 0, 0.262, -0.008), cyl(0.025, 0.085, 0.085, 12, t.main, 0, 0.35, -0.008),
      ring(0.128, 0.011, t.trim, 0, 0.228, -0.008, PI / 2), ring(0.076, 0.008, t.trim, 0, 0.31, -0.008, PI / 2),
      cone(0.022, 0.15, 6, t.trim, 0, 0.455, -0.008), box(0.03, 0.07, 0.015, t.trim, 0, 0.255, 0.122, -0.4),
      box(0.21, 0.13, 0.025, t.dark, 0, 0.14, -0.125, -0.12));                // neck flap (back)
    for (const s of [-1, 1]) g.push(box(0.022, 0.11, 0.08, t.dark, s * 0.128, 0.145, -0.035, 0, 0, s * 0.1), box(0.024, 0.02, 0.085, t.trim, s * 0.134, 0.09, -0.035));
    if (o.role === 'hero') for (let i = 0; i < 4; i++) g.push(cone(0.026, 0.16 - i * 0.02, 5, RED, 0, 0.45 - i * 0.012, -0.05 - i * 0.04, -0.9 - i * 0.25));
  }
  return g;
}

function torsoGeo(o) {
  const { role, skin, female, bulk: b, team: t, cloth } = o, g = [];
  g.push(cyl(0.17, 0.125, 0.4, 8, skin, 0, 0.27, 0, 0, 0, 0, b, 1, 0.68 * b));
  g.push(cyl(0.12, 0.17, 0.09, 8, skin, 0, 0.505, 0, 0, 0, 0, b * 1.08, 1, 0.66 * b));
  g.push(cyl(0.128, 0.135, 0.11, 8, skin, 0, 0.055, 0, 0, 0, 0, b, 1, 0.72 * b));
  for (const s of [-1, 1]) g.push(ball(0.066, skin, s * 0.19 * b, 0.465, 0, 0, 0, 0, b, b, b));
  if (female) {
    g.push(cyl(0.165, 0.15, 0.17, 8, role === 'concubine' ? 0x2f8f6a : role === 'samut' ? 0x123c46 : cloth, 0, 0.34, 0.005, 0, 0, 0, b, 1, 0.78 * b));
    g.push(box(0.09, 0.5, 0.02, role === 'samut' ? 0x1f6a63 : GOLD, 0.02, 0.3, 0.128 * b, 0, 0, -0.55));
    if (role === 'samut') for (let i = 0; i < 9; i++) g.push(gem(0.03, i % 2 ? WHITE : 0xd9867a, (i - 4) * 0.033 * b, 0.47 - (16 - (i - 4) ** 2) * 0.008, 0.135 * b));
  } else if (role === 'monk') {
    g.push(cyl(0.18, 0.15, 0.4, 8, SAFFRON, 0.012, 0.25, 0, 0, 0, 0, b, 1, 0.73 * b), box(0.15, 0.17, 0.25, SAFFRON, 0.1, 0.47, 0), box(0.09, 0.55, 0.02, 0xb65c0c, 0.05, 0.3, 0.135, 0, 0, -0.5));
  } else if (role === 'villager' || role === 'oldman') {
    g.push(cyl(0.182, 0.14, 0.14, 8, cloth, 0, 0.14, 0, 0, 0, 0, b, 1, 0.72 * b), box(0.08, 0.5, 0.02, WHITE, 0, 0.31, 0.122, 0, 0, 0.62));
  } else if (role === 'king' || role === 'sang') {
    g.push(ring(0.11, 0.028, GOLD, 0, 0.485, 0.02, PI / 2 + 0.35), box(0.07, 0.55, 0.022, GOLD, 0, 0.29, 0.125, 0, 0, 0.6), box(0.07, 0.55, 0.022, RED, 0, 0.29, 0.126, 0, 0, -0.6), gem(0.05, RED, 0, 0.29, 0.14));
    for (const s of [-1, 1]) g.push(cone(0.06, 0.18, 4, GOLD, s * 0.27, 0.52, 0, 0, 0, -s * 1.0));
  } else {
    // sash and protective cloth (ผ้าประเจียด)
    g.push(box(0.065, 0.55, 0.018, t.main, 0, 0.29, 0.116 * b, 0, 0, -0.62), box(0.065, 0.55, 0.018, t.main, 0, 0.29, -0.112 * b, 0, 0, 0.62));
    for (const s of [-1, 1]) g.push(box(0.012, 0.05, 0.008, 0x3d6a55, s * 0.06, 0.38, 0.12 * b, 0, 0, s * 0.3));
    if (role === 'axe') g.push(ring(0.12, 0.022, DWOOD, 0, 0.49, 0, PI / 2 + 0.2), box(0.2, 0.012, 0.01, 0x6d1a12, -0.02, 0.36, 0.13 * b, 0, 0, 0.4));
    if (role === 'thotsakan') {
      g.push(ring(0.12, 0.035, GOLD, 0, 0.48, 0.02, PI / 2 + 0.35), cyl(0.165, 0.14, 0.16, 8, RED, 0, 0.14, 0, 0, 0, 0, b, 1, 0.75 * b), gem(0.06, GOLD, 0, 0.3, 0.14));
      for (const s of [-1, 1]) g.push(cone(0.08, 0.26, 4, GOLD, s * 0.3, 0.55, 0, 0, 0, -s * 0.9));
    }
  }
  return g;
}

function torsoArmorGeo(o, level) {
  const { bulk: b, team: t } = o, g = [];
  const s = (rt, rb, h, c, y, k = 1) => cyl(rt * k, rb * k, h, 8, c, 0, y, 0, 0, 0, 0, b, 1, 0.76 * b);
  if (level === 1) {                                   // quilted vest
    g.push(s(0.185, 0.14, 0.36, t.main, 0.27), s(0.13, 0.185, 0.07, t.main, 0.485));
    for (let i = 0; i < 4; i++) g.push(s(0.152 + i * 0.0115, 0.15 + i * 0.0115, 0.014, t.dark, 0.15 + i * 0.09, 1.04));
    g.push(box(0.025, 0.38, 0.015, LEATHER, 0, 0.28, 0.135 * b, 0.11), s(0.142, 0.15, 0.06, LEATHER, 0.07));
  } else {                                             // lacquer cuirass + plates + tassets
    g.push(s(0.195, 0.145, 0.34, t.dark, 0.28), s(0.115, 0.195, 0.085, t.main, 0.49), s(0.15, 0.158, 0.06, t.trim, 0.085));
    for (let i = 0; i < 3; i++) g.push(s(0.2 - (2 - i) * 0.016, 0.19 - (2 - i) * 0.016, 0.045, t.main, 0.165 + i * 0.09, 1.015));
    for (let i = 0; i < 3; i++) g.push(s(0.205 - (2 - i) * 0.016, 0.205 - (2 - i) * 0.016, 0.01, t.trim, 0.19 + i * 0.09, 1.015));
    g.push(cyl(0.06, 0.06, 0.02, 10, t.trim, 0, 0.36, 0.158 * b, PI / 2), gem(0.026, o.role === 'hero' ? RED : t.dark, 0, 0.36, 0.172 * b));
    g.push(ring(0.085, 0.022, t.trim, 0, 0.53, 0, PI / 2));
    for (let i = 0; i < 8; i++) {                      // tassets around the hips
      const a = (i + 0.5) / 8 * PI * 2, x = Math.sin(a) * 0.178 * b, z = Math.cos(a) * 0.142 * b;
      if (Math.abs(a - PI) < 0.1) continue;
      g.push(box(0.1, 0.15, 0.02, i % 2 ? t.main : t.dark, x, -0.015, z, -0.12, a, 0), box(0.102, 0.022, 0.026, t.trim, x * 1.05, -0.09, z * 1.05, -0.12, a, 0));
    }
  }
  return g;
}

function pelvisGeo(o) {
  const { role, bulk: b, team: t, cloth, female } = o, g = [];
  if (female || role === 'monk') {
    const c = role === 'monk' ? SAFFRON : role === 'concubine' ? 0x7a2f8a : role === 'samut' ? 0x123c46 : cloth;
    g.push(cyl(0.135, 0.175, 0.24, 8, c, 0, -0.04, 0, 0, 0, 0, b, 1, 0.82 * b), cyl(0.142, 0.142, 0.045, 8, female ? GOLD : 0xb65c0c, 0, 0.075, 0, 0, 0, 0, b, 1, 0.82 * b));
  } else {
    const c = o.pants;
    g.push(cyl(0.14, 0.185, 0.19, 8, c, 0, -0.01, 0, 0, 0, 0, b, 1, 0.8 * b),
      cyl(0.148, 0.148, 0.055, 8, role === 'villager' || role === 'oldman' ? WHITE : t.trim, 0, 0.075, 0, 0, 0, 0, b, 1, 0.78 * b),
      box(0.1, 0.26, 0.025, role === 'axe' ? BLACK : t.main, 0, -0.1, 0.152 * b, -0.1), box(0.104, 0.028, 0.03, t.trim, 0, -0.22, 0.165 * b, -0.1),
      rod([0, -0.1, 0.02], [0, 0.04, -0.17 * b], 0.055, 0.04, c));              // โจงกระเบน tail tuck
    if (role === 'king' || role === 'sang' || role === 'thotsakan')
      for (const s of [-1, 1]) g.push(cone(0.06, 0.22, 4, GOLD, s * 0.2 * b, -0.04, 0, 0, 0, s * 2.3));
  }
  return g;
}

function armGeo(o) {
  const { role, skin, bulk: b } = o, g = [];
  g.push(cyl(0.062 * b, 0.045 * b, 0.29, 7, skin, 0, -0.14, 0), ball(0.062 * b, skin, 0, -0.015, 0));
  if (role === 'axe' || role === 'ngo') g.push(ring(0.055 * b, 0.011, role === 'ngo' ? GOLD : DWOOD, 0, -0.1, 0, PI / 2));
  if (role === 'thotsakan' || role === 'king' || role === 'sang') g.push(cyl(0.066 * b, 0.062 * b, 0.05, 8, GOLD, 0, -0.11, 0));
  if (role === 'villager') g.push(cyl(0.07 * b, 0.058 * b, 0.14, 7, o.cloth, 0, -0.06, 0));
  return g;
}
function foreGeo(o) {
  const { role, skin, bulk: b } = o, g = [];
  g.push(cyl(0.046 * b, 0.034 * b, 0.25, 7, skin, 0, -0.125, 0), ball(0.045 * b, skin, 0, 0, 0), box(0.062 * b, 0.085 * b, 0.07 * b, skin, 0, -0.285, 0));
  if (['thotsakan', 'king', 'sang', 'concubine'].includes(role)) g.push(cyl(0.046 * b, 0.046 * b, 0.05, 8, GOLD, 0, -0.215, 0));
  if (role === 'axe') g.push(cyl(0.048 * b, 0.046 * b, 0.07, 7, DWOOD, 0, -0.2, 0));
  return g;
}
function armArmorGeo(o, level, seg, s) {
  const { bulk: b, team: t } = o, g = [];
  if (seg === 'fore') {
    g.push(cyl(0.057 * b, 0.046 * b, 0.17, 7, level === 1 ? LEATHER : t.dark, 0, -0.135, 0));
    for (const y of level === 1 ? [-0.09, -0.18] : [-0.06, -0.13, -0.21]) g.push(cyl(0.061 * b, 0.059 * b, 0.018, 7, level === 1 ? DWOOD : t.trim, 0, y, 0));
  } else {
    g.push(ball(0.098 * b, t.main, s * 0.012, -0.005, 0, 0, 0, 0, 1, 0.75, 1), ring(0.085 * b, 0.011, t.trim, s * 0.012, -0.025, 0, PI / 2),
      cyl(0.08 * b, 0.072 * b, 0.065, 7, t.dark, s * 0.008, -0.075, 0), cyl(0.076 * b, 0.076 * b, 0.016, 7, t.trim, s * 0.008, -0.112, 0),
      cone(0.025, 0.09, 5, t.trim, s * 0.075 * b, 0.05, 0, 0, 0, -s * 0.8));
  }
  return g;
}

function thighGeo(o) {
  const { role, female, skin, bulk: b, team: t } = o, g = [];
  if (female || role === 'monk') {
    const c = role === 'monk' ? SAFFRON : role === 'concubine' ? 0x7a2f8a : role === 'samut' ? 0x123c46 : o.cloth;
    g.push(cyl(0.098 * b, 0.084 * b, 0.45, 8, c, 0, -0.21, 0));
  } else {
    g.push(cyl(0.105 * b, 0.064 * b, 0.34, 8, o.pants, 0, -0.14, 0), cyl(0.068 * b, 0.067 * b, 0.04, 8, t.trim, 0, -0.31, 0), cyl(0.057 * b, 0.052 * b, 0.12, 7, skin, 0, -0.37, 0));
  }
  return g;
}
function shinGeo(o) {
  const { role, female, skin, bulk: b } = o, g = [];
  g.push(cyl(0.058 * b, 0.037 * b, 0.39, 7, skin, 0, -0.195, 0), ball(0.056 * b, skin, 0, 0, 0), box(0.095 * b, 0.065, 0.2, skin, 0, -0.407, 0.045));
  if (female) g.push(cyl(0.085 * b, 0.075 * b, 0.26, 8, role === 'concubine' ? 0x7a2f8a : role === 'samut' ? 0x123c46 : o.cloth, 0, -0.12, 0), cyl(0.077 * b, 0.077 * b, 0.03, 8, GOLD, 0, -0.26, 0));
  else if (role === 'monk') g.push(cyl(0.085 * b, 0.072 * b, 0.28, 8, SAFFRON, 0, -0.13, 0));
  else if (role !== 'villager') g.push(ring(0.042 * b, 0.01, GOLD, 0, -0.36, 0, PI / 2));
  return g;
}
function greaveGeo(o, level) {
  const { bulk: b, team: t } = o;
  const g = [cyl(0.069 * b, 0.05 * b, 0.26, 7, level === 1 ? LEATHER : t.dark, 0, -0.2, 0.004)];
  for (const y of [-0.09, -0.3]) g.push(cyl((y > -0.2 ? 0.073 : 0.059) * b, (y > -0.2 ? 0.07 : 0.056) * b, 0.022, 7, level === 1 ? t.main : t.trim, 0, y, 0.004));
  if (level === 2) g.push(ball(0.052, t.trim, 0, -0.025, 0.045), box(0.025, 0.24, 0.02, t.trim, 0, -0.2, 0.062 * b, 0.07));
  return g;
}

// ---------------------------------------------------------------- weapons (grip at origin, +Y = toward the tip)
const TIP = { sword: 0.92, twin: 0.7, spear: 1.55, ngao: 1.35, axe: 0.92, club: 0.85, staff: 1.0, bow: 0.55 };
function weaponGeo(kind, t) {
  const g = [];
  if (kind === 'sword' || kind === 'twin') {
    const L = kind === 'twin' ? 0.55 : 0.74;
    g.push(cyl(0.022, 0.022, 0.22, 6, DWOOD, 0, -0.02, 0), gem(0.035, t.trim, 0, -0.14, 0), box(0.12, 0.028, 0.05, t.trim, 0, 0.095, 0),
      box(0.058, L, 0.016, STEEL, 0, 0.11 + L / 2, 0), box(0.014, L, 0.02, 0x8f98a3, -0.022, 0.11 + L / 2, 0),
      cone(0.045, 0.15, 4, STEEL, -0.008, 0.18 + L, 0, 0, 0, 0.1, 0.85, 1, 0.25), box(0.04, 0.05, 0.03, RED, 0, -0.17, 0));
  } else if (kind === 'spear') {
    g.push(cyl(0.02, 0.024, 2.0, 6, WOOD, 0, 0.4, 0), cone(0.05, 0.26, 4, STEEL, 0, 1.53, 0, 0, 0, 0, 1, 1, 0.3), cyl(0.033, 0.033, 0.07, 6, t.trim, 0, 1.38, 0),
      cone(0.075, 0.16, 7, RED, 0, 1.29, 0, PI));
  } else if (kind === 'ngao') {
    g.push(cyl(0.023, 0.026, 1.65, 6, DWOOD, 0, 0.22, 0), cyl(0.04, 0.03, 0.12, 6, t.trim, 0, 1.02, 0),
      box(0.085, 0.34, 0.018, STEEL, 0.015, 1.22, 0), box(0.075, 0.18, 0.018, STEEL, -0.022, 1.43, 0, 0, 0, 0.45),
      cone(0.035, 0.12, 4, STEEL, -0.085, 1.52, 0, 0, 0, 0.8, 1, 1, 0.3), rod([0.04, 1.14, 0], [0.13, 1.22, 0], 0.018, 0.004, t.trim), cone(0.07, 0.13, 7, RED, 0, 0.92, 0, PI));
  } else if (kind === 'axe') {
    g.push(cyl(0.028, 0.033, 1.12, 6, DWOOD, 0, 0.32, 0), box(0.2, 0.19, 0.045, IRON, -0.11, 0.8, 0), box(0.07, 0.38, 0.028, STEEL, -0.235, 0.8, 0),
      cone(0.05, 0.16, 4, IRON, 0.1, 0.8, 0, 0, 0, -PI / 2), box(0.075, 0.24, 0.065, DWOOD, 0, 0.8, 0), ring(0.035, 0.012, RED, 0, 0.66, 0, PI / 2), cone(0.03, 0.12, 4, STEEL, 0, 0.98, 0));
  } else if (kind === 'club') {
    g.push(cyl(0.024, 0.024, 0.32, 6, DWOOD, 0, 0.02, 0), cyl(0.075, 0.035, 0.6, 7, WOOD, 0, 0.47, 0), ball(0.075, WOOD, 0, 0.77, 0), ring(0.062, 0.016, t.trim, 0, 0.62, 0, PI / 2), ring(0.07, 0.016, t.trim, 0, 0.74, 0, PI / 2));
    for (let i = 0; i < 6; i++) g.push(gem(0.022, IRON, Math.sin(i * PI / 3) * 0.072, 0.69, Math.cos(i * PI / 3) * 0.072));
  } else if (kind === 'staff') {
    g.push(cyl(0.022, 0.03, 1.55, 6, WOOD, 0, 0.3, 0), gem(0.07, DWOOD, 0, 1.08, 0), ring(0.035, 0.012, GOLD, 0, 0.98, 0, PI / 2), ring(0.03, 0.01, GOLD, 0, -0.4, 0, PI / 2));
  } else if (kind === 'bow') {
    let p = [0, -0.62, -0.14];
    for (let i = 1; i <= 8; i++) {
      const u = i / 4 - 1, n = [0, u * 0.62, 0.08 - u * u * 0.22];
      g.push(rod(p, n, 0.02, 0.02, WOOD, 5)); p = n;
    }
    g.push(box(0.006, 1.24, 0.006, WHITE, 0, 0, -0.14), cyl(0.028, 0.028, 0.14, 6, RED, 0, 0, 0.08));
  }
  return g;
}
function shieldGeo(t) {                        // face +Z
  const g = [cyl(0.28, 0.28, 0.035, 12, t.dark, 0, 0, 0, PI / 2), ring(0.275, 0.022, t.trim, 0, 0, 0.012), ring(0.17, 0.014, t.main, 0, 0, 0.022),
    cyl(0.14, 0.14, 0.02, 12, t.main, 0, 0, 0.02, PI / 2), ball(0.065, t.trim, 0, 0, 0.035, 0, 0, 0, 1, 1, 0.7)];
  for (let i = 0; i < 8; i++) g.push(gem(0.018, t.trim, Math.sin(i * PI / 4) * 0.225, Math.cos(i * PI / 4) * 0.225, 0.024));
  return g;
}

// ---------------------------------------------------------------- detaching
function visBox(o, box3) {
  if (!o.visible) return box3;
  if (o.isMesh) box3.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
  for (const c of o.children) visBox(c, box3);
  return box3;
}
function detachCopies(objs) {
  const out = new THREE.Group(), copies = objs.map(o => {
    o.updateWorldMatrix(true, true);
    const c = o.clone();
    c.visible = true;
    o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    out.add(c);
    return c;
  });
  out.updateMatrixWorld(true);
  const centre = visBox(out, new THREE.Box3()).getCenter(V());
  for (const c of copies) c.position.sub(centre);
  out.position.copy(centre);
  out.updateMatrixWorld(true);
  return out;
}
const capMesh = (r, side) => {
  const m = mesh(`cap|${r.toFixed(3)}`, () => [cyl(r, r, 0.022, 9, BLOOD), cyl(r * 0.35, r * 0.35, 0.03, 6, 0xe8d9c0)]);
  if (side) m.rotation.z = PI / 2;
  return m;
};

// ---------------------------------------------------------------- pose tables
// Parameter vector (smoothed): pelvis pos/rot, torso, head, right hand + elbow pole + weapon dir, left hand + pole, legs, shield facing
const PP = 0, PR = 3, TR = 6, HR = 9, RH = 12, RP = 15, WD = 18, LH = 21, LP = 24, TL = 27, TRt = 30, SL = 33, SR = 34, SN = 35, N = 38;
// Hands are offsets from their own shoulder, in torso space. r=[hand, weaponDir, torsoRot, pole?]
const K = (rh, wd, tr, rp) => ({ rh, wd, tr, rp });
const WIND = {
  up: K([0.07, 0.44, -0.02], [0.3, 0.9, -0.35], [-0.16, -0.15, 0], [-1, 0.2, 0.3]),
  right: K([-0.44, 0.04, 0.02], [-0.85, 0.3, 0.42], [0, -0.6, 0.1], [0, -1, -0.4]),
  left: K([0.44, 0.04, 0.23], [0.83, 0.3, 0.5], [0, 0.6, -0.1], [-0.2, -1, 0.3]),
  down: K([-0.3, -0.42, -0.12], [-0.6, -0.65, -0.45], [0.28, -0.4, 0.12], [-0.5, 0, -1]),
};
const MID = {
  up: K([0.12, 0.08, 0.52], [0.05, 0.3, 1], [0.15, 0, 0]),
  right: K([0.02, -0.04, 0.53], [-0.1, 0.05, 1], [0.08, 0, 0]),
  left: K([0.12, -0.04, 0.52], [0.1, 0.05, 1], [0.08, 0, 0]),
  down: K([0.06, -0.24, 0.48], [-0.1, -0.1, 1], [0.15, 0, 0]),
};
const END = {
  up: K([0.2, -0.42, 0.28], [0.25, -0.75, 0.6], [0.5, 0.3, 0]),
  right: K([0.45, -0.1, 0.22], [0.95, -0.15, 0.1], [0.12, 0.65, -0.1]),
  left: K([-0.42, -0.1, 0.18], [-0.95, -0.15, 0.1], [0.12, -0.55, 0.1]),
  down: K([0.2, 0.3, 0.32], [0.3, 0.92, 0.25], [-0.15, 0.3, 0]),
};
const GUARD = {
  up: { rh: [-0.06, 0.37, 0.27], wd: [1, 0.12, 0], lh: [-0.02, 0.36, 0.26], sn: [0, 0.75, 0.66], tr: [-0.05, 0, 0] },
  right: { rh: [-0.2, -0.12, 0.34], wd: [-0.12, 1, 0.05], lh: [-0.42, -0.05, 0.3], sn: [-0.6, 0, 0.8], tr: [0, -0.22, 0] },
  left: { rh: [0.46, -0.12, 0.3], wd: [0.12, 1, 0.05], lh: [0.14, -0.08, 0.3], sn: [0.6, 0, 0.8], tr: [0, 0.22, 0] },
  down: { rh: [0.0, -0.3, 0.36], wd: [1, -0.18, 0.15], lh: [-0.14, -0.4, 0.34], sn: [0, -0.25, 1], tr: [0.3, 0, 0] },
};
const THR_Y = { up: 0.2, down: -0.3, left: -0.1, right: -0.1 };
const THR_X = { up: 0, down: 0, left: 0.14, right: -0.14 };

const put = (a, i, x, y, z) => { a[i] = x; a[i + 1] = y; a[i + 2] = z; };
const put3 = (a, i, v) => put(a, i, v[0], v[1], v[2]);
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mixK = (a, b, k) => ({ rh: mix3(a.rh, b.rh, k), wd: mix3(a.wd, b.wd, k), tr: mix3(a.tr, b.tr, k), rp: a.rp });
const smooth = k => k * k * (3 - 2 * k);

// ---------------------------------------------------------------- IK
const DOWN = V(0, -1, 0), UP = V(0, 1, 0), L1 = 0.28, L2 = 0.29;
const _a = V(), _b = V(), _p = V(), _el = V(), _x = V(), _y = V(), _z = V();
const _qi = new THREE.Quaternion(), _qa = new THREE.Quaternion();
function solveArm(upper, fore, P, hi, pi) {
  _a.set(P[hi], P[hi + 1], P[hi + 2]);
  const d = clamp(_a.length(), 0.09, L1 + L2 - 0.002);
  _a.normalize();
  _p.set(P[pi], P[pi + 1], P[pi + 2]);
  _p.addScaledVector(_a, -_p.dot(_a)).normalize();
  const c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  _el.copy(_a).multiplyScalar(c).addScaledVector(_p, Math.sqrt(1 - c * c)).normalize();
  upper.quaternion.setFromUnitVectors(DOWN, _el);
  _b.copy(_a).multiplyScalar(d).addScaledVector(_el, -L1).normalize().applyQuaternion(_qi.copy(upper.quaternion).invert());
  fore.quaternion.setFromUnitVectors(DOWN, _b);
}
/** orient an object held in `fore` so that its +Y (or +Z when face=true) points along dir in torso space */
function aim(obj, upper, fore, x, y, z, face) {
  _y.set(x, y, z).normalize();
  _z.set(0, 0, 1);
  if (face) {
    _z.copy(_y); _y.copy(UP).addScaledVector(_z, -_z.y);
    if (_y.lengthSq() < 0.05) _y.set(0, 0, -1).addScaledVector(_z, _z.z);
    _y.normalize();
  } else {
    if (Math.abs(_y.z) > 0.92) _z.set(0, 1, 0);
    _z.addScaledVector(_y, -_z.dot(_y)).normalize();
  }
  _x.crossVectors(_y, _z);
  _qa.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  obj.quaternion.copy(upper.quaternion).multiply(fore.quaternion).invert().multiply(_qa);
}

const LIMBS = {
  head: { r: 0.056, sub: ['head'] },
  armL: { r: 0.06, sub: ['armL', 'foreL'], side: true }, armR: { r: 0.06, sub: ['armR', 'foreR'], side: true },
  foreL: { r: 0.044, sub: ['foreL'] }, foreR: { r: 0.044, sub: ['foreR'] },
  thighL: { r: 0.09, sub: ['thighL', 'shinL'] }, thighR: { r: 0.09, sub: ['thighR', 'shinR'] },
  shinL: { r: 0.057, sub: ['shinL'] }, shinR: { r: 0.057, sub: ['shinR'] },
};

// ---------------------------------------------------------------- createHuman
export function createHuman(opts = {}) {
  const role = ROLE[opts.role] ? opts.role : 'soldier', def = ROLE[role];
  const teamName = TEAMS[opts.team] ? opts.team : 'neutral', team = TEAMS[teamName];
  const seed = Math.abs(Math.floor(opts.seed ?? 0)), v = seed % 4;
  const armor = { head: 0, torso: 0, arms: 0, legs: 0, ...(opts.armor || {}) };
  const scale = opts.scale ?? def.scale ?? 1;
  const b = def.bulk ?? 1;
  const cloth = team.cloth[v];
  const o = { role, team, cloth, female: !!def.female, bulk: b, skin: def.skin ?? SKINS[(seed >> 2) % 4],
    pants: role === 'ngo' ? RED : role === 'axe' ? 0x2a1a14 : role === 'king' ? 0x8a1570 : role === 'sang' ? 0x1f7a4a : role === 'thotsakan' ? 0x9c1f18 : cloth };
  const key = `${role}|${teamName}|${v}|${(seed >> 2) % 4}`;

  const root = new THREE.Group();
  const body = group(root);
  body.scale.setScalar(scale);
  const P = {};
  P.pelvis = group(body, 0, 0.9, 0);
  P.torso = group(P.pelvis, 0, 0.08, 0);
  P.head = group(P.torso, 0, 0.52, 0);
  const shX = 0.23 * b;
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    P['arm' + n] = group(P.torso, s * shX, 0.46, 0);
    P['fore' + n] = group(P['arm' + n], 0, -L1, 0);
    P['thigh' + n] = group(P.pelvis, s * 0.098 * Math.min(b, 1.2), -0.04, 0);
    P['shin' + n] = group(P['thigh' + n], 0, -0.42, 0);
  }
  const part = (name, kind, fn) => mesh(`${kind}|${key}`, () => fn(o), P[name]);
  part('pelvis', 'pelvis', pelvisGeo); part('torso', 'torso', torsoGeo); part('head', 'head', headGeo);
  for (const n of ['L', 'R']) {
    part('arm' + n, 'arm', armGeo); part('fore' + n, 'fore', foreGeo);
    part('thigh' + n, 'thigh', thighGeo); part('shin' + n, 'shin', shinGeo);
  }

  const armorMeshes = { head: null, torso: null, arms: [], legs: [] };
  const akey = `${teamName}|${b}|${role === 'hero' ? 'h' : ''}`;
  if (armor.head) armorMeshes.head = mesh(`helm|${armor.head}|${akey}`, () => helmetGeo(o, armor.head), P.head);
  if (armor.torso) armorMeshes.torso = mesh(`cuir|${armor.torso}|${akey}`, () => torsoArmorGeo(o, armor.torso), P.torso);
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    if (armor.arms >= 2) armorMeshes.arms.push(mesh(`paul|${s}|${akey}`, () => armArmorGeo(o, armor.arms, 'arm', s), P['arm' + n]));
    if (armor.arms) armorMeshes.arms.push(mesh(`brace|${armor.arms}|${akey}`, () => armArmorGeo(o, armor.arms, 'fore', s), P['fore' + n]));
    if (armor.legs) armorMeshes.legs.push(mesh(`greave|${armor.legs}|${akey}`, () => greaveGeo(o, armor.legs), P['shin' + n]));
  }

  const wname = opts.weapon ?? def.weapon ?? 'none';
  const wkind = wname === 'club' && role === 'ngo' ? 'staff' : wname;
  const big = role === 'axe' ? 1.18 : 1;
  const handR = group(P.foreR, 0, -L2, 0), handL = group(P.foreL, 0, -L2, 0);
  let weapon = null, offWeapon = null, shield = null;
  const tip = new THREE.Object3D();
  if (wkind !== 'none' && TIP[wkind]) {
    const wk = () => weaponGeo(wkind, team);
    if (wkind === 'bow') weapon = mesh(`w|bow|${teamName}`, wk, handL);
    else weapon = mesh(`w|${wkind}|${teamName}`, wk, handR);
    weapon.scale.setScalar(big);
    tip.position.set(0, wkind === 'bow' ? 0 : TIP[wkind], wkind === 'bow' ? 0.1 : 0);
    weapon.add(tip);
    if (wkind === 'twin') offWeapon = mesh(`w|twin|${teamName}`, wk, handL);
  } else { tip.position.set(0, -0.05, 0); handR.add(tip); }
  if (opts.shield && wkind !== 'twin' && wkind !== 'bow') shield = mesh(`shield|${teamName}`, () => shieldGeo(team), handL);
  const twoHand = !shield && (wkind === 'spear' || wkind === 'ngao' || wkind === 'axe' || wkind === 'staff');
  const polearm = wkind === 'spear' || wkind === 'ngao' || wkind === 'staff';

  const anchor = (name, x, y, z) => { const a = new THREE.Object3D(); a.position.set(x, y, z); P[name].add(a); return a; };
  const gaps = {
    neck: anchor('torso', 0, 0.545, 0.072), neckBack: anchor('torso', 0, 0.55, -0.072),
    armpitL: anchor('torso', 0.175 * b, 0.385, 0.03), armpitR: anchor('torso', -0.175 * b, 0.385, 0.03),
    elbowL: anchor('foreL', 0, 0, 0.05 * b), elbowR: anchor('foreR', 0, 0, 0.05 * b),
    groin: anchor('pelvis', 0, -0.11, 0.13 * b),
    kneeBackL: anchor('shinL', 0, 0, -0.065 * b), kneeBackR: anchor('shinR', 0, 0, -0.065 * b),
    eye: anchor('head', -0.042, 0.15, 0.125),
  };

  const cur = new Float32Array(N), tgt = new Float32Array(N);
  let started = false, clock = (seed % 97) * 0.37, phase = seed % 7, gait = 0;
  const severed = new Set();

  function target(p) {
    const action = p.action || 'idle', dir = GUARD[p.dir] ? p.dir : 'right', t = clamp(p.t ?? 0, 0, 1);
    const br = Math.sin(clock * 2.1) * 0.008;
    // relaxed stance
    put(tgt, PP, 0, 0.9, 0); put(tgt, PR, 0, 0, 0); put(tgt, TR, br, 0, 0); put(tgt, HR, 0, 0, 0);
    if (polearm) { put(tgt, RH, -0.1, -0.3, 0.2); put(tgt, WD, -0.04, 1, 0.06); }
    else if (wkind === 'axe') { put(tgt, RH, -0.08, -0.38, 0.22); put(tgt, WD, -0.5, 0.75, 0.3); }
    else { put(tgt, RH, -0.09, -0.52, 0.08); put(tgt, WD, -0.18, -0.45, 0.88); }
    put(tgt, RP, -0.5, 0, -1); put(tgt, LP, 0.5, 0, -1);
    put(tgt, LH, shield ? 0.04 : 0.07, shield ? -0.38 : -0.55, shield ? 0.22 : 0.04);
    put(tgt, SN, 0.35, 0, 0.94);
    put(tgt, TL, -0.03, 0, 0.04); put(tgt, TRt, -0.03, 0, -0.04); tgt[SL] = tgt[SR] = 0.06;

    let fight = false, grip = twoHand;
    const stance = (k = 1) => { put(tgt, TL, -0.38 * k, 0, 0.1); put(tgt, TRt, 0.2 * k, 0, -0.13); tgt[SL] = 0.5 * k; tgt[SR] = 0.32 * k; tgt[PP + 1] = 0.9 - 0.03 * k; fight = true; };
    const key_ = k => { put3(tgt, RH, k.rh); put3(tgt, WD, k.wd); put3(tgt, TR, k.tr); tgt[HR + 1] = -k.tr[1] * 0.8; if (k.rp) put3(tgt, RP, k.rp); };
    const freeHand = () => { put(tgt, LH, 0.02, -0.2, 0.34); if (shield) put(tgt, SN, 0.15, 0.05, 1); };

    switch (action) {
      case 'guard': {
        const k = GUARD[dir];
        stance(dir === 'down' ? 1.25 : 0.9); put3(tgt, RH, k.rh); put3(tgt, WD, k.wd); put3(tgt, TR, k.tr); put3(tgt, LH, k.lh); put3(tgt, SN, k.sn);
        if (!shield && !twoHand && !offWeapon) put(tgt, LH, 0.03, -0.32, 0.25);
        put(tgt, RP, -1, -0.5, 0);
        break;
      }
      case 'windup':
        stance(dir === 'down' ? 1.3 : 1); freeHand();
        key_(mixK(WIND[dir], WIND[dir], 0));
        { const sh = t * 0.04; tgt[RH + 1] += dir === 'up' ? sh : 0; tgt[RH] += dir === 'right' ? -sh : dir === 'left' ? sh : 0; }
        break;
      case 'strike': {
        stance(1.15); freeHand(); grip = twoHand;
        const k = t < 0.5 ? mixK(WIND[dir], MID[dir], t * 2) : mixK(MID[dir], END[dir], (t - 0.5) * 2);
        key_(k); put(tgt, LH, 0.2, -0.3, 0.12);
        break;
      }
      case 'thrustWindup':
        stance(1); freeHand();
        put(tgt, RH, -0.13 + THR_X[dir], -0.14 + THR_Y[dir] * 0.85, -0.2);
        put(tgt, WD, 0.14 - THR_X[dir] * 0.6, -THR_Y[dir] * 0.75, 1);
        put(tgt, TR, 0.02, -0.55, 0); tgt[HR + 1] = 0.45; put(tgt, RP, -0.4, 0.3, -1);
        break;
      case 'thrust': {
        stance(1.4); const k = smooth(clamp(t * 1.8, 0, 1));
        put3(tgt, RH, mix3([-0.13 + THR_X[dir], -0.14 + THR_Y[dir] * 0.85, -0.2], [0.17 + THR_X[dir] * 0.5, THR_Y[dir] * 0.8, 0.54], k));
        put(tgt, WD, 0.04, -THR_Y[dir] * 0.25, 1);
        put(tgt, TR, 0.05 + 0.27 * k, -0.55 + 0.9 * k, 0); tgt[HR + 1] = 0.45 - 0.7 * k; tgt[HR] = -0.15 * k;
        put(tgt, LH, 0.24, -0.3, -0.05); tgt[TL] = -0.38 - 0.35 * k;
        break;
      }
      case 'recover': {
        stance(1 - 0.3 * t); freeHand();
        const rest = K([-0.1, -0.3, 0.26], [-0.1, 0.55, 0.8], [0, 0, 0]);
        key_(mixK({ ...END[dir] }, rest, smooth(t)));
        break;
      }
      case 'stagger':
        put(tgt, TL, 0.35, 0, 0.18); put(tgt, TRt, -0.45, 0, -0.18); tgt[SL] = 0.35; tgt[SR] = 0.8;
        put(tgt, PP, 0, 0.83, -0.14); put(tgt, TR, -0.45, 0.25, 0.28); put(tgt, HR, -0.35, 0.2, 0.25);
        put(tgt, RH, -0.46, 0.05, 0.02); put(tgt, WD, -0.7, -0.55, -0.3); put(tgt, LH, 0.42, 0.2, 0.08); put(tgt, SN, 0.7, 0.6, 0.3);
        fight = true; grip = false;
        break;
      case 'down': case 'dead': {
        const alive = action === 'down', w = alive ? Math.sin(clock * 7) : 0, w2 = alive ? Math.sin(clock * 5.3 + 2) : 0;
        put(tgt, PP, 0, 0.2, 0); put(tgt, PR, -PI / 2, 0, 0);
        put(tgt, TR, alive ? 0.1 + w * 0.06 : 0, w2 * 0.15, 0); put(tgt, HR, alive ? 0.45 : -0.05, alive ? w * 0.25 : 0.7, 0);
        put(tgt, RH, -0.45, -0.22 + w * 0.08, alive ? 0.12 + w2 * 0.08 : -0.05); put(tgt, WD, -0.75, -0.65, 0);
        put(tgt, LH, alive ? 0.2 : 0.45, alive ? 0.02 + w2 * 0.1 : 0.12, alive ? 0.3 : -0.05); put(tgt, SN, 0.2, 0, 1);
        put(tgt, RP, -0.3, -0.2, -1); put(tgt, LP, 0.3, -0.2, -1);
        put(tgt, TL, alive ? -0.85 + w * 0.45 : -0.05, 0, alive ? 0.2 : 0.2); put(tgt, TRt, alive ? -0.45 - w * 0.45 : 0, 0, alive ? -0.2 : -0.16);
        tgt[SL] = alive ? 1.3 - w * 0.5 : 0.08; tgt[SR] = alive ? 0.9 + w * 0.5 : 0.25;
        grip = false;
        break;
      }
      case 'kneel': {
        const w = Math.sin(clock * 3) * 0.03;
        put(tgt, PP, 0, 0.6, 0); put(tgt, TL, 0, 0, 0.05); put(tgt, TRt, 0, 0, -0.05); tgt[SL] = tgt[SR] = 1.57;
        put(tgt, TR, 0.22 + w, 0, 0); put(tgt, HR, 0.3, 0, 0);
        put(tgt, RH, 0.19, -0.1, 0.3); put(tgt, LH, -0.19, -0.1, 0.3); put(tgt, WD, -0.9, -0.1, 0.2);
        put(tgt, RP, -0.4, -1, 0); put(tgt, LP, 0.4, -1, 0); grip = false;
        break;
      }
      case 'cower': {
        const w = Math.sin(clock * 17) * 0.02;
        put(tgt, PP, 0, 0.52, -0.1); put(tgt, TL, -1.6, 0, 0.14); put(tgt, TRt, -1.45, 0, -0.14); tgt[SL] = 2.15; tgt[SR] = 2.05;
        put(tgt, TR, 0.75 + w, w * 2, 0); put(tgt, HR, 0.35, w * 5, 0);
        put(tgt, RH, 0.13, 0.27, 0.22 + w); put(tgt, LH, -0.13, 0.3, 0.2 - w); put(tgt, WD, -0.8, -0.2, -0.5); put(tgt, SN, 0, 0.8, 0.6);
        put(tgt, RP, -1, 0, 0.2); put(tgt, LP, 1, 0, 0.2); grip = false;
        break;
      }
      case 'run_panic': {
        const w = Math.sin(clock * 11), w2 = Math.cos(clock * 11);
        put(tgt, TR, 0.22, w * 0.18, w2 * 0.08); put(tgt, HR, -0.2, Math.sin(clock * 2.7) * 0.7, 0);
        put(tgt, RH, -0.24, 0.3 + w * 0.14, 0.14 + w2 * 0.1); put(tgt, LH, 0.24, 0.3 - w * 0.14, 0.14 - w2 * 0.1);
        put(tgt, RP, -1, -0.3, 0); put(tgt, LP, 1, -0.3, 0); put(tgt, WD, -0.5, 0.6, -0.6); grip = false;
        break;
      }
      case 'aimBow': {
        stance(0.8); grip = false;
        put(tgt, TR, 0, -0.75, 0); tgt[HR + 1] = 0.75;
        put(tgt, LH, -0.12, 0.04, 0.55);
        put(tgt, RH, 0.33 - 0.3 * t, 0.07, 0.36 - 0.34 * t); put(tgt, RP, -1, 0.2, -0.4); put(tgt, WD, 0.3, 0, 1);
        break;
      }
      case 'holdHead':
        put(tgt, LH, 0.14, 0.45, 0.24); put(tgt, LP, 1, -0.2, 0); put(tgt, HR, -0.15, 0.2, 0); put(tgt, TR, -0.08, 0.1, 0); put(tgt, SN, 0.9, 0, 0.3); grip = false;
        break;
      case 'work': {
        const w = (Math.sin(clock * 4.5) + 1) / 2;
        put(tgt, TL, -0.5, 0, 0.12); put(tgt, TRt, -0.05, 0, -0.14); tgt[SL] = 0.55; tgt[SR] = 0.35; put(tgt, PP, 0, 0.89, 0);
        put(tgt, TR, 0.5 - w * 0.15, 0, 0); put(tgt, HR, 0.1, 0, 0);
        put(tgt, RH, 0.04, -0.34 + w * 0.3, 0.36); put(tgt, LH, -0.06, -0.38 + w * 0.12, 0.34); put(tgt, WD, 0, -0.4 + w * 0.8, 0.9); grip = false;
        break;
      }
      case 'taunt': {
        const w = Math.sin(clock * 6);
        put(tgt, TL, -0.15, 0, 0.24); put(tgt, TRt, -0.05, 0, -0.24); tgt[SL] = 0.3; tgt[SR] = 0.2; put(tgt, PP, 0, 0.86 + Math.abs(w) * 0.02, 0);
        put(tgt, TR, -0.14, w * 0.12, 0); put(tgt, HR, -0.2, 0, 0);
        put(tgt, RH, -0.18, 0.38 + w * 0.09, 0.1); put(tgt, WD, -0.25, 1, 0.1); put(tgt, RP, -1, 0, 0);
        put(tgt, LH, 0.34, -0.12, 0.28 + w * 0.08); put(tgt, SN, 0.3, 0, 1); grip = false;
        break;
      }
      default:
        if (grip) put(tgt, TR, br, 0, 0);
    }

    // second hand on the shaft
    if (grip) {
      const n = Math.hypot(tgt[WD], tgt[WD + 1], tgt[WD + 2]) || 1;
      const off = wkind === 'axe' ? -0.2 : action === 'idle' ? -0.24 : action.startsWith('thrust') ? 0.3 : -0.22;
      put(tgt, LH, tgt[RH] - 2 * shX + tgt[WD] / n * off, tgt[RH + 1] + tgt[WD + 1] / n * off, tgt[RH + 2] + tgt[WD + 2] / n * off);
      put(tgt, LP, 0.6, -0.8, -0.2);
      if (action === 'idle') put(tgt, LH, 0.07, -0.55, 0.04);
    }

    // riding: origin of the rig is the seat
    if (p.mounted) {
      const ele = p.mounted === 'elephant';
      tgt[PP + 1] = 0.11; tgt[PP + 2] = 0;
      put(tgt, TL, ele ? -1.4 : -1.15, ele ? 0.2 : 0.1, ele ? 1.0 : 0.82); put(tgt, TRt, ele ? -1.4 : -1.15, ele ? -0.2 : -0.1, ele ? -1.0 : -0.82);
      tgt[SL] = tgt[SR] = ele ? 1.5 : 1.2;
    } else if (severed.has('shinL') || severed.has('shinR')) {
      if (action !== 'down' && action !== 'dead') {          // lost a leg: down on the stump(s)
        const both = severed.has('shinL') && severed.has('shinR');
        tgt[PP + 1] = severed.has('thighL') && severed.has('thighR') ? 0.17 : both ? 0.52 : 0.5;
        for (const [n, i, k] of [['L', TL, SL], ['R', TRt, SR]]) {
          if (severed.has('shin' + n) || both) { tgt[i] = 0; tgt[k] = 1.5; }
          else { tgt[i] = -1.45; tgt[k] = 1.45; }
        }
        tgt[TR] += 0.18; tgt[TR + 2] += severed.has('shinL') ? 0.12 : -0.12;
      }
    }
    return fight;
  }

  function pose(p = {}, dt = 0.016) {
    clock += dt;
    const action = p.action || 'idle';
    target(p);
    const rate = action === 'strike' || action === 'thrust' ? 34 : action === 'down' || action === 'dead' ? 8 : 15;
    const k = started ? 1 - Math.exp(-rate * Math.max(0, dt)) : 1;
    started = true;
    for (let i = 0; i < N; i++) cur[i] += (tgt[i] - cur[i]) * k;

    const speed = p.speed || 0;
    const lame = severed.has('shinL') || severed.has('shinR');
    const canWalk = !p.mounted && !lame && !['down', 'dead', 'kneel', 'cower'].includes(action);
    gait += ((canWalk ? clamp(speed / 1.2, 0, 1) : 0) - gait) * (1 - Math.exp(-10 * dt));
    if (speed > 0.05) phase += dt * Math.PI * 2 * speed / (1.15 + speed * 0.3);
    const run = clamp((speed - 1.8) / 3, 0, 1), side = clamp(p.side || 0, -1, 1);
    const s = Math.sin(phase), c = Math.cos(phase), amp = (0.42 + 0.45 * run) * gait * (1 - Math.abs(side) * 0.6);

    P.pelvis.position.set(cur[PP], cur[PP + 1] + Math.abs(c) * (0.035 + 0.05 * run) * gait, cur[PP + 2]);
    P.pelvis.rotation.set(cur[PR], cur[PR + 1], cur[PR + 2]);
    P.torso.rotation.set(cur[TR] + 0.22 * run * gait, cur[TR + 1] + s * 0.09 * gait, cur[TR + 2]);
    P.head.rotation.set(cur[HR] - 0.12 * run * gait, cur[HR + 1], cur[HR + 2]);
    P.thighL.rotation.set(cur[TL] * (1 - gait * 0.6) - s * amp, cur[TL + 1], cur[TL + 2] + side * s * 0.28 * gait);
    P.thighR.rotation.set(cur[TRt] * (1 - gait * 0.6) + s * amp, cur[TRt + 1], cur[TRt + 2] + side * s * 0.28 * gait);
    P.shinL.rotation.x = cur[SL] * (1 - gait * 0.5) + Math.max(0, c) * (0.8 + 0.9 * run) * gait;
    P.shinR.rotation.x = cur[SR] * (1 - gait * 0.5) + Math.max(0, -c) * (0.8 + 0.9 * run) * gait;

    // arm swing only when relaxed
    const swing = action === 'idle' && !twoHand ? s * 0.2 * gait : 0;
    cur[RH + 2] -= swing; cur[LH + 2] += swing;
    solveArm(P.armR, P.foreR, cur, RH, RP);
    solveArm(P.armL, P.foreL, cur, LH, LP);
    cur[RH + 2] += swing; cur[LH + 2] -= swing;

    if (weapon && wkind !== 'bow') aim(weapon, P.armR, P.foreR, cur[WD], cur[WD + 1], cur[WD + 2]);
    if (wkind === 'bow' && weapon) {
      if (action === 'aimBow') aim(weapon, P.armL, P.foreL, 0.62, 0, 0.78, true);
      else aim(weapon, P.armL, P.foreL, 0.1, 1, 0.35);
    }
    if (offWeapon) aim(offWeapon, P.armL, P.foreL, -cur[WD] * 0.6, action === 'guard' ? cur[WD + 1] : 0.5, 0.6);
    if (shield) {
      aim(shield, P.armL, P.foreL, cur[SN], cur[SN + 1], cur[SN + 2], true);
      shield.position.set(cur[SN], cur[SN + 1], cur[SN + 2]).normalize().multiplyScalar(0.075)
        .applyQuaternion(_qa.copy(P.armL.quaternion).multiply(P.foreL.quaternion).invert());
    }
  }

  function sever(name) {
    const info = LIMBS[name];
    if (!info || severed.has(name)) return null;
    const limb = P[name];
    root.updateWorldMatrix(true, true);
    const own = capMesh(info.r * b, false);              // cap on the flying piece
    limb.add(own);
    const was = limb.visible;
    limb.visible = true;
    const out = detachCopies([limb]);
    limb.visible = was;
    limb.remove(own);
    limb.visible = false;
    for (const n of info.sub) severed.add(n);
    const stump = capMesh(info.r * b * 1.05, info.side);
    stump.position.copy(limb.position);
    if (info.side) stump.position.x -= Math.sign(limb.position.x) * 0.012;
    limb.parent.add(stump);
    return out;
  }

  function dropArmor(zone) {
    const list = [].concat(armorMeshes[zone] || []).filter(m => {
      for (let n = m; n && n !== root; n = n.parent) if (!n.visible && !(n === P.head && !severed.has('head'))) return false;
      return true;
    });
    if (!list.length) return null;
    const out = detachCopies(list);
    for (const m of list) m.visible = false;
    return out;
  }

  const rig = {
    root, height: 1.75 * scale, scale, role, team: teamName, parts: P, armorMeshes, gaps, severed,
    weapon, shield, weaponTip: tip, handL, handR,
    sever, dropArmor, pose,
    setEye(on) { if (!severed.has('head')) P.head.visible = !on; },
    dispose() { root.removeFromParent(); },           // geometry & material are shared/cached
  };
  pose({ action: 'idle' }, 0);
  return rig;
}

// ---------------------------------------------------------------- horse
export function createHorse(o = {}) {
  const t = TEAMS[o.team] || TEAMS.neutral, tn = TEAMS[o.team] ? o.team : 'neutral', v = Math.abs(o.seed ?? 0) % 4;
  const coat = [0x6b3f22, 0x2c2320, 0x9a6a3c, 0xd8d0c0][v], mane = v === 3 ? 0x8d857a : 0x1b120c;
  const root = new THREE.Group(), fall = group(root), tilt = group(fall, 0, 1.0, -0.55), body = group(tilt, 0, 0, 0.55);
  mesh(`horse|body|${tn}|${v}`, () => {
    const g = [cyl(0.3, 0.33, 0.95, 8, coat, 0, 0.12, 0, PI / 2), ball(0.34, coat, 0, 0.13, -0.47), ball(0.32, coat, 0, 0.14, 0.45),
      box(0.6, 0.035, 0.62, t.main, 0, 0.44, 0), box(0.62, 0.04, 0.05, t.trim, 0, 0.445, 0.31), box(0.62, 0.04, 0.05, t.trim, 0, 0.445, -0.31),
      box(0.34, 0.08, 0.4, DWOOD, 0, 0.48, 0.0), box(0.3, 0.1, 0.06, t.trim, 0, 0.55, 0.2), box(0.32, 0.12, 0.06, t.trim, 0, 0.56, -0.2),
      rod([0, 0.3, -0.74], [0, -0.05, -1.0], 0.075, 0.09, mane), rod([0, -0.05, -1.0], [0, -0.45, -0.98], 0.09, 0.015, mane)];
    for (const s of [-1, 1]) {
      g.push(box(0.035, 0.42, 0.55, t.main, s * 0.33, 0.22, 0), box(0.045, 0.05, 0.56, t.trim, s * 0.34, 0.02, 0), ring(0.07, 0.012, IRON, s * 0.39, -0.12, 0.08, 0, PI / 2));
      for (let i = 0; i < 5; i++) g.push(cone(0.03, 0.09, 4, t.trim, s * 0.345, -0.05, -0.22 + i * 0.11, PI));
    }
    return g;
  }, body);
  const neck = group(body, 0, 0.28, 0.6);
  mesh(`horse|neck|${tn}|${v}`, () => {
    const g = [rod([0, -0.1, -0.05], [0, 0.55, 0.32], 0.21, 0.12, coat, 8), rod([0, 0.62, 0.27], [0, 0.36, 0.68], 0.13, 0.075, coat, 7),
      ball(0.078, 0x3a2a22, 0, 0.36, 0.68), ring(0.095, 0.014, t.main, 0, 0.45, 0.54, 0.55), box(0.09, 0.12, 0.02, t.trim, 0, 0.62, 0.42, -0.95)];
    for (let i = 0; i < 6; i++) g.push(box(0.05, 0.2, 0.1, mane, 0, 0.1 + i * 0.11, -0.14 + i * 0.072, 0.5));
    for (const s of [-1, 1]) g.push(cone(0.04, 0.14, 4, coat, s * 0.075, 0.73, 0.27), box(0.02, 0.03, 0.04, BLACK, s * 0.11, 0.57, 0.4));
    return g;
  }, neck);
  const legs = [];
  for (const [x, z, ph] of [[0.2, 0.46, 0], [-0.2, 0.46, PI], [0.2, -0.48, PI * 1.5], [-0.2, -0.48, PI * 0.5]]) {
    const up = group(body, x, 0.0, z), low = group(up, 0, -0.5, 0);
    mesh(`horse|leg|${v}`, () => [cyl(0.12, 0.065, 0.55, 7, coat, 0, -0.24, 0)], up);
    mesh(`horse|shin|${v}`, () => [ball(0.068, coat, 0, 0, 0), cyl(0.058, 0.048, 0.44, 6, coat, 0, -0.22, 0), cyl(0.06, 0.085, 0.1, 7, 0x1c1612, 0, -0.45, 0.01)], low);
    legs.push({ up, low, ph, front: z > 0 });
  }
  const seat = new THREE.Object3D(); seat.position.set(0, 0.51, 0); body.add(seat);
  let phase = 0, clock = 0, rear = 0, dead = 0;
  return {
    root, seat, height: 1.9,
    pose(p = {}, dt = 0.016) {
      clock += dt;
      const sp = p.speed || 0, a = p.action || 'idle', k = 1 - Math.exp(-7 * dt);
      rear += ((a === 'rear' ? 1 : 0) - rear) * k;
      dead += ((a === 'fall' ? 1 : 0) - dead) * k * 0.7;
      if (sp > 0.05) phase += dt * sp * 2.2;
      const g = clamp(sp / 2, 0, 1), run = clamp((sp - 3) / 4, 0, 1);
      for (const l of legs) {
        const ph = phase + (run > 0.5 ? (l.front ? 0 : PI * 0.8) + (l.ph % PI) * 0.15 : l.ph);
        let u = -Math.sin(ph) * (0.35 + 0.35 * run) * g, w = Math.max(0, Math.cos(ph)) * (0.9 + 0.5 * run) * g * (l.front ? 1 : -0.7);
        if (rear > 0.01) {
          if (l.front) { u = u * (1 - rear) + rear * (-1.0 + Math.sin(clock * 9 + l.up.position.x * 9) * 0.3); w = w * (1 - rear) + rear * 1.7; }
          else { u = u * (1 - rear) + rear * 0.75; w *= 1 - rear; }
        }
        l.up.rotation.x = u + dead * (l.front ? -0.5 : 0.4);
        l.low.rotation.x = w + dead * (l.front ? 1.0 : -0.6);
      }
      tilt.rotation.x = -rear * 0.75;
      tilt.position.y = 1.0 + Math.abs(Math.cos(phase)) * 0.07 * g + rear * 0.02;
      neck.rotation.x = Math.sin(phase * 2) * 0.07 * g + Math.sin(clock * 1.3) * 0.04 * (1 - g) + run * 0.25 + rear * 0.3 + dead * 0.6;
      fall.rotation.z = dead * 1.45;
      fall.position.y = dead * 0.3;
    },
    dispose() { root.removeFromParent(); },
  };
}

// ---------------------------------------------------------------- war elephant
export function createElephant({ team, armored = true, howdah = false } = {}) {
  const tn = TEAMS[team] ? team : 'neutral', t = TEAMS[tn];
  const skin = 0x6f6a68, dk = 0x55504f, ivory = 0xf1e7c8;
  const root = new THREE.Group(), fall = group(root), tilt = group(fall, 0, 1.45, -0.75), body = group(tilt, 0, 0, 0.75);
  mesh(`ele|body|${tn}|${+armored}|${+howdah}`, () => {
    const g = [ball(0.85, skin, 0, 0.35, 0.1, 0, 0, 0, 0.95, 0.95, 1.25), ball(0.75, skin, 0, 0.3, -0.55, 0, 0, 0, 0.95, 0.95, 1),
      ball(0.55, skin, 0, 0.55, 0.85), rod([0, 0.55, -1.22], [0, -0.45, -1.38], 0.07, 0.025, dk), gem(0.08, BLACK, 0, -0.5, -1.38)];
    if (armored) {
      g.push(cyl(0.84, 0.84, 1.25, 12, t.main, 0, 0.36, -0.15, PI / 2, 0, 0, 1, 1, 1));
      for (const z of [-0.79, 0.49]) g.push(ring(0.845, 0.035, t.trim, 0, 0.36, z));
      g.push(ring(0.86, 0.02, t.trim, 0, 0.36, -0.15));
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.push(cone(0.06, 0.2, 4, t.trim, s * 0.8, 0.02, -0.7 + i * 0.22, PI), gem(0.055, GOLD, s * 0.83, -0.12, -0.7 + i * 0.22));
    }
    if (howdah) {
      g.push(box(1.0, 0.12, 0.95, DWOOD, 0, 1.23, -0.25), box(1.05, 0.06, 1.0, t.trim, 0, 1.31, -0.25));
      for (const s of [-1, 1]) {
        g.push(box(0.05, 0.3, 0.95, t.main, s * 0.5, 1.45, -0.25), box(0.07, 0.05, 1.0, t.trim, s * 0.5, 1.62, -0.25));
        for (const z of [-0.7, 0.2]) g.push(rod([s * 0.5, 1.28, z], [s * 0.52, 1.82, z], 0.035, 0.02, t.trim));
      }
      g.push(box(0.95, 0.32, 0.05, t.main, 0, 1.46, -0.72), box(1.0, 0.05, 0.07, t.trim, 0, 1.63, -0.72));
    }
    return g;
  }, body);
  const head = group(body, 0, 0.75, 1.15);
  mesh(`ele|head|${tn}|${+armored}`, () => {
    const g = [ball(0.48, skin, 0, 0.08, 0.15, 0, 0, 0, 0.95, 1.05, 0.95), ball(0.22, skin, -0.16, 0.45, 0.14), ball(0.22, skin, 0.16, 0.45, 0.14), ball(0.3, skin, 0, -0.22, 0.34)];
    for (const s of [-1, 1]) g.push(box(0.07, 0.06, 0.05, BLACK, s * 0.34, 0.12, 0.49),
      rod([s * 0.22, -0.3, 0.4], [s * 0.36, -0.72, 0.82], 0.085, 0.065, ivory), rod([s * 0.36, -0.72, 0.82], [s * 0.34, -0.62, 1.28], 0.065, 0.035, ivory), rod([s * 0.34, -0.62, 1.28], [s * 0.26, -0.38, 1.5], 0.035, 0.004, ivory),
      ring(0.092, 0.022, t.trim, s * 0.28, -0.48, 0.58, 0.85, s * 0.3));
    if (armored) {
      g.push(box(0.42, 0.55, 0.06, t.main, 0, 0.24, 0.6, -0.22), box(0.47, 0.06, 0.08, t.trim, 0, 0.51, 0.54, -0.22), box(0.07, 0.6, 0.08, t.trim, 0, 0.2, 0.63, -0.22), gem(0.1, t.trim, 0, 0.32, 0.67),
        cone(0.09, 0.3, 6, t.trim, 0, 0.76, 0.2));
      for (let i = 0; i < 5; i++) g.push(cone(0.05, 0.17, 4, t.trim, (i - 2) * 0.1, -0.1, 0.65, PI));
    }
    return g;
  }, head);
  const ears = [-1, 1].map(s => {
    const e = group(head, s * 0.38, 0.22, -0.02);
    mesh(`ele|ear|${s}`, () => [cyl(0.42, 0.42, 0.05, 9, dk, s * 0.27, -0.13, 0, PI / 2, 0, 0, 0.82, 1, 1.15), cyl(0.3, 0.3, 0.06, 9, 0x8a6660, s * 0.25, -0.15, 0, PI / 2, 0, 0, 0.82, 1, 1.15)], e);
    return e;
  });
  const trunk = [];
  let par = head, at = [0, -0.24, 0.55];
  [[0.2, 0.15, 0.55], [0.15, 0.1, 0.5], [0.1, 0.06, 0.45]].forEach(([r0, r1, len], i) => {
    const seg = group(par, ...at);
    mesh(`ele|trunk|${i}|${+armored}`, () => {
      const g = [cyl(r0, r1, len, 8, skin, 0, -len / 2, 0), ball(r0, skin, 0, 0, 0)];
      if (armored && i === 0) g.push(ring(0.17, 0.025, GOLD, 0, -0.35, 0, PI / 2));
      return g;
    }, seg);
    trunk.push(seg); par = seg; at = [0, -len, 0];
  });
  const legs = [];
  for (const [x, z, ph] of [[0.48, 0.65, 0], [-0.48, 0.65, PI], [0.5, -0.75, PI * 1.5], [-0.5, -0.75, PI * 0.5]]) {
    const up = group(body, x, 0.0, z);
    mesh(`ele|leg|${+armored}`, () => {
      const g = [cyl(0.29, 0.21, 1.4, 9, skin, 0, -0.68, 0), cyl(0.22, 0.25, 0.16, 9, dk, 0, -1.37, 0)];
      for (let i = -1; i <= 1; i++) g.push(box(0.09, 0.08, 0.05, ivory, i * 0.12, -1.41, 0.23));
      if (armored) g.push(ring(0.23, 0.03, GOLD, 0, -1.12, 0, PI / 2), ball(0.07, GOLD, 0, -1.2, 0.25));
      return g;
    }, up);
    legs.push({ up, ph, front: z > 0, x });
  }
  const seat = new THREE.Object3D(); seat.position.set(0, 1.27, 0.8); body.add(seat);
  const howdahSeat = new THREE.Object3D(); howdahSeat.position.set(0, 1.45, -0.3); body.add(howdahSeat);
  let phase = 0, clock = 0, rear = 0, push = 0, dead = 0;
  return {
    root, seat, howdahSeat, height: 3.0,
    pose(p = {}, dt = 0.016) {
      clock += dt;
      const sp = p.speed || 0, a = p.action || 'idle', k = 1 - Math.exp(-6 * dt);
      rear += ((a === 'rear' ? 1 : 0) - rear) * k;
      push += ((a === 'push' ? 1 : 0) - push) * k;
      dead += ((a === 'fall' ? 1 : 0) - dead) * k * 0.55;
      if (sp > 0.05) phase += dt * sp * 1.7;
      const g = clamp(sp / 1.5, 0, 1);
      for (const l of legs) {
        let u = -Math.sin(phase + l.ph) * 0.3 * g;
        let lift = Math.max(0, Math.cos(phase + l.ph)) * 0.16 * g;
        if (l.front) u = u * (1 - rear) + rear * (-0.8 + Math.sin(clock * 6 + l.x * 5) * 0.25);
        else u = u * (1 - rear) + rear * 0.45;
        if (push > 0.01) u = u * (1 - push * 0.7) + push * (l.front ? -0.2 : 0.3);
        l.up.rotation.x = u;
        l.up.position.y = lift;
      }
      const t01 = clamp(p.t ?? (Math.sin(clock * 5) + 1) / 2, 0, 1);
      tilt.rotation.x = -rear * 0.45 + push * 0.08;
      tilt.position.y = 1.45 + Math.abs(Math.cos(phase)) * 0.05 * g - push * 0.05;
      tilt.position.z = -0.75 + push * t01 * 0.35;
      head.rotation.x = Math.sin(clock * 1.1) * 0.04 + push * (0.3 - t01 * 0.65) - rear * 0.15;
      head.rotation.y = Math.sin(clock * 0.7) * 0.06 * (1 - push) + push * Math.sin(t01 * PI) * 0.15;
      ears.forEach((e, i) => { e.rotation.y = (i ? -1 : 1) * (0.15 + Math.sin(clock * 2.3) * 0.18 + rear * 0.3 + push * 0.25); });
      trunk[0].rotation.x = 0.12 - rear * 1.6 - push * 1.1 + Math.sin(clock * 1.4) * 0.1;
      trunk[1].rotation.x = -0.1 - rear * 0.7 - push * 0.6 + Math.sin(clock * 1.4 - 0.8) * 0.14;
      trunk[2].rotation.x = -0.35 - push * 0.5 + Math.sin(clock * 1.4 - 1.6) * 0.2;
      fall.rotation.z = dead * 1.4;
      fall.position.y = dead * 0.75;
    },
    dispose() { root.removeFromParent(); },
  };
}

// ---------------------------------------------------------------- small animals
const ANIMALS = {
  deer: { c: 0xa9672f, y: 0.78, len: 0.8, r: 0.2, leg: 0.68, lr: 0.045, hx: 0.42, hy: 0.14 },
  boar: { c: 0x3a2d28, y: 0.5, len: 0.62, r: 0.27, leg: 0.3, lr: 0.07, hx: 0.4, hy: 0.02 },
  buffalo: { c: 0x45464b, y: 0.95, len: 1.2, r: 0.46, leg: 0.68, lr: 0.11, hx: 0.75, hy: 0.1 },
  monkey: { c: 0x8a6c49, y: 0.38, len: 0.3, r: 0.12, leg: 0.32, lr: 0.035, hx: 0.19, hy: 0.14 },
  chicken: { c: 0x9c3b16, y: 0.3, len: 0.14, r: 0.12, leg: 0.22, lr: 0.014, hx: 0.11, hy: 0.14 },
};
export function createAnimal(kind) {
  const a = ANIMALS[kind] ? kind : 'deer', d = ANIMALS[a];
  const root = new THREE.Group(), body = group(root, 0, d.y, 0);
  mesh(`an|${a}|body`, () => {
    const g = [cyl(d.r, d.r * 0.92, d.len, 8, d.c, 0, 0, 0, PI / 2), ball(d.r * 1.02, d.c, 0, 0, d.len / 2), ball(d.r * 0.98, d.c, 0, 0, -d.len / 2)];
    if (a === 'deer') { g.push(ball(0.11, WHITE, 0, 0.04, -0.54), cone(0.05, 0.18, 5, d.c, 0, 0.14, -0.62, -2.2)); for (let i = 0; i < 12; i++) g.push(gem(0.022, WHITE, (i % 2 ? 1 : -1) * 0.19, 0.04 + (i % 3) * 0.035, -0.3 + i * 0.055)); }
    if (a === 'boar') for (let i = 0; i < 7; i++) g.push(cone(0.045, 0.15, 4, BLACK, 0, 0.28, 0.33 - i * 0.1, -0.4));
    if (a === 'buffalo') g.push(rod([0, 0.15, -1.0], [0, -0.45, -1.08], 0.045, 0.02, d.c), gem(0.07, BLACK, 0, -0.5, -1.08), ball(0.3, d.c, 0, 0.22, 0.45));
    if (a === 'monkey') g.push(rod([0, 0.02, -0.24], [0, 0.22, -0.46], 0.035, 0.028, d.c), rod([0, 0.22, -0.46], [0, 0.5, -0.38], 0.028, 0.02, d.c));
    if (a === 'chicken') { for (let i = -1; i <= 1; i++) g.push(rod([i * 0.03, 0.03, -0.14], [i * 0.08, 0.22, -0.32], 0.035, 0.004, 0x14443c)); for (const s of [-1, 1]) g.push(ball(0.08, 0x7a2a10, s * 0.09, 0.01, -0.02, 0, 0, 0, 0.5, 0.8, 1.3)); }
    return g;
  }, body);
  const head = group(body, 0, d.hy, d.hx);
  mesh(`an|${a}|head`, () => {
    const g = [];
    if (a === 'deer') {
      g.push(rod([0, -0.08, -0.05], [0, 0.36, 0.16], 0.1, 0.06, d.c), ball(0.095, d.c, 0, 0.41, 0.19), rod([0, 0.41, 0.2], [0, 0.35, 0.36], 0.065, 0.035, d.c), gem(0.035, BLACK, 0, 0.35, 0.37));
      for (const s of [-1, 1]) g.push(cone(0.035, 0.15, 4, d.c, s * 0.11, 0.49, 0.14, 0, 0, -s * 0.9), rod([s * 0.04, 0.48, 0.17], [s * 0.18, 0.78, 0.08], 0.02, 0.008, 0xd9c39a), rod([s * 0.11, 0.63, 0.125], [s * 0.1, 0.77, 0.2], 0.013, 0.005, 0xd9c39a), box(0.02, 0.025, 0.02, BLACK, s * 0.085, 0.44, 0.24));
    } else if (a === 'boar') {
      g.push(ball(0.2, d.c, 0, 0, 0.06), cyl(0.085, 0.14, 0.24, 7, d.c, 0, -0.05, 0.25, PI / 2), cyl(0.088, 0.088, 0.04, 7, 0xb4756a, 0, -0.05, 0.38, PI / 2));
      for (const s of [-1, 1]) g.push(cone(0.05, 0.14, 4, d.c, s * 0.12, 0.19, 0.02, 0, 0, -s * 0.4), rod([s * 0.08, -0.09, 0.28], [s * 0.14, 0.03, 0.34], 0.022, 0.004, WHITE), box(0.025, 0.025, 0.02, 0xff5030, s * 0.12, 0.05, 0.2));
    } else if (a === 'buffalo') {
      g.push(ball(0.25, d.c, 0, 0.0, 0.12), rod([0, 0.02, 0.15], [0, -0.3, 0.42], 0.19, 0.12, d.c, 7), ball(0.12, 0x2b2b2e, 0, -0.3, 0.42));
      for (const s of [-1, 1]) g.push(rod([s * 0.14, 0.17, 0.08], [s * 0.52, 0.28, -0.02], 0.065, 0.045, 0xb9ad90), rod([s * 0.52, 0.28, -0.02], [s * 0.6, 0.45, -0.18], 0.045, 0.005, 0xb9ad90), cone(0.07, 0.2, 4, d.c, s * 0.3, 0.02, 0.05, 0, 0, -s * 1.7), box(0.04, 0.04, 0.03, BLACK, s * 0.17, 0.05, 0.32));
    } else if (a === 'monkey') {
      g.push(ball(0.11, d.c, 0, 0.06, 0.03), ball(0.078, 0xd9ad85, 0, 0.045, 0.095));
      for (const s of [-1, 1]) g.push(cyl(0.045, 0.045, 0.025, 7, 0xd9ad85, s * 0.115, 0.08, 0.02, PI / 2), box(0.022, 0.022, 0.015, BLACK, s * 0.032, 0.07, 0.17));
    } else {
      g.push(rod([0, -0.03, -0.01], [0, 0.11, 0.05], 0.055, 0.04, 0xd07a1c), ball(0.052, d.c, 0, 0.13, 0.055), cone(0.022, 0.07, 4, 0xf0b32a, 0, 0.125, 0.125, PI / 2), box(0.015, 0.05, 0.075, RED, 0, 0.195, 0.055), box(0.012, 0.04, 0.02, RED, 0, 0.085, 0.095));
      for (const s of [-1, 1]) g.push(box(0.012, 0.012, 0.012, BLACK, s * 0.046, 0.145, 0.075));
    }
    return g;
  }, head);
  const zz = a === 'chicken' ? 0 : d.len / 2;
  const xx = a === 'chicken' ? 0.05 : d.r * 0.65;
  const spots = a === 'chicken' ? [[xx, 0, 0], [-xx, 0, PI]] : [[xx, zz, 0], [-xx, zz, PI], [xx, -zz, PI], [-xx, -zz, 0]];
  const legs = spots.map(([x, z, ph]) => {
    const l = group(body, x, d.leg - d.y, z);
    mesh(`an|${a}|leg`, () => {
      const c = a === 'chicken' ? 0xe0a32a : d.c;
      const g = [cyl(d.lr * 1.5, d.lr * 0.8, d.leg, 6, c, 0, -d.leg / 2, 0)];
      if (a === 'chicken') g.push(box(0.07, 0.014, 0.09, c, 0, -d.leg + 0.007, 0.025));
      else g.push(cyl(d.lr * 0.95, d.lr * 1.15, d.leg * 0.12, 6, 0x1c1612, 0, -d.leg * 0.94, 0));
      return g;
    }, l);
    return { l, ph };
  });
  let phase = 0, clock = Math.random() * 9, dead = 0;
  return {
    root,
    pose(p = {}, dt = 0.016) {
      clock += dt;
      const sp = p.speed || 0, isDead = p.action === 'dead';
      dead += ((isDead ? 1 : 0) - dead) * (1 - Math.exp(-7 * dt));
      if (sp > 0.05) phase += dt * sp * (a === 'chicken' || a === 'monkey' ? 9 : a === 'buffalo' ? 2.6 : 4);
      const g = isDead ? 0 : clamp(sp, 0, 1);
      for (const { l, ph } of legs) l.rotation.x = Math.sin(phase + ph) * 0.55 * g;
      const graze = !isDead && sp < 0.05 ? Math.max(0, Math.sin(clock * 0.6)) : 0;
      head.rotation.x = graze * (a === 'chicken' ? 1.2 * Math.abs(Math.sin(clock * 7)) : a === 'monkey' ? 0.3 : 1.0) + dead * 0.3;
      body.rotation.z = dead * PI / 2;
      body.position.y = d.y + (d.r * 0.95 - d.y) * dead + Math.abs(Math.sin(phase)) * 0.04 * g;
    },
    dispose() { root.removeFromParent(); },
  };
}

// ---------------------------------------------------------------- war barge
function hullGeo(halfL, halfW, deckY, t) {
  const n = 12, secs = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, w = halfW * Math.max(0.1, Math.pow(1 - Math.pow(Math.abs(u), 2.6), 0.7)), lift = Math.pow(Math.abs(u), 3) * 0.9;
    const z = u * halfL;
    secs.push([[-w, deckY + 0.28 + lift, z], [-w * 0.93, deckY + lift * 0.9, z], [-w * 0.55, -0.12 + lift * 0.7, z], [0, -0.3 + lift * 0.75, z],
      [w * 0.55, -0.12 + lift * 0.7, z], [w * 0.93, deckY + lift * 0.9, z], [w, deckY + 0.28 + lift, z]]);
  }
  const cols = [t.trim, t.main, DWOOD, DWOOD, t.main, t.trim], out = [];
  const tris = (pts, c) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    g.computeVertexNormals();
    out.push(paint(g, c));
  };
  for (let i = 0; i < n; i++) {
    const a = secs[i], b = secs[i + 1];
    for (let j = 0; j < 6; j++) tris([a[j], b[j], a[j + 1], a[j + 1], b[j], b[j + 1], a[j], a[j + 1], b[j], a[j + 1], b[j + 1], b[j]], cols[j]);
    const da = [a[1][0], deckY, a[1][2]], db = [b[1][0], deckY, b[1][2]], ea = [a[5][0], deckY, a[5][2]], eb = [b[5][0], deckY, b[5][2]];
    tris([da, db, ea, ea, db, eb], i % 2 ? WOOD : 0x7d5030);
  }
  return out;
}
export function createBoat({ team, length = 14 } = {}) {
  const tn = TEAMS[team] ? team : 'neutral', t = TEAMS[tn];
  const halfL = length / 2, halfW = clamp(length * 0.11, 0.9, 1.9), deckY = 0.6;
  const root = new THREE.Group(), hull = group(root);
  mesh(`boat|${tn}|${length}`, () => {
    const g = hullGeo(halfL, halfW, deckY, t), z = halfL;
    const chain = (pts, r, c) => { for (let i = 0; i + 1 < pts.length; i++) g.push(rod(pts[i], pts[i + 1], r[i], r[i + 1], c), ball(r[i + 1], c, ...pts[i + 1])); };
    chain([[0, 1.3, z - 0.35], [0, 1.9, z + 0.35], [0, 2.6, z + 0.5], [0, 3.0, z + 0.95]], [0.24, 0.2, 0.15, 0.13], t.trim);   // naga neck
    g.push(box(0.26, 0.22, 0.5, t.trim, 0, 3.08, z + 1.12), box(0.2, 0.07, 0.45, RED, 0, 2.93, z + 1.15, 0.3), cone(0.09, 0.7, 5, t.trim, 0, 3.5, z + 0.85, -0.3));
    for (const s of [-1, 1]) g.push(box(0.05, 0.07, 0.07, BLACK, s * 0.14, 3.14, z + 1.18), cone(0.05, 0.3, 4, WHITE, s * 0.1, 3.3, z + 1.05, -0.6, 0, -s * 0.3));
    for (let i = 0; i < 4; i++) g.push(cone(0.1, 0.4 - i * 0.04, 4, t.main, 0, 1.75 + i * 0.36, z + 0.02 + i * 0.16, -0.9));
    chain([[0, 1.3, -z + 0.3], [0, 2.1, -z - 0.45], [0, 3.0, -z - 0.5], [0, 3.6, -z - 0.15]], [0.2, 0.14, 0.09, 0.02], t.trim);   // stern tail
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) g.push(gem(0.09, t.trim, s * halfW * 0.99, deckY + 0.1, (i - 4) * halfL * 0.13));
    g.push(rod([0, deckY, -halfL * 0.55], [0, deckY + 2.7, -halfL * 0.55], 0.05, 0.035, DWOOD), box(0.03, 0.8, 1.0, t.main, 0, deckY + 2.2, -halfL * 0.55 - 0.52), box(0.04, 0.07, 1.0, t.trim, 0, deckY + 1.8, -halfL * 0.55 - 0.52));
    return g;
  }, hull);
  const count = Math.max(3, Math.floor(length / 2));
  const oars = [-1, 1].map(s => {
    const o = group(hull, s * halfW, deckY + 0.15, 0);
    mesh(`oars|${s}|${length}`, () => {
      const g = [];
      for (let i = 0; i < count; i++) {
        const z = (i / (count - 1) - 0.5) * halfL * 1.2;
        g.push(rod([-s * 0.35, 0.22, z], [s * 1.15, -0.72, z], 0.035, 0.03, WOOD, 5), box(0.45, 0.04, 0.2, DWOOD, s * 1.28, -0.8, z, 0, 0, -s * 0.55));
      }
      return g;
    }, o);
    return o;
  });
  let clock = 0, phase = 0;
  return {
    root, deckY, halfW: halfW * 0.85, halfL: halfL * 0.85,
    pose(dt = 0.016, speed = 0) {
      clock += dt; phase += dt * clamp(Math.abs(speed), 0, 6) * 1.1;
      const g = clamp(Math.abs(speed), 0, 1);
      oars.forEach((o, i) => { o.rotation.y = (i ? 1 : -1) * Math.sin(phase) * 0.3 * g; o.rotation.z = (i ? 1 : -1) * Math.max(0, Math.cos(phase)) * 0.2 * g; });
      // only the hull mesh rolls a little, so riders on the flat deck stay put
      hull.rotation.z = Math.sin(clock * 0.9) * 0.012;
    },
    dispose() { root.removeFromParent(); },
  };
}

// ---------------------------------------------------------------- props
const PROPS = {
  tent: () => {
    const g = [], c = 0xc9b183;
    for (const s of [-1, 1]) g.push(box(0.04, 1.9, 2.4, c, s * 0.68, 0.78, 0, 0, 0, s * 0.72), box(0.06, 0.12, 2.42, RED, s * 1.25, 0.14, 0, 0, 0, s * 0.72),
      rod([0, 0, s * 1.2], [0, 1.55, s * 1.2], 0.035, 0.035, WOOD), cone(0.05, 0.2, 5, GOLD, 0, 1.64, s * 1.2));
    g.push(rod([0, 1.5, -1.25], [0, 1.5, 1.25], 0.035, 0.035, WOOD), box(1.5, 0.04, 2.0, 0x8a6a45, 0, 0.02, 0));
    return g;
  },
  campfire: () => {
    const g = [];
    for (let i = 0; i < 9; i++) g.push(gem(0.11, i % 2 ? 0x77706a : 0x5f5a55, Math.sin(i * 0.7) * 0.42, 0.06, Math.cos(i * 0.7) * 0.42, i, i * 2, 0));
    for (let i = 0; i < 4; i++) g.push(rod([Math.sin(i * 1.57) * 0.34, 0.04, Math.cos(i * 1.57) * 0.34], [-Math.sin(i * 1.57) * 0.05, 0.26, -Math.cos(i * 1.57) * 0.05], 0.05, 0.035, DWOOD));
    g.push(cyl(0.3, 0.3, 0.03, 9, 0x241c18, 0, 0.015, 0));
    return g;
  },
  waterjar: () => [cyl(0.34, 0.2, 0.3, 10, 0x8a4a2a, 0, 0.15, 0), cyl(0.24, 0.34, 0.3, 10, 0x94512e, 0, 0.45, 0), cyl(0.2, 0.2, 0.08, 10, 0x8a4a2a, 0, 0.64, 0),
    ring(0.2, 0.035, 0x5e2f1a, 0, 0.68, 0, PI / 2), cyl(0.175, 0.175, 0.01, 10, 0x3f7f9c, 0, 0.66, 0), ring(0.33, 0.016, 0x5e2f1a, 0, 0.31, 0, PI / 2)],
  cart: () => {
    const g = [box(1.1, 0.1, 1.9, WOOD, 0, 0.7, 0), rod([0, 0.68, 0.9], [0, 0.45, 2.4], 0.06, 0.05, DWOOD), rod([-0.5, 0.45, 2.4], [0.5, 0.45, 2.4], 0.05, 0.05, DWOOD)];
    for (const s of [-1, 1]) {
      g.push(box(0.06, 0.3, 1.9, DWOOD, s * 0.55, 0.9, 0), ring(0.55, 0.06, DWOOD, s * 0.7, 0.6, 0, 0, PI / 2), cyl(0.1, 0.1, 0.14, 8, WOOD, s * 0.7, 0.6, 0, 0, 0, PI / 2));
      for (let i = 0; i < 4; i++) g.push(box(0.05, 1.05, 0.06, WOOD, s * 0.7, 0.6, 0, i * PI / 4));
    }
    g.push(ball(0.3, 0xb89a62, 0.1, 0.98, -0.45, 0, 0, 0, 1.2, 0.9, 1), ball(0.25, 0xa4864f, -0.2, 0.94, 0.2), rod([-0.75, 0.6, 0], [0.75, 0.6, 0], 0.045, 0.045, IRON));
    return g;
  },
  cage: () => {
    const g = [box(1.4, 0.1, 1.4, DWOOD, 0, 0.05, 0), box(1.4, 0.1, 1.4, DWOOD, 0, 1.75, 0)];
    for (let i = 0; i <= 5; i++) { const u = i * 0.26 - 0.65; for (const [x, z] of [[u, 0.65], [u, -0.65], [0.65, u], [-0.65, u]]) g.push(cyl(0.03, 0.035, 1.65, 5, 0x9a7b3e, x, 0.9, z)); }
    return g;
  },
  drum: () => {
    const g = [cyl(0.42, 0.34, 0.26, 12, RED, 0, 0.95, -0.14, PI / 2), cyl(0.34, 0.42, 0.26, 12, RED, 0, 0.95, 0.12, PI / 2)];
    for (const s of [-1, 1]) {
      g.push(cyl(0.34, 0.34, 0.02, 12, 0xe3cfa0, 0, 0.95, s * 0.27, PI / 2), ring(0.34, 0.025, GOLD, 0, 0.95, s * 0.26),
        rod([s * 0.62, 0, 0.3], [s * 0.45, 1.45, 0], 0.045, 0.035, DWOOD), rod([s * 0.62, 0, -0.3], [s * 0.45, 1.45, 0], 0.045, 0.035, DWOOD));
    }
    g.push(rod([-0.55, 1.45, 0], [0.55, 1.45, 0], 0.04, 0.04, DWOOD), cone(0.07, 0.2, 5, GOLD, 0, 1.58, 0));
    return g;
  },
  flag: () => [cyl(0.03, 0.045, 3.4, 6, DWOOD, 0, 1.7, 0), cone(0.07, 0.28, 4, GOLD, 0, 3.53, 0), box(0.9, 0.75, 0.025, RED, 0.48, 2.9, 0), box(0.92, 0.07, 0.035, GOLD, 0.48, 3.27, 0),
    box(0.92, 0.07, 0.035, GOLD, 0.48, 2.53, 0), cyl(0.2, 0.2, 0.035, 10, GOLD, 0.48, 2.9, 0, PI / 2), cone(0.14, 0.45, 3, RED, 1.15, 2.72, 0, 0, 0, -PI / 2, 1, 1, 0.15)],
  headpole: () => {
    const g = [cyl(0.04, 0.06, 1.85, 6, DWOOD, 0, 0.92, 0), cone(0.04, 0.2, 5, DWOOD, 0, 1.92, 0), cyl(0.06, 0.06, 0.02, 9, BLOOD, 0, 1.91, 0)];
    g.push(...headGeo({ role: 'soldier', skin: 0x9b7458, team: TEAMS.enemy }).map(h => h.translate(0, 1.9, 0)));
    for (let i = 0; i < 5; i++) g.push(gem(0.1, 0x77706a, Math.sin(i * 1.3) * 0.16, 0.05, Math.cos(i * 1.3) * 0.16));
    return g;
  },
  meat: () => [ball(0.13, 0x9c3a24, 0, 0.14, 0, 0, 0, 0, 1.5, 1, 1), ball(0.08, 0xc9764a, 0.13, 0.15, 0.02), cyl(0.028, 0.028, 0.22, 6, WHITE, -0.27, 0.14, 0, 0, 0, PI / 2), ball(0.04, WHITE, -0.38, 0.165, 0), ball(0.04, WHITE, -0.38, 0.115, 0)],
  arrow: () => {                                   // points along +Z, centred
    const g = [rod([0, 0, -0.38], [0, 0, 0.34], 0.01, 0.01, WOOD, 5), cone(0.03, 0.11, 4, STEEL, 0, 0, 0.39, PI / 2)];
    for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; g.push(box(0.004, 0.05, 0.13, i ? WHITE : RED, -Math.sin(a) * 0.028, Math.cos(a) * 0.028, -0.31, 0, 0, a)); }
    return g;
  },
  rock_pile: () => [[0, 0.3, 0, 0.45], [0.55, 0.2, 0.15, 0.3], [-0.5, 0.18, 0.2, 0.28], [0.1, 0.17, 0.55, 0.25], [-0.15, 0.15, -0.5, 0.24], [0.15, 0.68, 0.02, 0.22]]
    .map(([x, y, z, r], i) => gem(r, i % 2 ? 0x827b72 : 0x6c665f, x, y, z, i, i * 1.7, 0)),
};
export function createProp(name) {
  const g = new THREE.Group();
  if (PROPS[name]) mesh(`prop|${name}`, PROPS[name], g);
  else console.warn('createProp: unknown', name);
  return g;
}
