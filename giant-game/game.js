/* ล้มยักษ์ : ดราฟแรก (blockout)
   สารบัญ: 1 ค่าปรับสมดุล · 2 ตัวช่วย · 3 ฉาก · 4 เอฟเฟกต์ · 5 พื้นผิวที่วิ่งไต่ได้ · 6 ยักษ์
           7 ผู้เล่น · 8 กล้อง · 9 นิ้วลาก · 10 คัตซีน/ด่าน · 11 ลูปหลัก */
{
const $ = id => document.getElementById(id);
if (!window.THREE) { $('load').textContent = 'โหลดตัววาดภาพ 3 มิติไม่ได้ ลองเช็กเน็ตแล้วเปิดใหม่'; throw new Error('three missing'); }
const T = THREE;

/* ───────── 1 ค่าปรับสมดุล (แก้ตรงนี้ที่เดียว) ───────── */
const LEVELS = [
  { name:'ยักษ์ตอไม้', H:13, hp:330,  skin:0x6b4a3a, plate:0x4d6b3a, sky:[0xf6b48a,0xd96a5a], ground:0xa8694c, tempo:.85,
    power:'ขวานเล่มเดียว', how:'วิ่งเก็บหลอด แล้วฟันข้อเท้าให้ล้ม', run:9,  body:3.4, dmg:1,   traps:3 },
  { name:'ยักษ์หิน', H:19, hp:700,  skin:0x6d6570, plate:0x9a8f86, sky:[0xf3cf8e,0xc97b4a], ground:0x9c7a4d, tempo:.95,
    power:'รองเท้าปีน', how:'วิ่งไต่ตัวยักษ์ได้เต็มสปีด ปัดลงบนตัวมันเพื่อแปะระเบิด', run:11.5, body:11, dmg:1.35, traps:4 },
  { name:'ยักษ์เขายาว', H:27, hp:1350, skin:0x7a3b3b, plate:0xe8d8b8, sky:[0xf29a9a,0x8f3f63], ground:0x8a4f55, tempo:1,
    power:'ใยโหน', how:'ปัดขึ้นค้างเพื่อโหน ปล่อยนิ้วเพื่อเหวี่ยงตัวออกไป', run:13, body:13, dmg:1.8, traps:5 },
  { name:'ยักษ์เหล็ก', H:37, hp:2600, skin:0x46505c, plate:0xb4442c, sky:[0xf7c9a0,0xb5524a], ground:0x7d5a50, tempo:1.1,
    power:'สลิงคู่', how:'ปัดไปทางไหน พุ่งไปทางนั้น ค้างนิ้วไว้เพื่อให้สลิงดึงต่อ', run:15, body:16, dmg:2.5, traps:6 },
  { name:'ราชายักษ์', H:52, hp:5200, skin:0x3a2436, plate:0xf0c040, sky:[0xff8f6b,0x5a1f4a], ground:0x6e3a4a, tempo:1.2,
    power:'พลังเทพ', how:'กดค้างกลางอากาศ เวลาจะช้าลง ปล่อยแล้วฟันทะลุ', run:19, body:23, dmg:3.8, traps:8 },
];
const TUNE = {
  gravity:24, chargeTime:.85, stacks:5, arena:115, leash:36,
  flowRun:.95, flowBody:1.5, flowAir:.6, flowTrap:9, flowTrapHit:20, flowDodge:25, flowIdle:-3, flowHurt:-40,
  fovIdle:44, fovRun:64, fovMax:100, camIdle:4.3, camRun:7, camMax:11.5,
  armorSpeed:18,       // เร็วกว่านี้ โดนตีเจ็บครึ่งเดียว และสลัดไม่หลุด
  napeGuard:.4,        // ตอนยักษ์ยังยืน จุดตายรับดาเมจแค่นี้
};

/* ───────── 2 ตัวช่วย ───────── */
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z), UP = V(0,1,0);
const clamp = (x,a,b) => Math.min(b,Math.max(a,x)), lerp = (a,b,t) => a+(b-a)*t;
const sm = (a,b,x) => { x = clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const damp = (r,dt) => 1-Math.exp(-r*dt), rnd = (a=1,b) => b===undefined ? Math.random()*a : a+Math.random()*(b-a);
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
const add = (a,b,k=1) => a.clone().addScaledVector(b,k);
const flat = v => V(v.x,0,v.z);
const unit = (v,fb=V(0,0,1)) => v.lengthSq()>1e-8 ? v.clone().normalize() : fb.clone();
const reject = (v,n) => add(v,n,-v.dot(n));
/* สปริง: หัวใจที่ทำให้ท่าทางไม่แข็ง ทุกมือ เท้า ลำตัว ไหลเข้าหาเป้าพร้อมน้ำหนัก */
class Spring { constructor(x){ this.x=x.clone(); this.v=V(); }
  to(t,w,dt,z=1){ this.v.addScaledVector(t,w*w*dt).addScaledVector(this.x,-w*w*dt).multiplyScalar(1/(1+2*z*w*dt)); this.x.addScaledVector(this.v,dt); return this.x; } }
class Spring1 { constructor(x=0){ this.x=x; this.v=0; }
  to(t,w,dt,z=1){ this.v=(this.v+(t-this.x)*w*w*dt)/(1+2*z*w*dt); this.x+=this.v*dt; return this.x; } }
/* แขนขาสองท่อน: รู้ต้นกับปลาย หาข้อพับให้เอง */
function ik(a,t,l1,l2,pole){
  const ax=t.clone().sub(a), d=clamp(ax.length(),Math.abs(l1-l2)+.01,l1+l2-.002*(l1+l2)); ax.normalize();
  const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1), p=unit(reject(pole,ax),V(1,0,0));
  return [ add(add(a,ax,l1*c),p,l1*Math.sqrt(1-c*c)), add(a,ax,d) ];
}

/* ───────── 3 ฉาก ───────── */
const stage=$('stage'), ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
ren.shadowMap.enabled=true; ren.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(50,2,.1,600);
scene.fog=new T.Fog(0xffffff,70,300);
const hemi=new T.HemisphereLight(0xfff0dd,0x6a3a4a,1.9), sun=new T.DirectionalLight(0xffe2b8,3.2);
sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.002; sun.shadow.normalBias=.15;
scene.add(hemi,sun,sun.target);
const mat=(c,o={})=>new T.MeshLambertMaterial({color:c,flatShading:true,...o}), glow=(c,o={})=>new T.MeshBasicMaterial({color:c,...o});
const mesh=(g,m,p=scene,sh=true)=>{ const o=new T.Mesh(g,m); o.castShadow=sh; o.receiveShadow=sh; p.add(o); return o; };
const BOX=new T.BoxGeometry(1,1,1);

const groundTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d');
  x.fillStyle='#fff'; x.fillRect(0,0,256,256);
  for(let i=0;i<90;i++){ x.fillStyle=`rgba(60,20,30,${rnd(.04,.16)})`; x.beginPath(); x.ellipse(rnd(256),rnd(256),rnd(4,26),rnd(2,9),rnd(3),0,7); x.fill(); }
  const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(26,26); t.anisotropy=4; return t; })();
const ground=mesh(new T.CircleGeometry(340,48),new T.MeshLambertMaterial({map:groundTex})); ground.rotation.x=-Math.PI/2; ground.castShadow=false;
const skyGeo=new T.SphereGeometry(420,16,12), sky=mesh(skyGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false}),scene,false);
const sunDisc=mesh(new T.CircleGeometry(38,32),glow(0xfff3d0,{fog:false}),scene,false);
const SUN=V(.55,.42,.72).normalize(); sunDisc.position.copy(SUN).multiplyScalar(400).setY(95); sunDisc.lookAt(0,60,0);
function paintSky([lo,hi]){ const a=new T.Color(lo),b=new T.Color(hi),p=skyGeo.attributes.position,col=new Float32Array(p.count*3),c=new T.Color();
  for(let i=0;i<p.count;i++){ c.copy(a).lerp(b,sm(-10,330,p.getY(i))); c.toArray(col,i*3); }
  skyGeo.setAttribute('color',new T.BufferAttribute(col,3)); scene.fog.color.copy(a); hemi.color.copy(a).lerp(new T.Color(1,1,1),.6); }
{ // ก้อนหินเล็กทั่วลาน ช่วยให้รู้สึกถึงความเร็ว
  const r=new T.InstancedMesh(new T.DodecahedronGeometry(.6,0),mat(0x7d5550),320), m=new T.Matrix4(), q=new T.Quaternion();
  for(let i=0;i<320;i++){ const a=rnd(6.3),d=8+Math.sqrt(Math.random())*150,s=rnd(.3,1.6); q.setFromEuler(new T.Euler(rnd(3),rnd(3),0));
    r.setMatrixAt(i,m.compose(V(Math.cos(a)*d,0,Math.sin(a)*d),q,V(s,s*.6,s))); } scene.add(r);
  for(let i=0;i<22;i++){ const a=i/22*6.283+rnd(.2),d=rnd(190,260),h=rnd(25,80); // เขาไกล
    const o=mesh(new T.ConeGeometry(h*.9,h,5),mat(0x8a4d58),scene,false); o.position.set(Math.cos(a)*d,h/2-4,Math.sin(a)*d); o.rotation.y=rnd(3); } }

/* ───────── 4 เอฟเฟกต์ ───────── */
const FX=(()=>{ const N=220, im=new T.InstancedMesh(BOX,new T.MeshLambertMaterial({}),N), P=[], m=new T.Matrix4(), q=new T.Quaternion(), e=new T.Euler(), c=new T.Color();
  im.frustumCulled=false; for(let i=0;i<N;i++){ P.push({l:0,p:V(),v:V(),s:0,g:1,m:1}); im.setColorAt(i,c.set(0xffffff)); im.setMatrixAt(i,m.makeScale(0,0,0)); } scene.add(im); let k=0;
  const rings=Array.from({length:14},()=>{ const o=mesh(new T.RingGeometry(.86,1,40),glow(0xffffff,{transparent:true,depthWrite:false,side:T.DoubleSide}),scene,false); o.rotation.x=-Math.PI/2; o.visible=false; o.u={l:0}; return o; });
  const nums=Array.from({length:12},()=>{ const d=document.createElement('div'); d.className='num'; $('nums').append(d); return {d,l:0,p:V()}; }); let nk=0;
  return { burst(pos,n,col,spd,size,g=1,life=.8){ for(let i=0;i<n;i++){ const o=P[k]; o.l=o.m=life*rnd(.6,1.3); o.p.copy(pos); o.v.set(rnd(-1,1),rnd(-.3,1.2),rnd(-1,1)).multiplyScalar(spd); o.s=size*rnd(.5,1.4); o.g=g; im.setColorAt(k,c.set(col)); k=(k+1)%N; } im.instanceColor.needsUpdate=true; },
    ring(pos,r0,r1,life,col,warn){ const o=rings.find(r=>r.u.l<=0); if(!o) return; o.u={l:life,m:life,r0,r1,warn}; o.position.copy(pos).setY(.12); o.material.color.set(col); o.visible=true; },
    num(pos,txt,size,col){ const o=nums[nk=(nk+1)%nums.length]; o.l=.9; o.p.copy(pos); o.d.textContent=txt; o.d.style.color=col; o.d.style.fontSize=size+'px'; },
    update(dt,rdt){ P.forEach((o,i)=>{ if(o.l<=0) return; o.l-=dt; o.v.y-=16*o.g*dt; o.v.multiplyScalar(1-1.2*dt); o.p.addScaledVector(o.v,dt); if(o.p.y<.05){o.p.y=.05;o.v.y*=-.3;}
        const s=o.l>0?o.s*Math.min(1,o.l/o.m*2):0; im.setMatrixAt(i,m.compose(o.p,q.setFromEuler(e.set(o.l*5+i,o.l*3,0)),V(s,s,s))); }); im.instanceMatrix.needsUpdate=true;
      rings.forEach(o=>{ const u=o.u; if(u.l<=0) return; u.l-=dt; const k=1-Math.max(0,u.l)/u.m; o.scale.setScalar(lerp(u.r0,u.r1,u.warn?k:Math.sqrt(k))); o.material.opacity=u.warn?.4+.5*Math.abs(Math.sin(k*18)):1-k; if(u.l<=0)o.visible=false; });
      nums.forEach(o=>{ if(o.l<=0) return; o.l-=rdt; o.p.y+=rdt*1.5; const s=o.p.clone().project(cam); o.d.style.opacity=o.l>0&&s.z<1?Math.min(1,o.l*3):0; o.d.style.transform=`translate(${(s.x*.5+.5)*view.w}px,${(-s.y*.5+.5)*view.h}px) translate(-50%,-50%) scale(${1+Math.max(0,o.l-.7)*3})`; }); } }; })();
/* แถบผ้า: ใช้ทั้งผ้าพันคอและรอยฟัน */
class Ribbon { constructor(n,col,op=1){ this.n=n; this.g=new T.BufferGeometry(); this.p=new Float32Array(n*6); this.g.setAttribute('position',new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage)); const ix=[]; for(let i=0;i<n-1;i++) ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); this.g.setIndex(ix);
    this.m=mesh(this.g,glow(col,{side:T.DoubleSide,transparent:op<1,opacity:op,depthWrite:op>=1}),scene,false); this.m.frustumCulled=false; }
  set(i,a,b){ a.toArray(this.p,i*6); b.toArray(this.p,i*6+3); } done(){ this.g.attributes.position.needsUpdate=true; } }
/* เสียงสังเคราะห์ ไม่ต้องโหลดไฟล์ */
const SND=(()=>{ let ac,nb; return { on(){ try{ if(!ac){ ac=new (window.AudioContext||window.webkitAudioContext)(); nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; } ac.resume(); }catch{} },
  noise(f0,f1,dur,vol,type='lowpass'){ if(!ac||ac.state!=='running') return; const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(); s.buffer=nb; s.loop=true; f.type=type; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); s.connect(f).connect(g).connect(ac.destination); s.start(t,rnd(.5)); s.stop(t+dur); },
  tone(f0,f1,dur,vol,type='sine'){ if(!ac||ac.state!=='running') return; const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur); },
  thud(v=1){ this.tone(90,28,.45,.5*v); this.noise(500,60,.4,.35*v); }, whoosh(v=1){ this.noise(500,2600,.22,.16*v,'bandpass'); },
  hit(v=1){ this.noise(3500,200,.18,.4*v); this.tone(240,50,.25,.4*v,'square'); }, roar(v=1){ this.tone(85,38,1.3,.35*v,'sawtooth'); this.noise(500,120,1.2,.3*v); }, zip(){ this.tone(420,1500,.14,.08,'triangle'); }, ding(){ this.tone(660,990,.22,.12,'triangle'); } }; })();

