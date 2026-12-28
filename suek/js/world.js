// โลกของเกม: ป่า เขา แม่น้ำ เมือง ทุ่ง — สร้างด้วยโค้ดล้วน ผลเหมือนเดิมทุกครั้ง (seeded)
import * as THREE from 'three';

const { min, max, abs, sin, cos, sqrt, floor, hypot, atan2, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s); };
function noise(x, z) {
  const i = floor(x), j = floor(z), u = x - i, v = z - j;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), su), lerp(hash(i, j + 1), hash(i + 1, j + 1), su), sv);
}
// ระยะจากจุดถึงเส้นหัก [[x,z],...]
function lineDist(line, x, z) {
  let best = 1e9;
  for (let k = 0; k < line.length - 1; k++) {
    const [ax, az] = line[k], [bx, bz] = line[k + 1];
    const dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) best = d;
  }
  return best;
}
const trailDist = (trails, x, z) => { let d = 1e9; for (const l of trails) d = min(d, lineDist(l, x, z)); return d; };
const P = (x, z) => ({ x, z });

const col = new THREE.Color();
const C = {}; // แคชสี (linear)
const color = hex => C[hex] || (C[hex] = new THREE.Color(hex));

// ---------- รวมชิ้นส่วนเป็นเรขาคณิตเดียว ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(),
  _v = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function compose(x, y, z, rx, ry, rz, sx, sy, sz) {
  return _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
}
const SRC = {};
function src(key, make) {
  if (!SRC[key]) { let g = make(); if (g.index) g = g.toNonIndexed(); SRC[key] = g.attributes.position.array; }
  return SRC[key];
}
const box = () => src('box', () => new THREE.BoxGeometry(1, 1, 1));
const cyl = (n, top = 1) => src(`cyl${n}_${top}`, () => new THREE.CylinderGeometry(0.5 * top, 0.5, 1, n, 1, top > 0 ? false : true));
const tube = (n, top) => src(`tube${n}_${top}`, () => new THREE.CylinderGeometry(0.5 * top, 0.5, 1, n, 1, true));
const cone = n => src(`cone${n}`, () => new THREE.ConeGeometry(0.5, 1, n, 1, true));
const ico = () => src('ico', () => new THREE.IcosahedronGeometry(0.5, 0));
const dode = () => src('dode', () => new THREE.DodecahedronGeometry(0.5, 0));
// หลังคาจั่ว: กว้าง x=1 สูง y=1 ยาว z=1 ฐานอยู่ที่ y=0
const gable = () => src('gable', () => {
  const g = new THREE.BufferGeometry();
  const a = [-.5, 0, -.5], b = [.5, 0, -.5], c = [0, 1, -.5], d = [-.5, 0, .5], e = [.5, 0, .5], f = [0, 1, .5];
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, c, b, d, e, f, a, d, f, a, f, c, b, c, f, b, f, e].flat(), 3));
  return g;
});
const tri = () => src('tri', () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, 1, 0], 3));
  return g;
});

class Geo {
  constructor() { this.pos = []; this.col = []; }
  add(arr, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const m = compose(x, y, z, rx, ry, rz, sx, sy, sz), c = color(hex);
    for (let i = 0; i < arr.length; i += 3) {
      _v.set(arr[i], arr[i + 1], arr[i + 2]).applyMatrix4(m);
      this.pos.push(_v.x, _v.y, _v.z); this.col.push(c.r, c.g, c.b);
    }
    return this;
  }
  tri(hex, ...v) { const c = color(hex); this.pos.push(...v); for (let i = 0; i < 3; i++) this.col.push(c.r, c.g, c.b); return this; }
  // แท่งจากจุด a ไป b
  beam(arr, hex, ax, ay, az, bx, by, bz, th) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = hypot(dx, dy, dz);
    return this.add(arr, hex, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, th, len, th,
      Math.acos(clamp(dy / len, -1, 1)), atan2(dx, dz), 0);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}

// ---------- ต้นไม้/ของซ้ำ (instanced) ----------
const PLANTS = {
  bamboo() {
    const g = new Geo(), R = mulberry(11);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1, r = 0.15 + R() * 0.45, x = cos(a) * r, z = sin(a) * r, h = 4.5 + R() * 3;
      const tx = x * 2.6, tz = z * 2.6;
      g.beam(tube(4, 0.7), i % 2 ? 0x9bae3e : 0x7f9a35, x, 0, z, tx, h, tz, 0.16);
      for (let k = 0; k < 4; k++) {
        const f = 0.55 + k * 0.15, b = R() * 6.28;
        g.add(tri(), k % 2 ? 0x6f9b32 : 0x93b844, lerp(x, tx, f), h * f, lerp(z, tz, f), 0.45, 1.5, 1, 1.9, b, 0);
      }
    }
    return g;
  },
  teak() {
    const g = new Geo();
    g.add(tube(5, 0.6), 0x6b5236, 0, 2.6, 0, 0.55, 5.2, 0.55);
    g.add(ico(), 0x3f6e2c, 0, 5.7, 0, 3.6, 2.6, 3.6);
    g.add(ico(), 0x57862f, 0.9, 6.7, 0.3, 2.6, 2.0, 2.6, 0.4, 1, 0);
    g.add(ico(), 0x2f5a28, -0.9, 4.9, -0.5, 2.4, 1.6, 2.4, 0, 2, 0.3);
    return g;
  },
  banyan() {
    const g = new Geo();
    g.add(tube(7, 0.65), 0x5d4a38, 0, 2.2, 0, 2.2, 4.4, 2.2);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      g.beam(tube(4, 0.5), 0x6e5a44, cos(a) * 1.7, 0, sin(a) * 1.7, cos(a) * 0.5, 3.6, sin(a) * 0.5, 0.42);
      g.add(tube(3, 1), 0x7a6a4c, cos(a + .4) * 3, 3.4, sin(a + .4) * 3, 0.1, 3.4, 0.1); // รากอากาศ
    }
    g.add(ico(), 0x2e5626, 0, 6.2, 0, 7.5, 3.4, 7.5);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      g.add(ico(), i % 2 ? 0x3d6b2a : 0x4c7c30, cos(a) * 3, 5.6 + (i % 2) * .7, sin(a) * 3, 3.8, 2.3, 3.8, 0, a, 0);
    }
    return g;
  },
  palm() { // ต้นตาล/มะพร้าว
    const g = new Geo();
    g.beam(tube(5, 0.8), 0x7a6248, 0, 0, 0, 0.35, 3.2, 0, 0.4);
    g.beam(tube(5, 0.75), 0x8a7050, 0.35, 3.2, 0, 0.45, 6.6, 0, 0.32);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      const dx = sin(a), dz = cos(a), hx = i % 2 ? 0x4f8a2e : 0x72a238, mx = .45 + dx * 1.5, my = 6.9 + (i % 3) * .25, mz = dz * 1.5;
      for (const s of [-1, 1]) {
        const ex = mx + dz * s * .45, ez = mz - dx * s * .45;
        g.tri(hx, .45, 6.5, 0, mx, my, mz, ex, my - .2, ez);
        g.tri(hx, mx, my, mz, .45 + dx * 3.1, 5.7 + (i % 3) * .3, dz * 3.1, ex, my - .2, ez);
      }
    }
    g.add(ico(), 0x8a5a20, 0.45, 6.35, 0, 0.7, 0.55, 0.7);
    return g;
  },
  banana() {
    const g = new Geo();
    g.add(tube(5, 0.8), 0x8a9a48, 0, 0.9, 0, 0.3, 1.8, 0.3);
    for (let i = 0; i < 6; i++) g.add(tri(), i % 2 ? 0x5fa233 : 0x7cbc42, 0, 1.6, 0, 0.9, 1.9, 1, 0.55 + (i % 3) * .3, i * 1.05, 0);
    return g;
  },
  bush() {
    const g = new Geo();
    g.add(ico(), 0x41702a, 0, 0.45, 0, 1.6, 1.1, 1.5);
    g.add(ico(), 0x5c8c32, 0.55, 0.3, 0.3, 1.0, 0.8, 1.0, 0.5, 1, 0);
    return g;
  },
  grass() {
    const g = new Geo();
    for (let i = 0; i < 5; i++) g.add(tri(), i % 2 ? 0x8aa83c : 0x6d9434, cos(i * 1.3) * .15, 0, sin(i * 1.3) * .15, 0.12, 0.55 + (i % 3) * .12, 1, sin(i * 2.1) * .5, i * 1.3, 0);
    return g;
  },
  straw() {
    const g = new Geo();
    for (let i = 0; i < 6; i++) g.add(tri(), i % 2 ? 0xd9b85a : 0xb9963f, cos(i) * .25, 0, sin(i) * .25, 0.1, 0.45 + (i % 3) * .1, 1, sin(i * 2.7) * .45, i * 1.05, 0);
    return g;
  },
  rock() {
    const g = new Geo();
    g.add(dode(), 0x837c70, 0, 0.3, 0, 1.6, 1.0, 1.3, 0.2, 0.5, 0.1);
    g.add(dode(), 0x9a9284, 0.6, 0.15, 0.4, 0.8, 0.6, 0.8);
    return g;
  },
};