/* ───────── 5 พื้นผิวที่วิ่งไต่ได้: แคปซูลปลายสอบ ใช้ทั้งกระดูกยักษ์และเสาหิน ───────── */
class Surf { constructor(ra,rb,giant){ Object.assign(this,{ra,rb,giant,a:V(),b:V(),x:V(1,0,0),y:V(0,1,0),z:V(0,0,1),len:1,pa:V(),vel:V()}); }
  place(a,b,hint,dt=0,free=false){ if(dt>0) this.vel.copy(a).sub(this.a).multiplyScalar(1/dt).clampLength(0,40); this.a.copy(a); this.b.copy(b); this.len=a.distanceTo(b); this.y.copy(b).sub(a).normalize();
    // แขนขาใช้แกนเดิมหมุนตาม จะได้ไม่พลิกกระตุกตอนชี้ไปข้างหน้า
    const h=free&&dt>0?add(this.z,hint,.08*(1-Math.abs(hint.dot(this.y)))):hint.clone(); this.z.copy(unit(reject(h,this.y),this.z)); this.x.crossVectors(this.y,this.z); }
  local(p){ const d=p.clone().sub(this.a); return V(d.dot(this.x),d.dot(this.y),d.dot(this.z)); }
  world(l){ return this.a.clone().addScaledVector(this.x,l.x).addScaledVector(this.y,l.y).addScaledVector(this.z,l.z); }
  dist(p,n){ const t=clamp(((p.x-this.a.x)*this.y.x+(p.y-this.a.y)*this.y.y+(p.z-this.a.z)*this.y.z)/this.len,0,1), k=t*this.len;
    const dx=p.x-this.a.x-this.y.x*k, dy=p.y-this.a.y-this.y.y*k, dz=p.z-this.a.z-this.y.z*k, l=Math.hypot(dx,dy,dz)||1e-4; if(n) n.set(dx/l,dy/l,dz/l); return l-lerp(this.ra,this.rb,t); }
  point(t,toward){ const c=this.a.clone().lerp(this.b,t); return add(c,unit(reject(toward.clone().sub(c),this.y),this.z),lerp(this.ra,this.rb,t)); }
  apply(o){ o.matrix.makeBasis(this.x,this.y,this.z).setPosition(this.a); o.matrixWorldNeedsUpdate=true; } }
const capsuleGeo=(ra,rb,len,seg=9)=>{ const p=[]; for(let i=0;i<=4;i++){ const a=i/4*Math.PI/2; p.push(new T.Vector2(Math.sin(a)*ra+.001,-Math.cos(a)*ra)); } for(let i=0;i<=4;i++){ const a=i/4*Math.PI/2; p.push(new T.Vector2(Math.cos(a)*rb+.001,len+Math.sin(a)*rb)); } return new T.LatheGeometry(p,seg); };
const pillars=[]; { const m=mat(0xe2cdb4); for(let i=0;i<15;i++){ const a=i/15*6.283+rnd(-.12,.12), d=i%2?rnd(50,62):rnd(74,98), h=rnd(20,58), r=rnd(1.7,3), s=new Surf(r*1.2,r,false);
    s.place(V(Math.cos(a)*d,-1,Math.sin(a)*d),V(Math.cos(a)*d+rnd(-3,3),h,Math.sin(a)*d+rnd(-3,3)),V(0,0,1)); const o=mesh(capsuleGeo(r*1.2,r,s.len,7),m); o.matrixAutoUpdate=false; s.apply(o); pillars.push(s); } }
let surfs=[];
function nearest(p,only){ let best=null,bd=1e9; for(const s of surfs){ if(only&&!only(s)) continue; const d=s.dist(p); if(d<bd){bd=d;best=s;} } return {s:best,d:bd}; }
function normalAt(p){ const n=V(),t=V(); let m=1e9; const ds=surfs.map(s=>{ const d=s.dist(p); m=Math.min(m,d); return d; }); surfs.forEach((s,i)=>{ if(ds[i]-m<1.4){ s.dist(p,t); n.addScaledVector(t,Math.exp((m-ds[i])*4)); } }); return unit(n,UP); }

/* ───────── 6 ยักษ์ ───────── */
let G=null;
class Giant {
  constructor(L){ this.L=L; const s=this.s=L.H/10; this.pos=V(0,0,0); this.yaw=Math.PI; this.move=V(); this.maxHp=this.hp=L.hp; this.slow=Math.pow(1.5/s,.35)*L.tempo;
    this.act={k:'idle',t:0}; this.cd=2.5; this.onT=0; this.kneel=new Spring1(); this.pitch=new Spring1(); this.roll=new Spring1(); this.twist=new Spring1(); this.hip=new Spring1(4.6*s); this.off=new Spring(V());
    this.kneelT=0; this.phase=0; this.dead=false; this.top=0; this.topV=0; this.stag=0; this.trips=0; this.flash=0; this.final=false; this.look=new Spring(V(0,0,-1)); this.hist=[]; this.boulder=null;
    const S=(a,b)=>new Surf(a*s,b*s,true), B=this.B={ pelvis:S(.75,.75),torso:S(.85,1.15),chest:S(.75,.75),neck:S(.45,.45),head:S(.66,.6) };
    for(const i of [0,1]){ B['ua'+i]=S(.5,.42); B['fa'+i]=S(.42,.38); B['ha'+i]=S(.44,.4); B['th'+i]=S(.64,.47); B['sh'+i]=S(.47,.36); B['ft'+i]=S(.36,.32); }
    this.group=new T.Group(); scene.add(this.group); this.skin=mat(L.skin); this.plate=mat(L.plate);
    this.feet=[-1,1].map(k=>({p:V(k*.8*s,.36*s,0),from:V(),to:V(),t:1,dur:1})); this.hands=[-1,1].map(k=>new Spring(V(k*2*s,4*s,0))); this.handT=[V(),V()]; this.handW=[6,6];
    this.pose(0); this.meshes={};
    for(const k in B){ const b=B[k], o=this.meshes[k]=mesh(capsuleGeo(b.ra,b.rb,b.len),this.skin,this.group); o.matrixAutoUpdate=false; o.frustumCulled=false; }
    const deco=(bone,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,g=BOX)=>{ const o=mesh(g,m,this.meshes[bone]); o.position.set(x*s,y*s,z*s); o.scale.set(sx*s,sy*s,sz*s); o.rotation.set(rx,ry,rz); return o; };
    const eye=this.eye=glow(0xffe14d), cone=new T.ConeGeometry(.5,1,6), dark=mat(0x24141c);
    // หน้าอยู่ทาง +z ของหัว
    deco('head',eye,.24,.5,.58,.2,.1,.1); deco('head',eye,-.24,.5,.58,.2,.1,.1); deco('head',this.plate,0,.68,.5,.95,.16,.35); deco('head',this.skin,0,.28,.62,.2,.3,.25);
    this.jaw=deco('head',dark,0,-.02,.5,.6,.2,.3); 
    if(L.H>25) for(const k of [-1,1]) deco('head',this.plate,k*.7,.95,0,.28,L.H>45?1.3:1.0,.28,0,0,-k*.7,cone);
    if(L.H>45) for(let i=-1;i<2;i++) deco('head',this.plate,i*.32,1.35-Math.abs(i)*.1,.1,.22,.7,.22,0,0,-i*.25,cone);
    if(L.H<16) for(let i=0;i<5;i++) deco('head',this.plate,rnd(-.4,.4),1.15,rnd(-.3,.3),.4,.7,.4,rnd(-.4,.4),0,rnd(-.4,.4),cone);
    for(const i of [0,1]){ deco('ua'+i,this.plate,0,.1,0,1.2,.7,1.2); deco('sh'+i,this.plate,0,.7,.35,.6,1.1,.3); deco('fa'+i,this.plate,0,1,0,.95,.35,.95); }
    deco('torso',this.plate,0,1.5,1,1.5,.9,.35); deco('pelvis',dark,0,.55,.0,.9,1.5,1.75,0,0,0);
    this.weak=[['ankle0','sh0',2.1,.15],['ankle1','sh1',2.1,.15],['elbow0','fa0',.05,.1],['elbow1','fa1',.05,.1],['nape','neck',.3,0]].map(([id,bone,t,w])=>{ const b=B[bone], big=id==='nape';
      const o=mesh(new T.IcosahedronGeometry(big?.34*s:.25*s,0),glow(0xffe14d),this.meshes[bone],false); const l=V(0,t*s,-(lerp(b.ra,b.rb,clamp(t*s/b.len,0,1))+.02*s)); o.position.copy(l);
      const mk=new T.Sprite(new T.SpriteMaterial({map:markTex,color:0xffe14d,depthTest:false,transparent:true,opacity:.6,fog:false})); scene.add(mk);
      return {id,b,l,o,mk,hp:w*L.hp,max:w*L.hp,broken:false,pos:V(),kind:id.replace(/\d/,'')}; });
    this.pose(0); }
  dispose(){ scene.remove(this.group); this.group.traverse(o=>{ if(o.geometry&&o.geometry!==BOX) o.geometry.dispose(); }); this.weak.forEach(w=>scene.remove(w.mk)); if(this.boulder) scene.remove(this.boulder.o); }
  get f(){ return V(Math.sin(this.yaw),0,Math.cos(this.yaw)); }
  get side(){ return V(Math.cos(this.yaw),0,-Math.sin(this.yaw)); }
  /* จัดท่าทั้งตัวจากเป้าหมายไม่กี่จุด: สะโพก ลำตัว มือ เท้า */
  pose(dt){ const s=this.s,B=this.B,f=this.f,r=this.side, k=this.kneel.x, w=9*this.slow;
    const pit=this.pitch.x+this.top*1.32, u=UP.clone().multiplyScalar(Math.cos(pit)).addScaledVector(f,Math.sin(pit)).applyAxisAngle(f,this.roll.x), tf=f.clone().multiplyScalar(Math.cos(pit)).addScaledVector(UP,-Math.sin(pit)).applyAxisAngle(f,this.roll.x);
    const tr=r.clone().applyAxisAngle(f,this.roll.x).applyAxisAngle(u,this.twist.x), cf=tf.clone().applyAxisAngle(u,this.twist.x);
    let P=add(this.pos,UP,this.hip.x).add(this.off.x);
    if(this.top>0){ const a=this.top, hx=-.85*s, hy=2.15*s, K=add(this.pos,f,.85*s); K.y=.4*s; P=add(add(K,f,hx*Math.cos(a)+hy*Math.sin(a)),UP,hy*Math.cos(a)-hx*Math.sin(a)); }
    this.P=P; const C=add(P,u,2.6*s), N=add(C,u,.55*s), look=unit(this.look.x), hu=unit(add(u,look,-.12)), Hb=add(N,unit(add(u,cf,.25)),.75*s);
    B.pelvis.place(add(P,r,-.5*s),add(P,r,.5*s),tf,dt); B.torso.place(add(P,u,.3*s),C,cf,dt); B.chest.place(add(C,tr,-1.05*s),add(C,tr,1.05*s),cf,dt); B.neck.place(N,Hb,cf,dt); B.head.place(Hb,add(Hb,hu,.7*s),look,dt);
    for(const i of [0,1]){ const g=i?1:-1, sh=add(add(C,tr,1.55*g*s),u,-.05*s);
      const [e,hnd]=ik(sh,this.hands[i].x,1.9*s,1.85*s,add(add(tr.clone().multiplyScalar(g*.8),cf,-.8),u,-.4)), d=unit(hnd.clone().sub(e));
      B['ua'+i].place(sh,e,cf,dt,true); B['fa'+i].place(e,hnd,cf,dt,true); B['ha'+i].place(hnd,add(hnd,d,.55*s),cf,dt,true);
      const h=add(add(P,r,.55*g*s),u,-.2*s), [kn,an]=ik(h,this.feet[i].p,2.45*s,2.35*s,add(f,r,g*.18));
      B['th'+i].place(h,kn,f,dt,true); B['sh'+i].place(kn,an,f,dt,true); const a=k*Math.PI*.8, fd=unit(f.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP,-.12-Math.sin(a)*.2)); B['ft'+i].place(add(an,UP,-.02*s),add(an,fd,.95*s),UP,dt); }
    this.list=Object.values(B); if(this.meshes) for(const n in B) B[n].apply(this.meshes[n]); if(this.weak) this.weak.forEach(w=>w.pos.copy(w.b.world(w.l))); }
  hand(i){ return this.hands[i].x; }
  start(k,o={}){ this.act={k,t:0,...o}; }
  update(dt,play){ const s=this.s,L=this.L,f=this.f,r=this.side,sp=dt*this.slow,A=this.act,p=P; A.t+=sp; this.flash=Math.max(0,this.flash-dt*5);
    this.hist.push(p.pos.clone()); const lagN=Math.round(.34/Math.max(dt,.004)); if(this.hist.length>90) this.hist.shift(); const lag=this.hist[Math.max(0,this.hist.length-1-lagN)];
    const on=p.mode==='body'&&p.surf.giant, to=flat(p.pos.clone().sub(this.pos)), dist=to.length(), want=Math.atan2(to.x,to.z); this.onT=on?this.onT+dt:0;
    // ท่าพักมือสองข้าง
    const C=this.B.torso.b, breathe=Math.sin(time*1.6*this.slow);
    for(const i of [0,1]){ const g=i?1:-1; this.handT[i]=add(add(add(C,r,g*(2.2+.05*breathe)*s),UP,(-3.1+.1*breathe)*s),f,(.5+Math.sin(this.phase+(i?0:Math.PI))*.9*clamp(this.move.length()/s,0,1))*s); this.handW[i]=5; }
    let pitch=.08+.02*breathe, roll=Math.sin(this.phase)*.05, twist=0, kneel=0, hip=4.62*s-.07*s*breathe*.5, turn=0, speed=0;
    if(this.dead) return this.die(dt);
    if(this.stag>0){ this.stag-=dt; pitch=-.22+Math.sin(time*22)*.03; twist=Math.sin(time*9)*.12; for(const i of [0,1]) this.handT[i].addScaledVector(UP,2*s).addScaledVector(r,(i?1:-1)*s); }
    else switch(play?A.k:'idle'){
      case 'idle': { turn=1; const face=Math.abs(wrap(want-this.yaw)); if(play&&dist>2.6*s&&!on) speed=(1.05+(dist>6*s?.5:0))*s*clamp(1.4-face,0,1); this.cd-=sp;
        if(play&&this.cd<=0){ if(on){ this.start(this.onT>3.2&&Math.random()<.5?'shake':'swat',{h:this.pickHand(p)}); } else if(dist<2.3*s) this.start('stomp',{i:Math.sign(wrap(want-this.yaw))>0?1:0}); else if(dist<4.7*s&&face<.9) this.start('slam',{i:wrap(want-this.yaw)>0?1:0}); else if(dist>6*s&&face<.7) this.start('throw',{i:1}); else this.cd=.3; } break; }
      case 'slam': { const W=1.05, i=A.i, hr=.45*s; turn=A.t<W*.7?.8:0; if(A.t<W*.8||!A.at) A.at=flat(lag).setY(hr); if(!A.w){ A.w=1; } if(A.t>W*.45&&!A.r){ A.r=1; }
        if(A.t>W*.8&&!A.warn){ A.warn=1; FX.ring(A.at,.3*s,s+1.6,.32/this.slow,0xff3020,true); }
        if(A.t<W){ pitch=-.2; twist=(i?-1:1)*.35; this.handT[i]=add(add(add(C,UP,3.3*s),r,(i?1:-1)*1.2*s),f,-.6*s); this.handW[i]=7; }
        else { const q=Math.min(1,dist/(4.5*s)); pitch=.85+.35*q; hip=(4.62-1.35)*s; this.handT[i]=A.at.clone(); this.handW[i]=16; if(!A.hit&&this.hand(i).y<hr*2.2||(!A.hit&&A.t>W+.45)){ A.hit=1; this.quake(this.hand(i),s+1.6,34); } if(A.t>W+1.9) this.end(1); } break; }
      case 'stomp': { const W=.8, ft=this.feet[A.i]; if(A.t<W*.8||!A.at) A.at=flat(lag); const d=A.at.clone().sub(this.pos); d.clampLength(0,2.4*s); const at=add(this.pos,d); at.y=.36*s; if(A.t>W*.7&&!A.warn){ A.warn=1; FX.ring(at,.3*s,.9*s+1.4,.3/this.slow,0xff3020,true); }
        if(A.t<W){ ft.p.lerp(at.clone().setY(1.9*s),damp(6,dt)); pitch=-.12; roll=(A.i?1:-1)*-.12; } else { ft.p.lerp(at,damp(26,dt)); if(!A.hit&&A.t>W+.12){ A.hit=1; this.quake(at,.9*s+1.4,30); this.step(ft,A.i); } if(A.t>W+.6){ ft.t=1; this.end(.9); } } break; }
      case 'swat': { const i=A.h, W=.65, n=p.up; if(!on&&!A.hit&&A.t<W){ this.end(.4); break; } if(A.t<W||!A.at){ A.at=lag.clone(); A.n=n.clone(); this.handT[i]=add(lag,n,1.9*s); this.handW[i]=8; } else { this.handT[i]=A.at; this.handW[i]=20; if(!A.hit&&A.t>W+.16){ A.hit=1; const hp=this.B['ha'+i]; const near=Math.min(hp.dist(p.pos),A.at.distanceTo(p.pos)-.5*s); cam3.shake(.35); SND.thud(.8);
            if(near<.7+.12*s){ p.hurt(24,add(add(A.n,UP,.6),r,(i?-1:1)*.5).multiplyScalar(13)); } else if(on){ this.damage(L.hp*.035,A.at,'ตบโดนตัวเอง'); p.gain(14); } } if(A.t>W+.55) this.end(1.2); } break; }
      case 'shake': { const k=sm(0,.5,A.t)*(1-sm(1.7,2.1,A.t)); if(!A.r){ A.r=1; SND.roar(.7); tell('มันจะสลัด วิ่งให้เร็ว หรือกดค้างเพื่อเกาะ'); } const a=A.t>.6?1:.25; twist=Math.sin(A.t*13)*.55*k*a; roll=Math.sin(A.t*11)*.22*k*a; pitch=Math.sin(A.t*8)*.2*k*a; if(A.t>.75&&A.t<1.6&&on&&p.speed<Math.min(TUNE.armorSpeed,L.body*.75)&&p.charge<=0){ p.hurt(8,add(p.up.clone(),UP,.7).multiplyScalar(13)); } if(A.t>2.1){ this.end(1.4); } break; }
      case 'throw': { const i=1, W=.8; turn=.8; if(A.t<W){ pitch=.95; hip=3.3*s; this.handT[i]=add(add(this.pos,f,2.8*s),r,s).setY(.5*s); this.handW[i]=8; } else { if(!A.b){ A.b=1; if(this.boulder) scene.remove(this.boulder.o); this.boulder={o:mesh(new T.DodecahedronGeometry(.62*s,0),mat(0x5a3f45)),held:true,v:V(),p:V()}; cam3.shake(.15); }
          const b=this.boulder; if(A.t<W+.75){ pitch=-.25; twist=-.5; this.handT[i]=add(add(add(C,UP,2.8*s),f,-1.2*s),r,s); this.handW[i]=7; } else { pitch=.5; twist=.5; this.handT[i]=add(add(C,f,3.6*s),UP,.6*s); this.handW[i]=15; if(b&&b.held&&A.t>W+.9){ b.held=false; const lead=add(p.pos,p.vel,.55*(L.tempo-.3)), d=lead.clone().sub(b.p), tt=clamp(d.length()/(30+4*s),.7,2.4); b.v.copy(d).multiplyScalar(1/tt); b.v.y+=.5*20*tt; b.at=lead.clone(); FX.ring(flat(lead),.5,.8*s+1.8,tt,0xff3020,true); SND.whoosh(2); } } if(A.t>W+1.7) this.end(1.6); } break; }
      case 'kneel': { kneel=1; hip=2.5*s; pitch=.55+Math.sin(time*2)*.04; for(const i of [0,1]){ this.handT[i]=add(add(this.pos,f,2.9*s),r,(i?1:-1)*1.7*s).setY(.45*s); this.handW[i]=9; }
        if(!this.final&&A.t>9*this.slow){ this.weak.forEach(w=>{ if(w.kind==='ankle'){ w.broken=false; w.hp=w.max*.6; } }); SND.roar(.6); this.trips=0; this.end(1); } break; } }
    // หมุนตัว เดิน
    this.yaw+=clamp(wrap(want-this.yaw),-1,1)*turn*.95*this.slow*dt*(on?.25:1); this.move.lerp(f.multiplyScalar(speed),damp(2.5,dt)); if(kneel) this.move.set(0,0,0); this.pos.addScaledVector(this.move,dt); if(this.pos.length()>TUNE.leash) this.pos.setLength(TUNE.leash);
    this.springs(dt,pitch,roll,twist,kneel,hip); this.walk(dt,kneel); this.updBoulder(dt); this.finishPose(dt,on||dist<8*s?p.pos:null); }
  springs(dt,pi,ro,tw,kn,hip){ const w=6.5*this.slow; this.pitch.to(pi,w,dt,.8); this.roll.to(ro,w,dt,.6); this.twist.to(tw,w,dt,.65); this.kneel.to(kn,w,dt,.9); this.hip.to(hip-Math.abs(Math.sin(this.phase))*.12*this.s*clamp(this.move.length()/this.s,0,1),w,dt,.65); this.off.to(this.side.multiplyScalar(Math.sin(this.phase)*.16*this.s*clamp(this.move.length()/this.s,0,1)),w,dt); for(const i of [0,1]){ const t=this.handT[i]; t.y=Math.max(t.y,.42*this.s); this.hands[i].to(t,this.handW[i]*this.slow*1.1,dt,.72); } }
  walk(dt,kn){ const s=this.s,f=this.f,r=this.side; this.feet.forEach((ft,i)=>{ const g=i?1:-1; if(kn||this.dead){ ft.t=1; ft.p.lerp(add(add(this.pos,f,-1.45*s),r,g*.75*s).setY(.36*s),damp(7*this.slow,dt)); return; }
      if(this.act.k==='stomp'&&this.act.i===i) return; const ideal=add(add(this.pos,r,g*.78*s),this.move,.42/this.slow).setY(.36*s), o=this.feet[1-i];
      if(ft.t<1){ ft.t=Math.min(1,ft.t+dt/ft.dur); ft.to.lerp(ideal,damp(4,dt)); const k=sm(0,1,ft.t); ft.p.lerpVectors(ft.from,ft.to,k); ft.p.y=.36*s+Math.sin(k*Math.PI)*.75*s; this.phase=(i?0:Math.PI)+k*Math.PI-Math.PI/2; if(ft.t>=1) this.step(ft,i); }
      else if(o.t>=1&&ft.p.distanceTo(ideal)>(.45+(this.last===i?.35:0))*s){ ft.t=0; ft.dur=.6/this.slow; ft.from.copy(ft.p); ft.to.copy(ideal); this.last=i; } }); }
  step(ft,i){ const d=ft.p.distanceTo(P.pos); cam3.shake(clamp(.35*this.s/ (4+d*.35),0,.4)); SND.thud(clamp(1.2-d/60,.12,.8)); FX.burst(flat(ft.p),7,L_().ground,2.2*this.s*.7,.25*this.s,.5,.7);
    for(const t of traps) if(!t.bone&&!t.used&&t.p.distanceTo(flat(ft.p))<.85*this.s+.9){ t.used=true; t.life=.01; const w=this.weak[i]; this.hitWeak(w,this.maxHp*.055); P.gain(TUNE.flowTrapHit); this.trips++; tell('กับดักทำงาน'); FX.burst(t.p,14,0xffe14d,7,.25); SND.hit(1); if(this.trips>=3) this.fallKneel(); else { this.stag=1.1; this.act={k:'idle',t:0}; this.cd=.8; } break; } }
  pickHand(p){ const id=Object.keys(this.B).find(k=>this.B[k]===p.surf)||''; if(/^(ua|fa|ha)0/.test(id)) return 1; if(/^(ua|fa|ha)1/.test(id)) return 0; return p.pos.clone().sub(this.P).dot(this.side)>0?1:0; }
  end(cd){ this.act={k:'idle',t:0}; this.cd=cd*rnd(.8,1.3)/this.L.tempo; }
  quake(at,r,dmg){ const g=flat(at); FX.ring(g,.5,r*1.5,.5,0xfff0d0); FX.burst(g,22,L_().ground,1.6*this.s+3,.22*this.s,.8,1); cam3.shake(clamp(1-P.pos.distanceTo(g)/60,.1,.8)); SND.thud(1); if((P.mode==='ground'||P.pos.y<1.2)&&flat(P.pos).distanceTo(g)<r) P.hurt(dmg,add(unit(flat(P.pos).sub(g)).multiplyScalar(12),UP,9)); }
  updBoulder(dt){ const b=this.boulder; if(!b) return; if(b.held){ b.p.copy(this.B['ha1'].b); if(this.act.k!=='throw'){ b.held=false; b.v.set(0,0,0); } } else { b.v.y-=20*dt; b.p.addScaledVector(b.v,dt); b.o.rotation.x+=dt*4; if(P.mode!=='cine'&&b.p.distanceTo(P.pos)<.62*this.s+.8&&b.v.length()>8) P.hurt(30,unit(b.v).multiplyScalar(13).add(V(0,7,0))); if(b.p.y<.5*this.s){ this.quake(b.p,.8*this.s+1.8,26); FX.burst(b.p,20,0x5a3f45,9,.5); scene.remove(b.o); b.o.geometry.dispose(); this.boulder=null; return; } } b.o.position.copy(b.p); }
  finishPose(dt,target){ const d=target?unit(target.clone().sub(this.B.head.a)):this.f, f=this.f; if(d.dot(f)<.25) d.addScaledVector(f,.25-d.dot(f)+.2).normalize(); this.look.to(d,5*this.slow,dt,.8); this.pose(dt); this.skin.emissive.setRGB(this.flash*.6,this.flash*.25,this.flash*.15); this.jaw.position.y=(-.02-.16*(this.act.k==='shake'||this.stag>0||this.dead?1:.2*Math.abs(Math.sin(time*2))))*this.s;
    for(const w of this.weak){ const open=w.kind!=='nape'||this.act.k==='kneel'; w.o.visible=!w.broken; w.o.material.color.set(w.kind==='nape'?(open?0xff3b2a:0xa8763a):0xffe14d); w.o.scale.setScalar(1+.14*Math.sin(time*7)+(this.final&&w.kind==='nape'?.3:0)); w.o.rotation.y=time*2; w.mk.visible=state==='play'&&!w.broken&&(w.kind!=='nape'||P.mode!=='ground'||open); w.mk.material.color.copy(w.o.material.color); w.mk.position.copy(w.pos); const q=cam.position.distanceTo(w.pos); w.mk.scale.setScalar(q*(w.kind==='nape'&&open?.085:.05)*Math.tan(cam.fov*Math.PI/360)*2); w.mk.material.opacity=clamp(1.1-q/90,.25,.75); } }
  damage(d,at,txt){ if(this.dead) return; this.hp=Math.max(1,this.hp-d); this.flash=1; FX.num(at,txt||String(Math.round(d)),clamp(18+d*.05,18,44),txt?'#ffe14d':'#fff'); if(this.hp<=1&&!this.final){ this.final=true; this.fallKneel(); tell('มันหมดแรงแล้ว ฟันจุดแดงหลังคอ',4); } }
  hitWeak(w,d){ this.damage(d,w.pos); if(w.kind==='nape'||w.broken) return; w.hp-=d; if(w.hp<=0){ w.broken=true; FX.burst(w.pos,26,0xffe14d,9,.3); SND.roar(.8); cam3.shake(.4); if(w.kind==='ankle'){ if(this.weak[0].broken&&this.weak[1].broken) this.fallKneel(); else this.stag=1.3; } else { this.stag=1.6; tell('แขนมันอ่อนแรงแล้ว'); } } }
  fallKneel(){ if(this.dead) return; if(this.act.k!=='kneel'){ this.start('kneel'); this.stag=0; cam3.shake(.7); SND.roar(1); if(!this.final) tell('ยักษ์คุกเข่า รีบขึ้นไปฟันหลังคอ',3); } else this.act.t=0; }
  /* ล้ม: ทรุดเข่า แล้วคว่ำแบบมีแรงโน้มถ่วง เด้งหนึ่งที แขนปล่อยไหลตามตัว */
  die(dt){ const s=this.s,f=this.f,r=this.side,END=1.77; this.dt=(this.dt||0)+dt; const t=this.dt, C=this.B.torso.b, dust=(p,n,k)=>FX.burst(p,n,L_().ground,k*s,.3*s,.55,1.8);
    // เข่ากระแทกพื้นก่อน
    if(!this.knee&&this.hip.x<=2.5*s){ this.knee=true; this.hip.x=2.5*s; this.hip.v=Math.abs(this.hip.v)*.2; cam3.shake(.8); SND.thud(1.3); const k=flat(add(this.pos,f,.6*s)); dust(k,26,2); FX.ring(k,.6*s,3*s,.9,0xfff0d0); } if(this.knee&&this.hip.x<2.42*s){ this.hip.x=2.42*s; this.hip.v=Math.max(0,this.hip.v); }
    if(this.knee&&t>1.15){ this.topV+=(.26+1.9*Math.sin(this.top))*dt*1.5/Math.sqrt(s/1.5); this.top+=this.topV*dt;
      if(this.top>=END){ this.top=END; if(!this.fell){ this.fell=true; cam3.shake(1.5); SND.thud(1.6); SND.noise(300,40,1.6,.6); for(const k of [0,.35,.7,1]){ const q=flat(this.B.torso.a.clone().lerp(this.B.head.b,k)); FX.ring(q,s,s*4.5,1.2,0xfff0d0); dust(q,30,3.2); } } else if(this.topV>.12){ cam3.shake(.5); SND.thud(.7); dust(flat(C),16,1.8); } this.topV=this.topV>.12?-this.topV*.24:0; } }
    const a=this.top, down=sm(.7,1.5,a); // ตัวราบไปกับพื้น แขนเหวี่ยงออกแล้วแผ่ หัวตะแคงหากล้อง
    for(const i of [0,1]){ const g=i?1:-1; if(a<.12){ this.handT[i]=add(add(C,r,g*2*s),UP,-3*s); this.handW[i]=3.5; } else { const near=g===(this.camSide||1); this.handT[i]=add(add(C,f,lerp(.6,near?-1.5:2.6,down)*s),r,g*lerp(2.6,near?4.5:3.7,down)*s).setY(lerp(C.y-1.5*s,.42*s,sm(.5,1.2,a))); this.handW[i]=6; } }
    this.springs(dt,-.12,this.fell?0:.05*Math.sin(t*3),0,1,2.55*s); this.walk(dt,1);
    if(a>0){ this.lean??=this.pitch.x; this.pitch.x=lerp(this.lean,.85*a,sm(0,.4,a))-a*1.32; this.pitch.v=0; this.feet.forEach((ft,i)=>{ ft.p.copy(add(add(this.pos,f,lerp(-1.45,-1.72,down)*s),r,(i?1:-1)*.75*s)).setY(lerp(.36,.5,down)*s); }); const h=this.hands; for(const i of [0,1]) h[i].x.y=Math.max(h[i].x.y,.42*s); }
    const cs=this.camSide||1; this.finishPose(dt,a>.5?add(add(this.B.head.a,r,cs*4*s*down),f,4*s*(1-down*.8)):null); }
}
const markTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.strokeStyle='#fff'; x.lineWidth=6; x.translate(32,32); x.rotate(.785); for(let i=0;i<4;i++){ x.rotate(1.5708); x.beginPath(); x.moveTo(20,8); x.lineTo(20,20); x.lineTo(8,20); x.stroke(); } return new T.CanvasTexture(c); })();
const L_=()=>LEVELS[level];