// ---------- สิ่งปลูกสร้าง ----------
function stiltHouse(g, x, y, z, w, d, ry, R) {
  const c = cos(ry), s = sin(ry);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const put = (arr, hex, lx, ly, lz, sx, sy, sz, rx = 0, r = 0, rz = 0) => {
    const [px, pz] = at(lx, lz);
    g.add(arr, hex, px, y + ly, pz, sx, sy, sz, rx, ry + r, rz);
  };
  const wall = R() < .5 ? 0x8a5a34 : 0x9c6e42, roof = [0x5b3524, 0x7c2f22, 0x8a6a34][floor(R() * 3)];
  for (const px of [-.42, .42]) for (const pz of [-.42, 0, .42]) put(box(), 0x4a3422, px * w, 0.6, pz * d, .2, 1.6, .2);
  put(box(), 0x6d4a2c, 0, 1.45, 0, w, .16, d);
  put(box(), wall, 0, 2.45, -d * .06, w * .84, 1.9, d * .78);
  put(box(), 0x2a1a10, 0, 2.2, d * .335, .8, 1.35, .06);
  for (const px of [-.27, .27]) put(box(), 0xc98a3c, px * w, 2.6, d * .34, .5, .7, .07);
  put(gable(), roof, 0, 3.35, 0, w * 1.18, w * .62, d * 1.08);
  put(gable(), wall, 0, 3.36, d * .02, w * .8, w * .42, d * 1.09);
  for (const pz of [-.54, .54]) { // ปั้นลม + ยอดแหลม
    put(box(), 0xd6a33a, -w * .29, 3.35 + w * .31, pz * d, .12, w * .86, .12, 0, 0, -0.76);
    put(box(), 0xd6a33a, w * .29, 3.35 + w * .31, pz * d, .12, w * .86, .12, 0, 0, 0.76);
    put(cone(4), 0xe8b84a, 0, 3.35 + w * .62 + .35, pz * d, .16, .9, .16);
  }
  for (let i = 0; i < 4; i++) put(box(), 0x5a3c24, 0, .25 + i * .36, d * .5 + 1.0 - i * .26, 1, .08, .3); // บันได
}
function prang(g, x, y, z, s) {
  const white = 0xd8cdb4, brick = 0xb4603a, gold = 0xe6b23c;
  let h = y;
  for (const [w, t, hx] of [[9, 1.2, brick], [7.6, 1.2, white], [6.2, 1.6, brick]]) {
    g.add(box(), hx, x, h + t * s / 2, z, w * s, t * s, w * s); h += t * s;
  }
  for (let i = 0; i < 6; i++) {
    const w = (5 - i * .55) * s, t = 1.7 * s;
    g.add(cyl(8, .85), i % 2 ? white : 0xc9b896, x, h + t / 2, z, w, t, w);
    g.add(cyl(8), gold, x, h + t, z, w * 1.02, .18 * s, w * 1.02);
    h += t;
  }
  g.add(cone(8), gold, x, h + 1.1 * s, z, 1.8 * s, 2.2 * s, 1.8 * s);
  g.add(cyl(4, .3), gold, x, h + 3 * s, z, .25 * s, 2.4 * s, .25 * s);
}
function chedi(g, x, y, z, s) {
  g.add(cyl(8, .9), 0xd9d0bc, x, y + .7 * s, z, 6 * s, 1.4 * s, 6 * s);
  g.add(cyl(8, .75), 0xe4dcc8, x, y + 2 * s, z, 4.8 * s, 1.2 * s, 4.8 * s);
  g.add(cyl(10, .4), 0xe0b040, x, y + 3.8 * s, z, 3.8 * s, 2.4 * s, 3.8 * s);
  g.add(box(), 0xc99a34, x, y + 5.3 * s, z, 1.4 * s, .6 * s, 1.4 * s);
  g.add(cone(8), 0xf0c24c, x, y + 8 * s, z, 1.2 * s, 5 * s, 1.2 * s);
}
function palaceHall(g, x, y, z, w, d) {
  g.add(box(), 0xd8cdb4, x, y + .5, z, w + 2, 1, d + 2);
  g.add(box(), 0x9e2b20, x, y + 3.2, z, w * .86, 4.4, d * .8);
  for (let i = 0; i <= 6; i++) {
    const px = x - w / 2 + i * w / 6;
    for (const pz of [z - d / 2, z + d / 2]) g.add(cyl(6, .8), 0xe8b84a, px, y + 3.2, pz, .55, 4.6, .55);
  }
  for (let i = 0; i < 3; i++) g.add(box(), 0x3a1008, x + (i - 1) * w * .22, y + 2.4, z - d * .41, 1.4, 2.8, .1);
  for (let i = 0; i < 3; i++) { // หลังคาซ้อนสามชั้น จั่วหันหน้า
    const rw = d * (1.5 - i * .28), rh = 3.6 - i * .4, rl = w * (1.15 - i * .25), ry = y + 5.4 + i * 1.7;
    g.add(gable(), i % 2 ? 0xc75a22 : 0xa8321e, x, ry, z, rw, rh, rl, 0, PI / 2, 0);
    g.add(box(), 0xf0c24c, x, ry + rh, z, rl, .22, .28);
    for (const sx of [-1, 1]) {
      g.add(cone(4), 0xf0c24c, x + sx * rl / 2, ry + rh + .9, z, .35, 2.2, .35, 0, 0, -sx * .35);
      for (const sz of [-1, 1]) g.add(cone(4), 0xf0c24c, x + sx * rl / 2, ry + .4, z + sz * rw / 2, .3, 1.3, .3, sz * .7, 0, 0);
    }
  }
}
function tent(g, x, y, z, ry, s = 1, hx = 0x8f7a52) {
  g.add(gable(), hx, x, y, z, 3.2 * s, 2.2 * s, 3.6 * s, 0, ry, 0);
  g.add(gable(), 0x2b2017, x, y + .02, z, 1.1 * s, 1.3 * s, 3.66 * s, 0, ry, 0);
}
function flagPole(g, x, y, z, hx) {
  g.add(cyl(4), 0x5a3c24, x, y + 2.4, z, .14, 4.8, .14);
  g.add(tri(), hx, x + .06, y + 4.1, z, 1.1, 1.7, 1, 0, 0, -PI / 2);
  g.add(cone(4), 0xf0c24c, x, y + 5, z, .2, .5, .2);
}