/* กับดัก: บนพื้น = หนามดัก, บนตัวยักษ์ = ระเบิดแปะ */
let traps=[]; const trapGeo=new T.ConeGeometry(.5,.55,4), bombGeo=new T.OctahedronGeometry(.38,0);
function addTrap(p,surf,n){ const o=mesh(surf?bombGeo:trapGeo,glow(surf?0xff5a2a:0xffe14d)); const t={o,p:p.clone(),bone:surf,l:surf?surf.local(add(p,n,.15)):null,life:1,grow:0}; traps.push(t); return t; }
function updTraps(dt){ for(const t of traps){ t.grow=Math.min(1,t.grow+dt*5); if(t.used) t.life-=dt*4; if(t.bone) t.p.copy(t.bone.world(t.l)); t.o.position.copy(t.p).y+=t.bone?0:.25; t.o.rotation.y+=dt*2; const e=t.grow*(1+.4*Math.sin(t.grow*Math.PI)); t.o.scale.setScalar(Math.max(.001,e*(t.bone?1.2+.15*Math.sin(time*12):1.5)*clamp(t.life,0,1))); } traps=traps.filter(t=>{ if(t.life<=0) scene.remove(t.o); return t.life>0; }); }

/* ───────── 7 ผู้เล่น ───────── */
class Player {
  constructor(){ this.g=new T.Group(); this.g.matrixAutoUpdate=false; scene.add(this.g); const cloth=mat(0xf3ead8), skin=mat(0xc98a62), dark=mat(0x2c2030), teal=mat(0x18b7a6);
    const b=(m,x,y,z)=>{ const o=mesh(BOX,m,this.g); o.scale.set(x,y,z); o.frustumCulled=false; return o; };
    this.m={ torso:b(cloth,.42,.6,.26), hips:b(dark,.34,.22,.24), head:b(skin,.27,.3,.28), hair:b(dark,.31,.17,.32), arm:[0,1].map(()=>[b(cloth,.13,1,.13),b(skin,.11,1,.11)]), leg:[0,1].map(()=>[b(dark,.17,1,.17),b(teal,.15,1,.15)]), foot:[0,1].map(()=>b(dark,.15,.1,.28)) };
    this.axe=new T.Group(); this.g.add(this.axe); const h=mesh(BOX,mat(0x6a4630),this.axe); h.scale.set(.06,1.15,.06); h.position.y=.35; this.blade=mesh(BOX,mat(0xdfe6ea,{emissive:0x000000}),this.axe); this.blade.scale.set(.07,.4,.42); this.blade.position.set(0,.78,.2);
    this.scarf=Array.from({length:9},()=>({p:V(),o:V()})); this.scarfR=new Ribbon(9,0x25e6cf); this.trail=Array.from({length:14},()=>[V(),V()]); this.trailR=new Ribbon(14,0xffffff,.55);
    this.rope=[0,1].map(()=>{ const o=mesh(new T.CylinderGeometry(1,1,1,5),glow(0xffffff),scene,false); o.visible=false; return o; });
    this.sp={ hipY:new Spring1(.95), lean:new Spring1(), roll:new Spring1(), tw:new Spring1(), feet:[new Spring(V(-.13,0,0)),new Spring(V(.13,0,0))], hands:[new Spring(V(-.4,.9,0)),new Spring(V(.4,.9,0))], axe:new Spring(V(0,1,.3)) };
    this.reset(V(0,0,20)); }
  reset(pos){ Object.assign(this,{pos:pos.clone(),vel:V(),up:UP.clone(),vup:UP.clone(),fwd:V(0,0,-1),mode:'ground',surf:null,l:V(),tv:V(),hp:100,flow:0,charge:0,charging:false,noAtt:0,inv:0,roll:0,rollDir:V(),att:0,attK:1,lunge:null,line:null,phase:0,speed:0,trapN:L_().traps,trapCd:0,hurtT:0,sinceHurt:9,spin:0,stats:{t:0,top:0,hits:0},lastTrap:V(999,0,0),air:0,combo:0,runT:0});
    this.scarf.forEach(s=>{ s.p.copy(pos); s.o.copy(pos); }); }
  get stacks(){ return Math.min(TUNE.stacks,Math.floor(this.flow/(100/TUNE.stacks)+.001)); }
  gain(x){ const a=this.stacks; this.flow=clamp(this.flow+x,0,100); if(this.stacks>a) SND.ding(); }
  max(){ const L=L_(), base=this.mode==='body'?L.body:L.run; return base*(1+.07*this.stacks)*(.8+.2*sm(0,2,this.runT))*(this.charging?.85:1); }
  hurt(d,kick){ if(this.mode==='cine'||this.hp<=0) return; if(this.inv>0){ if(this.roll>0&&!this.dodged){ this.dodged=true; this.gain(TUNE.flowDodge); slow(.25,.4); tell('หลบสวย'); } return; } if(this.speed>TUNE.armorSpeed) d*=.5; this.hp-=d; this.inv=.9; this.gain(TUNE.flowHurt); this.cut(); this.charging=false; this.charge=0; this.lunge=null; this.mode='air'; this.noAtt=.6; this.vel.copy(kick); this.hurtT=.7; this.sinceHurt=0; cam3.shake(.7); SND.hit(1); slow(.15,.1); FX.burst(this.pos,10,0xff4b3a,6,.15); if(this.hp<=0) lose(); }
  cut(boost){ if(!this.line) return; if(boost&&this.mode==='air'){ this.vel.multiplyScalar(1.12); this.vel.y+=4; } this.line=null; }
  camDir(st){ const y=cam3.yaw,p=cam3.pitch; return {f:V(Math.sin(y),0,Math.cos(y)),r:V(-Math.cos(y),0,Math.sin(y)),look:V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p))}; }
  /* ── คำสั่งจากนิ้ว ── */
  swipe(x,y){ const deg=Math.atan2(y,x), up=y>.45, down=y<-.6; if(this.lunge||this.hurtT>.35) return; const tier=level;
    if(down){ if(this.mode==='air'){ this.vel.y=Math.min(this.vel.y,0)-24; this.cut(); SND.whoosh(); } else if(this.mode==='body'&&tier===0){ this.leave(3); } else this.trap(); done('trap'); return; }
    if(tier>=3&&(up||this.mode!=='ground')){ this.shoot(x,y,true); return; }
    if(up){ if(tier>=2&&this.shoot(x,y,false)) return; if(this.mode==='body') this.leave(9); else if(this.mode==='ground'){ this.mode='air'; this.vel.y=tier?12.5:10; this.air=0; SND.whoosh(.6); } done('jump'); return; }
    // ปัดข้าง: กลิ้งหลบ
    if(this.roll<=0){ const {r}=this.camDir(); this.roll=.42; this.inv=Math.max(this.inv,.36); this.dodged=false; this.rollDir.copy(r).multiplyScalar(Math.sign(x)); const v=this.rollDir.clone().multiplyScalar(13+level*2); if(this.mode==='body') this.tv.copy(reject(v,this.up)); else { this.vel.x=v.x; this.vel.z=v.z; } SND.whoosh(.8); done('roll'); } }
  leave(k){ const n=this.up; this.vel.copy(this.tv).addScaledVector(this.surf.vel,.6).addScaledVector(n,k).addScaledVector(UP,k*.6); this.mode='air'; this.noAtt=.35; this.air=0; SND.whoosh(.6); }
  trap(){ if(this.trapN<=0){ tell('กับดักหมด รอเติมแป๊บเดียว',1.2); return; } this.trapN--; if(this.mode==='body'&&this.surf.giant) addTrap(this.pos,this.surf,this.up); else if(this.mode==='ground') addTrap(this.pos); else { this.trapN++; return; }
    if(this.pos.distanceTo(this.lastTrap)>3) this.gain(TUNE.flowTrap); this.lastTrap.copy(this.pos); SND.ding(); this.sp.hipY.v-=4; }
  /* หาจุดเกาะ: ใยช่วยเล็งเยอะ สลิงคู่เล็งตามทิศที่ปัด */
  shoot(x,y,gear){ const {f,r,look}=this.camDir(), st=input.stick, range=55+G.s*6; let aim; if(gear) aim=unit(look.clone().addScaledVector(r,x*.75).addScaledVector(UP,y*.65)); else aim=unit(f.clone().multiplyScalar(.55+st.y*.4).addScaledVector(r,st.x*.6+x*.4).addScaledVector(UP,.75));
    let best=null,bs=-9; for(const s of surfs) for(const t of [.12,.35,.6,.85,1]){ const q=s.point(t,this.pos), d=q.clone().sub(this.pos), l=d.length(); if(l<5||l>range||(!gear&&q.y<this.pos.y+4)||q.y<1) continue; const a=d.multiplyScalar(1/l).dot(aim); if(a<(gear?.5:.15)) continue; const sc=a*(gear?1.6:1)-l/range*.3+(s.giant?.16:0)-(s===this.surf?.35:0); if(sc>bs){bs=sc;best={s,q};} }
    if(!best){ if(this.mode==='ground'){ this.mode='air'; this.vel.y=13; } else if(gear&&this.dashes>0){ this.dashes--; this.vel.lerp(aim.multiplyScalar(26),.8); SND.whoosh(); } return true; }
    if(this.mode==='body') this.leave(6); if(this.mode==='ground'){ this.vel.y=Math.max(this.vel.y,9); this.mode='air'; this.pos.y+=.1; }
    const d=best.q.distanceTo(this.pos); this.line={s:best.s,l:best.s.local(best.q),len:d*.96,t:0,gear,held:true}; this.noAtt=.28; const dir=unit(best.q.clone().sub(this.pos)); if(gear) this.vel.addScaledVector(dir,level>=4?26:18); else this.vel.addScaledVector(unit(reject(add(f,r,st.x*.6),dir)),7); SND.zip(); done('sling'); return true; }
  release(){ if(this.line) this.line.held=false; }
  /* ── ฟัน: ยิ่งชาร์จ ยิ่งเร็ว ยิ่งสแตกเยอะ ยิ่งแรง ── */
  strike(c){ this.charging=false; if(this.hurtT>.3||this.lunge) return; const L=L_(), full=c>=.98, reach=4+13*c+level*3.5*(c>.3?1:.3); let best=null,bs=1e9; const look=this.camDir().look;
    for(const w of G.weak){ if(w.broken) continue; const d=w.pos.distanceTo(this.pos)-.3*G.s; if(d>reach) continue; const a=unit(w.pos.clone().sub(this.pos)).dot(look), sc=d*(1.5-.5*a)*(w.kind==='nape'?(G.act.k==='kneel'?.4:.85):1); if(sc<bs){bs=sc;best=w;} }
    this.att=1; this.attK=1.0+.25*this.stacks+(c>.3?-.2:.8); this.combo^=1; SND.whoosh(.7+c); const power={c,full,spd:Math.max(this.speed,this.vel.length()*(this.mode==='air'?1:0)),st:this.stacks};
    if(best&&(c>.25||best.pos.distanceTo(this.pos)>2.6+.3*G.s)&&!(c<=.25&&best.pos.distanceTo(this.pos)>5+.3*G.s)){ this.cut(); if(this.mode==='body') this.leave(2); this.lunge={w:best,t:0,power,v:Math.max(26+c*16,power.spd*1.25)}; this.inv=Math.max(this.inv,.4); this.mode='air'; }
    else if(best&&best.pos.distanceTo(this.pos)<=2.6+.3*G.s) this.connect(best,power);
    else { const q=nearest(this.pos,s=>s.giant); if(q.d<2.6){ const d=this.calc(power)*.35; G.damage(d,add(this.pos,this.up,1)); this.spend(power); this.impact(add(this.pos,this.up,.6),d,c); } else if(c>.3&&this.mode!=='body'){ const v=unit(this.mode==='air'?add(this.vel,look,8):add(this.fwd,this.vel,.1)); this.vel.addScaledVector(v,10+16*c); } } }
  calc(q){ return 11*L_().dmg*(1+1.6*q.c)*(1+q.spd/26)*(1+.16*q.st)*(q.full?1+.22*q.st:1); }
  spend(q){ if(q.full){ this.flow=0; let n=0; for(const t of traps) if(t.bone&&!t.used){ t.used=true; n++; FX.burst(t.p,16,0xff8a3a,10,.35); G.damage(G.maxHp*.03+12*L_().dmg,t.p); FX.ring(t.p,.3,3,.3,0xffb060); } if(n){ cam3.shake(.5+n*.1); SND.thud(1.4); G.stag=Math.max(G.stag,G.act.k==='kneel'?0:1); } } else this.gain(4); }
  impact(at,d,c){ this.stats.hits++; slow(.05,.05+.07*c); cam3.shake(.15+.4*c); SND.hit(.6+.5*c); FX.burst(at,8+20*c|0,0xfff0c0,6+8*c,.14+.12*c); }
  connect(w,q){ let d=this.calc(q)*(w.kind==='nape'?(G.act.k==='kneel'?2.4:TUNE.napeGuard*2.4):1); const last=G.final&&w.kind==='nape'; this.spend(q); G.hitWeak(w,d); this.impact(w.pos,d,Math.max(.3,q.c)); if(w.kind==='nape'&&G.act.k!=='kneel') tell('มันเกร็งคออยู่ ทำให้คุกเข่าก่อนจะแรงกว่า',2); done('hit'); if(last) win(); }
  /* ── ฟิสิกส์ ── */
  update(dt){ const L=L_(), st=input.stick, mag=Math.min(1,Math.hypot(st.x,st.y)), {f,r,look}=this.camDir(); this.stats.t+=dt;
    for(const k of ['noAtt','inv','roll','hurtT']) this[k]=Math.max(0,this[k]-dt); this.sinceHurt+=dt; if(this.sinceHurt>4) this.hp=Math.min(100,this.hp+14*dt); this.trapCd+=dt; if(this.trapN<L.traps&&this.trapCd>2.2){ this.trapN++; this.trapCd=0; } if(this.att>0) this.att=Math.max(0,this.att-dt*2.6*this.attK);
    if(this.charging) this.charge=Math.min(1,this.charge+dt/timeScaleNow()/TUNE.chargeTime*(1+.1*this.stacks)); else this.charge=0;
    const old=this.pos.clone(); this.runT=mag>.5?this.runT+dt:Math.max(0,this.runT-dt*3);
    if(this.lunge) this.doLunge(dt); else if(this.mode==='body') this.doBody(dt,st,mag,f,r); else if(this.mode==='ground') this.doGround(dt,st,mag,f,r); else if(this.mode==='air') this.doAir(dt,st,mag,f,r);
    const d=flat(this.pos).length(); if(d>TUNE.arena){ this.pos.multiplyScalar(1).setX(this.pos.x*TUNE.arena/d).setZ(this.pos.z*TUNE.arena/d); }
    const moved=this.mode==='body'?this.tv.length():this.mode==='ground'?flat(this.vel).length():this.vel.length(); this.speed=lerp(this.speed,moved,damp(14,dt)); this.stats.top=Math.max(this.stats.top,this.speed);
    const step=Math.min(1.2,moved*dt); if(this.mode==='body') this.gain(step*TUNE.flowBody*(level?.8:2.2)); else if(this.mode==='ground'&&mag>.3) this.gain(step*TUNE.flowRun*.85); else if(this.mode==='air') this.gain(step*TUNE.flowAir*.6); if(moved<1&&!this.charging) this.gain(TUNE.flowIdle*dt); if(this.stats.t>2&&this.speed>5) done('run'); }
  steer(v,want,max,acc,dt){ // เกินความเร็วสูงสุดได้จากแรงเหวี่ยง แล้วค่อยๆ ลดลงเอง ไม่ตัดทิ้งทันที
    const sp=v.length(), w=want.length(); if(w<.05){ v.multiplyScalar(1-Math.min(1,(sp>max?1.6:7)*dt)); return; } const goal=want.clone().multiplyScalar(Math.max(max,sp-6*dt)/1); goal.multiplyScalar(1); const dv=goal.sub(v), l=dv.length(); v.addScaledVector(dv,Math.min(1,(acc+sp*2.5)*dt/Math.max(l,.001))); }
  doGround(dt,st,mag,f,r){ const want=f.clone().multiplyScalar(st.y).addScaledVector(r,st.x), h=flat(this.vel); if(this.roll<=.1) this.steer(h,want,this.max()*Math.max(.35,mag),38,dt); this.vel.copy(h); this.pos.addScaledVector(h,dt); this.pos.y=0; this.up.copy(UP); this.dashes=3; if(h.lengthSq()>.3) this.turn(unit(h),dt,14);
    const c=add(this.pos,UP,.6), q=nearest(c); if(q.d<.42){ const n=V(); q.s.dist(c,n); const nh=unit(flat(n)); if(mag>.4&&want.dot(nh)<-.35&&this.noAtt<=0){ this.attach(q.s,add(c,n,-q.d)); done('climb'); } else { this.pos.addScaledVector(nh,.42-q.d); const i=this.vel.dot(nh); if(i<0) this.vel.addScaledVector(nh,-i); } } }
  attach(s,at){ const n=normalAt(at), v=this.vel.clone().addScaledVector(s.vel,-.5), sp=v.length(); this.cut(); this.mode='body'; this.surf=s; this.pos.copy(at); this.l=s.local(at); this.tv=reject(v,n); if(sp>6&&this.tv.length()>1) this.tv.setLength(Math.max(this.tv.length(),Math.min(sp*.75,this.max()*1.8))); this.up.copy(n); this.dashes=3; FX.burst(at,5,0xffffff,3,.1); SND.noise(900,200,.1,.15); }
  doBody(dt,st,mag,f,r){ let p=this.surf.world(this.l), n=normalAt(p); const fw=f.clone().multiplyScalar(st.y*Math.max(0,.25+.75*Math.abs(n.y))).addScaledVector(UP,st.y*(1-Math.abs(n.y))*1.2), want=reject(fw.addScaledVector(r,st.x),n); if(mag>.1&&want.lengthSq()>1e-4) want.setLength(Math.min(1,mag)); else want.set(0,0,0);
    const m=this.max()*Math.max(.4,mag); if(this.roll<=.1) this.steer(this.tv,want,m,34,dt); if(level&&mag>.2) this.tv.addScaledVector(reject(V(0,-9,0),n),dt*(this.tv.y<0?1:.15)); // วิ่งลงได้ความเร็วเพิ่ม
    p.addScaledVector(this.tv,dt); let q=nearest(p); if(q.s!==this.surf&&this.surf.dist(p)-q.d<.05) q={s:this.surf,d:this.surf.dist(p)}; const nn=V(); q.s.dist(p,nn); p.addScaledVector(nn,-q.d); const sp=this.tv.length(); n=normalAt(p); this.tv=reject(this.tv,n); if(this.tv.length()>.1) this.tv.setLength(sp);
    this.surf=q.s; this.l=q.s.local(p); this.pos.copy(p); this.up.lerp(n,damp(16,dt)).normalize(); if(sp>.6) this.turn(unit(this.tv),dt,12); this.vel.copy(this.tv);
    if(p.y<.35&&(this.tv.y<-.5||p.y<.02)){ this.mode='ground'; this.pos.addScaledVector(unit(flat(n)),.5); this.pos.y=0; this.noAtt=.3; this.vel=flat(this.tv); } }
  doAir(dt,st,mag,f,r){ this.air+=dt; const want=f.clone().multiplyScalar(st.y).addScaledVector(r,st.x), grav=TUNE.gravity*(this.vel.y<0?1.1:1)*(this.charging?.55:1), ln=this.line; this.vel.y-=grav*dt*(ln?.75:1);
    const h=flat(this.vel), cap=Math.max(h.length(),L_().run); this.vel.addScaledVector(want,(ln?26:16)*dt); { const h2=flat(this.vel); if(h2.length()>cap&&!ln){ h2.setLength(cap); this.vel.x=h2.x; this.vel.z=h2.z; } }
    if(ln){ ln.t+=dt; const a=ln.s.world(ln.l), d=a.clone().sub(this.pos), l=d.length(); d.multiplyScalar(1/l); const vmax=[0,0,40,56,78][level];
      if(ln.gear){ this.vel.addScaledVector(d,(level>=4?130:95)*dt); this.vel.addScaledVector(reject(this.vel,d),-1.1*dt); if(l<3.2) this.noAtt=0; if((!ln.held&&ln.t>.28)||l<1.4||ln.t>2.6) this.cut(true); }
      else { ln.len=Math.max(4,Math.min(ln.len,l+.5)-5.5*dt); if(l>ln.len){ this.pos.addScaledVector(d,(l-ln.len)*Math.min(1,14*dt)); const o=this.vel.dot(d); if(o<0) this.vel.addScaledVector(d,-o); } this.vel.addScaledVector(unit(this.vel),9*dt); if((!ln.held&&ln.t>.45)||ln.t>4) this.cut(true); }
      this.vel.clampLength(0,vmax); if(l>ln.len*0+140) this.cut(); }
    this.pos.addScaledVector(this.vel,dt); this.up.lerp(UP,damp(5,dt)).normalize(); if(flat(this.vel).length()>2) this.turn(unit(flat(this.vel)),dt,8);
    if(this.noAtt<=0){ const c=add(this.pos,UP,.6), q=nearest(c); if(q.d<.75){ const n=V(); q.s.dist(c,n); this.attach(q.s,add(c,n,-q.d)); if(q.s.giant) done('climb'); return; } }
    if(this.pos.y<=0){ this.pos.y=0; const hard=this.vel.y<-22; this.mode='ground'; this.cut(); this.sp.hipY.v=Math.max(-9,this.vel.y*.35); FX.burst(this.pos,hard?16:6,L_().ground,hard?6:3,.16,.6,.5); if(hard){ cam3.shake(.35); FX.ring(this.pos,.3,4,.35,0xfff0d0); } SND.thud(hard?.5:.15); this.vel.y=0; } }
  doLunge(dt){ const u=this.lunge; u.t+=dt; const d=u.w.pos.clone().sub(this.pos), l=d.length(), dir=d.multiplyScalar(1/l); this.vel.copy(dir).multiplyScalar(u.v); this.turn(unit(flat(dir),this.fwd),dt,30); this.pos.addScaledVector(dir,Math.min(l,u.v*dt)); this.pos.y=Math.max(0,this.pos.y); this.att=Math.max(this.att,.55);
    if(l<1.3+.28*G.s||u.t>.9){ this.lunge=null; this.mode='air'; this.att=.62; const god=level>=4&&u.power.c>.5, away=unit(u.w.pos.clone().sub(u.w.b.a.clone().lerp(u.w.b.b,.5))); if(god){ this.noAtt=.45; this.vel.copy(dir).multiplyScalar(u.v*.8).addScaledVector(UP,8); } else { this.noAtt=.3; this.vel.copy(away).multiplyScalar(5).addScaledVector(UP,u.w.pos.y>3?9:5); } this.spin=1; if(u.t<=.9||l<4) this.connect(u.w,u.power); } }
  turn(d,dt,k){ const v=reject(this.fwd,this.up).lerp(reject(d,this.up),damp(k,dt)); if(v.lengthSq()<.01) v.addScaledVector(V(this.up.z,this.up.x,this.up.y),.2); this.fwd.copy(unit(reject(v,this.up),d)); }

  /* ── ท่าทาง: คำนวณสดจากสถานะ ไม่มีคลิปอนิเมชัน ── */
  animate(dt){ const S=this.sp,m=this.m,sp=this.speed,st=this.stacks, body=this.mode==='body', wall=1-Math.abs(this.up.y), climb=body&&wall>.45&&sp<5, cine=this.mode==='cine', air=this.mode==='air'||(cine&&!this.stand);
    this.vup.lerp(climb?unit(reject(UP,this.up)):this.up,damp(climb?10:15,dt)).normalize(); const fw=climb?this.up.clone().negate():this.fwd, up=this.vup.clone(); let F=unit(reject(fw,up),V(0,0,1)); this.vf=(this.vf||F.clone()).lerp(F,damp(16,dt)); F=unit(reject(this.vf,up),F);
    const strk=this.charging?this.charge:0, run=sm(.4,2,sp)*(air?0:1), fast=sm(10,22,sp); this.phase+=dt*(climb?sp*1.9:Math.min(26,3+sp*1.35))*(run>0||climb?1:0);
    let hipY=.93, lean=.04, roll=0, tw=0; const feet=[V(-.14,.05,0),V(.14,.05,0)], hands=[V(-.36,.95,.12),V(.36,.95,.12)], ax=V(.1,1,.35); const br=Math.sin(time*2.4);
    if(climb){ hipY=.85; lean=.05; for(const i of [0,1]){ const q=Math.sin(this.phase+(i?Math.PI:0)); feet[i].set(i?.2:-.2,.25+q*.2,.28); hands[i].set(i?.3:-.3,1.6-q*.25,.36); } ax.set(0,.5,1); tw=Math.sin(this.phase)*.12; }
    else if(air){ const vy=clamp((this.vel.y+4)/18,-1,1); hipY=.98; lean=.35+(this.line?.3:0)-vy*.15; const k=Math.sin(time*7)*.06; feet[0].set(-.16,.38+vy*-.12+k,-.32-fast*.2); feet[1].set(.16,.5+vy*.12-k,.18-fast*.35); hands[0].set(-.6,1.25-vy*.25+k,.05-fast*.3); hands[1].set(.55,1.25-vy*.25-k,-.1-fast*.3); ax.set(.4,.6,-.7);
      if(this.line){ const a=this.line.s.world(this.line.l).sub(this.pos); const R=V().crossVectors(up,F), l=V(a.dot(R),a.dot(up),a.dot(F)).normalize(); if(this.line.gear){ hands[0].set(-.42,.95,.3); hands[1].set(.42,.95,.3); feet[0].z=-.65; feet[1].z=-.5; lean=.85; } else { hands[0].copy(V(-.15,1.4,0).addScaledVector(l,.62)); feet[0].set(-.12,.25,-.25); feet[1].set(.12,.3,-.4); } } }
    else { const A=lerp(.22,.62,sm(2,14,sp)), B=lerp(.12,.42,sm(2,16,sp)); hipY=.93-.05*run+Math.abs(Math.sin(this.phase))*.08*run+br*.008; lean=.05+run*lerp(.14,.62,fast); tw=Math.sin(this.phase)*.22*run;
      for(const i of [0,1]){ const q=this.phase+(i?Math.PI:0); feet[i].z=Math.sin(q)*A*run; feet[i].y=.05+Math.max(0,Math.cos(q))*B*run; const h=Math.sin(q+Math.PI); hands[i].z=lerp(.12,h*.45,run*(1-fast)); hands[i].y=lerp(.95,1.02+Math.max(0,h)*.22,run*(1-fast)); if(fast){ hands[i].z=lerp(hands[i].z,-.62,fast); hands[i].y=lerp(hands[i].y,1.05,fast); } }
      if(this.stand){ hands[1].set(.3,2.05,.1); ax.set(0,1,.1); hands[0].set(-.32,.9,.05); } }
    if(this.charging&&!climb){ const j=Math.sin(time*50)*.02*strk; hands[1].set(.42+j,1.35+j,-.38); hands[0].set(.18,1.35,-.12); ax.set(.35,.35,-1); tw=-.75*strk; hipY-=.14*strk; } else if(this.charging){ hands[1].set(.4,1.75,-.1); ax.set(0,.6,-1); }
    if(this.att>0){ const q=1-this.att, e=sm(.12,.62,q), a=lerp(-2.1,2.0,e)*(this.combo?1:-1); hands[1].set(Math.sin(a)*.62,lerp(1.75,.85,e),Math.cos(a)*.7); hands[0].set(hands[1].x-.12,hands[1].y-.08,hands[1].z*.8); ax.set(Math.sin(a+.4),lerp(.7,-.2,e),Math.cos(a+.4)); tw=a*.32; lean+=.18; }
    if(this.hurtT>0){ hands[0].set(-.7,1.5,-.2); hands[1].set(.7,1.5,-.2); lean=-.5; }
    // เอียงตัวตามโค้ง
    const lat=V().crossVectors(up,F).dot(this.vel.clone().sub(this.pv||this.vel))/Math.max(dt,.004); this.pv=this.vel.clone(); roll+=clamp(-lat*.012,-.5,.5)*(air?1:run);
    const w=this.att>0?34:lerp(17,30,sm(5,20,sp)); hipY=S.hipY.to(hipY,20,dt,.55); hipY=clamp(hipY,.45,1.2); lean=S.lean.to(lean,13,dt,.7); roll=S.roll.to(roll,10,dt,.7); tw=S.tw.to(tw,22,dt,.7); feet.forEach((t,i)=>S.feet[i].to(t,w,dt,.8)); hands.forEach((t,i)=>S.hands[i].to(t,w*.8,dt,.65)); S.axe.to(unit(ax),w*.7,dt,.6);
    // ม้วนตัว: กลิ้ง / ฟันหมุน
    this.spin=Math.max(0,this.spin-dt*2.2); let flip=0; if(this.roll>0) flip=(1-this.roll/.42)*Math.PI*2; else if(this.lunge) flip=this.lunge.t*24; else if(this.spin>0) flip=(1-this.spin)*(1-this.spin)*0+sm(0,1,1-this.spin)*Math.PI*4; else if(this.hurtT>.1) flip=-this.hurtT*9;
    const R=V().crossVectors(up,F), org=climb?add(add(this.pos,this.up,.34),up,-1.0):this.pos.clone(); const M=this.g.matrix; M.makeBasis(R,up,F).setPosition(org); if(flip){ const q=new T.Matrix4().makeTranslation(0,.95,0).multiply(new T.Matrix4().makeRotationX(flip)).multiply(new T.Matrix4().makeTranslation(0,-.95,0)); M.multiply(q); } if(this.roll>0) hipY=.62; this.g.matrixWorldNeedsUpdate=true;
    const H=V(0,hipY,0), tu=V(Math.sin(-roll),Math.cos(lean)*Math.cos(roll),Math.sin(lean)).normalize(), ch=add(H,tu,.56), sR=V(Math.cos(tw),0,-Math.sin(tw)), seg=(o,a,b)=>{ o.position.copy(a).add(b).multiplyScalar(.5); o.scale.y=a.distanceTo(b)+.05; o.quaternion.setFromUnitVectors(UP,unit(b.clone().sub(a),UP)); };
    m.hips.position.copy(H); m.hips.rotation.set(lean*.4,-tw*.4,0); const qB=new T.Quaternion().setFromUnitVectors(UP,tu).multiply(new T.Quaternion().setFromAxisAngle(UP,tw)); m.torso.position.copy(add(H,tu,.34)); m.torso.quaternion.copy(qB); const hd=add(ch,unit(add(tu,UP,1)),.26); m.head.position.copy(hd); m.head.rotation.set(lean*.25,tw*-.2,roll*-.3); m.hair.position.copy(add(hd,V(0,.12,-.03))); m.hair.rotation.copy(m.head.rotation);
    let grip=V(); for(const i of [0,1]){ const g=i?1:-1, sh=add(add(ch,sR,g*.27),tu,-.05), [e,h]=ik(sh,S.hands[i].x,.33,.33,V(g*.5,-.6,-.7)); seg(m.arm[i][0],sh,e); seg(m.arm[i][1],e,h); if(i) grip=h; const hp=add(H,V(g*.11,-.06,0)), [k,a]=ik(hp,add(S.feet[i].x,V(0,.06,0)),.46,.46,V(g*.1,0,1)); seg(m.leg[i][0],hp,k); seg(m.leg[i][1],k,a); m.foot[i].position.copy(a).add(V(0,-.02,.08)); m.foot[i].rotation.x=climb||air?.5:clamp(-S.feet[i].v.y*.06,-.6,.6); }
    this.axe.position.copy(grip); this.axe.quaternion.setFromUnitVectors(UP,unit(S.axe.x)); const big=1+.14*level+.3*strk+(this.att>0?.25:0); this.axe.scale.setScalar(big); const gl=Math.max(st/5*.45,strk*(strk>=.98?.8+.2*Math.sin(time*40):.7)); this.blade.material.emissive.setRGB(gl*.1,gl*.9,gl*.8); this.g.updateMatrixWorld(true);
    // รอยฟัน
    const tip=this.axe.localToWorld(V(0,1.05,.3)), base=this.axe.localToWorld(V(0,.3,0)), hot=this.att>0||this.lunge||this.spin>.3; const tr=this.trail; if(hot){ tr.pop(); tr.unshift([tip,base]); } else { tr.pop(); tr.unshift([tip,tip]); } tr.forEach((q,i)=>{ const k=i/tr.length; this.trailR.set(i,q[0],q[0].clone().lerp(q[1],1-k)); }); this.trailR.done(); this.trailR.m.visible=hot; this.trailR.m.material.color.set(st>2?0x7ffff0:0xffffff);
    // ผ้าพันคอ
    const root=this.g.localToWorld(add(ch,V(0,.08,-.14))), sl=.17+.012*st*1.5; const jump=this.scarf[0].p.distanceTo(root)>12; this.scarf.forEach((s,i)=>{ if(jump){ s.p.copy(root); s.o.copy(root); } if(i===0){ s.p.copy(root); s.o.copy(root); return; } const v=s.p.clone().sub(s.o).multiplyScalar(.9).clampLength(0,.6); s.o.copy(s.p); s.p.add(v).add(V(Math.sin(time*9+i)*.35,-5+Math.sin(time*13+i*.8)*3,Math.cos(time*7+i)*.35).addScaledVector(F,-6).multiplyScalar(dt*dt*4)); }); for(let k=0;k<3;k++) for(let i=1;i<9;i++){ const a=this.scarf[i-1].p,b=this.scarf[i].p,d=b.clone().sub(a),l=d.length()||.001; b.copy(a).addScaledVector(d,Math.min(1,sl/l)); if(b.y<.05) b.y=.05; }
    this.scarf.forEach((s,i)=>this.scarfR.set(i,add(s.p,R,.1+.02*i*.4),add(add(s.p,R,-.08),up,-.07))); this.scarfR.done();
    // เส้นใย/สลิง
    const show=this.line?(this.line.gear?2:1):0; this.rope.forEach((o,i)=>{ o.visible=i<show; if(!o.visible) return; const a=this.g.localToWorld(S.hands[i].x.clone()), e=this.line.s.world(this.line.l).addScaledVector(R,this.line.gear?(i?1:-1)*.5:0), k=Math.min(1,this.line.t*9+.1), b=a.clone().lerp(e,k), d=b.clone().sub(a); o.position.copy(a).addScaledVector(d,.5); const th=this.line.gear?.035:.05; o.scale.set(th,Math.max(.01,d.length()),th); o.quaternion.setFromUnitVectors(UP,unit(d,UP)); });
    if(!air&&run&&sp>9&&Math.random()<dt*20) FX.burst(this.pos,1,body?0xffffff:L_().ground,1.6,.14,.3,.5); if(st>=5&&Math.random()<dt*26) FX.burst(add(this.pos,up,1),1,0x25e6cf,2,.09,-.3,.5); }
}

/* ───────── 8 กล้อง: นิ่ง=แคบ เร็ว=กว้าง ปรับเอง ───────── */
const cam3={ yaw:Math.PI,pitch:-.05,look:V(),dist:5,tr:0,fov:50,hold:0,roll:0,yv:0,pv:0,lift:0,dodge:0,n:V(0,1,0),from:null,
  shake(x){ this.tr=Math.min(1.5,Math.max(this.tr,x)); },
  drag(dx,dy){ this.yaw-=dx*.0055; this.pitch=clamp(this.pitch-dy*.0045,-1.2,1.15); this.hold=.9; },
  snap(){ const d=G.pos.clone().sub(P.pos); this.yaw=Math.atan2(d.x,d.z); this.pitch=.1; this.yv=this.pv=this.dodge=this.hold=this.roll=0; this.n.copy(P.up); this.look.copy(P.pos).y+=1.25; const f=this.from; this.from=null; for(let i=0;i<50;i++) this.follow(.05); this.from=f; },
  /* กล้องถอยไปทาง d ได้ไกลแค่ไหนก่อนชนอะไร (r = ระยะเผื่อ) */
  clear(p,d,max,r){ let t=.35; const q=V(); for(let i=0;i<24&&t<max;i++){ q.copy(p).addScaledVector(d,t); let m=1e9; for(const s of surfs) m=Math.min(m,s.dist(q)); if(m<r*Math.min(1,.45+t*.25)) return t; t+=Math.max(.12,m-r*.5); } return max; },
  ways:[[0,0],[.5,0],[-.5,0],[1,0],[-1,0],[0,-.55],[0,.5],[.7,-.5],[-.7,-.5]],
  at(yaw,pitch){ return V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)); },
  follow(dt){ this.hold-=dt; const v=P.vel, sp=P.speed, toG=add(G.pos,UP,G.dead?1:G.B.torso.b.y*.8).sub(P.pos), on=P.mode==='body', air=P.mode==='air', gh=flat(toG).length(), s=G.s; let want; this.n.lerp(P.up,damp(4,dt));
    if(on){ want=this.n.clone().multiplyScalar(-.85).addScaledVector(unit(P.tv,V()).multiplyScalar(sm(1,9,sp)),.75); if(this.n.y>.5) want.addScaledVector(flat(this.dir()).normalize(),.9*sm(.5,.8,this.n.y)).addScaledVector(UP,.1); }
    else { want=unit(flat(toG)).addScaledVector(flat(v),air?1/22:1/40); want.y=clamp(toG.y/Math.max(8,gh),-.9,.85)*.55+(air?clamp(v.y/60,-.35,.25):0)-.06; if(flat(want).length()<.25) want=this.dir(); }
    if(P.lunge) want=unit(P.lunge.w.pos.clone().sub(P.pos)); want=unit(want,this.dir()); const hz=Math.hypot(want.x,want.z);
    const q=sm(4,46,sp), far=sm(1,11,sp), tall=on||G.dead?0:sm(.45,1.1,(G.B.head.b.y-1)/Math.max(4,gh)); let dist=lerp(lerp(TUNE.camIdle,TUNE.camRun,far),TUNE.camMax,q)+s*.35, fov=lerp(lerp(TUNE.fovIdle+8*tall,TUNE.fovRun,far),TUNE.fovMax,q); if(P.charging){ fov-=7*P.charge; dist-=.9*P.charge; } this.fov=lerp(this.fov,fov,damp(fov>this.fov?5:2.6,dt));
    const c=add(add(P.pos,P.up,1.25),v,.035*sm(2,9,this.dist)); this.look.lerp(c,damp(13,dt)); const slack=clamp(this.dist*.26,.35,3); if(this.look.distanceTo(c)>slack) this.look.sub(c).setLength(slack).add(c);
    // เลือกมุมที่เห็นตัวเอง ถ้ามีแขนขามาบัง ให้อ้อมไปด้านที่โล่งกว่า
    let ty=hz>.12?Math.atan2(want.x,want.z):this.yaw, tp=clamp(Math.asin(clamp(want.y,-1,1)),on?-1.05:-.8,.75); if(P.mode==='ground') tp=Math.min(tp,Math.asin(clamp((this.look.y-.55)/dist,-1,1)));
    let bs=-9,bo=0; this.ways.forEach(([y,x],i)=>{ const sc=this.clear(this.look,this.at(ty+y,clamp(tp+x,-1.25,1.1)).negate(),dist,.7)/dist-Math.hypot(y,x)*.28+(i===this.dodge?.15:0); if(sc>bs){ bs=sc; bo=i; } }); this.dodge=bo; ty+=this.ways[bo][0]; tp=clamp(tp+this.ways[bo][1],-1.25,1.1);
    // สปริงหมุนกล้อง: เร่งและเบรกนุ่ม มีเพดานความเร็ว ไม่สะบัด
    let e=wrap(ty-this.yaw); if(Math.abs(e)>2.6&&Math.abs(this.yv)>.3) e=Math.abs(e)*Math.sign(this.yv); const w=3.4*(P.charging?.45:1)*(P.lunge?1.6:1)*(on||air?1:Math.max(.25,sm(.4,2.2,gh/s))), cap=P.lunge?4:2.7;
    if(this.hold>0){ this.yv=this.pv=0; } else { const wy=w*Math.sqrt(sm(.12,.5,hz)); this.yv=clamp((this.yv+e*wy*wy*dt)/(1+2*w*dt),-cap,cap); this.pv=clamp((this.pv+(tp-this.pitch)*w*w*dt)/(1+2*w*dt),-cap*.7,cap*.7); this.yaw+=this.yv*dt; this.pitch+=this.pv*dt; }
    // ถอยกล้องออก: ชนแล้วขยับเข้าทันที โล่งแล้วค่อยถอยกลับ
    const back=V(), place=l=>{ back.copy(this.look).addScaledVector(this.dir(),-l); back.y=Math.max(.5,back.y); return back; }; place(dist).sub(this.look); const full=back.length(), bd=back.clone().multiplyScalar(1/full), soft=Math.max(1.5,this.clear(this.look,bd,full,.7)), hard=Math.max(1.1,this.clear(this.look,bd,full,.4)-.05); this.dist=Math.min(hard,lerp(this.dist,soft,damp(soft<this.dist?9:2.6,dt)));
    const pos=add(this.look,bd,this.dist), nn=V(); for(let k=0;k<3;k++){ let m=.32,b=null; for(const f of surfs){ const x=f.dist(pos); if(x<m){ m=x; b=f; } } if(!b) break; b.dist(pos,nn); pos.addScaledVector(nn,.34-m); } pos.y=Math.max(.45,pos.y); cam.position.copy(pos);
    // เงยให้เห็นหัวยักษ์ โดยตัวเองยังอยู่ล่างจอ
    const aim=bd.clone().negate(), ap=Math.asin(clamp(aim.y,-1,1)), half=this.fov*Math.PI/360, hd=G.B.head.b.clone().sub(pos), he=Math.atan2(hd.y+.9*s,flat(hd).length()), mxl=Math.atan((on?0:air?.25:.56)*Math.tan(half)); this.lift=lerp(this.lift,G.dead?0:clamp(he-ap-half*.8,0,mxl)*sm(-.2,.4,flat(hd).normalize().dot(flat(aim).normalize())),damp(3,dt));
    const lat=v.dot(V(-Math.cos(this.yaw),0,Math.sin(this.yaw))); this.roll=lerp(this.roll,clamp(lat*.006,-.2,.2)*(air?1:.4),damp(4,dt)); cam.up.set(0,1,0); cam.lookAt(add(pos,this.at(Math.atan2(aim.x,aim.z),Math.min(1.45,ap+this.lift)),8)); cam.rotateZ(-this.roll);
    if(this.from){ const o=this.from; o.t+=dt/.8; const k=sm(0,1,o.t); cam.position.lerpVectors(o.p,cam.position.clone(),k); cam.quaternion.copy(o.q.clone().slerp(cam.quaternion,k)); if(cam.fov!==this.fov||k<1){ cam.fov=lerp(o.f,this.fov,k); cam.updateProjectionMatrix(); } if(k>=1) this.from=null; const f=this.fov; this.fov=cam.fov; this.finish(dt); this.fov=f; return; }
    this.finish(dt); },
  dir(){ return V(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch)); },
  shot(pos,look,fov,dt,k){ if(k===undefined) cam.position.copy(pos); else cam.position.lerp(pos,damp(k,dt)); cam.position.y=Math.max(.5,cam.position.y); cam.up.set(0,1,0); cam.lookAt(look); this.fov=fov; this.finish(dt); },
  finish(dt){ this.tr=Math.max(0,this.tr-dt*1.6); const a=this.tr*this.tr*(calm?.2:1); if(a>0){ cam.rotateX(Math.sin(rt*71)*.03*a); cam.rotateY(Math.sin(rt*83+1)*.03*a); cam.rotateZ(Math.sin(rt*59+2)*.025*a); } if(Math.abs(cam.fov-this.fov)>.02){ cam.fov=this.fov; cam.updateProjectionMatrix(); } } };
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* เส้นลม */
const wind=(()=>{ const N=46,g=new T.BufferGeometry(),p=new Float32Array(N*6),q=Array.from({length:N},()=>V(rnd(-9,9),rnd(-6,6),rnd(-14,14))); g.setAttribute('position',new T.BufferAttribute(p,3)); const m=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false}), o=new T.LineSegments(g,m); o.frustumCulled=false; scene.add(o);
  return dt=>{ const sp=state==='play'?P.speed:0, a=sm(15,42,sp)*.55; m.opacity=a; o.visible=a>.01; if(!o.visible) return; const d=unit(P.vel), c=add(cam.position,cam3.dir(),7); q.forEach((v,i)=>{ v.addScaledVector(d,-sp*dt*1.4); if(v.length()>15){ v.set(rnd(-8,8),rnd(-6,6),rnd(-8,8)).addScaledVector(d,9); } const w=c.clone().add(v); w.toArray(p,i*6); w.addScaledVector(d,sp*.045).toArray(p,i*6+3); }); g.attributes.position.needsUpdate=true; }; })();