// ---------- ท้องฟ้า ----------
const SKY_V = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; gl_Position.z *= 0.99999; }`;
const SKY_F = `uniform vec3 uTop,uHor,uSun,uDir,uGlow; uniform float uGlowK,uDisc; varying vec3 vD;
void main(){ vec3 d = normalize(vD); float h = max(d.y,0.);
 vec3 c = mix(uHor,uTop,pow(h,0.55));
 float s = max(dot(d,uDir),0.);
 c += uSun*(smoothstep(0.9992,0.9995,s)*uDisc + pow(s,24.)*0.28);
 float g = pow(max(d.z*0.5+0.5,0.),2.)*exp(-h*5.);
 c = mix(c,uGlow,clamp(g*uGlowK*(0.85+0.15*sin(d.x*9.)),0.,0.92));
 gl_FragColor = vec4(c,1.);
 #include <colorspace_fragment>
}`;

// ---------- ไฟและควัน ----------
const FIRE_V = `attribute vec4 aFire; attribute float aSeed; uniform float uTime; uniform float uSmoke; varying vec2 vUv; varying float vL;
void main(){
 float life = fract(uTime*(mix(1.1,0.22,uSmoke)+aSeed*mix(0.7,0.08,uSmoke)) + aSeed*7.31);
 float w = aFire.w;
 vec3 off = vec3(sin(aSeed*91.+uTime)*0.34*(1.-life*0.5), 0.15+life*1.5, cos(aSeed*57.+uTime*1.3)*0.34*(1.-life*0.5));
 float s = 0.9*(1.-life)+0.12;
 if(uSmoke>0.5){ off = vec3(sin(aSeed*91.)*0.4+life*life*2.2, 1.3+life*6.5, cos(aSeed*57.)*0.4+life*0.6); s = 0.6+life*2.4; }
 vec4 mv = viewMatrix*vec4(aFire.xyz+off*w,1.);
 mv.xy += position.xy*s*w*vec2(1., mix(1.35,1.,uSmoke));
 vUv = position.xy*2.; vL = life;
 gl_Position = projectionMatrix*mv;
}`;
const FIRE_F = `uniform float uSmoke; uniform float uNight; varying vec2 vUv; varying float vL;
void main(){
 float a = max(1.-length(vUv),0.);
 vec3 c; float o;
 if(uSmoke>0.5){ o = smoothstep(0.,0.6,a)*(1.-vL)*smoothstep(0.,0.2,vL)*0.6; c = mix(vec3(0.16,0.12,0.11),vec3(0.05),uNight*0.6); gl_FragColor = vec4(c,o); }
 else { vec2 q = vUv; q.x *= 1.+max(q.y,0.)*1.7; a = smoothstep(0.,0.3,max(1.-length(q),0.)); o = a*(1.-vL*vL); c = mix(vec3(1.,0.82,0.28),vec3(0.9,0.13,0.01),smoothstep(0.05,0.7,vL)); gl_FragColor = vec4(c*1.15,o); }
 #include <colorspace_fragment>
 gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= mix(0.82,1.,uSmoke); // สีคูณความทึบหลังแปลง sRGB
}`;
const DUST_V = `attribute float aSeed; uniform float uTime,uScale; varying float vA;
void main(){ float l = fract(uTime*0.07*(0.6+aSeed)+aSeed*13.7);
 vec3 p = position + vec3(l*7.*sin(aSeed*40.), l*3.5, l*5.*cos(aSeed*23.));
 vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
 gl_PointSize = min(uScale*(2.+l*5.)/max(-mv.z,1.), 90.); vA = sin(l*3.1416)*smoothstep(8.,30.,-mv.z); }`;
const DUST_F = `uniform vec3 uCol; varying float vA;
void main(){ float a = max(1.-length(gl_PointCoord-0.5)*2.,0.)*vA*0.34; gl_FragColor = vec4(uCol,a);
 #include <colorspace_fragment>
}`;

const MAXF = 96, NFLAME = 16, NSMOKE = 9;

const SKIES = {
  forest: { top: 0x3f7fb8, hor: 0xbcd2a8, fog: 0x93ae86, near: 22, far: 150, sun: 0xfff0c0, dir: 2.1, hemi: 1.7, ground: 0x4a5530, mount: 0x55785a },
  hill: { top: 0x3b6fb6, hor: 0xf2c88e, fog: 0xd2b694, near: 45, far: 260, sun: 0xffdca0, dir: 2.4, hemi: 1.5, ground: 0x5a4a30, mount: 0x71759a },
  river: { top: 0x3a86c8, hor: 0xd8e6e0, fog: 0xbdd4d6, near: 60, far: 330, sun: 0xfff4d6, dir: 2.3, hemi: 1.6, ground: 0x3a5a60, mount: 0x6e92a0 },
  city: { top: 0x4a5c9a, hor: 0xf0a868, fog: 0xc79c80, near: 40, far: 220, sun: 0xffc080, dir: 2.0, hemi: 1.5, ground: 0x604030, mount: 0x7a6878 },
  plain: { top: 0x4a86c4, hor: 0xf4d9a0, fog: 0xdcc596, near: 90, far: 450, sun: 0xfff0c8, dir: 2.5, hemi: 1.5, ground: 0x7a6030, mount: 0x8c86a0 },
};
const NIGHT = { top: new THREE.Color(0x040818), hor: new THREE.Color(0x1a2a4c), fog: new THREE.Color(0x0e172c), sun: new THREE.Color(0xc8d8ff), dirC: new THREE.Color(0x7f9ce0), hemiC: new THREE.Color(0x4a64a8), ground: new THREE.Color(0x18121c), mount: new THREE.Color(0x0b1226) };

// =====================================================================
// นิยามแต่ละโลก
// =====================================================================
function defForest() {
  const points = {
    start: P(-55, -65), oldman: P(-10, -55), stream: P(35, -32), deer: P(50, 10), prank: P(5, 25), camp: P(-40, 35), exit: P(-5, 68),
    ambushA: P(45, -8), ambushB: P(-24, 50),
  };
  const trail = ['start', 'oldman', 'stream', 'ambushA', 'deer', 'prank', 'camp', 'ambushB', 'exit'].map(k => [points[k].x, points[k].z]);
  const creek = [[130, -62], [80, -46], [36, -24], [0, -12], [-36, -14], [-80, 6], [-130, 14]];
  return {
    size: 80, cell: 1.6, points, trails: [trail], creek,
    height(x, z) {
      let h = 0.55 + noise(x * .045, z * .045) * 2.6 + noise(x * .13, z * .13) * .5;
      h = lerp(h, 0.7, 1 - smooth(2, 9, lineDist(trail, x, z)));
      h += smooth(80, 115, max(abs(x), abs(z))) * 9;
      const d = lineDist(creek, x, z);
      return lerp(-0.45 + noise(x * .4, z * .4) * .12, h, smooth(2.2, 7, d));
    },
    paint(x, z, h, out) {
      out.copy(color(0x4f7a2c)).lerp(color(0x7a9438), noise(x * .1, z * .1));
      out.lerp(color(0x35561f), smooth(.55, .8, noise(x * .05 + 9, z * .05)));
      if (h < .45) out.copy(color(0xa89464));
      if (h < -.15) out.copy(color(0x6a6444));
      if (h > 0) out.lerp(color(0xa57a48), 1 - smooth(1.1, 2.8, lineDist(trail, x, z) + noise(x * .5, z * .5)));
    },
    build(w) {
      const R = w.R, clear = (x, z, m) => trailDist(w.trails, x, z) > m && w.pointDist(x, z) > 7 + m && lineDist(creek, x, z) > 4.5;
      w.scatter('banyan', 40, 76, (x, z) => clear(x, z, 6), [.85, 1.3], 1.5);
      for (const [x, z] of [[-18, -42], [62, 22], [-52, 24], [18, 40]]) w.plant('banyan', x, z, 1.35, R() * 6, 1.5);
      w.scatter('teak', 420, 78, (x, z) => clear(x, z, 4), [.8, 1.45], .35);
      w.scatter('bamboo', 260, 78, (x, z) => clear(x, z, 4.2), [.8, 1.25], .75);
      w.scatter('bush', 620, 80, (x, z) => trailDist(w.trails, x, z) > 2.8 && w.pointDist(x, z) > 6 && lineDist(creek, x, z) > 3.5, [.6, 1.3]);
      w.scatter('grass', 2400, 80, (x, z) => lineDist(creek, x, z) > 3 && trailDist(w.trails, x, z) > 1.4, [.7, 1.5]);
      w.scatter('banana', 90, 76, (x, z) => trailDist(w.trails, x, z) > 4 && lineDist(creek, x, z) < 10 && lineDist(creek, x, z) > 4, [.8, 1.3], .3);
      w.scatter('rock', 120, 78, (x, z) => trailDist(w.trails, x, z) > 3.5 && w.pointDist(x, z) > 6, [.5, 1.6], .6);
      // ป่าทึบนอกเขต (ฉากหลัง ไม่ต้องชน)
      const out = (x, z) => max(abs(x), abs(z)) > 82 && lineDist(creek, x, z) > 6;
      w.scatter('teak', 520, 122, out, [1.1, 1.8]);
      w.scatter('bamboo', 160, 110, out, [1, 1.5]);
      // ศาลเพียงตา + ขอนไม้
      const g = w.geo(-8, -59), y = w.heightAt(-8, -59);
      g.add(cyl(5), 0x6b4a2c, -8, y + .7, -59, .2, 1.4, .2);
      g.add(box(), 0xb0392a, -8, y + 1.7, -59, .9, .6, .7);
      g.add(gable(), 0xe0ac3c, -8, y + 2, -59, 1.2, .6, 1);
      w.obstacles.push({ x: -8, z: -59, r: .6 });
      for (const [x, z, a] of [[-44, 39, .4], [-35, 30, 1.9]]) {
        w.geo(x, z).add(cyl(7), 0x6e4a2a, x, w.heightAt(x, z) + .3, z, .6, 2.4, .6, PI / 2, a, 0);
        w.obstacles.push({ x, z, r: .9 });
      }
      w.water(0, 0, 260, 140, 0x3f9aa0, .72, .03);
    },
  };
}

function defHill() {
  const cx = 0, cz = 30, ringR = 24;
  const points = {
    start: P(0, -80), hermit: P(-46, -40), camp: P(cx, cz), gateA: P(cx, cz - ringR), gateB: P(cx, cz + ringR), store: P(9, 38),
  };
  const front = [[0, -80], [-9, -56], [7, -34], [0, -14], [0, 6], [0, 30], [9, 38]];
  const side = [[-9, -56], [-28, -48], [-46, -40]];
  const back = [[0, -80], [34, -52], [56, -10], [58, 34], [36, 66], [10, 72], [0, 62], [0, 54], [0, 30]];
  return {
    size: 90, cell: 1.8, points, trails: [front, side, back], ring: { cx, cz, r: ringR },
    height(x, z) {
      const d = hypot(x - cx, z - cz);
      const n = noise(x * .05, z * .05) * 2.4 + noise(x * .15, z * .15) * .6;
      const k = 1 - smooth(29, 68, d);
      return .4 + n * (1 - smooth(22, 34, 56 - d) * .85) + k * 15 + smooth(92, 135, max(abs(x), abs(z))) * 12;
    },
    paint(x, z, h, out) {
      out.copy(color(0x6f8c34)).lerp(color(0xa3983c), noise(x * .09, z * .09));
      const d = hypot(x - cx, z - cz);
      out.lerp(color(0x8c7458), smooth(.62, .8, noise(x * .12 + 4, z * .12)) * smooth(30, 40, d));
      if (d < ringR + 1) out.copy(color(0xa9804c)).lerp(color(0x8e6a3e), noise(x * .2, z * .2));
      out.lerp(color(0xc09258), 1 - smooth(1.2, 3, trailDist([front, side], x, z) + noise(x * .5, z * .5)));
      out.lerp(color(0x8a7448), 1 - smooth(.5, 2, lineDist(back, x, z) + noise(x * .5, z * .5)));
    },
    build(w) {
      // รั้วค่ายไม้ปลายแหลม เว้นประตูหน้า (-z) และประตูหลัง (+z)
      const n = 190;
      for (let i = 0; i < n; i++) {
        const a = i / n * PI * 2, x = cx + sin(a) * ringR, z = cz + cos(a) * ringR;
        if (abs(x - cx) < (z < cz ? 3.6 : 2.6)) continue;
        const y = w.heightAt(x, z), h = 3 + (i % 3) * .2, g = w.geo(x, z);
        g.add(tube(5, 1), i % 2 ? 0x6e4a2a : 0x7d5730, x, y + h / 2 - .2, z, .72, h, .72);
        g.add(cone(5), 0xc09a62, x, y + h + .1, z, .72, .7, .72);
        if (i % 2 === 0) w.obstacles.push({ x, z, r: .7 });
      }
      for (const [gz, half, main] of [[cz - ringR, 4, true], [cz + ringR, 3, false]]) {
        const g = w.geo(0, gz), y = w.heightAt(0, gz);
        for (const s of [-1, 1]) {
          g.add(box(), 0x4e321c, s * half, y + 2.4, gz, .8, 4.8, .8);
          g.add(box(), 0x8a5e34, s * (half + 1.1), y + 1.5, gz + (main ? 2.4 : -2), .25, 3, half - .4, 0, s * (main ? .45 : -.45), 0); // บานเปิด
          w.obstacles.push({ x: s * half, z: gz, r: .6 });
          if (main) flagPole(g, s * (half + 1), y + 1, gz - .8, 0x2c3a86);
        }
        if (main) { g.add(box(), 0x4e321c, 0, y + 4.5, gz, half * 2 + 1, .5, .7); g.add(gable(), 0x6a2c1c, 0, y + 4.8, gz, half * 2 + 2, 1.4, 2); }
      }
      // หอคอย กระโจม ยุ้งข้าว
      for (const [x, z] of [[-13, 16], [14, 17]]) {
        const g = w.geo(x, z), y = w.heightAt(x, z);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.beam(tube(4, 1), 0x5a3c24, x + sx * 1.4, y, z + sz * 1.4, x + sx, y + 5, z + sz, .26);
        g.add(box(), 0x7d5730, x, y + 5, z, 2.8, .25, 2.8);
        g.add(box(), 0x8a6236, x, y + 5.6, z, 2.8, .7, .12); g.add(box(), 0x8a6236, x, y + 5.6, z - 1.4, 2.8, .7, .12);
        g.add(cone(4), 0x9a7a3a, x, y + 7.8, z, 4.6, 1.8, 4.6, 0, PI / 4, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(), 0x5a3c24, x + sx * 1.3, y + 6, z + sz * 1.3, .14, 2, .14);
        w.obstacles.push({ x, z, r: 1.9 });
      }
      for (const [x, z, a] of [[-14, 30, PI / 2], [-12, 40, 2.2], [15, 27, -PI / 2], [-7, 45, 0]]) {
        tent(w.geo(x, z), x, w.heightAt(x, z), z, a, 1.15, 0x55608c);
        w.obstacles.push({ x, z, r: 2.1 });
      }
      stiltHouse(w.geo(13, 43), 13, w.heightAt(13, 43) - .6, 43, 4.5, 4, PI + .7, w.R);
      w.obstacles.push({ x: 13, z: 43, r: 2.8 });
      for (let i = 0; i < 6; i++) {
        const x = 5 + i % 3 * 1.1, z = 41.5 + floor(i / 3) * 1.1;
        w.geo(x, z).add(ico(), 0xd2b070, x, w.heightAt(x, z) + .4, z, 1, 1, 1);
      }
      // อาศรมฤๅษี
      const hx = -51, hz = -37;
      stiltHouse(w.geo(hx, hz), hx, w.heightAt(hx, hz) - .5, hz, 4, 4, PI / 2, w.R);
      w.obstacles.push({ x: hx, z: hz, r: 2.8 });
      w.plant('banyan', -52, -48, 1.2, 1, 1.5);
      const clear = m => (x, z) => trailDist(w.trails, x, z) > m && w.pointDist(x, z) > 7 && hypot(x - cx, z - cz) > ringR + 5;
      w.scatter('bamboo', 170, 88, (x, z) => clear(4)(x, z) && (z > 40 || abs(x) > 38), [.8, 1.2], .75);
      w.scatter('teak', 230, 88, (x, z) => clear(4.5)(x, z) && hypot(x - cx, z - cz) > 38, [.75, 1.3], .35);
      w.scatter('rock', 190, 88, clear(3.5), [.6, 2], .65);
      w.scatter('bush', 420, 88, clear(2.6), [.5, 1.2]);
      w.scatter('grass', 2200, 90, (x, z) => trailDist(w.trails, x, z) > 1.5 && hypot(x - cx, z - cz) > ringR + 1, [.8, 1.6]);
      const out = (x, z) => max(abs(x), abs(z)) > 93;
      w.scatter('teak', 500, 140, out, [1, 1.7]);
      w.scatter('palm', 30, 120, out, [1, 1.4]);
    },
  };
}

function defRiver() {
  const points = { start: P(0, -82), dock: P(0, -46), sea: P(0, 15), lair: P(24, 80), wreck: P(-48, 42) };
  const trail = [[0, -82], [0, -62], [0, -46]];
  // ขอบน้ำ: ใต้ z = shore เป็นแผ่นดิน ด้านข้างเป็นตลิ่งที่ผายออกสู่ทะเล
  const side = z => 52 + smooth(-40, 70, z) * 55;
  return {
    size: 100, cell: 2, points, trails: [trail],
    height(x, z) {
      const shore = -61 + sin(x * .07) * 3 * smooth(4, 16, abs(x));
      const land = max(smooth(-4, 4, shore - z), smooth(-4, 4, abs(x) - side(z) - sin(z * .09) * 4));
      let h = lerp(-4 + noise(x * .08, z * .08), 1 + noise(x * .06, z * .06) * 1.6 * smooth(3, 10, abs(x)), land);
      h += smooth(108, 150, abs(x)) * 6;
      const jetty = (1 - smooth(2.4, 4.6, abs(x))) * (1 - smooth(-45, -42.5, z)) * smooth(-70, -64, z);
      return lerp(h, 1, jetty);
    },
    paint(x, z, h, out) {
      out.copy(color(0x5a8a34)).lerp(color(0x8a9a40), noise(x * .08, z * .08));
      if (h < .7) out.copy(color(0xd2b77c));
      if (h < -1) out.copy(color(0x3c5a50));
      if (h > 0 && abs(x) < 10 && z < -60) out.lerp(color(0xb08654), 1 - smooth(1.5, 3.5, abs(x) + noise(x, z)));
      if (abs(x) < 4.6 && z > -64 && h > -1) out.copy(color(0x6e4c2e));
    },
    build(w) {
      const g = w.geo(0, -52);
      for (let z = -63; z <= -44; z += .7) g.add(box(), floor(z * 3) % 2 ? 0x8a6036 : 0x9a7042, 0, w.heightAt(0, z) + .04, z, 5, .09, .62);
      for (let z = -60; z <= -44; z += 4) for (const s of [-1, 1]) g.add(cyl(6), 0x5a3c22, s * 2.8, -.4, z, .4, 3.8, .4);
      for (const s of [-1, 1]) flagPole(g, s * 2.8, 1, -44, 0xc03020);
      // หมู่บ้านริมน้ำ
      for (const [x, z, a] of [[-18, -74, 0], [-32, -70, .3], [17, -72, -.2], [33, -76, 0], [-16, -90, .1], [20, -92, -.4], [46, -68, -.3], [-48, -72, .2]]) {
        stiltHouse(w.geo(x, z), x, w.heightAt(x, z), z, 5, 5, a, w.R);
        w.obstacles.push({ x, z, r: 3.2 });
      }
      chedi(w.geo(-70, -40), -70, w.heightAt(-70, -40), -40, 1.3); w.obstacles.push({ x: -70, z: -40, r: 4 });
      prang(w.geo(80, -20), 80, w.heightAt(80, -20), -20, 1); w.obstacles.push({ x: 80, z: -20, r: 6 });
      // ซากเรือ
      const wk = w.geo(-48, 42), wx = -55, wz = 45;
      wk.add(box(), 0x4a3020, wx, -.1, wz, 3.4, 1.6, 12, .14, .7, .32);
      wk.add(box(), 0x6a4a2c, wx - .8, .9, wz - .6, .3, 1.2, 10, .14, .7, .32);
      for (let i = -2; i <= 2; i++) wk.add(box(), 0x3a2416, wx + i * 1.3, .5, wz + i * 1.55, .25, 3.2, .25, .2, .7, i * .12);
      wk.add(cyl(5), 0x5a3c24, wx, 2.4, wz, .35, 7, .35, .25, 0, .45);
      wk.add(tri(), 0xb8a888, wx - 1.5, 2.6, wz, 2.6, 2.4, 1, 0, .7, .45);
      for (let i = 0; i < 9; i++) wk.add(box(), 0x7a5530, wx + 3 + cos(i * 2.4) * 3, -.02, wz + sin(i * 2.4) * 6, .4, .15, 1.8, 0, i * 1.3, 0);
      for (const d of [-3.5, 0, 3.5]) w.obstacles.push({ x: wx + sin(.7) * d, z: wz + cos(.7) * d, r: 2.2 });
      // โขดหินรอบรังผีเสื้อสมุทร
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * PI * 2;
        if (cos(a) < -.55) continue; // เปิดทางด้านใต้
        const x = 24 + sin(a) * 22, z = 80 + cos(a) * 19, h = 4 + w.R() * 8, s = 3 + w.R() * 3, rg = w.geo(x, z);
        rg.add(dode(), 0x56605c, x, 0, z, s * 1.6, s, s * 1.5, w.R(), w.R() * 6, 0);
        rg.add(cone(6), i % 2 ? 0x48524e : 0x606a62, x, h / 2 - .5, z, s, h, s, 0, w.R() * 6, (w.R() - .5) * .3);
        w.obstacles.push({ x, z, r: s * .75 });
      }
      const bank = (x, z) => w.heightAt(x, z) > .7 && trailDist(w.trails, x, z) > 5 && w.pointDist(x, z) > 8;
      w.scatter('palm', 190, 135, bank, [.8, 1.4], .35);
      w.scatter('banana', 140, 100, bank, [.8, 1.4], .3);
      w.scatter('teak', 260, 140, (x, z) => bank(x, z) && (abs(x) > 68 || z < -100), [.9, 1.5], .35);
      w.scatter('bush', 450, 130, bank, [.6, 1.4]);
      w.scatter('grass', 1600, 110, (x, z) => w.heightAt(x, z) > .5 && trailDist(w.trails, x, z) > 2.5, [.8, 1.6]);
      w.water(0, 60, 440, 420, 0x2f86a6, .84, .14);
    },
  };
}

function defCity() {
  const points = {
    start: P(0, -78), gate: P(0, -62), market: P(0, -20), palace: P(0, 42), concubine: P(18, 46), well: P(-30, -8),
    refugeesA: P(-40, 18), refugeesB: P(35, -30), exit: P(74, -8),
  };
  const streets = [-30, -8, 18];
  const trails = [
    [[0, -84], [0, 46]], [[-56, -30], [56, -30]], [[-56, -8], [80, -8]], [[-56, 18], [56, 18]], [[0, 42], [18, 46]],
  ];
  return {
    size: 90, cell: 2, points, trails,
    height(x, z) {
      const flat = 1 - smooth(78, 100, max(abs(x), abs(z)));
      return .5 + (noise(x * .05, z * .05) - .5) * .25 + (1 - flat) * noise(x * .04, z * .04) * 3;
    },
    paint(x, z, h, out) {
      out.copy(color(0x9a7a4c)).lerp(color(0x7e8438), smooth(.45, .75, noise(x * .12, z * .12)));
      if (max(abs(x), abs(z)) > 80) out.copy(color(0x8a9a3c)).lerp(color(0xc0a850), smooth(.4, .6, noise(x * .05, z * .05)));
      out.lerp(color(0xb89468), 1 - smooth(3.2, 4.6, trailDist(trails, x, z) + noise(x * .4, z * .4)));
      if (abs(x) < 28 && z > 28 && z < 70) out.copy(color((floor(x / 4) + floor(z / 4)) % 2 ? 0xc4a878 : 0xb89c70));
    },
    build(w) {
      const R = w.R;
      // กำแพงอิฐ มีใบเสมา
      const wall = (ax, az, bx, bz, h, hx) => {
        const len = hypot(bx - ax, bz - az), n = Math.ceil(len / 4), ang = atan2(bx - ax, bz - az);
        for (let i = 0; i < n; i++) {
          const k = (i + .5) / n, x = lerp(ax, bx, k), z = lerp(az, bz, k), g = w.geo(x, z), y = w.heightAt(x, z) - .2;
          g.add(box(), i % 2 ? hx : 0xb8653c, x, y + h / 2, z, 1.4, h, len / n + .02, 0, ang, 0);
          g.add(box(), 0xd8cdb4, x, y + h + .1, z, 1.7, .25, len / n + .02, 0, ang, 0);
          for (const f of [-.25, .25]) g.add(cone(4), 0xd8cdb4, x + sin(ang) * len / n * f, y + h + .65, z + cos(ang) * len / n * f, .8, .9, .8);
        }
        const m = Math.ceil(len / 1.5);
        for (let i = 0; i <= m; i++) w.obstacles.push({ x: lerp(ax, bx, i / m), z: lerp(az, bz, i / m), r: 1 });
      };
      wall(-62, -62, -6, -62, 4, 0xa8562e); wall(6, -62, 62, -62, 4, 0xa8562e);
      wall(-62, -62, -62, 74, 4, 0xa8562e); wall(-62, 74, 62, 74, 4, 0xa8562e);
      wall(62, -62, 62, -13, 4, 0xa8562e); wall(62, -3, 62, 74, 4, 0xa8562e);
      wall(-28, 28, -6, 28, 2.8, 0xe0d6c0); wall(6, 28, 28, 28, 2.8, 0xe0d6c0);
      wall(-28, 28, -28, 72, 2.8, 0xe0d6c0); wall(28, 28, 28, 72, 2.8, 0xe0d6c0);
      // ซุ้มประตูเมือง/วัง
      for (const [x, z, ry, s] of [[0, -62, 0, 1.3], [0, 28, 0, 1], [62, -8, PI / 2, 1]]) {
        const g = w.geo(x, z), y = w.heightAt(x, z) - .2, c = cos(ry), sn = sin(ry), hw = 5.5 * (s > 1 ? 1.05 : 1);
        for (const sd of [-1, 1]) {
          const px = x + c * sd * hw, pz = z - sn * sd * hw;
          g.add(box(), 0xd8cdb4, px, y + 2.8 * s, pz, 2, 5.6 * s, 2.2, 0, ry, 0);
          w.obstacles.push({ x: px, z: pz, r: 1.3 });
        }
        g.add(box(), 0x9e2b20, x, y + 5.6 * s, z, 13.2, 1, 2.4, 0, ry, 0);
        g.add(gable(), 0xa8321e, x, y + 6.1 * s, z, 3.6, 2.4 * s, 13, 0, ry + PI / 2, 0);
        g.add(gable(), 0xc75a22, x, y + 7.6 * s, z, 2.6, 2.2 * s, 7, 0, ry + PI / 2, 0);
        g.add(cone(4), 0xf0c24c, x, y + 10.6 * s, z, .8, 3 * s, .8);
      }
      // พระราชวังและพระปรางค์
      palaceHall(w.geo(0, 61), 0, w.heightAt(0, 61) - .2, 61, 18, 9);
      for (let x = -9; x <= 9; x += 4.5) w.obstacles.push({ x, z: 61, r: 5 });
      for (const [x, z, s] of [[-20, 60, .9], [21, 66, .65], [-44, 90, 1.4], [30, 94, 1.1], [0, 86, 1.8]]) {
        prang(w.geo(x, z), x, w.heightAt(x, z), z, s); w.obstacles.push({ x, z, r: 4.8 * s });
      }
      for (const [x, z, s] of [[-52, 62, 1], [50, 58, .9], [-80, 10, 1], [78, 40, .8]]) {
        chedi(w.geo(x, z), x, w.heightAt(x, z), z, s); w.obstacles.push({ x, z, r: 3 * s });
      }
      // ศาลาพระสนม (เปิดโล่ง)
      {
        const x = 18, z = 46, g = w.geo(x, z), y = w.heightAt(x, z);
        g.add(box(), 0xd8cdb4, x, y + .03, z, 7, .1, 6);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          g.add(cyl(6), 0xb0392a, x + sx * 3, y + 1.8, z + sz * 2.5, .35, 3.6, .35);
          w.obstacles.push({ x: x + sx * 3, z: z + sz * 2.5, r: .3 });
        }
        g.add(gable(), 0x7c2f22, x, y + 3.5, z, 7.6, 2.4, 7);
        g.add(box(), 0xf0c24c, x, y + 3.55, z, 7.7, .18, 7.1);
        g.add(cone(4), 0xf0c24c, x, y + 6.6, z, .35, 1.6, .35);
        for (const sx of [-1, 1]) g.add(box(), 0xc06a90, x + sx * 2.9, y + 1.9, z + 1.2, .08, 2.8, 1.6);
      }
      // บ่อน้ำ
      {
        const x = -30, z = -12.6, g = w.geo(x, z), y = w.heightAt(x, z);
        g.add(tube(10, 1), 0xa8663c, x, y + .45, z, 2, .9, 2);
        g.add(cyl(10), 0x2a5a70, x, y + .5, z, 1.7, .1, 1.7);
        for (const s of [-1, 1]) g.add(box(), 0x5a3c24, x + s * .9, y + 1.4, z, .14, 2, .14);
        g.add(gable(), 0x7c2f22, x, y + 2.3, z, 2.4, .9, 1.8);
        w.obstacles.push({ x, z, r: 1.1 });
      }
      // ตลาด
      for (let i = 0; i < 8; i++) {
        const x = (i % 2 ? 1 : -1) * 7, z = -24 + floor(i / 2) * 4.2, g = w.geo(x, z), y = w.heightAt(x, z);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(), 0x6a4628, x + sx * 1.1, y + 1.1, z + sz, .12, 2.2, .12);
        g.add(gable(), [0xb8402c, 0xd8a030, 0x3c6a8a, 0x8a9a3a][i % 4], x, y + 2.15, z, 2.8, .7, 2.5);
        g.add(box(), 0x8a6036, x, y + .65, z, 2, .15, 1.6);
        for (let k = 0; k < 6; k++) g.add(ico(), [0xe07020, 0x70a030, 0xc03828, 0xe8c040][(i + k) % 4], x - .7 + (k % 3) * .7, y + .9, z - .35 + floor(k / 3) * .7, .4, .4, .4);
        w.obstacles.push({ x, z, r: 1.4 });
      }
      // บ้านเรือนไม้
      const nearStreet = (x, z) => abs(x) < 10 || streets.some(s => abs(z - s) < 6.5);
      for (let ix = -5; ix <= 5; ix++) for (let iz = 0; iz < 13; iz++) {
        const x = ix * 10.6 + (R() - .5) * 1.6, z = -53 + iz * 10 + (R() - .5) * 1.6;
        if (nearStreet(x, z) || (abs(x) < 33 && z > 23) || abs(x) > 58 || z > 69 || w.pointDist(x, z) < 8 || hypot(x + 30, z + 12.6) < 6) continue;
        if (w.obstacles.some(o => o.r >= 3 && hypot(o.x - x, o.z - z) < o.r + 4)) continue;
        const wd = 5 + R() * 1.4, ry = (ix < 0 ? PI / 2 : -PI / 2) + (R() < .3 ? PI / 2 : 0), y = w.heightAt(x, z) - .1;
        stiltHouse(w.geo(x, z), x, y, z, wd, wd, ry, R);
        w.houses.push({ x, z, w: wd, d: wd, h: 3.35 + wd * .62 });
        w.obstacles.push({ x, z, r: wd * .6 });
        if (R() < .6) { const g = w.geo(x + 3.5, z + 3.5); g.add(cyl(8, .7), 0x9a5030, x + wd * .55, y + .5, z + wd * .5, .9, 1, .9); }
      }
      const open = (x, z) => trailDist(trails, x, z) > 5.5 && w.pointDist(x, z) > 7 && !(abs(x) < 30 && z > 26 && z < 73) && !w.obstacles.some(o => hypot(o.x - x, o.z - z) < o.r + 1);
      w.scatter('palm', 70, 60, open, [.8, 1.2], .3);
      w.scatter('banana', 100, 60, open, [.7, 1.1], .3);
      w.scatter('bush', 200, 60, open, [.5, 1]);
      w.scatter('grass', 700, 88, (x, z) => trailDist(trails, x, z) > 4 && !(abs(x) < 28 && z > 28 && z < 72), [.6, 1.2]);
      const out = (x, z) => (abs(x) > 68 || z < -68 || z > 80) && trailDist(trails, x, z) > 6 && w.pointDist(x, z) > 9;
      w.scatter('palm', 160, 130, out, [.9, 1.5], .3);
      w.scatter('teak', 260, 140, (x, z) => max(abs(x), abs(z)) > 92, [.9, 1.5]);
      w.scatter('straw', 1800, 110, out, [.9, 1.5]);
    },
  };
}

function defPlain() {
  const points = { start: P(0, -70), enemy: P(0, 70), flankL: P(75, 0), flankR: P(-75, 0), king: P(0, -100) };
  const road = [[0, -115], [0, 110]];
  const trails = [road, [[-75, 0], [75, 0]]];
  return {
    size: 120, cell: 3, points, trails,
    height(x, z) {
      const d = max(abs(x), abs(z));
      return .3 + noise(x * .02, z * .02) * 1.1 + noise(x * .08, z * .08) * .25 + smooth(175, 195, d) * 3;
    },
    paint(x, z, h, out) {
      const fx = floor((x + 500) / 24), fz = floor((z + 500) / 18);
      out.copy(color([0xc9a54e, 0xb8923f, 0xd6b862, 0xa89a48, 0xb08448][floor(hash(fx, fz) * 5)]));
      out.lerp(color(0x9a7a44), noise(x * .15, z * .15) * .35);
      out.lerp(color(0x8c6c40), smooth(.5, .7, noise(x * .03 + 5, z * .04)) * smooth(50, 10, abs(z)) * .8);
    },
    build(w) {
      const R = w.R;
      // คันนา
      for (let gz = -108; gz <= 108; gz += 36) for (let x = -114; x <= 114; x += 4) {
        const z = gz + (noise(x * .1, gz) - .5) * 2;
        if (abs(x) < 6) continue;
        w.geo(x, z).add(box(), 0x8a6a3a, x, w.heightAt(x, z), z, 4.1, .35, .7, 0, (noise(x * .1 + .4, gz) - noise(x * .1, gz)) * -.4, 0);
      }
      const away = (x, z) => w.pointDist(x, z) > 9 && trailDist(trails, x, z) > 5;
      w.scatter('straw', w.q ? 5200 : 2600, 118, (x, z) => away(x, z), [.8, 1.6]);
      w.scatter('palm', 40, 118, (x, z) => away(x, z) && abs(x) > 85, [.9, 1.5], .35);
      w.scatter('palm', 120, 180, (x, z) => abs(x) > 122, [1, 1.7]);
      w.scatter('teak', 260, 188, (x, z) => abs(x) > 140 || abs(z) > 172, [1, 1.8]);
      w.scatter('bush', 120, 118, (x, z) => away(x, z) && abs(x) > 50, [.6, 1.6]);
      w.scatter('rock', 30, 110, (x, z) => away(x, z) && abs(x) > 30, [.4, 1.2], .6);
      // พลับพลากษัตริย์
      const g = w.geo(0, -107), y = w.heightAt(0, -107);
      g.add(box(), 0xd8cdb4, 0, y + .2, -107, 9, .5, 6);
      for (const sx of [-4, 4]) for (const sz of [-2.5, 2.5]) g.add(cyl(6), 0xe8b84a, sx, y + 2.2, -107 + sz, .3, 4, .3);
      g.add(gable(), 0xa8321e, 0, y + 4.1, -107, 10, 2.6, 7); g.add(gable(), 0xf0c24c, 0, y + 5.6, -107, 5, 1.8, 7.2);
      w.obstacles.push({ x: -3, z: -108, r: 2.5 }, { x: 3, z: -108, r: 2.5 });
      for (const sx of [-8, 8]) { // ฉัตร
        for (let i = 0; i < 4; i++) g.add(cone(8), i % 2 ? 0xf0c24c : 0xf6ecd0, sx, y + 3.4 + i * .8, -103, 2.2 - i * .45, .55, 2.2 - i * .45);
        g.add(cyl(5), 0x5a3c24, sx, y + 2, -103, .15, 4, .15); w.obstacles.push({ x: sx, z: -103, r: .4 });
      }
      for (let i = 0; i < 14; i++) for (const [sz, hx] of [[-90, 0xc02a1c], [90, 0x2a3478]]) {
        const x = (i - 6.5) * 12 + (R() - .5) * 4, z = (sz > 0 ? 88 : -90) + (R() - .5) * 8;
        if (w.pointDist(x, z) < 8 || abs(x) < 6) continue;
        flagPole(w.geo(x, z), x, w.heightAt(x, z), z, hx); w.obstacles.push({ x, z, r: .3 });
      }
      w.army(1, 0xb8301f, 0xe0a830, -122, -1);
      w.army(2, 0x1c2250, 0x6a3a78, 98, 1);
      w.dust([[-40, 104, 55, 8], [45, 108, 55, 8], [0, -134, 90, 8], [-100, 40, 12, 50], [100, -30, 12, 50]]);
    },
  };
}

const DEFS = { forest: defForest, hill: defHill, river: defRiver, city: defCity, plain: defPlain };

// =====================================================================
export function createWorld(name, { quality = 1 } = {}) {
  if (!DEFS[name]) throw new Error('unknown world ' + name);
  const def = DEFS[name]();
  const q = quality ? 1 : 0;
  const size = def.size, ext = name === 'plain' ? 200 : name === 'river' ? 160 : size + 56;
  const group = new THREE.Group(); group.name = 'world-' + name;
  const R = mulberry(name.length * 977 + name.charCodeAt(0) * 131);
  const obstacles = [], houses = [];
  const points = def.points;
  const timeU = { value: 0 };
  const owned = [];
  const own = x => { owned.push(x); return x; };

  // ---- พื้นดิน: ตารางความสูงเดียวใช้ทั้งภาพและ heightAt ----
  const N = Math.ceil(ext * 2 / def.cell), cell = ext * 2 / N, V = N + 1;
  const H = new Float32Array(V * V);
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) H[j * V + i] = def.height(-ext + i * cell, -ext + j * cell);
  function heightAt(x, z) {
    let fx = (x + ext) / cell, fz = (z + ext) / cell;
    fx = fx < 0 ? 0 : fx > N - 1e-6 ? N - 1e-6 : fx;
    fz = fz < 0 ? 0 : fz > N - 1e-6 ? N - 1e-6 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = j * V + i;
    const h10 = H[a + 1], h01 = H[a + V];
    if (u + v <= 1) return H[a] + (h10 - H[a]) * u + (h01 - H[a]) * v;
    const h11 = H[a + V + 1];
    return h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  }

  const solid = own(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const leaf = own(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));

  {
    const pos = new Float32Array(V * V * 3), cl = new Float32Array(V * V * 3), idx = new Uint32Array(N * N * 6);
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
      const k = j * V + i, x = -ext + i * cell, z = -ext + j * cell;
      pos[k * 3] = x; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = z;
      def.paint(x, z, H[k], col);
      col.multiplyScalar(.9 + hash(i, j) * .2);
      cl[k * 3] = col.r; cl[k * 3 + 1] = col.g; cl[k * 3 + 2] = col.b;
    }
    let n = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * V + i, c = a + 1, b = a + V, d = b + 1;
      idx[n++] = a; idx[n++] = b; idx[n++] = c; idx[n++] = b; idx[n++] = d; idx[n++] = c;
    }
    const g = own(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, solid); m.name = 'terrain';
    group.add(m);
  }

  // ---- ตัวช่วยสร้าง ----
  const chunks = [null, null, null, null];
  const chunkOf = (x, z) => (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
  const inst = {}; // type -> [chunk] -> list
  const pts = Object.values(points);
  const waterAreas = [];
  const w = {
    R, q, heightAt, obstacles, houses, trails: def.trails,
    pointDist(x, z) { let d = 1e9; for (const p of pts) d = min(d, hypot(p.x - x, p.z - z)); return d; },
    geo(x, z) { const k = chunkOf(x, z); return chunks[k] || (chunks[k] = new Geo()); },
    plant(type, x, z, s, ry, obR) {
      const lists = inst[type] || (inst[type] = [[], [], [], []]);
      lists[chunkOf(x, z)].push(x, heightAt(x, z) - .06, z, s, ry);
      if (obR) obstacles.push({ x, z, r: obR * s });
    },
    // โปรยต้นไม้ n ต้นในกรอบ ±half ตามเงื่อนไข
    scatter(type, n, half, ok, [a, b], obR) {
      const grid = obR ? obR : 0;
      for (let done = 0, tries = 0; done < n && tries < n * 4; tries++) {
        const x = (R() * 2 - 1) * half, z = (R() * 2 - 1) * half;
        if (!ok(x, z)) continue;
        const s = a + R() * (b - a), ry = R() * PI * 2, inside = abs(x) <= size && abs(z) <= size;
        if (grid && inside) {
          let hit = false;
          for (let k = 0; k < obstacles.length; k++) {
            const o = obstacles[k], m = o.r + obR * s + .9; // เว้นช่องให้คนเดินลอดได้
            if (abs(o.x - x) < m && abs(o.z - z) < m && hypot(o.x - x, o.z - z) < m) { hit = true; break; }
          }
          if (hit) continue;
        }
        this.plant(type, x, z, s, ry, inside ? obR : 0);
        done++;
      }
    },
    water(x, z, sx, sz, hex, opacity, amp) {
      const g = own(new THREE.PlaneGeometry(sx, sz, min(90, floor(sx / 4)), min(90, floor(sz / 4))));
      g.rotateX(-PI / 2);
      const m = own(new THREE.MeshLambertMaterial({ color: hex, transparent: true, opacity, flatShading: true, emissive: hex, emissiveIntensity: .12 }));
      m.onBeforeCompile = sh => {
        sh.uniforms.uTime = timeU; sh.uniforms.uAmp = { value: amp };
        sh.vertexShader = 'uniform float uTime,uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n transformed.y += (sin(position.x*0.55+uTime*1.7)+sin(position.z*0.8-uTime*1.3)+sin((position.x+position.z)*0.23+uTime))*uAmp*0.5;');
      };
      m.customProgramCacheKey = () => 'water';
      const mesh = new THREE.Mesh(g, m); mesh.position.set(x, 0, z); mesh.name = 'water';
      group.add(mesh);
      waterAreas.push(1);
    },
    army(seed, cloth, trim, z0, dir) {
      const g = new Geo();
      for (const s of [-1, 1]) g.add(box(), 0x5a3a28, s * .14, .4, 0, .17, .8, .2);
      g.add(box(), cloth, 0, 1.1, 0, .55, .65, .32);
      g.add(box(), trim, 0, .84, 0, .58, .16, .35);
      g.add(ico(), 0xb07850, 0, 1.6, 0, .34, .36, .34);
      g.add(cone(5), trim, 0, 1.86, 0, .4, .3, .4);
      g.add(box(), 0x6a4a2a, .38, 1.35, .05, .05, 2.3, .05);
      g.add(cone(4), 0xd8d8d8, .38, 2.62, .05, .14, .3, .14);
      g.add(cyl(7), trim, -.36, 1.1, .2, .5, .08, .5, PI / 2);
      const banner = new Geo(); // ธงประจำกอง
      banner.add(cyl(4), 0x4a3020, 0, 2.6, 0, .12, 5.2, .12).add(box(), cloth, .65, 4.5, 0, 1.3, 1.3, .06).add(box(), trim, .65, 3.75, 0, 1.3, .2, .07);
      const geo = own(g.build());
      const mat = own(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
      mat.onBeforeCompile = sh => {
        sh.uniforms.uTime = timeU;
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n transformed.y += abs(sin(uTime*2.6+instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3))*0.09;');
      };
      mat.customProgramCacheKey = () => 'army';
      const A = mulberry(seed * 77), cols = 14, rows = q ? 5 : 3, blocks = 9, n = cols * rows * blocks;
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      let k = 0;
      for (let b = 0; b < blocks; b++) {
        const bx = (b % 5 - 2) * 34 + (b >= 5 ? 17 : 0), bz = z0 + dir * (b >= 5 ? 22 : 0);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const x = bx + (c - cols / 2) * 1.7 + A() * .5, z = bz + dir * r * 2.4 + A() * .6, s = 1.05 + A() * .15;
          mesh.setMatrixAt(k++, compose(x, heightAt(x, z), z, 0, dir > 0 ? PI : 0, 0, s, s, s));
        }
      }
      mesh.name = 'army'; mesh.computeBoundingSphere();
      group.add(mesh); owned.push(mesh);
      const flags = new THREE.InstancedMesh(own(banner.build()), mat, blocks * 3);
      for (let b = 0, f = 0; b < blocks; b++) for (let c = -1; c <= 1; c++) {
        const x = (b % 5 - 2) * 34 + (b >= 5 ? 17 : 0) + c * 8, z = z0 + dir * ((b >= 5 ? 22 : 0) + 1);
        flags.setMatrixAt(f++, compose(x, heightAt(x, z), z, 0, 0, 0, 1, 1, 1));
      }
      flags.name = 'banners'; flags.computeBoundingSphere();
      group.add(flags); owned.push(flags);
    },
    dust(areas) {
      const n = q ? 380 : 180, pos = new Float32Array(n * 3), seed = new Float32Array(n), A = mulberry(5);
      for (let i = 0; i < n; i++) {
        const [x, z, rx, rz] = areas[i % areas.length];
        const px = x + (A() - .5) * rx * 2, pz = z + (A() - .5) * rz * 2;
        pos.set([px, heightAt(px, pz) + .2, pz], i * 3); seed[i] = A();
      }
      const g = own(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
      const m = own(new THREE.ShaderMaterial({ vertexShader: DUST_V, fragmentShader: DUST_F, transparent: true, depthWrite: false, uniforms: { uTime: timeU, uScale: { value: 620 }, uCol: { value: new THREE.Color(0xd8b880) } } }));
      dustU = m.uniforms;
      const p = new THREE.Points(g, m); p.frustumCulled = false; group.add(p);
    },
  };
  let dustU = null;
  def.build(w);

  for (const g of chunks) if (g) { const m = new THREE.Mesh(own(g.build()), leaf); m.name = 'static'; group.add(m); }
  for (const type in inst) {
    const geo = own(PLANTS[type]().build());
    inst[type].forEach(list => {
      if (!list.length) return;
      const n = list.length / 5, mesh = new THREE.InstancedMesh(geo, leaf, n);
      for (let i = 0; i < n; i++) {
        const [x, y, z, s, ry] = list.slice(i * 5, i * 5 + 5);
        mesh.setMatrixAt(i, compose(x, y, z, 0, ry, 0, s, s * (.85 + hash(i, n) * .3), s));
        mesh.setColorAt(i, col.setScalar(.84 + hash(n, i) * .3));
      }
      mesh.name = type; mesh.computeBoundingSphere();
      group.add(mesh); owned.push(mesh);
    });
  }

  // ---- ท้องฟ้า ภูเขาไกล ดาว แสง ----
  const S = SKIES[name];
  const day = { top: new THREE.Color(S.top), hor: new THREE.Color(S.hor), fog: new THREE.Color(S.fog), sun: new THREE.Color(S.sun), ground: new THREE.Color(S.ground), mount: new THREE.Color(S.mount), hemi: new THREE.Color(0xdde8ff) };
  const sunDir = new THREE.Vector3(.45, .5, .72).normalize();
  const skyU = {
    uTop: { value: day.top.clone() }, uHor: { value: day.hor.clone() }, uSun: { value: day.sun.clone() }, uDir: { value: sunDir },
    uGlow: { value: new THREE.Color(0xff5a14) }, uGlowK: { value: 0 }, uDisc: { value: .9 },
  };
  const skyMesh = new THREE.Mesh(own(new THREE.SphereGeometry(100, 24, 14)),
    own(new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false })));
  skyMesh.renderOrder = -10; skyMesh.frustumCulled = false; skyMesh.name = 'sky';
  group.add(skyMesh);

  const mountMat = own(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  {
    const g = new Geo(), A = mulberry(31), rad = ext * 1.25;
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 26; i++) {
      const a = (i + A() * .7 + ring * .5) / 26 * PI * 2, r = rad + ring * 30;
      const h = (name === 'plain' ? 18 : name === 'city' ? 14 : name === 'river' ? 22 : 36) * (.5 + A()) * (1 + ring * .35);
      g.add(cone(7), ring ? 0xffffff : 0xcfcfcf, sin(a) * r, h / 2 - 8, cos(a) * r, rad * .42 * (.7 + A() * .7), h, rad * .2, 0, a, 0);
    }
    const m = new THREE.Mesh(own(g.build()), mountMat); m.name = 'mountains';
    group.add(m);
  }

  const starMat = own(new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  const stars = (() => {
    const A = mulberry(9), pos = new Float32Array(350 * 3);
    for (let i = 0; i < 350; i++) {
      const a = A() * PI * 2, y = .08 + A() * .92, r = sqrt(1 - y * y);
      pos.set([cos(a) * r * 95, y * 95, sin(a) * r * 95], i * 3);
    }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, starMat); p.frustumCulled = false; p.visible = false;
    group.add(p); return p;
  })();

  const hemi = new THREE.HemisphereLight(0xdde8ff, S.ground, S.hemi);
  const sun = new THREE.DirectionalLight(S.sun, S.dir);
  sun.position.copy(sunDir).multiplyScalar(100).setX(-35);
  group.add(hemi, sun);

  const lights = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xff8a30, 0, 20, 1.6); group.add(l); lights.push(l); }

  // ---- ไฟ ----
  const fireAttr = new Float32Array(MAXF * NFLAME * 4), smokeAttr = new Float32Array(MAXF * NSMOKE * 4);
  const nightU = { value: 0 };
  function fireMesh(per, data, smoke) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = own(new THREE.InstancedBufferGeometry());
    g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    const a = new THREE.InstancedBufferAttribute(data, 4); a.setUsage(THREE.DynamicDrawUsage);
    const seeds = new Float32Array(MAXF * per), A = mulberry(smoke ? 3 : 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = A();
    g.setAttribute('aFire', a); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    g.instanceCount = 0;
    const m = own(new THREE.ShaderMaterial({
      vertexShader: FIRE_V, fragmentShader: FIRE_F, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uTime: timeU, uSmoke: { value: smoke }, uNight: nightU },
    }));
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = smoke ? 2 : 3; mesh.visible = false;
    mesh.name = smoke ? 'smoke' : 'flame';
    group.add(mesh);
    return { mesh, a, per };
  }
  const flame = fireMesh(NFLAME, fireAttr, 0), smoke = fireMesh(NSMOKE, smokeAttr, 1);
  const fires = new Array(MAXF).fill(null);
  let fireHigh = 0, fireTotal = 0;
  function writeFire(slot, f) {
    for (const [m, data] of [[flame, fireAttr], [smoke, smokeAttr]]) {
      for (let i = 0; i < m.per; i++) {
        const o = (slot * m.per + i) * 4;
        data[o] = f ? f.x : 0; data[o + 1] = f ? f.y : 0; data[o + 2] = f ? f.z : 0; data[o + 3] = f ? f.size : 0;
      }
      m.a.needsUpdate = true;
    }
    fireHigh = 0; fireTotal = 0;
    for (let i = 0; i < MAXF; i++) if (fires[i]) { fireHigh = i + 1; fireTotal += fires[i].size; }
    for (const m of [flame, smoke]) { m.mesh.geometry.instanceCount = fireHigh * m.per; m.mesh.visible = fireHigh > 0; }
    tintSky();
  }
  function addFire(x, y, z, size = 1) {
    const slot = fires.indexOf(null);
    if (slot < 0) return { remove() {} };
    const f = { x, y, z, size };
    fires[slot] = f; writeFire(slot, f);
    return { remove() { if (fires[slot] === f) { fires[slot] = null; writeFire(slot, null); } } };
  }

  const fog = new THREE.Fog(S.fog, S.near, S.far);
  const background = day.hor.clone();
  const sky = { top: skyU.uTop.value, horizon: skyU.uHor.value, fog: fog.color, sunDir, night: 0 };
  let night = 0;
  const glowFog = new THREE.Color(0x8a3418);

  function tintSky() {
    const k = night;
    skyU.uTop.value.copy(day.top).lerp(NIGHT.top, k);
    skyU.uHor.value.copy(day.hor).lerp(NIGHT.hor, k);
    skyU.uSun.value.copy(day.sun).lerp(NIGHT.sun, k);
    skyU.uDisc.value = lerp(.9, .75, k);
    const glow = clamp(fireTotal / 14, 0, 1);
    skyU.uGlowK.value = glow * (.6 + .4 * k);
    fog.color.copy(day.fog).lerp(NIGHT.fog, k).lerp(glowFog, glow * .3);
    background.copy(skyU.uHor.value);
    mountMat.color.copy(day.mount).lerp(NIGHT.mount, k).lerp(glowFog, glow * .18);
    hemi.color.copy(day.hemi).lerp(NIGHT.hemiC, k);
    hemi.groundColor.copy(day.ground).lerp(NIGHT.ground, k);
    hemi.intensity = lerp(S.hemi, .85, k);
    sun.color.copy(day.sun).lerp(NIGHT.dirC, k);
    sun.intensity = lerp(S.dir, .65, k);
    starMat.opacity = smooth(.4, 1, k); stars.visible = k > .4;
    if (dustU) dustU.uCol.value.set(0xd8b880).lerp(NIGHT.fog, k * .9);
  }
  function setNight(k) {
    k = clamp(+k || 0, 0, 1);
    night = k; sky.night = k; nightU.value = k;
    tintSky();
  }
  tintSky();

  const bestI = [0, 0, 0, 0], bestS = [0, 0, 0, 0];
  function update(dt, t, camPos) {
    timeU.value = t !== undefined ? t : timeU.value + dt;
    const T = timeU.value;
    if (camPos) { skyMesh.position.copy(camPos); stars.position.copy(camPos); }
    const cx = camPos ? camPos.x : 0, cz = camPos ? camPos.z : 0;
    bestI[0] = bestI[1] = bestI[2] = bestI[3] = -1;
    bestS[0] = bestS[1] = bestS[2] = bestS[3] = 0;
    for (let i = 0; i < fireHigh; i++) {
      const f = fires[i];
      if (!f) continue;
      const dx = f.x - cx, dz = f.z - cz, score = f.size / (20 + dx * dx + dz * dz);
      for (let k = 0; k < 4; k++) if (score > bestS[k]) {
        for (let m = 3; m > k; m--) { bestS[m] = bestS[m - 1]; bestI[m] = bestI[m - 1]; }
        bestS[k] = score; bestI[k] = i; break;
      }
    }
    for (let k = 0; k < 4; k++) {
      const l = lights[k], i = bestI[k];
      if (i < 0) { l.intensity = 0; continue; }
      const f = fires[i], flick = .85 + .1 * sin(T * 11 + i * 3) + .07 * sin(T * 23 + i * 7);
      l.position.set(f.x + sin(T * 7 + i) * .08, f.y + .9 * f.size, f.z);
      l.distance = 14 + f.size * 9;
      l.intensity = (10 + night * 26) * min(f.size, 3) * flick;
    }
  }

  function inWater(x, z) { return waterAreas.length > 0 && heightAt(x, z) < -.02; }

  group.traverse(o => { o.updateMatrix(); if (o !== skyMesh && o !== stars && !o.isLight) o.matrixAutoUpdate = false; });

  const world = {
    name, group, size, heightAt, obstacles, inWater, points, sky, houses, update, setNight, addFire,
    apply(scene, renderer) {
      scene.fog = fog; scene.background = background;
      if (renderer) renderer.setClearColor(background);
    },
    dispose() {
      group.removeFromParent();
      for (const o of owned) o.dispose();
      sun.dispose(); hemi.dispose(); for (const l of lights) l.dispose();
      group.clear();
    },
  };
  return world;
}