/* ───────── 9 นิ้วลาก: ครึ่งซ้าย=เดิน ครึ่งขวา=แตะ/กดค้าง/ปัด ───────── */
const view={w:1,h:1,rot:false}; let cap=1.75;
function resize(){ const W=innerWidth,H=innerHeight; view.rot=H>W; view.w=view.rot?H:W; view.h=view.rot?W:H; stage.style.width=view.w+'px'; stage.style.height=view.h+'px'; stage.style.transform=view.rot?`translateX(${W}px) rotate(90deg)`:''; ren.setPixelRatio(Math.min(devicePixelRatio||1,cap)); ren.setSize(view.w,view.h,false); cam.aspect=view.w/view.h; cam.updateProjectionMatrix(); }
addEventListener('resize',resize);
const input={ stick:{x:0,y:0}, L:null, R:null, ids:new Set(), keys:{},
  pt(e){ return view.rot?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}; },
  down(e){ SND.on(); goFull(); this.ids.add(e.pointerId); if(this.ids.size>=3&&state==='play'){ toTitle(); return; } const p=this.pt(e), o={id:e.pointerId,x:p.x,y:p.y,sx:p.x,sy:p.y,t:rt,k:'wait'}; if(state!=='play'){ this.R=this.R||o; return; } if(p.x<view.w*.45){ if(!this.L) this.L=o; } else if(!this.R) this.R=o; },
  move(e){ const p=this.pt(e); if(this.L&&this.L.id===e.pointerId){ const o=this.L, R=view.h*.15; let dx=p.x-o.sx, dy=p.y-o.sy, l=Math.hypot(dx,dy); if(l>R){ o.sx+=dx*(1-R/l); o.sy+=dy*(1-R/l); dx*=R/l; dy*=R/l; } const q=l<6?0:1; this.stick.x=dx/R*q; this.stick.y=-dy/R*q; }
    else if(this.R&&this.R.id===e.pointerId){ const o=this.R, dx=p.x-o.sx, dy=p.y-o.sy, l=Math.hypot(dx,dy); if(state==='play'){ if(o.k==='wait'&&l>view.h*.075&&rt-o.t<.3){ o.k='swipe'; P.swipe(dx/l,-dy/l); } else if(o.k==='charge') cam3.drag((p.x-o.x)*400/view.h,(p.y-o.y)*400/view.h); } o.x=p.x; o.y=p.y; } },
  up(e){ this.ids.delete(e.pointerId); if(this.L&&this.L.id===e.pointerId){ this.L=null; this.stick.x=this.stick.y=0; } else if(this.R&&this.R.id===e.pointerId){ const o=this.R; this.R=null; if(e.type==='pointercancel'){ P.charging=false; P.release(); return; } if(state==='play'){ if(o.k==='wait') P.strike(0); else if(o.k==='charge') P.strike(P.charge); else P.release(); } else menuTouch(o.x-o.sx); } },
  tick(){ const o=this.R; if(state==='play'&&o&&o.k==='wait'&&rt-o.t>.17&&Math.hypot(o.x-o.sx,o.y-o.sy)<view.h*.075){ o.k='charge'; P.charging=true; P.charge=0; } const k=this.keys; if(!this.L&&(this.kb||k.w||k.a||k.s||k.d)){ const x=(k.d?1:0)-(k.a?1:0), y=(k.w?1:0)-(k.s?1:0), l=Math.hypot(x,y)||1; this.stick.x=x/l; this.stick.y=y/l; this.kb=!!(x||y); } },
  clear(){ this.L=this.R=null; this.stick.x=this.stick.y=0; if(P){ P.charging=false; P.release(); } } };
stage.addEventListener('pointerdown',e=>{ e.preventDefault(); try{ stage.setPointerCapture(e.pointerId); }catch{} input.down(e); }); stage.addEventListener('pointermove',e=>input.move(e)); for(const n of ['pointerup','pointercancel']) stage.addEventListener(n,e=>input.up(e));
for(const n of ['contextmenu','touchstart','touchmove','gesturestart','selectstart']) document.addEventListener(n,e=>e.preventDefault(),{passive:false});
// คีย์บอร์ดไว้ลองบนคอม: WASD, Space=ปัดขึ้น, E=ปัดลง, Q/Shift=กลิ้ง, J=ฟัน (กดค้างได้)
const KEY={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'};
addEventListener('keydown',e=>{ if(e.repeat) return; if(KEY[e.code]) input.keys[KEY[e.code]]=1; if(state!=='play'){ if(e.code==='Space'||e.code==='Enter') menuTouch(0); else if(e.code==='ArrowRight') menuTouch(-99); else if(e.code==='ArrowLeft') menuTouch(99); return; } if(e.code==='Space'){ e.preventDefault(); P.swipe(0,1); } if(e.code==='KeyE') P.swipe(0,-1); if(e.code==='KeyQ') P.swipe(-1,0); if(e.code==='ShiftLeft') P.swipe(1,0); if(e.code==='KeyJ'){ P.charging=true; P.charge=0; } if(e.code==='Escape') toTitle(); });
addEventListener('keyup',e=>{ if(KEY[e.code]) input.keys[KEY[e.code]]=0; if(state==='play'){ if(e.code==='Space') P.release(); if(e.code==='KeyJ'&&P.charging) P.strike(P.charge<.2?0:P.charge); } });
let triedFull=false; function goFull(){ if(triedFull||!matchMedia('(pointer: coarse)').matches) return; triedFull=true; addEventListener('pointerup',()=>{ try{ const r=document.documentElement.requestFullscreen?.(); r?.then(()=>screen.orientation?.lock?.('landscape')?.catch(()=>{})).catch(()=>{}); }catch{} },{once:true}); }

/* ───────── 10 ด่าน คัตซีน คำใบ้ ───────── */
let state='title', level=0, time=0, rt=0, ct=0, P=null, slowT=0, slowV=1, cutN=null;
const slow=(v,t)=>{ slowV=v; slowT=t; };
const timeScaleNow=()=>{ if(state==='cut') return cutScale; if(slowT>0) return slowV; if(state==='play'&&level===4&&P.charging&&P.mode!=='ground'&&P.flow>1) return .32; return 1; };
let cutScale=1, tellT=0; function tell(t,d=2){ $('hint').textContent=t; $('hint').style.opacity=1; tellT=d; }
const HELP={ run:['ลากนิ้วครึ่งซ้ายของจอเพื่อวิ่ง','L','up'], hit:['กดค้างครึ่งขวาเพื่อชาร์จ เข้าใกล้ข้อเท้าแล้วปล่อย','R','hold'], trap:['ปัดลงครึ่งขวาเพื่อวางกับดัก ล่อให้มันเหยียบ','R','down'], roll:['ปัดซ้ายหรือขวาเพื่อกลิ้งหลบ','R','side'], climb:['วิ่งชนขายักษ์เพื่อปีนขึ้นไป','L','up'], jump:['ปัดขึ้นเพื่อกระโดด','R','up'], sling:['ปัดขึ้นแล้วค้างนิ้วไว้ ปล่อยเพื่อพุ่งต่อ','R','upHold'] };
const PLAN=[['run','hit','trap','roll','climb','jump'],['climb','trap'],['sling','climb'],['sling'],['sling']]; let todo=[];
function done(k){ if(state!=='play') return; const i=todo.indexOf(k); if(i<0) return; todo.splice(i,1); if(tellT<=0||k===helpNow){ tellT=0; helpNow=null; helpWait=.7; } } let helpNow=null, helpWait=1;
function updHelp(dt){ const gh=$('ghost'); if(tellT>0){ tellT-=dt; gh.style.opacity=0; if(tellT<=0){ $('hint').style.opacity=0; helpWait=.4; } return; } if(state!=='play'||!todo.length){ gh.style.opacity=0; if(state!=='play'||!todo.length) $('hint').style.opacity=0; return; } helpWait-=dt; if(helpWait>0){ gh.style.opacity=0; $('hint').style.opacity=0; return; }
  helpNow=todo[0]; const [t,side,k]=HELP[helpNow], q=rt%1.5/1.5, m=sm(.1,.6,q), D=view.h*.24; if($('hint').textContent!==t) $('hint').textContent=t; $('hint').style.opacity=1; let x=view.w*(side==='L'?.2:.8), y=view.h*.62, s=1, o=1-sm(.75,1,q); if(k==='up') y-=D*m; if(k==='down') y+=D*m; if(k==='side') x+=D*(m-.5)*(Math.floor(rt/1.5)%2?1:-1); if(k==='upHold'){ y-=D*sm(.05,.3,q); s=1+sm(.3,.9,q)*.7; } if(k==='hold') s=1+m*1.4; gh.style.opacity=o*.75; gh.style.transform=`translate(${x}px,${y}px) scale(${s})`; }
function setup(n){ level=n; const L=L_(); if(G) G.dispose(); traps.forEach(t=>scene.remove(t.o)); traps=[]; paintSky(L.sky); ground.material.color.set(L.ground); P=P||new Player(); P.stand=false; G=new Giant(L); surfs=[...G.list,...pillars]; P.reset(V(0,0,-Math.max(17,L.H*.95))); G.yaw=Math.PI; cam3.snap(); todo=[...PLAN[n]]; helpWait=.8; tellT=0; slowT=0; $('gname').textContent=L.name; $('flow').innerHTML='<b><i></i></b>'.repeat(TUNE.stacks); $('traps').innerHTML='<i></i>'.repeat(L.traps); save(); }
function show(id,v){ $(id).style.opacity=v?1:0; } function card(h,p){ $('card').children[0].textContent=h; $('card').children[1].textContent=p; show('card',!!h); }
function titleText(){ const L=L_(); document.querySelector('#title .lv').textContent=`ด่าน ${level+1} จาก ${LEVELS.length}: ${L.name} สูง ${L.H} เมตร`; }
function toTitle(){ state='title'; stage.classList.remove('cine'); card(''); show('hud',0); setup(level); titleText(); show('title',1); show('black',0); input.clear(); }
function blink(fn){ show('black',1); setTimeout(()=>{ fn(); show('black',0); },320); }
function intro(){ state='intro'; ct=0; show('title',0); show('hud',0); stage.classList.add('cine'); const L=L_(); card(L.name,`พลังของเธอ: ${L.power}. ${L.how}`); SND.roar(.9); }
function menuTouch(dx){ if(state==='title'){ if(Math.abs(dx)>40){ setup((level+(dx<0?1:LEVELS.length-1))%LEVELS.length); titleText(); } else intro(); } else if(state==='intro'&&ct>.6) play(); else if(state==='cut'&&cutN==='end'&&ct>1){ const last=level===LEVELS.length-1; state='wait'; blink(()=>{ if(last){ level=0; toTitle(); } else { setup(level+1); intro(); } }); } }
function play(){ state='play'; stage.classList.remove('cine'); card(''); show('hud',1); input.clear(); cam3.snap(); }
function lose(){ state='lost'; ct=0; slow(.25,1); input.clear(); card('โดนจัดหนัก','ลุกใหม่ ลองอีกที'); setTimeout(()=>{ if(state!=='lost') return; blink(()=>{ if(state!=='lost') return; setup(level); play(); }); },1500); }
/* คัตซีนจบด่าน 3 ช็อต: ฟันช้า → ยักษ์ล้มมุมกว้าง → ยืนบนซาก */
let shotV=null;
function win(){ state='cut'; ct=0; cutN='slash'; cutScale=.06; $('white').style.opacity=.9; stage.classList.add('cine'); show('hud',0); $('hint').style.opacity=0; $('ghost').style.opacity=0; tellT=0; input.clear(); const w=G.weak[4]; G.dead=true; G.dt=0; G.stag=0; G.knee=G.fell=false; G.act={k:'dead',t:0}; if(G.boulder){ scene.remove(G.boulder.o); G.boulder=null; } P.mode='cine'; P.lunge=null; P.line=null; P.charging=false; P.stand=false; P.hurtT=0; P.spin=1; P.att=.75; const out=unit(w.pos.clone().sub(w.b.a.clone().lerp(w.b.b,.3))), sd=G.side, free=k=>cam3.clear(w.pos.clone().addScaledVector(out,1.2),unit(add(out,sd,k)),9,.5), k=free(.5)>=free(-.5)?1:-1; sd.multiplyScalar(k); const o=w.pos.clone().addScaledVector(out,1.2), see=u=>[.4,.1].reduce((n,q)=>n+cam3.clear(o,unit(add(add(out,sd,q),UP,u)),7,.35),0); shotV={out,sd,up:see(.22)>=see(.8)-1.5?.22:.8};
  P.pos.copy(add(w.pos,out,.9)); P.vel.copy(unit(add(add(out,shotV.sd,-1.3),UP,.35))).multiplyScalar(17); P.fwd.copy(shotV.sd).negate(); P.up.copy(UP); w.broken=true; FX.burst(w.pos,60,0xfff0c0,13,.3,.4,1.6); SND.hit(1.3); SND.tone(1200,200,1.2,.15); }
/* เสาหินบังแนวกล้องกี่ต้น */
const posts=(a,b,r)=>{ const l=a.distanceTo(b), d=unit(b.clone().sub(a)); let n=0; for(const s of pillars) for(let t=0;t<=l;t+=2.5) if(s.dist(add(a,d,t))<r){ n++; break; } return n; };
/* จัดฉากล้ม: ตัดภาพอยู่แล้ว จึงหมุนยักษ์ทั้งตัวไปทางที่โล่งได้ แล้วหามุมกล้องที่ไม่มีเสาบัง */
function stageFall(){ const s=G.s, y0=G.yaw; let best=null,bs=1e9;
  const tan=Math.tan(23*Math.PI/180), D=(h,w)=>Math.max(h/2/(.76*tan),w/2/(.88*tan*cam.aspect)), h0=Math.max(G.B.head.b.y+1.1*s,8.4*s), D0=D(h0,9*s)+s, D1=D(4.5*s,13.5*s)+2*s;
  for(let i=0;i<13;i++){ const dy=Math.ceil(i/2)*(i%2?1:-1)*.5, y=y0+dy, f=V(Math.sin(y),0,Math.cos(y)), r=V(Math.cos(y),0,-Math.sin(y)), A=add(G.pos,f,-3*s).setY(s), B=add(G.pos,f,8.5*s).setY(s), body=posts(A,B,2.2*s), far=Math.max(0,flat(B).length()-95)*.05;
    for(const sd of [1,-1]) for(const az of [.15,-.2,.5,-.55]){ const d=unit(add(r.clone().multiplyScalar(sd),f,az)), c0=add(add(G.pos,f,.9*s),d,D0).setY(1.5), c1=add(add(G.pos,f,2.9*s),d,D1).setY(1.5); const sc=body*4+far+Math.abs(dy)*.25+Math.abs(az)*.3+2*posts(c0,c1,1.5)+posts(c0,add(G.pos,UP,6*s),2)*2+posts(c1,B,2)*2+posts(c1,A,1.5)+posts(c0,add(G.pos,f,5*s).setY(4*s),1); if(sc<bs){ bs=sc; best={dy,sd,d,f,r}; } } }
  const q=new T.Quaternion().setFromAxisAngle(UP,best.dy), turn=v=>v.sub(G.pos).applyQuaternion(q).add(G.pos); G.yaw+=best.dy; G.camSide=best.sd; for(const h of G.hands){ turn(h.x); h.v.applyQuaternion(q); } for(const h of G.feet){ turn(h.p); turn(h.from); turn(h.to); } G.look.x.applyQuaternion(q); G.off.x.applyQuaternion(q); for(const b of G.list) b.z.applyQuaternion(q); G.pose(0);
  const {d,f,sd}=best;
  shotV={ d,sd, l0:add(G.pos,f,.9*s).setY(h0*.47), l1:add(G.pos,f,2.9*s).setY(1.5*s), D0, D1 };
  // คนยืนดูอยู่หน้ากล้อง ให้เห็นว่ายักษ์ใหญ่แค่ไหน
  const c1=add(shotV.l1,d,shotV.D1).setY(0), rt_=V().crossVectors(d.clone().negate(),UP), feet=rt_.dot(f)>0?-1:1; P.pos.copy(add(add(c1,d,-9),rt_,feet*9*tan*cam.aspect*.68)).setY(0); P.mode='ground'; P.vel.set(0,0,0); P.speed=0; P.spin=0; P.att=0; P.up.copy(UP); P.fwd.copy(unit(flat(G.pos).sub(P.pos))); }
/* ยืนบนผิวที่เห็นจริง ไม่ลอยไม่จม */
const ray=new T.Raycaster();
function topOf(p){ G.group.updateMatrixWorld(true); ray.set(V(p.x,p.y+6*G.s,p.z),V(0,-1,0)); ray.far=20*G.s; const h=ray.intersectObject(G.group,true)[0]; return h?h.point:p; }
function cutscene(dt,rdt){ const s=G.s,w=G.weak[4]; ct+=rdt;
  if(cutN==='slash'){ const {out,sd,up}=shotV; cutScale=lerp(.05,.22,sm(.5,1.7,ct)); P.pos.addScaledVector(P.vel,dt); P.vel.y-=6*dt; const c=add(P.pos.clone().lerp(w.pos,.25),UP,.75), dir=unit(add(add(out,sd,.5-ct*.25),UP,up)), l=Math.max(3,cam3.clear(c,dir,5.4+ct*1.1,.35)); cam3.shot(add(c,dir,l),c,lerp(42,58,ct/1.8),rdt); if(ct>1.8){ cutN='fall'; ct=0; cutScale=1; stageFall(); SND.roar(1.2); } else return; }
  if(cutN==='fall'){ const q=sm(.15,1.65,G.top), {d,l0,l1,D0,D1}=shotV, look=l0.clone().lerp(l1,q), D=lerp(D0,D1,q)-Math.min(ct,6)*.25; if(G.fell&&!G.fellT) G.fellT=ct; cutScale=G.top>.9&&!G.fell?.6:1; cam3.shot(add(look,d,D).setY(lerp(.5,.25,q)*s+.9),look,46,rdt);
    if((G.fellT&&ct>G.fellT+1.9)||ct>14){ cutN='end'; ct=0; P.mode='cine'; P.stand=true; const t=G.B.torso, p=t.a.clone().lerp(t.b,.55), f=G.f; let bs=1e9; for(let i=0;i<12;i++){ const a=i*.5236, dir=V(Math.sin(a),0,Math.cos(a)), c=add(p,dir,8*s).setY(4*s), sc=posts(c,p,1.2)*3-cam3.clear(add(p,UP,1.3*s+1),dir,6*s,.5)/(6*s)*2-dir.dot(G.side)*G.camSide*.6-dir.dot(f)*.4; if(sc<bs){ bs=sc; shotV={a}; } } shotV.told=false; } else return; }
  const t=G.B.torso, top=topOf(t.a.clone().lerp(t.b,.55)); P.pos.copy(top); P.up.copy(UP); P.vel.set(0,0,0); const k=sm(0,6.5,ct), a=shotV.a-.35+ct*.05, R=lerp(4.8,3+6*s,k), dir=V(Math.sin(a),0,Math.cos(a)); P.fwd.copy(dir); const eye=add(add(top,dir,R),UP,lerp(.5,2.6*s,k)); for(let i=0;i<8;i++){ const m=nearest(eye).d; if(m>.8) break; eye.y+=.8-m; } cam3.shot(eye,add(top,UP,lerp(1,-.9*s,k)),lerp(42,50,k),rdt);
  if(!shotV.told&&ct>.9){ shotV.told=true; const L=L_(), nx=LEVELS[level+1], sp=`เร็วสุด ${Math.round(P.stats.top*3.6)} กม./ชม.`; card(`ล้ม${L.name}แล้ว`,nx?`เวลา ${Math.round(P.stats.t)} วินาที ${sp} ได้${nx.power}แล้ว แตะเพื่อไปต่อ`:`${sp} ล้มครบทุกตัวแล้ว แตะเพื่อกลับหน้าแรก`); SND.ding(); } }
const save=()=>{ try{ localStorage.setItem('giant-level',level); }catch{} };

/* ───────── 11 ลูปหลัก ───────── */
let lastT=0, slowF=0, frames=0;
function hud(){ $('hp').firstChild.style.transform=`scaleX(${G.final?0:G.hp/G.maxHp})`; const u=100/TUNE.stacks; [...$('flow').children].forEach((b,i)=>b.firstChild.style.transform=`scaleX(${clamp((P.flow-i*u)/u,0,1)})`); $('flow').className=P.stacks>=TUNE.stacks?'full':''; [...$('traps').children].forEach((e,i)=>e.className=i<P.trapN?'':'off'); $('hurt').style.opacity=state==='title'||state==='cut'?0:clamp((100-P.hp)/85,0,1); const w=+$('white').style.opacity; if(w>0) $('white').style.opacity=Math.max(0,w-.06); }
function sim(rdt){ rt+=rdt; input.tick(); if(slowT>0) slowT-=rdt; const total=rdt*timeScaleNow(), n=Math.max(1,Math.ceil(total*90)), dt=total/n;
  for(let i=0;i<n;i++){ time+=dt; if(state==='play'||state==='lost') P.update(dt); G.update(dt,state==='play'); if(P.mode==='body') P.pos.copy(P.surf.world(P.l)); updTraps(dt); if(state==='play'&&level===4&&P.charging&&P.mode!=='ground') P.gain(-16*dt); if(state!=='play'&&state!=='lost'&&state!=='cut') P.speed=0; P.animate(dt); }
  if(state==='play'||state==='lost') cam3.follow(rdt); else if(state==='cut'||state==='wait') cutscene(total,rdt); else if(state==='title'){ const a=rt*.12+2.6, s=G.s; cam3.shot(add(G.pos,V(Math.sin(a)*11*s,1.4*s,Math.cos(a)*11*s)),add(G.pos,UP,5.1*s),50,rdt); } else if(state==='intro'){ ct+=rdt; const k=sm(0,3.4,ct), s=G.s; cam3.shot(add(add(P.pos,G.side,lerp(2.6,1,k)),V(0,lerp(.7,.9,k),lerp(-3.2,-5.5,k))),add(G.pos,UP,lerp(1.5,4.4,sm(.1,.8,k))*s),lerp(66,70,k),rdt); cam3.from={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov,t:0}; if(ct>4.6) play(); }
  FX.update(total,rdt); wind(rdt); updHelp(rdt); hud(); const c=flat(P.pos).lerp(G.pos,.5), R=clamp(L_().H*1.25+P.pos.distanceTo(G.pos)*.5,28,95), sc=sun.shadow.camera; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(SUN,140); if(Math.abs(sc.right-R)>4){ sc.left=sc.bottom=-R; sc.right=sc.top=R; sc.near=10; sc.far=320; sc.updateProjectionMatrix(); } sky.position.copy(cam.position).setY(0); }
function loop(t){ requestAnimationFrame(loop); const raw=(t-lastT)/1000; lastT=t; if(document.hidden||paused) return; sim(clamp(raw,.001,.05)); ren.render(scene,cam); frames++; // เครื่องช้า ลดความคมภาพเองทีละขั้น
  if(frames>60){ slowF=lerp(slowF,raw>.024&&raw<.5?1:0,.02); if(slowF>.6&&cap>.8){ cap-=.25; slowF=0; resize(); } } }
let paused=false; addEventListener('visibilitychange',()=>input.clear()); addEventListener('blur',()=>input.clear());
function boot(d){ let n=d&&d.level; if(n===undefined) try{ n=+localStorage.getItem('giant-level')||0; }catch{} resize(); setup(clamp(n|0,0,LEVELS.length-1)); toTitle(); $('load').remove(); requestAnimationFrame(loop); }
window.GAME={ get P(){return P;}, get G(){return G;}, get state(){return state;}, get level(){return level;}, get cut(){return cutN;}, get todo(){return todo;}, cam3, input, setup, play, win, sim, traps:()=>traps, pause(v){paused=v;}, render(){ ren.render(scene,cam); } }; // ไว้ทดสอบ
const hot=window.claude?.hot; hot?.snapshot?.(()=>({level})); if(hot?.ready) hot.ready(boot); else boot(hot?.data);
}
