/* ล้มยักษ์ : ดราฟแรก (blockout)
   สารบัญ: 1 ค่าปรับสมดุล · 2 ตัวช่วย · 3 ฉาก · 4 เอฟเฟกต์ · 5 พื้นผิวที่วิ่งไต่ได้ · 6 ยักษ์
           7 ผู้เล่น · 8 กล้อง · 9 นิ้วลาก · 10 คัตซีน/ด่าน · 11 ลูปหลัก */
const $ = id => document.getElementById(id);
if (!window.THREE) { $('load').textContent = 'โหลดตัววาดภาพ 3 มิติไม่ได้ ลองเช็กเน็ตแล้วเปิดใหม่'; throw new Error('three missing'); }
const T = THREE;

/* ───────── 1 ค่าปรับสมดุล (แก้ตรงนี้ที่เดียว) ───────── */
const LEVELS = [
  { name:'ยักษ์ตอไม้', H:13, hp:1800,  skin:0x6b4a3a, plate:0x4d6b3a, sky:[0xf6b48a,0xd96a5a], ground:0xa8694c, tempo:.85,
    power:'ขวานเล่มเดียว', how:'วิ่งเก็บหลอด แล้วฟันข้อเท้าให้ล้ม', run:9,  body:3.4, dmg:1,   traps:3 },
  { name:'ยักษ์หิน', H:19, hp:4400,  skin:0x6d6570, plate:0x9a8f86, sky:[0xf3cf8e,0xc97b4a], ground:0x9c7a4d, tempo:.95,
    power:'รองเท้าปีน', how:'วิ่งไต่ตัวยักษ์ได้เต็มสปีด ปัดลงบนตัวมันเพื่อแปะระเบิด', run:11.5, body:11, dmg:1.35, traps:4 },
  { name:'ยักษ์เขายาว', H:27, hp:7000, skin:0x7a3b3b, plate:0xe8d8b8, sky:[0xf29a9a,0x8f3f63], ground:0x8a4f55, tempo:1,
    power:'ใยโหน', how:'ปัดขึ้นค้างเพื่อโหน ปล่อยนิ้วเพื่อเหวี่ยงตัวออกไป', run:13, body:13, dmg:1.8, traps:5 },
  { name:'ยักษ์เหล็ก', H:37, hp:5200, skin:0x46505c, plate:0xb4442c, sky:[0xf7c9a0,0xb5524a], ground:0x7d5a50, tempo:1.1,
    power:'สลิงคู่', how:'ปัดไปทางไหน พุ่งไปทางนั้น ค้างนิ้วไว้เพื่อให้สลิงดึงต่อ', run:15, body:16, dmg:2.5, traps:6 },
  { name:'ราชายักษ์', H:52, hp:12500, skin:0x3a2436, plate:0xf0c040, sky:[0xff8f6b,0x5a1f4a], ground:0x6e3a4a, tempo:1.2,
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
const FX=(()=>{ const N=220, im=new T.InstancedMesh(BOX,new T.MeshLambertMaterial({}),N), P=[], m=new T.Matrix4(), q=new T.Quaternion(), e=new T.Euler(), c=new T.Color(), sv=V();
  im.frustumCulled=false; let live=0; for(let i=0;i<N;i++){ P.push({l:0,p:V(),v:V(),s:0,g:1,m:1}); im.setColorAt(i,c.set(0xffffff)); im.setMatrixAt(i,m.makeScale(0,0,0)); } scene.add(im); let k=0;
  const rings=Array.from({length:14},()=>{ const o=mesh(new T.RingGeometry(.86,1,40),glow(0xffffff,{transparent:true,depthWrite:false,side:T.DoubleSide}),scene,false); o.rotation.x=-Math.PI/2; o.visible=false; o.u={l:0}; return o; });
  const nums=Array.from({length:12},()=>{ const d=document.createElement('div'); d.className='num'; $('nums').append(d); return {d,l:0,p:V()}; }); let nk=0;
  return { burst(pos,n,col,spd,size,g=1,life=.8){ live=2; for(let i=0;i<n;i++){ const o=P[k]; o.l=o.m=life*rnd(.6,1.3); o.p.copy(pos); o.v.set(rnd(-1,1),rnd(-.3,1.2),rnd(-1,1)).multiplyScalar(spd); o.s=size*rnd(.5,1.4); o.g=g; im.setColorAt(k,c.set(col)); k=(k+1)%N; } im.instanceColor.needsUpdate=true; },
    ring(pos,r0,r1,life,col,warn){ const o=rings.find(r=>r.u.l<=0); if(!o) return; o.u={l:life,m:life,r0,r1,warn}; o.position.copy(pos).setY(.12); o.material.color.set(col); o.visible=true; },
    num(pos,txt,size,col){ const o=nums[nk=(nk+1)%nums.length]; o.l=.9; o.p.copy(pos); o.d.textContent=txt; o.d.style.color=col; o.d.style.fontSize=size+'px'; },
    update(dt,rdt){ im.visible=live>0; if(live>0){ live--; P.forEach((o,i)=>{ if(o.l<=0) return; live=2; o.l-=dt; o.v.y-=16*o.g*dt; o.v.multiplyScalar(1-1.2*dt); o.p.addScaledVector(o.v,dt); if(o.p.y<.05){o.p.y=.05;o.v.y*=-.3;}
        const s=o.l>0?o.s*Math.min(1,o.l/o.m*2):0; im.setMatrixAt(i,m.compose(o.p,q.setFromEuler(e.set(o.l*5+i,o.l*3,0)),sv.set(s,s,s))); }); im.instanceMatrix.needsUpdate=true; }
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
const plH=V();
class Surf { constructor(ra,rb,giant){ Object.assign(this,{ra,rb,giant,a:V(),b:V(),x:V(1,0,0),y:V(0,1,0),z:V(0,0,1),len:1,pa:V(),vel:V()}); }
  place(a,b,hint,dt=0,free=false){ if(dt>0) this.vel.copy(a).sub(this.a).multiplyScalar(1/dt).clampLength(0,40); this.a.copy(a); this.b.copy(b); this.len=a.distanceTo(b); this.y.copy(b).sub(a).normalize();
    // แขนขาใช้แกนเดิมหมุนตาม จะได้ไม่พลิกกระตุกตอนชี้ไปข้างหน้า
    const h=plH; if(free&&dt>0) h.copy(this.z).addScaledVector(hint,.08*(1-Math.abs(hint.dot(this.y)))); else h.copy(hint); h.addScaledVector(this.y,-h.dot(this.y)); if(h.lengthSq()>1e-8) this.z.copy(h).normalize(); this.x.crossVectors(this.y,this.z); }
  local(p){ const d=V().subVectors(p,this.a); return d.set(d.dot(this.x),d.dot(this.y),d.dot(this.z)); }
  world(l){ return this.a.clone().addScaledVector(this.x,l.x).addScaledVector(this.y,l.y).addScaledVector(this.z,l.z); }
  dist(p,n){ const t=clamp(((p.x-this.a.x)*this.y.x+(p.y-this.a.y)*this.y.y+(p.z-this.a.z)*this.y.z)/this.len,0,1), k=t*this.len;
    const dx=p.x-this.a.x-this.y.x*k, dy=p.y-this.a.y-this.y.y*k, dz=p.z-this.a.z-this.y.z*k, l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4; if(n) n.set(dx/l,dy/l,dz/l); return l-this.ra-(this.rb-this.ra)*t; }
  point(t,toward){ const c=this.a.clone().lerp(this.b,t); return add(c,unit(reject(toward.clone().sub(c),this.y),this.z),lerp(this.ra,this.rb,t)); }
  apply(o){ o.matrix.makeBasis(this.x,this.y,this.z).setPosition(this.a); o.matrixWorldNeedsUpdate=true; } }
const capsuleGeo=(ra,rb,len,seg=12)=>{ const p=[]; for(let i=0;i<=4;i++){ const a=i/4*Math.PI/2; p.push(new T.Vector2(Math.sin(a)*ra+.001,-Math.cos(a)*ra)); } for(let i=0;i<=4;i++){ const a=i/4*Math.PI/2; p.push(new T.Vector2(Math.cos(a)*rb+.001,len+Math.sin(a)*rb)); } return new T.LatheGeometry(p,seg); };
/* เสา: ตำแหน่งวางรอบลาน เว้นหมู่บ้าน (-z) กับปากถ้ำ (+z) ไว้ รูปร่างกับความสูงอยู่ใน world.js */
const pillars=[]; for(let i=0;i<15;i++){ const a=-Math.PI/2+.62+i/14*(Math.PI*2-1.24)+rnd(-.05,.05), d=i%2?rnd(50,60):rnd(74,92), s=new Surf(3,2.5,false); s.bx=Math.cos(a)*d; s.bz=Math.sin(a)*d; if(Math.abs(s.bx)<34&&s.bz>40) s.bx=34*Math.sign(s.bx||1); s.place(V(s.bx,-1,s.bz),V(s.bx,30,s.bz),V(0,0,1)); pillars.push(s); }
let surfs=[];
function nearest(p,only){ let best=null,bd=1e9; for(const s of surfs){ if(only&&!only(s)) continue; const d=s.dist(p); if(d<bd){bd=d;best=s;} } return {s:best,d:bd}; }
const nDs=[], nT=V(); // ที่พักค่าชั่วคราว เรียกทุกก้าวจะได้ไม่สร้างขยะ
function normalAt(p){ const n=V(), c=surfs.length; let m=1e9; for(let i=0;i<c;i++){ const d=nDs[i]=surfs[i].dist(p); if(d<m) m=d; } for(let i=0;i<c;i++) if(nDs[i]-m<1.4){ surfs[i].dist(p,nT); n.addScaledVector(nT,Math.exp((m-nDs[i])*4)); } return unit(n,UP); }

/* ───────── 6 ยักษ์ ───────── */
let G=null;
class Giant {
  constructor(L){ this.L=L; const s=this.s=L.H/10; this.pos=V(0,0,0); this.yaw=Math.PI; this.move=V(); this.maxHp=this.hp=L.hp; this.slow=Math.pow(1.5/s,.35)*L.tempo;
    this.act={k:'idle',t:0}; this.cd=2.5; this.onT=0; this.kneel=new Spring1(); this.pitch=new Spring1(); this.roll=new Spring1(); this.twist=new Spring1(); this.hip=new Spring1(4.6*s); this.off=new Spring(V());
    this.kneelT=0; this.phase=0; this.dead=false; this.top=0; this.topV=0; this.stag=0; this.trips=0; this.flash=0; this.final=false; this.look=new Spring(V(0,0,-1)); this.hist=[]; this.boulder=null;
    const S=(a,b)=>new Surf(a*s,b*s,true), B=this.B={ pelvis:S(.75,.75),torso:S(.85,1.15),chest:S(.75,.75),neck:S(.45,.45),head:S(.66,.6) };
    for(const i of [0,1]){ B['ua'+i]=S(.5,.42); B['fa'+i]=S(.42,.38); B['ha'+i]=S(.44,.4); B['th'+i]=S(.64,.47); B['sh'+i]=S(.47,.36); B['ft'+i]=S(.36,.32); }
    this.group=new T.Group(); scene.add(this.group); this.ghost=mat(L.skin,{transparent:true,opacity:.28,depthWrite:false}); this.skin=mat(L.skin); this.plate=mat(L.plate);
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
    this.weak=[['ankle0','sh0',2.1,.12],['ankle1','sh1',2.1,.12],['elbow0','fa0',.05,.08],['elbow1','fa1',.05,.08],['nape','neck',.3,0]].map(([id,bone,t,w])=>{ const b=B[bone], big=id==='nape';
      const o=mesh(new T.IcosahedronGeometry(big?.34*s:.25*s,0),glow(0xffe14d),this.meshes[bone],false); const l=V(0,t*s,-(lerp(b.ra,b.rb,clamp(t*s/b.len,0,1))+.02*s)); o.position.copy(l);
      const mk=new T.Sprite(new T.SpriteMaterial({map:markTex,color:0xffe14d,depthTest:false,transparent:true,opacity:.6,fog:false})); scene.add(mk);
      return {id,b,l,o,mk,hp:w*L.hp,max:w*L.hp,broken:false,pos:V(),kind:id.replace(/\d/,'')}; });
    this.pose(0); }
  dispose(){ scene.remove(this.group); this.group.traverse(o=>{ if(o.geometry&&o.geometry!==BOX) o.geometry.dispose(); }); this.weak.forEach(w=>scene.remove(w.mk)); if(this.boulder){ scene.remove(this.boulder.o); this.boulder.o.geometry.dispose(); } }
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
      const ax=unit(this.hands[i].x.clone().sub(sh)), pw=unit(add(add(tr.clone().multiplyScalar(g*.8),cf,-.8),u,-.4)), E=this.el||(this.el=[]), old=unit(reject(E[i]||pw,ax),unit(reject(pw,ax))); E[i]=dt>0?unit(reject(add(old,reject(pw,ax),7*this.slow*dt),ax),old):old; const [e,hnd]=ik(sh,this.hands[i].x,1.9*s,1.85*s,E[i]), d=unit(hnd.clone().sub(e));
      B['ua'+i].place(sh,e,cf,dt,true); B['fa'+i].place(e,hnd,cf,dt,true); B['ha'+i].place(hnd,add(hnd,d,.55*s),cf,dt,true);
      const h=add(add(P,r,.55*g*s),u,-.2*s), [kn,an]=ik(h,this.feet[i].p,2.45*s,2.35*s,add(f,r,g*.18));
      B['th'+i].place(h,kn,f,dt,true); B['sh'+i].place(kn,an,f,dt,true); const a=k*Math.PI*.8, fd=unit(f.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP,-.12-Math.sin(a)*.2)); B['ft'+i].place(add(an,UP,-.02*s),add(an,fd,.95*s),UP,dt); }
    this.list=Object.values(B); if(this.meshes) for(const n in B) B[n].apply(this.meshes[n]); if(this.weak) this.weak.forEach(w=>w.pos.copy(w.b.world(w.l))); }
  /* แขนขาที่มาบังกล้องจะจางลง แทนที่กล้องจะพุ่งเข้าไปชิดหลังตัวละคร */
  seeThrough(a,b,dt){ const p=V(), L=a.distanceTo(b); for(const k in this.B){ const o=this.meshes[k], sf=this.B[k]; let hit=false; const own=P.mode==='body'&&P.surf===sf; if(own) hit=sf.dist(b)<.1; else for(let l=L;l>.7&&!hit;l-=.45) hit=sf.dist(p.copy(a).lerp(b,l/L))<(l>L-.5?.35:.05); o.fadeT=hit?.18:Math.max(0,(o.fadeT||0)-dt); this.setFade(o,o.fadeT>0); } }
  setFade(o,on){ if(!!o.faded===on) return; o.faded=on; o.traverse(m=>{ if(!m.material||this.weak.some(w=>w.o===m)) return; if(on){ m.solid=m.material; m.material=this.ghost; } else m.material=m.solid; }); }
  /* แขนที่กำลังตบ เกาะไม่ได้ ไม่งั้นมือจะอุ้มผู้เล่นไปแทนที่จะตบโดน */
  solid(){ const h=this.act.k==='swat'?this.act.h:-1; if(h===this.sk) return; this.sk=h; surfs=[...this.list.filter(b=>h<0||b!==this.B['fa'+h]&&b!==this.B['ha'+h]&&b!==this.B['ua'+h]),...pillars]; }
  hand(i){ return this.hands[i].x; }
  start(k,o={}){ this.act={k,t:0,...o}; }
  update(dt,play){ const s=this.s,L=this.L,f=this.f,r=this.side,sp=dt*this.slow,A=this.act,p=P; A.t+=sp; this.solid(); this.flash=Math.max(0,this.flash-dt*5);
    this.hist.push(p.pos.clone()); const lagN=Math.round(.34/Math.max(dt,.004)); if(this.hist.length>90) this.hist.shift(); const lag=this.hist[Math.max(0,this.hist.length-1-lagN)];
    const on=p.mode==='body'&&p.surf.giant, to=flat(p.pos.clone().sub(this.pos)), dist=to.length(), want=Math.atan2(to.x,to.z); this.onT=on?this.onT+dt:0;
    // ท่าพักมือสองข้าง
    const C=this.B.torso.b, breathe=Math.sin(time*1.6*this.slow);
    for(const i of [0,1]){ const g=i?1:-1; this.handT[i]=add(add(add(C,r,g*(2.2+.05*breathe)*s),UP,(-3.1+.1*breathe)*s),f,(.5+Math.sin(this.phase+(i?0:Math.PI))*.9*clamp(this.move.length()/s,0,1))*s); this.handW[i]=5; }
    let pitch=.08+.02*breathe, roll=Math.sin(this.phase)*.05, twist=0, kneel=0, hip=4.85*s-.07*s*breathe*.5, turn=0, speed=0;
    if(this.dead) return this.die(dt);
    if(this.stag>0){ this.stag-=dt; pitch=-.22+Math.sin(time*22)*.03; twist=Math.sin(time*9)*.12; for(const i of [0,1]) this.handT[i].addScaledVector(UP,2*s).addScaledVector(r,(i?1:-1)*s); }
    else switch(play?A.k:'idle'){
      case 'idle': { turn=1; const face=Math.abs(wrap(want-this.yaw)); if(play&&dist>2.6*s&&!on) speed=(1.25+(dist>5*s?.55:0))*s*clamp(1.4-face,0,1); this.cd-=sp;
        if(play&&this.cd<=0){ if(on){ const h=this.pickHand(p); this.start(this.armless(h)||p.surf===this.B['ua'+h]||p.surf===this.B['fa'+h]||p.surf===this.B['ha'+h]||this.onT>3.2&&Math.random()<.4?'shake':'swat',{h}); } else if(dist<2.3*s) this.start('stomp',{i:Math.sign(wrap(want-this.yaw))>0?1:0}); else if(dist<4.7*s&&face<.9) this.start('slam',{i:this.armless(0)!==this.armless(1)?(this.armless(0)?1:0):wrap(want-this.yaw)>0?1:0}); else if(dist>6*s&&face<.7) this.start('throw',{i:1}); else this.cd=.3; } break; }
      case 'slam': { const W=1.05, i=A.i, hr=.45*s; turn=A.t<W*.7?.8:0; if(A.t<W*.8||!A.at){ const q=flat(add(lag,p.vel,p.mode==='ground'?.34+(L.tempo-.85)*1.1-(L.tempo<.9?.34:0):0)).sub(this.pos).clampLength(0,4.9*s); A.at=add(this.pos,q).setY(hr); } if(!A.w){ A.w=1; } if(A.t>W*.45&&!A.r){ A.r=1; }
        if(A.t>W*.8&&!A.warn){ A.warn=1; FX.ring(A.at,.3*s,s+1.6,.6/this.slow,0xff3020,true); }
        if(A.t<W){ pitch=-.2; twist=(i?-1:1)*.35; this.handT[i]=add(add(add(C,UP,3.3*s),r,(i?1:-1)*1.2*s),f,-.6*s); this.handW[i]=7; }
        else { const q=Math.min(1,dist/(4.5*s)); pitch=.85+.35*q; hip=3.27*s; this.handT[i]=A.at.clone(); this.handW[i]=16*clamp(Math.pow(3/s,.3),.8,1); if(!A.hit&&(this.hand(i).y<hr*1.3&&this.hand(i).distanceTo(A.at)<.7*s||A.t>W+.55)){ A.hit=1; this.quake(A.at,s+1.6,this.armless(i)?14:34); } if(A.t>W+1.9) this.end(1); } break; }
      case 'stomp': { const W=.8, ft=this.feet[A.i]; if(A.t<W*.8||!A.at) A.at=flat(lag); const d=A.at.clone().sub(this.pos); d.clampLength(0,2.4*s); const at=add(this.pos,d); at.y=.36*s; if(A.t>W*.7&&!A.warn){ A.warn=1; FX.ring(at,.3*s,.9*s+1.4,.36/this.slow,0xff3020,true); }
        if(A.t<W){ ft.p.lerp(at.clone().setY(1.9*s),damp(6,dt)); pitch=-.12; roll=(A.i?1:-1)*-.12; } else { ft.p.lerp(at,damp(26,dt)); if(!A.hit&&A.t>W+.12){ A.hit=1; this.quake(at,.9*s+1.4,30); this.step(ft,A.i); } if(A.t>W+.6){ ft.t=1; this.end(.9); } } break; }
      case 'swat': { const i=A.h, W=.65, n=p.up; if(!on&&!A.hit&&A.t<W){ this.end(.4); break; } if(A.t<W||!A.at){ A.at=lag.clone(); A.n=n.clone(); this.handT[i]=add(lag,n,1.9*s); this.handW[i]=8; } else { this.handT[i]=A.at; this.handW[i]=20; if(!A.hit&&A.t>W+.16){ A.hit=1; const hp=this.B['ha'+i]; const near=Math.min(hp.dist(p.pos),A.at.distanceTo(p.pos)-.5*s); cam3.shake(.35); SND.thud(.8);
            if(near<.7+.12*s){ p.hurt((this.armless(i)?9:20)*(1+.1*level),add(add(A.n,UP,.6),r,(i?-1:1)*.5).multiplyScalar(13)); } else if(on){ this.damage(L.hp*.035,A.at,'ตบโดนตัวเอง'); p.gain(14); } } if(A.t>W+.55) this.end(1.7); } break; }
      case 'shake': { const k=sm(0,.5,A.t)*(1-sm(1.7,2.1,A.t)); if(!A.r){ A.r=1; SND.roar(.7); tell('มันจะสลัด วิ่งให้เร็ว หรือกดค้างเพื่อเกาะ'); } const a=(A.t>.6?1:.25)*clamp(3/s,.6,1); twist=Math.sin(A.t*13)*.55*k*a; roll=Math.sin(A.t*11)*.22*k*a; pitch=Math.sin(A.t*8)*.2*k*a; if(A.t>.75&&A.t<1.6&&on&&p.speed<Math.min(TUNE.armorSpeed,L.body*.75)&&p.charge<=0){ p.hurt(8,add(p.up.clone(),UP,.7).multiplyScalar(13)); } if(A.t>2.1){ this.end(1.4); } break; }
      case 'throw': { const i=1, W=.8; turn=.8; if(A.t<W){ pitch=.95; hip=3.3*s; this.handT[i]=add(add(this.pos,f,2.8*s),r,s).setY(.5*s); this.handW[i]=8; } else { if(!A.b){ A.b=1; if(this.boulder) scene.remove(this.boulder.o); this.boulder={o:mesh(new T.DodecahedronGeometry(.62*s,0),mat(0x5a3f45)),held:true,v:V(),p:V()}; cam3.shake(.15); }
          const b=this.boulder; if(A.t<W+.75){ pitch=-.25; twist=-.5; this.handT[i]=add(add(add(C,UP,2.8*s),f,-1.2*s),r,s); this.handW[i]=7; } else { pitch=.5; twist=.5; this.handT[i]=add(add(C,f,3.6*s),UP,.6*s); this.handW[i]=15; if(b&&b.held&&A.t>W+.9){ b.held=false; const lead=add(p.pos,p.vel,.55*(L.tempo-.3)), d=lead.clone().sub(b.p), tt=clamp(d.length()/(30+4*s),.7,2.4); b.v.copy(d).multiplyScalar(1/tt); b.v.y+=.5*20*tt; const tl=(b.v.y+Math.sqrt(Math.max(0,b.v.y*b.v.y+40*(b.p.y-.5*s))))/20; b.at=flat(add(b.p,b.v,tl)); FX.ring(b.at,.5,.8*s+1.8,tl,0xff3020,true); SND.whoosh(2); } } if(A.t>W+1.7) this.end(1.6); } break; }
      case 'kneel': { kneel=1; hip=2.5*s; pitch=(this.final?.85:.55)+Math.sin(time*2)*.04; if(this.final&&A.t>(A.say||6)){ A.say=A.t+7; tell('วิ่งชนตัวมันเพื่อปีน แล้วฟันจุดแดงหลังคอ',3); } for(const i of [0,1]){ this.handT[i]=add(add(this.pos,f,2.9*s),r,(i?1:-1)*1.7*s).setY(.45*s); this.handW[i]=9; }
        if(!this.final&&(A.t>9*this.slow||A.hp-this.hp>L.hp*.36)){ this.weak.forEach(w=>{ if(w.kind==='ankle'){ w.broken=false; w.hp=w.max*.6; } }); SND.roar(.6); this.trips=0; this.end(1); } break; } }
    // หมุนตัว เดิน
    this.yaw+=clamp(wrap(want-this.yaw),-1,1)*turn*1.35*this.slow*dt*(on?.25:1); this.move.lerp(f.multiplyScalar(speed),damp(2.5,dt)); if(kneel) this.move.set(0,0,0); this.pos.addScaledVector(this.move,dt); if(this.pos.length()>TUNE.leash) this.pos.setLength(TUNE.leash);
    this.springs(dt,pitch,roll,twist,kneel,hip); this.walk(dt,kneel); this.updBoulder(dt); this.finishPose(dt,on||dist<8*s?p.pos:null); }
  springs(dt,pi,ro,tw,kn,hip){ const w=6.5*this.slow*clamp(Math.pow(2.7/this.s,.35),.75,1); this.pitch.to(pi,w,dt,.8); this.roll.to(ro,w,dt,.6); this.twist.to(tw,w,dt,.65); this.kneel.to(kn,w,dt,.9); this.hip.to(hip-Math.abs(Math.sin(this.phase))*.12*this.s*clamp(this.move.length()/this.s,0,1),w,dt,.65); this.off.to(this.side.multiplyScalar(Math.sin(this.phase)*.16*this.s*clamp(this.move.length()/this.s,0,1)),w,dt); for(const i of [0,1]){ const t=this.handT[i]; t.y=Math.max(t.y,.42*this.s); const h=this.hands[i], n=V(); h.v.clampLength(0,30*this.s); h.to(t,this.handW[i]*this.slow*1.1,dt,.72); for(const k of ['torso','pelvis','head']){ const q=.5*this.s-this.B[k].dist(h.x,n); if(q>0){ h.x.addScaledVector(n,q); h.v.addScaledVector(n,Math.max(0,-h.v.dot(n))); } } { const a=this.B['ua'+i].a, d=h.x.clone().sub(a), l=d.length()||1, m=1.1*this.s; if(l<m){ d.multiplyScalar(1/l); h.x.addScaledVector(d,m-l); h.v.addScaledVector(d,Math.max(0,-h.v.dot(d))); } } if(h.x.y<.42*this.s){ h.x.y=.42*this.s; h.v.y=Math.max(0,h.v.y); } } }
  walk(dt,kn){ const s=this.s,f=this.f,r=this.side; this.feet.forEach((ft,i)=>{ const g=i?1:-1; if(kn||this.dead){ ft.t=1; ft.p.lerp(add(add(this.pos,f,-1.45*s),r,g*.75*s).setY(.36*s),damp(7*this.slow,dt)); return; }
      if(this.act.k==='stomp'&&this.act.i===i) return; const ideal=add(add(this.pos,r,g*.78*s),this.move,.42/this.slow).setY(.36*s), o=this.feet[1-i];
      if(ft.t<1){ ft.t=Math.min(1,ft.t+dt/ft.dur); if(!ft.trap) ft.to.lerp(ideal,damp(4,dt)); const k=sm(0,1,ft.t); ft.p.lerpVectors(ft.from,ft.to,k); ft.p.y=.36*s+Math.sin(k*Math.PI)*.75*s; this.phase=(i?0:Math.PI)+k*Math.PI-Math.PI/2; if(ft.t>=1) this.step(ft,i); }
      else if(o.t>=1&&ft.p.distanceTo(ideal)>(.45+(this.last===i?.35:0))*s){ ft.t=0; ft.dur=.6/this.slow; ft.from.copy(ft.p); ft.to.copy(ideal); this.last=i; const tr=traps.find(q=>!q.bone&&!q.used&&q.p.distanceTo(flat(ideal))<1.5*s); ft.trap=!!tr; if(tr) ft.to.copy(tr.p).setY(.36*s); } }); }
  step(ft,i){ Tools.footDown(ft.p,this.s); const d=ft.p.distanceTo(P.pos); cam3.shake(clamp(.35*this.s/ (4+d*.35),0,.4)); SND.thud(clamp(1.2-d/60,.12,.8)); FX.burst(flat(ft.p),7,L_().ground,2.2*this.s*.7,.25*this.s,.5,.7);
    for(const t of traps) if(!t.bone&&!t.used&&t.p.distanceTo(flat(ft.p))<.85*this.s+.9){ t.used=true; t.life=.01; const w=this.weak[i]; this.hitWeak(w,this.maxHp*.055); P.gain(TUNE.flowTrapHit); this.trips++; tell('กับดักทำงาน'); FX.burst(t.p,14,0xffe14d,7,.25); SND.hit(1); if(this.trips>=3&&this.act.k!=='kneel') this.fallKneel(); else this.stun(1.1); break; } }
  pickHand(p){ const id=Object.keys(this.B).find(k=>this.B[k]===p.surf)||''; if(/^(ua|fa|ha)0/.test(id)) return 1; if(/^(ua|fa|ha)1/.test(id)) return 0; const i=p.pos.clone().sub(this.P).dot(this.side)>0?1:0; return this.armless(i)?1-i:i; }
  end(cd){ this.act={k:'idle',t:0}; this.cd=cd*rnd(.8,1.3)/this.L.tempo; }
  quake(at,r,dmg){ const g=flat(at); FX.ring(g,.5,r*1.5,.5,0xfff0d0); FX.burst(g,22,L_().ground,1.6*this.s+3,.22*this.s,.8,1); cam3.shake(clamp(1-P.pos.distanceTo(g)/60,.1,.8)); SND.thud(1); if((P.mode==='ground'||P.pos.y<1.2)&&flat(P.pos).distanceTo(g)<r) P.hurt(dmg*(1+.1*level),add(unit(flat(P.pos).sub(g)).multiplyScalar(12),UP,9)); }
  updBoulder(dt){ const b=this.boulder; if(!b) return; if(b.held){ b.p.copy(this.B['ha1'].b); if(this.act.k!=='throw'){ b.held=false; b.v.set(0,0,0); } } else { b.v.y-=20*dt; b.p.addScaledVector(b.v,dt); b.o.rotation.x+=dt*4; if(P.mode!=='cine'&&b.p.distanceTo(P.pos)<.62*this.s+.8&&b.v.length()>8) P.hurt(30,unit(b.v).multiplyScalar(13).add(V(0,7,0))); if(b.p.y<.5*this.s){ this.quake(b.p,.8*this.s+1.8,26); FX.burst(b.p,20,0x5a3f45,9,.5); scene.remove(b.o); b.o.geometry.dispose(); this.boulder=null; return; } } b.o.position.copy(b.p); }
  finishPose(dt,target){ const d=target?unit(target.clone().sub(this.B.head.a)):this.f, f=this.f; if(d.dot(f)<.25) d.addScaledVector(f,.25-d.dot(f)+.2).normalize(); this.look.to(d,5*this.slow,dt,.8); this.pose(dt); this.skin.emissive.setRGB(this.flash*.6,this.flash*.25,this.flash*.15); this.jaw.position.y=(-.02-.16*(this.act.k==='shake'||this.stag>0||this.dead?1:.2*Math.abs(Math.sin(time*2))))*this.s;
    for(const w of this.weak){ const open=w.kind!=='nape'||this.act.k==='kneel'; w.o.visible=!w.broken; w.o.material.color.set(w.kind==='nape'?(open?0xff3b2a:0xa8763a):0xffe14d); w.o.scale.setScalar(1+.14*Math.sin(time*7)+(this.final&&w.kind==='nape'?.3:0)); w.o.rotation.y=time*2; w.mk.visible=state==='play'&&!w.broken&&(w.kind!=='nape'||P.mode!=='ground'||open); w.mk.material.color.copy(w.o.material.color); w.mk.position.copy(w.pos); const q=cam.position.distanceTo(w.pos); w.mk.scale.setScalar(q*(w.kind==='nape'&&open?.085:.05)*Math.tan(cam.fov*Math.PI/360)*2); w.mk.material.opacity=clamp(1.1-q/90,.25,.75); } }
  damage(d,at,txt){ if(this.dead) return; this.hp=Math.max(1,this.hp-d); this.flash=1; FX.num(at,txt||String(Math.round(d)),clamp(18+d*.05,18,44),txt?'#ffe14d':'#fff'); if(this.hp<=1&&!this.final){ this.final=true; this.fallKneel(); tell('มันหมดแรงแล้ว ฟันจุดแดงหลังคอ',4); } }
  hitWeak(w,d){ this.damage(d,w.pos); if(w.kind==='nape'||w.broken) return; w.hp-=d; if(w.hp<=0){ w.broken=true; FX.burst(w.pos,26,0xffe14d,9,.3); SND.roar(.8); cam3.shake(.4); if(w.kind==='ankle'){ if(this.weak[0].broken&&this.weak[1].broken) this.fallKneel(); else this.stun(1.3); } else { this.stun(1.6); tell('แขนมันอ่อนแรงแล้ว'); } } }
  /* เซ: ยกเลิกท่าตีที่ทำอยู่ แต่ไม่ทำให้ลุกจากท่าคุกเข่า */
  stun(t){ if(this.dead||this.act.k==='kneel') return; this.stag=Math.max(this.stag,t); if(this.act.k!=='idle') this.act={k:'idle',t:0}; this.cd=Math.max(this.cd,.8); }
  armless(i){ return this.weak[2+i].broken; }
  fallKneel(){ if(this.dead) return; if(this.act.k!=='kneel'){ this.start('kneel',{hp:this.hp}); this.stag=0; cam3.shake(.7); SND.roar(1); if(!this.final) tell('ยักษ์คุกเข่า รีบขึ้นไปฟันหลังคอ',3); } else this.act.t=0; }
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
const lowQ=new T.Quaternion();
class Player {
  constructor(){ this.g=new T.Group(); this.g.matrixAutoUpdate=false; scene.add(this.g); const cloth=mat(0xf3ead8), skin=mat(0xc98a62), dark=mat(0x2c2030), teal=mat(0x18b7a6);
    const b=(m,x,y,z)=>{ const o=mesh(BOX,m,this.g); o.scale.set(x,y,z); o.frustumCulled=false; return o; };
    this.m={ torso:b(cloth,.42,.6,.26), hips:b(dark,.34,.22,.24), head:b(skin,.27,.3,.28), hair:b(dark,.31,.17,.32), eyes:b(dark,.19,.045,.03), arm:[0,1].map(()=>[b(cloth,.13,1,.13),b(skin,.11,1,.11)]), leg:[0,1].map(()=>[b(dark,.17,1,.17),b(teal,.15,1,.15)]), foot:[0,1].map(()=>b(dark,.15,.1,.28)) };
    this.axe=new T.Group(); this.g.add(this.axe); const h=mesh(BOX,mat(0x6a4630),this.axe); h.scale.set(.06,1.15,.06); h.position.y=.35; this.blade=mesh(BOX,mat(0xdfe6ea,{emissive:0x000000}),this.axe); this.blade.scale.set(.07,.4,.42); this.blade.position.set(0,.78,.2);
    this.scarf=Array.from({length:9},()=>({p:V(),o:V()})); this.scarfR=new Ribbon(9,0x25e6cf); this.trail=Array.from({length:14},()=>[V(),V(),0]); this.trailR=new Ribbon(27,0xffffff,.55);
    this.rope=[0,1].map(()=>{ const o=mesh(new T.CylinderGeometry(1,1,1,5),glow(0xffffff),scene,false); o.visible=false; return o; });
    this.sp={ hipY:new Spring1(.95), lean:new Spring1(), roll:new Spring1(), tw:new Spring1(), feet:[new Spring(V(-.13,0,0)),new Spring(V(.13,0,0))], hands:[new Spring(V(-.4,.9,0)),new Spring(V(.4,.9,0))], axe:new Spring(V(0,1,.3)), bl:new Spring(V(0,0,1)), hw:new Spring1(), hx:new Spring1(), hz:new Spring1(), ly:new Spring1(), lp:new Spring1() };
    this.flask=new T.Group(); this.g.add(this.flask); { const f=mesh(BOX,glow(0xff7a3a),this.flask,false); f.scale.set(.12,.16,.12); const n=mesh(BOX,mat(0xe8dcc0),this.flask,false); n.scale.set(.055,.09,.055); n.position.y=.12; this.flask.visible=false; }
    this.vf=V(0,0,-1); this.an={ cap:0,pr:0,pd:false,kd:0,hit:0,ht:0,hp:100,dk:0,hr:0,bal:0,bt:0,tired:0,cov:0,dT:0,wk:0,side:1,sy:0,py:0,mouth:V(0,1.6,.3),hard:[0,0,0,0],lk:[null,null],stp:[0,0],bp:0,  lo:0,lp:V(999,0,0),ro:V(),pv:V(),d:V(0,0,1),mode:'',key:'',land:0,lat:0,lon:0,run:0,idle:0,tuck:0,fa:0,pvt:.98,cl:0,ar:0,th:0,big:1,tt:0,heat:0,att:0,sw:1,chg:0,heavy:false,fix:[0,0],of:[V(),V()],oh:[V(),V()],fp:[0,0],sd:[0,0,0,0] };
    this.reset(V(0,0,20)); }
  reset(pos){ Object.assign(this,{pos:pos.clone(),vel:V(),up:UP.clone(),vup:UP.clone(),fwd:V(0,0,1),mode:'ground',surf:null,l:V(),tv:V(),hp:100,flow:0,charge:0,charging:false,noAtt:0,inv:0,roll:0,rollDir:V(),att:0,attK:1,lunge:null,line:null,phase:0,speed:0,trapN:L_().traps,trapCd:0,hurtT:0,sinceHurt:9,spin:0,stats:{t:0,top:0,hits:0},lastTrap:V(999,0,0),air:0,combo:0,runT:0});
    this.scarf.forEach(s=>{ s.p.copy(pos); s.o.copy(pos); }); }
  get stacks(){ return Math.min(TUNE.stacks,Math.floor(this.flow/(100/TUNE.stacks)+.001)); }
  gain(x){ const a=this.stacks; this.flow=clamp(this.flow+x,0,100); if(this.stacks>a) SND.ding(); }
  max(){ const L=L_(), base=this.mode==='body'?L.body:L.run; return base*(1+.07*this.stacks)*(.8+.2*sm(0,2,this.runT))*(this.charging?.85:1); }
  hurt(d,kick){ if(this.mode==='cine'||this.hp<=0) return; if(this.inv>0){ if((this.roll>0||Horse.hop>0)&&!this.dodged){ this.dodged=true; this.gain(TUNE.flowDodge); slow(.25,.4); tell('หลบสวย'); } return; } if(this.speed>TUNE.armorSpeed) d*=.5; this.hp-=d; this.inv=.9; this.gain(TUNE.flowHurt); this.cut(); this.charging=false; this.charge=0; this.lunge=null; this.mode='air'; this.noAtt=.6; this.vel.copy(kick); this.hurtT=.7; this.sinceHurt=0; cam3.shake(.7); SND.hit(1); slow(.15,.1); FX.burst(this.pos,10,0xff4b3a,6,.15); if(this.hp<=0) lose(); }
  cut(boost){ if(!this.line) return; if(boost&&this.mode==='air'){ this.vel.multiplyScalar(1.12); this.vel.y+=4; } this.line=null; }
  camDir(st){ const y=cam3.yaw,p=cam3.pitch; return {f:V(Math.sin(y),0,Math.cos(y)),r:V(-Math.cos(y),0,Math.sin(y)),look:V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p))}; }
  /* ── คำสั่งจากนิ้ว ── */
  swipe(x,y){ this.swHold={x,y,t:0}; const deg=Math.atan2(y,x), up=y>.45, down=y<-.6; if(this.lunge||this.hurtT>.35) return; if(this.mode==='horse'&&Horse.swipe(x,y)) return; const tier=level;
    if(down){ if(this.mode==='air'){ this.vel.y=Math.min(this.vel.y,0)-24; this.cut(); SND.whoosh(); } else if(this.mode==='body'&&tier===0){ this.leave(3); } else this.trap(); done('trap'); return; }
    if(tier>=3&&(up||this.mode!=='ground')){ this.shoot(x,y,true); return; }
    if(up){ if(tier>=2&&this.shoot(x,y,false)) return; if(this.mode==='body') this.leave(9); else if(this.mode==='ground'){ this.mode='air'; this.vel.y=tier?12.5:10; this.air=0; SND.whoosh(.6); } done('jump'); return; }
    // ปัดข้าง: กลิ้งหลบ
    if(this.roll<=0){ const {r}=this.camDir(); this.roll=.42; this.inv=Math.max(this.inv,.36); this.dodged=false; this.rollDir.copy(r).multiplyScalar(Math.sign(x)); const on=this.mode==='body', cur=on?this.tv:flat(this.vel), v=reject(cur,this.rollDir).multiplyScalar(this.mode==='ground'?.6:.9).addScaledVector(this.rollDir,13+level*2); if(on) this.tv.copy(reject(v,this.up)); else { this.vel.x=v.x; this.vel.z=v.z; } SND.whoosh(.8); done('roll'); } }
  leave(k){ const n=this.up; this.vel.copy(this.tv).addScaledVector(this.surf.vel,.6).addScaledVector(n,k).addScaledVector(UP,k*.6); this.mode='air'; this.noAtt=.35; this.air=0; SND.whoosh(.6); }
  trap(){ if(this.trapN<=0){ tell('กับดักหมด รอเติมแป๊บเดียว',1.2); return; } this.trapN--; if(this.mode==='body'&&this.surf.giant) addTrap(this.pos,this.surf,this.up); else if(this.mode==='ground') addTrap(this.pos); else { this.trapN++; return; }
    if(this.pos.distanceTo(this.lastTrap)>3) this.gain(TUNE.flowTrap); this.lastTrap.copy(this.pos); SND.ding(); this.sp.hipY.v-=4; }
  /* หาจุดเกาะ: ใยช่วยเล็งเยอะ สลิงคู่เล็งตามทิศที่ปัด */
  shoot(x,y,gear){ const {f,r,look}=this.camDir(), st=input.stick, range=55+G.s*6; let aim; if(gear) aim=unit(look.clone().multiplyScalar(1-.45*Math.abs(x)).addScaledVector(r,x*.95).addScaledVector(UP,y*.65)); else aim=unit(f.clone().multiplyScalar(.55+st.y*.4).addScaledVector(r,st.x*.6+x*.4).addScaledVector(UP,.75));
    let best=null,bs=-9; for(const s of surfs) for(const t of [.12,.35,.6,.85,1]){ const q=s.point(t,this.pos), d=q.clone().sub(this.pos), l=d.length(); if(l<5||l>range||(!gear&&q.y<this.pos.y+4)||q.y<1) continue; const a=d.multiplyScalar(1/l).dot(aim); if(a<(gear?.6:.15)) continue; const sc=a*(gear?1.6:1)-l/range*.3+(s.giant?(gear?.3:.16):0)-(s===this.surf&&this.mode==='body'?.35:0); if(sc>bs){bs=sc;best={s,q};} }
    if(!best){ if(this.mode==='ground'){ this.mode='air'; this.vel.y=13; } else if(this.dashes>0){ this.dashes--; if(this.mode==='body') this.leave(6); if(gear) this.vel.lerp(aim.multiplyScalar(26+level*2),.8); else this.vel.addScaledVector(f,6).setY(Math.max(this.vel.y,0)+9); SND.whoosh(); } return true; }
    if(this.mode==='body') this.leave(6); if(this.mode==='ground'){ this.vel.y=Math.max(this.vel.y,9); this.mode='air'; this.pos.y+=.1; }
    const d=best.q.distanceTo(this.pos); this.line={s:best.s,l:best.s.local(best.q),len:d*.96,t:0,gear,held:true}; this.noAtt=.28; const dir=unit(best.q.clone().sub(this.pos)); if(gear) this.vel.addScaledVector(dir,level>=4?26:18).addScaledVector(r,x*(level>=4?13:10)); else this.vel.addScaledVector(unit(reject(add(f,r,st.x*.6),dir)),7); SND.zip(); done('sling'); return true; }
  release(){ this.swHold=null; if(this.line) this.line.held=false; }
  /* ── ฟัน: ยิ่งชาร์จ ยิ่งเร็ว ยิ่งสแตกเยอะ ยิ่งแรง ── */
  strike(c){ this.charging=false; if(this.hurtT>.3||this.lunge) return; const L=L_(), full=c>=.98, reach=4+13*c+level*3.5*(c>.3?1:.3); let best=null,bs=1e9; const look=this.camDir().look;
    for(const w of [...G.weak,...World.targets()]){ if(w.broken) continue; const d=w.pos.distanceTo(this.pos)-.3*G.s; if(d>reach) continue; const a=unit(w.pos.clone().sub(this.pos)).dot(look), sc=d*(1.5-.5*a)*(w.kind==='nape'?(G.act.k==='kneel'?.4:.85):1); if(sc<bs){bs=sc;best=w;} }
    this.att=1; this.attK=1.0+.25*this.stacks+(c>.3?-.2:.8); this.combo^=1; SND.whoosh(.7+c); const power={c,full,spd:Math.max(this.speed,this.vel.length()*(this.mode==='air'?1:0)),st:this.stacks};
    if(best&&(c>.25||best.pos.distanceTo(this.pos)>2.6+.3*G.s)&&!(c<=.25&&best.pos.distanceTo(this.pos)>5+.3*G.s)){ this.cut(); if(this.mode==='body') this.leave(2); this.lunge={w:best,t:0,power,v:Math.max(26+c*16,power.spd*1.25)}; this.inv=Math.max(this.inv,.4); this.mode='air'; }
    else if(best&&best.pos.distanceTo(this.pos)<=2.6+.3*G.s) this.connect(best,power);
    else { const q=nearest(this.pos,s=>s.giant); if(q.d<2.6){ const d=this.calc(power)*.35; G.damage(d,add(this.pos,this.up,1)); this.spend(power); this.impact(add(this.pos,this.up,.6),d,c); } else if(c>.3&&this.mode!=='body'){ const v=unit(this.mode==='air'?add(this.vel,look,8):add(this.fwd,this.vel,.1)); this.vel.addScaledVector(v,10+16*c); } } }
  calc(q){ return 11*L_().dmg*(1+1.6*q.c)*(1+q.spd/26)*(1+.16*q.st)*(q.full?1+.22*q.st:1); }
  spend(q){ if(q.full){ this.flow=0; let n=0; for(const t of traps) if(t.bone&&!t.used){ t.used=true; n++; FX.burst(t.p,16,0xff8a3a,10,.35); G.damage(G.maxHp*.012+14*L_().dmg*(1+.16*q.st),t.p); FX.ring(t.p,.3,3,.3,0xffb060); } if(n){ cam3.shake(.5+n*.1); SND.thud(1.4); G.stun(1); } } else this.gain(4); }
  impact(at,d,c){ this.stats.hits++; slow(.05,.05+.07*c); cam3.shake(.15+.4*c); SND.hit(.6+.5*c); FX.burst(at,8+20*c|0,0xfff0c0,6+8*c,.14+.12*c); }
  connect(w,q){ let d=this.calc(q)*(w.kind==='nape'?(G.act.k==='kneel'?2.4:TUNE.napeGuard):1); const last=G.final&&w.kind==='nape'; this.spend(q); w.hit?w.hit(d):G.hitWeak(w,d); this.impact(w.pos,d,Math.max(.3,q.c)); if(w.kind==='nape'&&G.act.k!=='kneel') tell('มันเกร็งคออยู่ ทำให้คุกเข่าก่อนจะแรงกว่า',2); done('hit'); if(last) win(); }
  /* ── ฟิสิกส์ ── */
  update(dt){ const L=L_(), st=input.stick, mag=Math.min(1,Math.hypot(st.x,st.y)), {f,r,look}=this.camDir(); this.stats.t+=dt;
    for(const k of ['noAtt','inv','roll','hurtT']) this[k]=Math.max(0,this[k]-dt); this.sinceHurt+=dt; if(this.sinceHurt>4) this.hp=Math.min(100,this.hp+14*dt); this.trapCd+=dt; if(this.trapN<L.traps&&this.trapCd>2.2){ this.trapN++; this.trapCd=0; } if(this.att>0) this.att=Math.max(0,this.att-dt*2.6*this.attK);
    if(this.charging) this.charge=Math.min(1,this.charge+dt/timeScaleNow()/TUNE.chargeTime*(1+.1*this.stacks)); else this.charge=0;
    const old=this.pos.clone(); this.runT=mag>.5?this.runT+dt:Math.max(0,this.runT-dt*3);
    if(this.lunge) this.doLunge(dt); else if(this.mode==='body') this.doBody(dt,st,mag,f,r); else if(this.mode==='ground') this.doGround(dt,st,mag,f,r); else if(this.mode==='air') this.doAir(dt,st,mag,f,r); else if(this.mode==='horse') Horse.ride(dt,st,mag,f,r);
    const d=flat(this.pos).length(); if(d>TUNE.arena){ this.pos.multiplyScalar(1).setX(this.pos.x*TUNE.arena/d).setZ(this.pos.z*TUNE.arena/d); const e=unit(flat(this.pos)), o=this.vel.dot(e); if(o>0) this.vel.addScaledVector(e,-o); }
    const moved=this.mode==='body'?this.tv.length():this.mode==='ground'?flat(this.vel).length():this.vel.length(); this.speed=lerp(this.speed,moved,damp(14,dt)); this.stats.top=Math.max(this.stats.top,this.speed);
    const step=Math.min(1.2,moved*dt); if(this.mode==='body') this.gain(step*TUNE.flowBody*(level?.8:2.2)); else if(this.mode==='ground'&&mag>.3) this.gain(step*TUNE.flowRun*.85); else if(this.mode==='air') this.gain(step*TUNE.flowAir*.6); if(moved<1&&!this.charging) this.gain(TUNE.flowIdle*dt); if(this.stats.t>2&&this.speed>5) done('run'); }
  steer(v,want,max,acc,dt){ // เกินความเร็วสูงสุดได้จากแรงเหวี่ยง แล้วค่อยๆ ลดลงเอง ไม่ตัดทิ้งทันที
    const sp=v.length(), w=want.length(); if(w<.05){ v.multiplyScalar(1-Math.min(1,(sp>max?1.6:7)*dt)); return; } const goal=want.clone().multiplyScalar(Math.max(max,sp-6*dt)/1); goal.multiplyScalar(1); const dv=goal.sub(v), l=dv.length(); v.addScaledVector(dv,Math.min(1,(acc+sp*2.5)*dt/Math.max(l,.001))); }
  doGround(dt,st,mag,f,r){ const want=f.clone().multiplyScalar(st.y).addScaledVector(r,st.x), h=flat(this.vel); this.legAssist(want,mag,st.y>.85&&cam3.hold<=0); if(this.roll<=.1) this.steer(h,want,this.max()*Math.max(.35,mag),38,dt); this.vel.copy(h); this.pos.addScaledVector(h,dt); this.pos.y=0; this.up.copy(UP); this.dashes=3; if(h.lengthSq()>.3) this.turn(unit(h),dt,14);
    const c=add(this.pos,UP,.6), q=nearest(c); if(q.d<.42){ const n=V(); q.s.dist(c,n); const nh=unit(flat(n)); if(mag>.4&&want.dot(nh)<-.35&&this.noAtt<=0){ this.attach(q.s,add(c,n,-q.d)); done('climb'); } else { this.pos.addScaledVector(nh,.42-q.d); const i=this.vel.dot(nh); if(i<0) this.vel.addScaledVector(nh,-i); } } }
  /* วิ่งเข้าหายักษ์แล้วจะลอดหว่างขา: ช่วยเบนเข้าหาขาข้างที่ใกล้แนววิ่งที่สุด */
  /* ดันนิ้วขึ้นตรงๆ = อยากเข้าหายักษ์เสมอ กันวิ่งเร็วจนวนรอบขาไม่เข้าสักที */
  legAssist(want,mag,seek){ if(mag<.6||this.noAtt>0) return; const w=unit(want); let best=null,bs=seek?-1.1:.8; for(const k of ['sh0','sh1','ft0','ft1','ha0','ha1']){ const b=G.B[k]; if(Math.min(b.a.y,b.b.y)>2.2+b.rb) continue; const d=flat(b.a.clone().lerp(b.b,.5).sub(this.pos)), l=d.length(); if(l>2.4*G.s+5||l<.1) continue; const a=w.dot(d.multiplyScalar(1/l))-(seek?l/G.s*.5:0); if(a>bs){ bs=a; best=d; } } if(best) want.lerp(best.multiplyScalar(want.length()),seek?.92:.7); }
  /* กันตัวจมในเนื้อ: ดันออกมาที่ผิว แล้วให้ไถลไปตามผิวแทน */
  pushOut(gap){ for(let i=0;i<2;i++){ const c=add(this.pos,UP,.6), q=nearest(c); if(q.d>=gap) return i?this.hitN:null; const n=this.hitN=V(); q.s.dist(c,n); this.pos.addScaledVector(n,gap-q.d); if(this.pos.y<0) this.pos.y=0; const v=this.vel.dot(n)-q.s.vel.dot(n); if(v<0) this.vel.addScaledVector(n,-v); } return this.hitN; }
  attach(s,at){ const from=this.pos.clone(), n=normalAt(at), v=this.vel.clone().addScaledVector(s.vel,-.5), sp=v.length(); this.cut(); this.mode='body'; this.surf=s; this.lift=from.sub(at).clampLength(0,2); this.pos.copy(at).add(this.lift); this.l=s.local(this.pos); this.tv=reject(v,n); if(sp>6&&this.tv.length()>1) this.tv.setLength(Math.max(this.tv.length(),Math.min(sp*.75,this.max()*1.8))); if(at.y<2&&n.y<.3&&this.tv.y<.5) this.tv=unit(reject(UP,n)).multiplyScalar(Math.max(2,this.tv.length())); /* ชนเท้าจากพื้น ไต่ขึ้น ไม่มุดลง */ this.up.lerp(n,.5).normalize(); this.dashes=3; FX.burst(at,5,0xffffff,3,.1); SND.noise(900,200,.1,.15); }
  doBody(dt,st,mag,f,r){ if(this.onTop()) return this.doTop(dt,st,mag,f,r); let p=this.surf.world(this.l).sub(this.lift), n=normalAt(p); const fw=f.clone().multiplyScalar(st.y*Math.max(0,.25+.75*Math.abs(n.y))).addScaledVector(UP,st.y*(1-Math.abs(n.y))*1.2), want=reject(fw.addScaledVector(r,st.x),n); if(mag>.1&&want.lengthSq()>1e-4) want.setLength(Math.min(1,mag)); else want.set(0,0,0);
    const m=this.max()*Math.max(.4,mag); if(this.roll<=.1) this.steer(this.tv,want,m,34,dt); if(level&&mag>.2) this.tv.addScaledVector(reject(V(0,-9,0),n),dt*(this.tv.y<0?1:.15)); // วิ่งลงได้ความเร็วเพิ่ม
    p.addScaledVector(this.tv,dt); let q=nearest(p); if(q.s!==this.surf&&this.surf.dist(p)-q.d<.05) q={s:this.surf,d:this.surf.dist(p)}; const nn=V(); q.s.dist(p,nn); p.addScaledVector(nn,-q.d); const sp=this.tv.length(); n=normalAt(p); this.tv=reject(this.tv,n); if(this.tv.length()>.1) this.tv.setLength(sp);
    this.lift.multiplyScalar(1-damp(16,dt)); this.surf=q.s; this.pos.copy(p).add(this.lift); this.pos.y=Math.max(0,this.pos.y); this.l=q.s.local(this.pos); this.up.lerp(n,damp(16,dt)).normalize(); if(sp>.6) this.turn(unit(this.tv),dt,12); this.vel.copy(this.tv);
    if(p.y<.35&&(this.tv.y<-.5||p.y<.02)){ this.mode='ground'; this.pos.addScaledVector(unit(flat(n)),.5); this.pos.y=0; this.noAtt=.3; this.vel=flat(this.tv); } }
  doAir(dt,st,mag,f,r){ this.air+=dt; const want=f.clone().multiplyScalar(st.y).addScaledVector(r,st.x), grav=TUNE.gravity*(this.vel.y<0?1.1:1)*(this.charging?.55:1), ln=this.line; this.vel.y-=grav*dt*(ln?.75:1);
    const h=flat(this.vel), cap=Math.max(h.length(),L_().run); this.vel.addScaledVector(want,(ln?26:16)*dt); { const h2=flat(this.vel); if(h2.length()>cap&&!ln){ h2.setLength(cap); this.vel.x=h2.x; this.vel.z=h2.z; } }
    if(ln){ ln.t+=dt; const a=ln.s.world(ln.l), d=a.clone().sub(this.pos), l=d.length(); d.multiplyScalar(1/l); const vmax=[0,0,46,56,78][level];
      if(ln.gear){ this.vel.addScaledVector(d,(level>=4?130:95)*dt); this.vel.addScaledVector(reject(this.vel,d),-(1.1+ln.t*4)*dt); if(l<3.2) this.noAtt=0; if((!ln.held&&ln.t>.28)||l<1.4||ln.t>2.6) this.cut(true); }
      else { ln.len=Math.max(4,Math.min(ln.len,l+.5)-5.5*dt); if(l>ln.len){ this.pos.addScaledVector(d,(l-ln.len)*Math.min(1,14*dt)); const o=this.vel.dot(d); if(o<0) this.vel.addScaledVector(d,-o); } this.vel.addScaledVector(unit(this.vel),(13-this.vel.length()*.33)*dt); if((!ln.held&&ln.t>.45)||ln.t>4) this.cut(true); }
      this.vel.clampLength(0,vmax); if(l>140) this.cut(); }
    this.vel.clampLength(0,[40,46,54,66,92][level]); this.pos.addScaledVector(this.vel,dt); if(this.noAtt>0&&!this.pierce) this.pushOut(.4); if(this.noAtt<=0) this.pierce=false; this.up.lerp(UP,damp(5,dt)).normalize(); if(flat(this.vel).length()>2) this.turn(unit(flat(this.vel)),dt,8);
    if(this.noAtt<=0){ const c=add(this.pos,UP,.6), q=nearest(c); if(q.d<.75){ const n=V(); q.s.dist(c,n); this.attach(q.s,add(c,n,-q.d)); if(q.s.giant) done('climb'); return; } }
    if(this.pos.y<=0){ this.pos.y=0; const hard=this.vel.y<-22; this.mode='ground'; this.cut(); this.sp.hipY.v=Math.max(-9,this.vel.y*.35); FX.burst(this.pos,hard?16:6,L_().ground,hard?6:3,.16,.6,.5); if(hard){ cam3.shake(.35); FX.ring(this.pos,.3,4,.35,0xfff0d0); } SND.thud(hard?.5:.15); this.vel.y=0; } }
  doLunge(dt){ const u=this.lunge; u.t+=dt; const d=u.w.pos.clone().sub(this.pos), l=d.length(), dir=d.multiplyScalar(1/l); u.v=Math.min(u.v,[44,50,58,70,100][level]); let go=dir; if(u.n&&u.t<.8&&dir.dot(u.n)<.1) go=unit(add(reject(dir,u.n),UP,.25)); /* มีเนื้อขวาง อ้อมผิวไป */ this.vel.copy(go).multiplyScalar(u.v); this.turn(unit(flat(go),this.fwd),dt,30); this.pos.addScaledVector(go,Math.min(l,u.v*dt)); this.pos.y=Math.max(0,this.pos.y); this.att=Math.max(this.att,.55); u.n=l>1.8+.4*G.s&&u.t<.8?this.pushOut(.4):null;
    if(l<1.3+.28*G.s||u.t>1.5){ this.lunge=null; this.mode='air'; this.att=.62; const god=level>=4&&u.power.c>.5, away=unit(u.w.pos.clone().sub(u.w.b.a.clone().lerp(u.w.b.b,.5))); if(god){ this.noAtt=.45; this.pierce=true; this.vel.copy(dir).multiplyScalar(u.v*.8).addScaledVector(UP,8); } else { this.noAtt=.3; this.vel.copy(away).multiplyScalar(5).addScaledVector(UP,u.w.pos.y>3?9:5); } this.spin=1; if(u.t<=1.5||l<4) this.connect(u.w,u.power); } }
  turn(d,dt,k){ const u=this.up, f=unit(reject(this.fwd,u),V(u.z,u.x,u.y)), t=unit(reject(d,u),f), a=Math.atan2(V().crossVectors(f,t).dot(u),f.dot(t)); this.fwd.copy(unit(reject(f.applyAxisAngle(u,a*damp(k,dt)),u),t)); }

  /* จุดต่ำสุดของกล่องทุกชิ้น วัดตามทิศ n (พิกัดในตัว) กันมือเท้าหัวจมดิน */
  low(n){ const m=this.m, v=V(); let lo=1e9; for(const o of [m.torso,m.hips,m.head,m.hair,...m.foot,...m.arm[0],...m.arm[1],...m.leg[0],...m.leg[1]]){ const q=o.quaternion; v.copy(n).applyQuaternion(lowQ.copy(q).invert()); lo=Math.min(lo,o.position.dot(n)-.5*(Math.abs(v.x)*o.scale.x+Math.abs(v.y)*o.scale.y+Math.abs(v.z)*o.scale.z)); } return lo; }
  /* ท่าของเฟสปกป้องหมู่บ้าน: ล้ม หมอบ คลาน ลุก ดื่มยา ขี่ม้า ทรงตัวบนเสา ตอกหมุด ขึงใย วางกับดัก หอบ */
  more(dt,X){ const A=this.an,{feet,hands,ax,bl,pit,G2,run,sv,air,climb,horse,seat,up,R,F,org,loc,t,swing}=X, busy=swing||this.charging||!!this.lunge, br=Math.sin(t*5.6), hold=(k,o)=>{ for(const n in o){ const v=o[n]; X[n]=lerp(X[n],v,k); } }, go=(v,x,y,z,k)=>v.lerp(V(x,y,z),k);
    Object.assign(X,{ly:0,lp:0,knee:0,flat:0,sip:0,w:0,two:false,noLook:false});
    if(A.st0!==this.stats){ A.st0=this.stats; A.hit=A.kd=A.pr=A.dk=A.ht=A.bt=0; A.hp=this.hp; } // เริ่มด่านใหม่ ล้างท่าค้าง
    /* โดนหนัก = กระเด็นลงไปกอง แล้วตะกายลุก */
    if(this.hurtT>A.ht+.15) A.hit=A.hp-this.hp; A.ht=this.hurtT; A.hp=this.hp;
    if(A.hit&&!air){ if(A.hit>=28&&this.mode==='ground') A.kd=.3+.3*sm(28,60,A.hit); A.hit=0; } A.kd=this.hp<=0&&this.mode==='ground'?1:this.roll>0||air||horse?0:Math.max(0,A.kd-dt);
    /* หมอบ: พุ่งลงแบน / ลุก: ยันมือ ชักเข่า แล้วยืน */
    const crash=this.mode==='air'&&A.hit>=28&&this.vel.y<-1&&!this.line&&!this.lunge&&this.pos.y<3; const want=(crash||(this.prone||A.kd>0)&&!air)&&!climb&&!horse&&this.mode!=='cine'&&this.roll<=0; A.pd=want||A.pd&&A.pr>0&&A.pr<1&&want; A.pr=clamp(A.pr+dt*(want?(crash?1/.3:1/.24):air||this.roll>0?-8:busy||sv>5?-3.6:-2),0,1); const pr=A.pr;
    A.dk+=((this.drink>0&&this.drink<1?1:0)-A.dk)*damp(12,dt); const dk=A.dk; A.cov+=((G&&G.beam&&pr>.5&&sv<.4&&dk<.1?1:0)-A.cov)*damp(12,dt);
    if(pr>0){ const p=want?sm(0,1,pr):1, s=[-1,1], cr=sm(.15,.8,sv), kd=sm(0,.12,A.kd);
      const Lie=k=>{ hold(k,{hipY:.165+.02*cr*Math.abs(G2[0].z),lean:1.47-.1*cr,hx:Math.cos(G2[0].w*6.283)*.05*cr,hz:-.05,roll:0,tw:Math.cos(G2[0].w*6.283)*.22*cr,hw:-Math.cos(G2[0].w*6.283)*.25*cr}); for(const i of [0,1]){ const g=G2[i], h=G2[1-i], q=s[i];
          feet[i].lerp(V(q*(.2+.1*kd)+A.d.x*g.z*cr,.02+g.y*.3*cr,-.78+.08*i+(A.d.z*g.z+.1)*cr),k); pit[i]=lerp(pit[i],1.35,k); hands[i].lerp(V(q*(.36+.24*kd),.05,.62-.2*kd).add(V(A.d.x*h.z*cr,h.y*.5*cr,A.d.z*h.z*cr)),k); }
        go(ax,.3,.03,1,k); go(bl,1,.05,-.3,k); X.lp+=.1*k; };
      if(want){ Lie(p); const h=Math.sin(Math.PI*pr)*(1-kd); feet[0].y+=.34*h; feet[1].y+=.22*h; hands[0].z+=.2*h; hands[1].z+=.2*h; X.hz+=.14*h; X.w=40; X.flat=p; }
      else { const a=sm(1,.62,pr), b=sm(.66,.3,pr), c=sm(.34,0,pr), n={hipY:X.hipY,lean:X.lean,hx:X.hx,hz:X.hz,roll:X.roll,tw:X.tw,hw:X.hw}, f=feet.map(v=>v.clone()), h=hands.map(v=>v.clone()), pt=[...pit], a0=ax.clone(), b0=bl.clone(); X.lp-=.1; Lie(1);
        hold(a,{hipY:.47,lean:1.12,hz:-.12,tw:.15}); go(hands[0],-.27,.05,.48,a); go(hands[1],.3,.07,.5,a); go(feet[0],-.13,.05,-.5,a); go(feet[1],.15,.05,-.38,a);
        hold(b,{hipY:.62,lean:.85,hz:0,tw:-.15}); go(feet[0],-.15,0,.26,b); go(feet[1],.16,.06,-.42,b); go(hands[0],-.25,.55,.45,b); go(hands[1],.36,.5,.4,b); pit[0]=lerp(pit[0],0,b); pit[1]=lerp(pit[1],.7,b);
        hold(c,n); feet.forEach((v,i)=>v.lerp(f[i],c)); hands.forEach((v,i)=>v.lerp(h[i],busy?1:c)); pit[0]=lerp(pit[0],pt[0],c); pit[1]=lerp(pit[1],pt[1],c); ax.lerp(a0,busy?1:c); bl.lerp(b0,busy?1:c); X.w=busy?0:26; X.flat=1-sm(1,.45,pr); }
      if(A.cov>.01){ const k=A.cov*p; hands[0].lerp(V(-.17,.42,.66),k); hands[1].lerp(V(.2,.4,.64),k); X.lp-=.55*k; X.noLook=k>.5; go(ax,.6,.1,.6,k); } }
    /* ยืนทรงตัวบนหัวเสา: เท้าชิด กางแขน ลมพัด อยู่นานก็นั่งยอง */
    const top=this.mode==='body'&&this.surf&&!this.surf.giant&&this.up.y>.8&&sv<.7&&!busy&&pr<=0; A.bt=top?A.bt+dt:0; A.bal+=((top?1:0)-A.bal)*damp(top?6:11,dt); if(A.bal>.01&&!air){ const b=A.bal, c=sm(3.2,4.4,A.bt)*b, g=Math.sin(t*1.7)+.6*Math.sin(t*2.9+1), h=Math.sin(t*4.1)*.5+Math.sin(t*2.3);
      hold(b,{hipY:.97,hx:g*.045,roll:g*.09,lean:.08+h*.03,tw:g*.07,hz:0}); feet[0].lerp(V(-.085,0,.09),b); feet[1].lerp(V(.085,0,-.1),b); hands[0].lerp(V(-.72,1.36+g*.16,.04+h*.07),b); hands[1].lerp(V(.72,1.36-g*.16,.04-h*.07),b); go(ax,.95,.25-g*.1,.1,b); go(bl,0,-1,.2,b);
      if(c>0){ hold(c,{hipY:.47+.008*br,hx:g*.012,roll:g*.02,lean:.62,hz:-.08}); X.knee=.6*c; feet[0].lerp(V(-.13,0,.07),c); feet[1].lerp(V(.13,0,-.02),c); hands[0].lerp(V(-.05,.06,.42),c); hands[1].lerp(V(.36,.62,.3),c); go(ax,.35,.75,-.6,c); go(bl,.2,.6,.8,c); X.ly+=Math.sin(t*.6)*.35*c; } }
    /* เลือดน้อย: หอบ ค้ำขวาน */
    A.tired+=((this.hp>0&&this.hp<35&&!air&&!climb&&!horse&&!busy&&pr<=0&&A.bal<.2&&this.mode!=='cine'?1:0)-A.tired)*damp(5,dt); if(A.tired>.01){ const s=A.tired*(1-run), r=A.tired*run; hold(s,{hipY:.9+br*.014,lean:.5+br*.055,tw:.12,hx:0}); feet[0].lerp(V(-.2,0,.16),s); feet[1].lerp(V(.2,0,-.16),s); hands[0].lerp(V(-.22,.6,.3),s); hands[1].lerp(V(.3,.98+br*.012,.42),s); go(ax,.06,-1,.12,s); go(bl,0,.1,1,s); X.lp+=(-.32+br*.07)*s; X.lean+=(.1+Math.sin(t*11)*.03)*r; X.hipY-=.03*r; X.lp-=.12*r; }
    /* ขี่ม้า: สะโพกติดอาน ตัวหมอบตามความเร็ว โยกตามจังหวะ */
    if(A.hr>.01&&horse){ const v=Math.max(this.speed,this.vel.length()), hs=sm(6,20,v), sp=seat?seat.pos:this.pos, L=p=>loc(add(p,org,-1)); A.bp+=dt*lerp(6,17,sm(0,18,v)); if(Math.abs(sp.y-A.sy)>1.2) A.sy=sp.y; A.sy+=(sp.y-A.sy)*damp(5,dt); let bob=clamp((sp.y-A.sy)*2.2,-.3,.3); if(!seat) bob=Math.sin(A.bp)*.2*sm(1,8,v); else bob+=Math.sin(A.bp)*.1*sm(1,8,v);
      const st=[-1,1].map((s,i)=>seat&&seat.feet?L(seat.feet[i]):V(s*.36,.02,.08)), hd=[-1,1].map((s,i)=>seat&&seat.hands?L(seat.hands[i]):V(s*.1,.98,.52)), side=st[0].x>st[1].x; if(side){ st.reverse(); } if(hd[0].x>hd[1].x) hd.reverse();
      hold(1,{hipY:.72+.12*hs-bob*(.12+.3*hs)+br*.004,hx:0,hz:-.1*hs,lean:.1+.72*hs+bob*(.5+.8*hs)+clamp(A.lon*.006,-.25,.2),hw:0,tw:0}); X.knee=.55; X.lp+=bob*.6; feet[0].copy(st[0]); feet[1].copy(st[1]); pit[0]=pit[1]=-.15+bob*.4; hands[0].copy(hd[0]);
      if(this.att>.9&&this.att>A.wk+.05){ const q=nearest(this.pos,s=>s.giant), n=V(); if(q.s) q.s.dist(this.pos,n); const l=-n.dot(R); A.side=Math.abs(l)>.2?Math.sign(l):-A.side; } A.wk=this.att;
      if(swing){ const q=1-this.att, e=sm(.06,.7,q), s=A.side, a=lerp(-2.5,2.3,e)-.35*Math.sin(Math.PI*clamp(q/.16,0,1)), c=Math.cos(a), n=Math.sin(a), dip=Math.sin(Math.PI*e); hands[1].set(s>0?.5+.12*dip:-.3-.22*dip,1.12+X.hipY-.72-c*.46,.12+n*.5); ax.set(s*(.25+.45*dip),-c,n); bl.set(0,n,c); X.roll-=s*.42*dip; X.tw=s>0?-n*.35+.1:-.75-n*.3; X.lean+=.22*dip; }
      else if(this.charging){ const c=this.charge, k=sm(0,.4,c), j=Math.sin(t*47)*.018*c; hands[1].set(.62+j,1.3+.38*k+j,-.18*k); ax.set(.35,.75,-.65); bl.set(0,.6,.8); X.tw=.45*k; X.lean-=.1*k; }
      else { hands[1].set(.66,.98+bob*.5+.08*hs,-.05-.12*hs); ax.set(.85,-.12+bob,-.5*hs+.15); bl.set(.1,-.9,.3); } }
    else A.sy=this.pos.y;
    /* ตอกหมุด ขึงใย วางกับดัก */
    const d=this.does; if(d&&d.t>0&&!swing&&!this.lunge&&pr<=0){ if(d.t>A.dT) A.dT=d.t; const q=clamp(1-d.t/Math.max(.3,A.dT),0,1), k=1-sm(.82,1,q), e=1-run*.8; X.w=55;
      if(d.k==='stake'){ const u=sm(0,.36,q), h=sm(.4,.6,q), re=Math.sin(Math.PI*clamp((q-.6)/.25,0,1))*.1; X.two=q<.9; const hit=climb?V(.06,1.22,.24):V(.08,.72,.42); hands[1].lerp(V(.12,1.98,-.05),u*k); hands[1].lerp(hit.setY(hit.y+re),h*k); if(!climb) hands[0].lerp(V(0,1.8,.05),u*k); go(ax,0,.45,-.9,u*k); go(ax,0,climb?-.05:-.42,climb?.75:.9,h*k); go(bl,0,.9,.45,u*k); go(bl,0,-1,-.2,h*k); X.lean+=(-.28*u*(1-h)+(climb?.15:.62)*h)*k; X.hipY+=(.05*u*(1-h)-(climb?.02:.24)*h)*k; X.lp-=.3*h*k; if(!climb&&!air&&run<.5){ feet[0].lerp(V(-.24,0,.24),k); feet[1].lerp(V(.24,0,-.2),k); } }
      else if(d.k==='web'){ const u=sm(0,.25,q), h=sm(.26,.46,q), z=sm(.55,.78,q); hands[0].lerp(V(-.5,1.0,-.42),u*k); hands[0].lerp(V(-.1,1.72,.66),h*k); hands[0].lerp(V(-.42,1.22,.12),z*k); if(!climb){ hands[1].lerp(V(.4,1.15,.35),u*k); hands[1].lerp(V(.5,1.0,-.2),h*k); } X.tw+=(-.6*u+1.05*h-.75*z)*k; X.lean+=(-.12*u+.42*h-.45*z)*k; X.hipY-=(.06*u+.06*z)*k*e; if(!climb&&!air&&run<.5){ feet[0].lerp(V(-.2,0,-.2),k); feet[1].lerp(V(.2,0,.26),k); } }
      else { const u=sm(0,.4,q)*k; if(climb){ hands[0].lerp(V(-.05,1.2,.34),u); X.lean+=.06*u; } else { hold(u,{hipY:lerp(.55,.74,run),lean:lerp(1.0,1.15,run),tw:.35}); hands[0].lerp(V(.02,.1+.1*run,.5),u); hands[1].lerp(V(.45,.75,-.1),u); if(run<.5&&!air){ feet[0].lerp(V(-.18,0,.3),u); feet[1].lerp(V(.18,.15,-.36),u); pit[1]=lerp(pit[1],.3,u); } X.lp-=.35*u; } } } else A.dT=0;
    /* ดื่มยา: ควัก ยก กระดก เช็ดปาก ใช้ได้ทั้งยืนและหมอบ */
    if(dk>.01){ const q=clamp(this.drink||1,0,1), up1=sm(.04,.24,q)*(1-sm(.86,1,q)), gl=Math.sin(q*34)*up1; X.sip=up1; X.w=Math.max(X.w,24); const lie=sm(.5,1,pr); if(lie>0){ hold(dk*lie,{hipY:.2,lean:1.02-.08*up1,tw:-.2,roll:.06}); hands[1].lerp(V(.3,.05,.5),dk*lie); X.lp+=.1*lie; } else if(run<.5&&!horse) hold(dk,{lean:-.1*up1,hipY:.96}); hands[0].lerp(V(-.42,lie?.2:.95,lie?.3:.12),dk); hands[0].lerp(add(A.mouth,V(-.03,-.02+gl*.012,.13)),dk*up1); X.lp+=(.5*up1+gl*.05)*dk; X.noLook=true; } }

  /* ── ท่าทาง: คำนวณสดจากสถานะ ไม่มีคลิปอนิเมชัน ── */
  animate(dt){ dt=Math.max(dt,1e-5); const S=this.sp,m=this.m,A=this.an,st=this.stacks,g=this.g, body=this.mode==='body', cine=this.mode==='cine', horse=this.mode==='horse', air=this.mode==='air'||(cine&&!this.stand&&this.pos.y>.02), TAU=Math.PI*2, rot=(v,q)=>v.applyQuaternion(q);
    const seat=horse&&typeof Horse!=='undefined'&&Horse.seat?Horse.seat():null, rv=body?this.tv.clone():air||cine||horse?V():flat(this.vel), sv=rv.length(), wall=1-Math.abs(this.up.y), climb=this.climbing=body&&wall>.4&&sv<(this.climbing?5.8:4.6), key=climb?'c':air?'a':horse?'h':'g', swap=key!==A.key;
    // จุดยืนกระโดดตอนเปลี่ยนโหมด: เก็บส่วนต่างไว้แล้วค่อยๆ คลาย จะได้ไม่วาร์ป
    const mv=add(this.pos,A.lp,-1), cut=mv.length()>4; if(cut){ A.ro.set(0,0,0); this.vup.copy(this.up); this.vf.copy(this.fwd); A.fa=0; A.pv.copy(this.vel); } else if(this.mode!==A.mode) A.ro.sub(add(mv,this.vel,-dt)).clampLength(0,1.3); A.lp.copy(this.pos); A.ro.multiplyScalar(Math.exp(-13*dt));
    if(this.mode!==A.mode&&A.mode==='air'&&!air){ A.land=body?.55:clamp(-A.pv.y/20,.2,1); S.hipY.v=Math.min(S.hipY.v,-3-5*A.land); } if(this.mode==='air'&&A.mode==='ground'&&this.vel.y>4) S.hipY.v=3; A.land*=Math.exp(-6*dt);
    /* ทิศของตัว */
    const rope=air&&this.line?unit(this.line.s.world(this.line.l).sub(this.pos)):null; const tu0=climb?unit(reject(UP,this.up)):rope?unit(add(UP,rope,this.line.gear?.7:1.5)):seat?unit(seat.up,UP):this.up, tf=climb?this.up.clone().negate():this.roll>0&&this.rollDir.lengthSq()>.1?this.rollDir:seat?seat.fwd:this.fwd;
    this.vup.lerp(tu0,damp(rope?7:13,dt)); this.vup.copy(unit(this.vup,tu0)); const up=this.vup.clone(); let F=unit(reject(this.vf,up),V(up.z,up.x,up.y)); { const g=unit(reject(tf,up),F); F.applyAxisAngle(up,Math.atan2(V().crossVectors(F,g).dot(up),F.dot(g))*damp(this.roll>0?32:horse?30:A.pr>.5?7:15,dt)); this.vf.copy(F); } const R=V().crossVectors(up,F), loc=v=>V(v.dot(R),v.dot(up),v.dot(F));
    /* แรงเอียงจากการเลี้ยวและเบรก */
    if(this.mode===A.mode){ const ac=loc(add(this.vel,A.pv,-1)).multiplyScalar(1/dt).clampLength(0,70), k=damp(9,dt); A.lat=lerp(A.lat,ac.x,k); A.lon=lerp(A.lon,ac.z,k); } A.pv.copy(this.vel); A.mode=this.mode;
    /* จังหวะก้าว: เท้าที่แตะพื้นถอยหลังเท่าความเร็วจริงพอดี จึงไม่ไถล */
    A.run+=(sm(.15,1.3,sv)-A.run)*damp(14,dt); const run=A.run, fast=sm(8,19,sv), str=climb?.23:A.pr>.5?.2:lerp(.17,.45,sm(1,11,sv)), D0=climb?.62:lerp(.62,.36,sm(2,10,sv)), rate=Math.min(sv*D0/(2*str),climb?6:4.4), D=sv>.05?clamp(2*str*rate/sv,.1,D0):D0; const ph0=this.phase; this.phase+=rate*dt;
    if(sv>.05) A.d.lerp(loc(rv).setY(climb?rv.dot(up):0).multiplyScalar(1/sv),damp(18,dt)); const gait=i=>{ const p=(this.phase+i*.5)%1; if(p<D){ const q=p/D, h=sm(.55,1,q); return {z:str*(1-2*q),y:h*.115,on:1,a:h*.7-.22*(1-sm(0,.25,q)),w:q*.5}; } const u=(p-D)/(1-D), c=Math.min(climb?.03:.2,sv*(1-D)/(TAU*Math.max(rate,.01))); return {z:-str*Math.cos(Math.PI*u)-c*Math.sin(TAU*u),y:.115*(1-u)+(climb?.16:lerp(.1,.46,sm(1,12,sv)))*Math.sin(Math.PI*Math.pow(u,.85)),on:0,a:lerp(.7,-.22,sm(.1,.9,u)),w:.5+u*.5}; }; const G2=[gait(0),gait(1)], sw=Math.cos(G2[0].w*TAU);
    A.idle=sv<.3&&!air&&!body&&!this.charging&&this.att<=0&&!cine&&!horse&&A.pr<=0&&this.hp>35?A.idle+dt:0; const rest=sm(.7,1.6,A.idle), t=time, br=Math.sin(t*2.3), sway=Math.sin(t*.8), strk=this.charging?this.charge:0, tuckT=this.roll>.12?1:this.lunge?.45:this.spin>0?.5:0; A.tuck+=(tuckT-A.tuck)*damp(tuckT>A.tuck?24:9,dt);
    let hipY=1,hx=0,hz=0,lean=.05,roll=0,tw=0,hw=0; const feet=[V(-.17,0,.1),V(.18,0,-.12)], pit=[0,0], hands=[V(-.36,.98,.1),V(.36,1,.16)], ax=V(.12,.85,.5), bl=V(0,-.4,1);
    if(climb){ hipY=.88+(G2[0].on?0:.02); lean=.02; const c=[0,1].map(i=>{ const q=G2[i]; return A.d.clone().multiplyScalar(q.z*run).add(V(0,0,-q.y*run*.9)); }); [0,1].forEach(i=>{ feet[i].set(i?.2:-.2,.3,.27).add(c[i]); hands[i].set(i?.3:-.3,1.55,.3).add(c[1-i]); pit[i]=-.5; }); tw=sw*.2*run; hw=-tw*.7; hx=sw*.05*run; ax.set(.05,.95,.22).addScaledVector(V(0,-.1,-1),(G2[0].on?0:.35)*run); bl.set(0,-.2,1); if(run<.3) hz=br*.012; }
    else if(air){ const vy=clamp(this.vel.y/13,-1,1), ri=Math.max(0,vy), fa=Math.max(0,-vy), hs=sm(9,32,flat(this.vel).length()), k=Math.sin(t*9), k2=Math.cos(t*9); hipY=1; lean=.12+.55*hs+.12*ri-.1*fa; tw=k*.08; const mix=(a,b,c)=>a*ri+b*fa+c*(1-ri-fa);
      feet[0].set(-.14,mix(.04,.14,.36)+k*.05,mix(-.3,-.16,-.34)-hs*.2+k2*.05); feet[1].set(.15,mix(.56,.26,.5)-k*.05,mix(.2,.24,.12)-hs*.22-k2*.05); hands[0].set(mix(-.42,-.72,-.6),mix(1.85,1.62,1.45)-hs*.35+k*.07*(fa+.3),mix(.25,-.05,.1)-hs*.35); hands[1].set(mix(.5,.7,.6),mix(1.5,1.6,1.35)-hs*.3-k*.07*(fa+.3),mix(.15,-.1,0)-hs*.35); ax.set(.35,.45,-.75); bl.set(0,1,.3); pit[0]=.7; pit[1]=.35;
      if(rope){ const l=loc(rope); if(this.line.gear){ const b=sm(0,.12,this.line.t); lean=.55*b; hands[0].set(-.42,1.02,.22); hands[1].set(.42,1.02,.22); feet[0].set(-.12,.34+k*.04,-.62); feet[1].set(.12,.24-k*.04,-.44); ax.set(.4,.1,-.9); pit[0]=pit[1]=1; } else { hands[0].copy(V(-.2,1.5,0).addScaledVector(l,.64)); const z=lerp(-.5,.42,sm(-9,11,this.vel.y)); feet[0].set(-.1,.16+Math.abs(z)*.35,z); feet[1].set(.13,.3+Math.abs(z)*.3,z-.16); hands[1].set(.55,1.1,-.2-z*.3); lean=.1-z*.35; } } }
    else { hipY=lerp(1.02+br*.008,1.0-.05*sm(2,8,sv)-.09*fast,run)+run*lerp(.012,-.05,sm(1.5,6,sv))*Math.cos(2*TAU*(this.phase-D/2)); hx=lerp(sway*.035,-.03*Math.cos(TAU*(this.phase-D/2))*(1-fast),run); lean=lerp(.03+br*.012,lerp(.1,.5,fast),run)+clamp(A.lon*.009,-.38,.22)*run; tw=-sw*lerp(.12,.3,sm(1,9,sv))*run+sway*.05*(1-run); hw=sw*.16*run;
      for(const i of [0,1]){ const q=G2[i], c=-Math.cos(q.w*TAU), amp=lerp(.2,.42,sm(1,8,sv))*(1-.7*fast); feet[i].lerp(V((i?.1:-.1)+A.d.x*q.z,q.y,A.d.z*q.z),run); pit[i]=q.a*run; hands[i].x=lerp(hands[i].x,i?.36:-.36,run); hands[i].y=lerp(hands[i].y+br*.012,lerp(1.08+c*.14,1.0+c*.05,fast),run); hands[i].z=lerp(hands[i].z,.1+c*amp-.55*fast,run); }
      if(rest>0){ hands[1].lerp(V(.3,1.2,.27),rest); ax.lerp(V(.12,.5,-.8),rest); bl.lerp(V(.25,1,.3),rest); hands[0].lerp(V(-.34,.96,.05),rest); } ax.lerp(V(.3,lerp(.75,-.05,sm(3,12,sv)),lerp(.5,-1,sm(3,12,sv))),run); bl.lerp(V(.2,-.8,.4),run*sm(3,12,sv));
      if(this.stand){ const h=Math.sin(t*3.2); hipY=1.03+h*.012; lean=-.1; hands[1].set(.3,2.08+h*.05,.12); ax.set(.05,1,.12); bl.set(0,0,1); hands[0].set(-.42,1.1,.02); feet[0].set(-.24,0,.1); feet[1].set(.24,0,-.06); tw=-.12; }
      if(A.land>.03){ const l=A.land; hipY-=.22*l; lean+=.4*l; hands[0].add(V(-.22*l,-.1*l,.15*l)); hands[1].add(V(.22*l,.1*l,-.1*l)); feet[0].x-=.08*l*(1-run); feet[1].x+=.08*l*(1-run); } }
    const swing=this.att>0&&!this.lunge; if(this.att>.9&&A.att<this.att-.05){ A.heavy=A.chg>.3; A.sw=A.heavy?-1:-A.sw; } A.att=this.att; if(this.charging) A.chg=this.charge; else if(this.att<=0&&!this.lunge) A.chg=0;
    if(this.charging){ const j=Math.sin(t*47)*.018*strk, k=.55+.45*sm(0,.5,strk); hands[1].set(.4+j,1.52+j,-.24); hands[0].set(.1,1.35,.02); ax.set(.12,.6,-.8); bl.set(0,.8,.6); tw=.72*k; if(!climb){ hipY-=.15*k; lean+=.1*k; if(!air&&run<.5){ feet[0].set(-.2,0,.3); feet[1].set(.22,0,-.26); hz=-.07*k; hw=.3*k; } } else hands[0].set(-.3,1.6,.3); }
    if(this.lunge){ hands[1].set(.12,1.78,.4); hands[0].set(0,1.6,.4); ax.set(0,.55,.85); bl.set(0,-.85,.55); lean=.35; feet[0].set(-.14,.5,.02); feet[1].set(.14,.36,-.3); }
    if(swing){ const q=1-this.att, s=A.sw, e=sm(.1,.72,q), a=(lerp(-2.0,1.95,e)-.4*Math.sin(Math.PI*clamp(q/.18,0,1)))*s, b=a+s*lerp(-.75,.5,e), y=s<0?lerp(1.72,.92,e):lerp(1.0,1.62,e); hands[1].set(Math.sin(a)*.5,y,.12+Math.cos(a)*.5); hands[0].copy(hands[1]); ax.set(Math.sin(b),(s<0?lerp(.8,-.35,e):lerp(-.1,.5,e)),Math.cos(b)); bl.set(Math.cos(b)*s,s<0?-.5:.3,-Math.sin(b)*s); tw=a*.36; hw=a*.12; lean+=.24*Math.sin(Math.PI*q); if(!climb&&!air&&run<.6){ hipY-=.1*Math.sin(Math.PI*q); hz=.16*e; feet[0].set(-.18,.12*Math.sin(Math.PI*clamp(q*2,0,1)),lerp(.05,.36,sm(0,.4,q))); feet[1].set(.2,0,-.25); pit[1]=.3*e; } }
    if(this.hurtT>0&&!body){ const k=sm(0,.25,this.hurtT); for(const i of [0,1]){ const w=t*15+i*2.6, s=i?1:-1; hands[i].lerp(V(s*.62,1.5+Math.sin(w)*.25,Math.cos(w)*.3),k); if(air) feet[i].lerp(V(s*.24,.35+Math.sin(w+1)*.16,Math.cos(w+1)*.32),k); } lean=lerp(lean,-.3,k); }
    if(A.tuck>.01){ const k=A.tuck, r=this.roll>0||!this.lunge&&this.spin<=0?1:.35; if(!this.lunge){ hipY=lerp(hipY,.62,k*r); lean=lerp(lean,1.15,k*r); for(const i of [0,1]){ const s=i?1:-1; feet[i].lerp(V(s*.12,.4,.36),k*r); if(!swing&&!this.charging) hands[i].lerp(V(s*.24,.72,.5),k*r); } if(!swing) ax.lerp(V(.9,.3,.2),k*r); } }
    roll+=clamp(-A.lat*.011,-.45,.45)*(air?1:horse?.8:run)*(1-A.pr); hx-=roll*.3;
    /* จุดตั้งของตัว ต้องรู้ก่อน เพื่อล็อกเท้ากับพื้นจริง */
    A.hr+=((horse?1:0)-A.hr)*damp(16,dt); const tuckG=this.roll>0||A.tuck>.3, pv=A.pvt+=((A.pr>0&&!air?.3:tuckG&&!air?.68:.98)-A.pvt)*damp(18,dt), k13=damp(14,dt); A.cl+=((climb?1:0)-A.cl)*k13; A.ar+=((air?1:0)-A.ar)*k13; const org=add(add(this.pos,this.up,.34*A.cl),up,-1.0*A.cl).add(A.ro).addScaledVector(up,-1*A.ar).addScaledVector(UP,1*A.ar), M=g.matrix; if(A.hr>.001) org.lerp(add(seat?seat.pos:this.pos,up,-.62),A.hr); M.makeBasis(R,up,F).setPosition(org);
    const X={hipY,hx,hz,lean,roll,tw,hw,feet,hands,ax,bl,pit,G2,run,sv,rest,air,climb,horse,seat,swing,up,R,F,org,loc,t}; this.more(dt,X); ({hipY,hx,hz,lean,roll,tw,hw}=X); const flatK=X.flat;
    /* สปริง: ลำตัว มือ ขวาน ไหลตามท่าเป้าหมาย / เท้าบนพื้นยึดตรงกับพื้น */
    hipY=clamp(S.hipY.to(hipY,20,dt,lerp(.5,.8,flatK)),lerp(.42,.15,flatK),1.12); lean=S.lean.to(lean,13,dt,.6); roll=S.roll.to(roll,10,dt,.65); tw=S.tw.to(tw,swing?45:22,dt,.7); hw=S.hw.to(hw,22,dt,.8); hx=S.hx.to(hx,14,dt,.8); hz=S.hz.to(hz,16,dt,.8); const w=swing?75:X.w||(this.lunge?40:lerp(15,30,sm(4,18,sv)));
    const planted=!air&&A.tuck<.25&&(A.pr<=0||A.pr>=1), hardH=climb&&!swing&&!this.charging&&!X.w||A.pr>=1&&sv>.3&&A.dk<.05&&A.kd<=0;
    /* เท้าที่รับน้ำหนักล็อกกับจุดบนพื้นจริง ผิดที่เกินไปก็ก้าวใหม่ ไม่ลาก */
    const lockOn=planted&&!climb&&!horse&&!cine&&A.pr<=0&&!cut; for(const i of [0,1]){ const q=feet[i], still=run<.5, s=S.feet[i], sf=body?this.surf:null; let L=A.lk[i]; A.stp[i]=Math.max(0,A.stp[i]-dt*5);
      if(!lockOn||(!still&&!G2[i].on)||L&&L.s!==sf||A.stp[i]>0){ A.lk[i]=null; if(A.stp[i]>0&&still) q.y+=.08*Math.sin(Math.PI*A.stp[i]); continue; }
      if(!L){ const p=org.clone().addScaledVector(R,s.x.x).addScaledVector(up,s.x.y).addScaledVector(F,s.x.z); L=A.lk[i]={s:sf,p:sf?sf.local(p):p}; }
      const l=loc(add(sf?sf.world(L.p):L.p,org,-1)), o=A.of[i], y=o.y; o.copy(l).sub(q); o.y=y; const e=Math.hypot(o.x,o.z), lim=still?.5:.2; if(e>lim){ o.x*=lim/e; o.z*=lim/e; const p=org.clone().addScaledVector(R,q.x+o.x).addScaledVector(up,l.y).addScaledVector(F,q.z+o.z); L.p=sf?sf.local(p):p; } if(still&&e>.1&&A.stp[1-i]<=0&&sv<1) A.stp[i]=1; }
    [feet,hands].forEach((set,n)=>set.forEach((q,i)=>{ const s=(n?S.hands:S.feet)[i], o=(n?A.oh:A.of)[i], h=n*2+i, hard=n?hardH||horse&&!i&&A.dk<.05:planted, lk=!n&&A.lk[i]; if(hard){ if((swap||!A.hard[h])&&!lk) o.copy(s.x).sub(q); if(lk){ if(swap||!A.hard[h]) o.y=s.x.y-q.y; o.y*=Math.exp(-17*dt); } else o.multiplyScalar(Math.exp(-(n?14:run>.5?17:horse?14:9)*dt)); const nx=add(q,o); s.v.copy(nx).sub(s.x).multiplyScalar(1/dt).clampLength(0,6); s.x.copy(nx); } else s.to(q,n?w:lerp(lerp(17,30,A.tuck),28,A.pr>0?1:0),dt,n?.6:.75); A.hard[h]=hard; })); A.key=key; S.axe.to(unit(ax),w*.8,dt,.6); S.bl.to(unit(bl),w*.8,dt,.8);
    /* ม้วนตัว: หมุนต่อเนื่อง จบครบรอบเสมอ ไม่ตัดกลางคัน */
    this.spin=Math.max(0,this.spin-dt*2.2); { const v=this.lunge?(this.lunge.t>.05?25:0):this.hurtT>.12&&air?-10:this.roll>0?15.5:this.spin>.35?24*this.spin:0; if(v) A.fa=(A.fa+v*dt)%TAU; else if(A.fa){ const s=Math.sign(A.fa), l=Math.abs(A.fa), left=TAU-l; if(l<.9) A.fa=l<.004?0:A.fa*Math.exp(-11*dt); else { const n=l+Math.max(4,left*9)*dt; A.fa=n>=TAU-.004?0:n*s; } } }
    /* เท้า/มือแนบผิวจริงของยักษ์ที่โค้ง */
    const reach=[S.feet[0].x.clone(),S.feet[1].x.clone(),S.hands[0].x.clone(),S.hands[1].x.clone()]; if(body&&!A.fa) for(let i=0;i<(climb?4:2);i++){ const q=reach[i], c=climb?V(q.x,q.y,.34):V(q.x,0,q.z), d=clamp(nearest(c.applyMatrix4(M)).d,-.3,.3); A.sd[i]+=(d-A.sd[i])*damp(28,dt); if(climb) q.z+=A.sd[i]; else q.y-=A.sd[i]; } else A.sd.fill(0);
    let cap=0; if(!air&&!climb&&!horse&&A.tuck<.25) for(const i of [0,1]) if(G2[i].on||run<.5){ const q=reach[i], dx=q.x-hx-(i?.11:-.11), dz=q.z-hz; cap=Math.min(cap,q.y+.13+Math.sqrt(Math.max(.1,.83-dx*dx-dz*dz))-hipY); } A.cap+=(cap-A.cap)*damp(28,dt); hipY+=A.cap;
    /* วางชิ้นส่วน */
    const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')), H=V(hx,hipY,hz), qH=Q(lean*lerp(.4,1,flatK),hw,roll*.4), tu=V(-Math.sin(roll),Math.cos(lean)*Math.cos(roll),Math.sin(lean)).normalize(), qB=new T.Quaternion().setFromUnitVectors(UP,tu).multiply(new T.Quaternion().setFromAxisAngle(UP,tw)), ch=add(H,tu,.56), seg=(o,a,b)=>{ o.position.copy(a).add(b).multiplyScalar(.5); o.scale.y=a.distanceTo(b)+.05; o.quaternion.setFromUnitVectors(UP,unit(b.clone().sub(a),UP)); };
    m.hips.position.copy(H); m.hips.quaternion.copy(qH); m.torso.position.copy(add(H,tu,.34)); m.torso.quaternion.copy(qB);
    // หัวมองยักษ์เสมอ เท่าที่คอหันไหว
    let ly=0,lp=0; if(G&&!G.dead&&!this.stand&&A.tuck<.3&&this.hurtT<=0&&!X.noLook){ const l=loc(add(this.lunge?this.lunge.w.pos:G.B.head.a,add(this.pos,this.up,1.5),-1)).normalize(), y=Math.atan2(l.x,l.z), k=(1-sm(1.9,2.8,Math.abs(y)))*(1-.45*fast); ly=clamp(y,-1.15,1.15)*k; lp=clamp(Math.asin(clamp(l.y,-1,1)),-.6,.75)*k; } if(rest>0) ly+=Math.sin(t*.55)*.12*rest; if(this.stand) lp=.25; ly+=X.ly; lp+=X.lp; ly=S.ly.to(ly,9,dt,.75); lp=S.lp.to(lp,9,dt,.75);
    const qN=Q(lean*.3-lp+A.tuck*.5,ly,roll*-.3), hd=add(ch,unit(add(tu,UP,(1-A.tuck)*(1-.55*flatK))),.13).add(rot(V(0,.13,0),qN)); m.head.position.copy(hd); m.head.quaternion.copy(qN); A.mouth.copy(hd).add(rot(V(-.02,-.09,.2),qN)); m.hair.position.copy(add(hd,rot(V(0,.12,-.03),qN))); m.hair.quaternion.copy(qN); m.eyes.position.copy(add(hd,rot(V(0,-.01,.14),qN))); m.eyes.quaternion.copy(qN);
    A.th+=((swing||this.lunge||this.charging&&!climb||X.two?1:0)*(horse?0:1)-A.th)*damp(18,dt); const big=1+.14*level+.3*strk+(this.att>0?.25:0); A.big+=(big-A.big)*damp(20,dt); const axd=unit(S.axe.x,UP), pts=[], tip=[]; let grip;
    for(const i of [1,0]){ const s=i?1:-1, sh=add(ch,rot(V(s*.27,-.05,0),qB)), ht=reach[2+i]; if(!i&&A.th>.01) ht.lerp(add(grip,axd,-.18*A.big),A.th); const v=add(ht,sh,-1).normalize(), [e,h]=ik(sh,ht,.33,.33,V(s*.35,-.3-v.z,v.y-.2).lerp(V(s,.3,-.1),flatK)); seg(m.arm[i][0],sh,e); seg(m.arm[i][1],e,h); if(i) grip=h; tip[i]=h;
      const hp=add(H,rot(V(s*.11,-.06,0),qH)), ft=add(reach[i],V(0,.07,0)), l=add(ft,hp,-1).normalize(), [k,a]=ik(hp,ft,.46,.46,V(s*(.12+X.knee),l.z,-l.y+.02).lerp(V(s,.25,.1),flatK)); seg(m.leg[i][0],hp,k); seg(m.leg[i][1],k,a); A.fp[i]+=(pit[i]-A.fp[i])*damp(sv>4?34:18,dt); const qF=Q(A.fp[i],run<.5&&!air&&!climb?s*.25:0,0); m.foot[i].quaternion.copy(qF); m.foot[i].position.copy(a).add(rot(V(0,-.02,.08),qF)); pts.push(e,k,add(a,V(0,.03,0))); }
    { const z=unit(reject(S.bl.x,axd),unit(reject(V(0,.3,1),axd))), x=V().crossVectors(axd,z); this.axe.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axd,z)); this.axe.position.copy(grip); this.axe.scale.setScalar(A.big); }
    /* ขวดยา อยู่ในมือซ้าย ปากขวดหันเข้าหาปาก */
    if(this.flask.visible=A.dk>.04){ const n=unit(add(A.mouth,tip[0],-1),UP).lerp(UP,1-X.sip).normalize(); this.flask.quaternion.setFromUnitVectors(UP,n); this.flask.position.copy(tip[0]).addScaledVector(n,.03); this.flask.scale.setScalar(sm(0,.4,A.dk)); }
    if(A.fa){ const c=Math.cos(A.fa), s=Math.sin(A.fa); M.multiply(new T.Matrix4().makeTranslation(0,pv,0)).multiply(new T.Matrix4().makeRotationX(A.fa)).multiply(new T.Matrix4().makeTranslation(0,-pv,0)); let lo=1e9; if(air){ pts.push(H,ch,hd,m.hair.position); pts.forEach((p,i)=>{ lo=Math.min(lo,p.clone().applyMatrix4(M).y-(i<6?.1:.2)); }); lo=Math.min(0,lo); } else { const f2=A.fa+Math.sign(A.fa)*Math.min(.22,Math.abs(A.fa)*.8,(TAU-Math.abs(A.fa))*.8), c2=Math.cos(f2); lo=Math.min(this.low(V(0,c,-s))+pv*(1-c),this.low(V(0,c2,-Math.sin(f2)))+pv*(1-c2)); if(lo>0) lo*=Math.min(1,Math.min(Math.abs(A.fa),TAU-Math.abs(A.fa))*2.5); } A.lo+=(lo-A.lo)*damp(air?45:lo<A.lo?85:60,dt); M.setPosition(add(V().setFromMatrixPosition(M),air?UP:up,-A.lo)); }
    else if(!air&&!climb&&!horse&&(flatK>0||A.tuck>.05||A.lo<-.002)){ const lo=Math.min(0,this.low(UP)); A.lo=lo<A.lo?lo:A.lo+(lo-A.lo)*damp(30,dt); M.setPosition(add(org,up,-A.lo)); } else A.lo=0;
    g.matrixWorldNeedsUpdate=true; const gl=Math.max(st/5*.45,strk*(strk>=.98?.8+.2*Math.sin(t*40):.7)); this.blade.material.emissive.setRGB(gl*.1,gl*.9,gl*.8); g.updateMatrixWorld(true);
    // รอยฟัน: เก็บตามเวลาในเกม สโลว์แล้วไม่หด และจางเองที่หาง
    const tr=this.trail, now=[this.axe.localToWorld(V(0,1.0,.28)),this.axe.localToWorld(V(0,.35,.05)),this.lunge||this.spin>.3||swing&&this.att<.9&&this.att>.25?1:0]; if(cut) tr.forEach(q=>{ q[0].copy(now[0]); q[1].copy(now[1]); q[2]=0; }); A.heat+=(now[2]-A.heat)*(now[2]>A.heat?1:damp(11,dt)); A.tt+=dt; if(A.tt>=.0105){ A.tt=0; tr.pop(); tr.unshift(now); } else tr[0]=now; let hot=0; tr.forEach((q,i)=>{ hot+=q[2]; const k=(1-i/(tr.length-1))*q[2]*A.heat; q[3]=q[0].clone().lerp(q[1],k); }); const mid=(n,i)=>{ const p=j=>tr[clamp(j,0,tr.length-1)][n]; return p(i).clone().add(p(i+1)).multiplyScalar(.5625).addScaledVector(p(i-1),-.0625).addScaledVector(p(i+2),-.0625); }; tr.forEach((q,i)=>{ this.trailR.set(i*2,q[0],q[3]); if(i<tr.length-1) this.trailR.set(i*2+1,mid(0,i),mid(3,i)); }); this.trailR.done(); this.trailR.m.visible=hot>0&&A.heat>.06; this.trailR.m.material.color.set(st>2?0x7ffff0:0xffffff);
    // ผ้าพันคอ: ลมปะทะจากความเร็วจริง ไม่ขึ้นกับขนาดเฟรม และไม่ทะลุหลัง
    const root=g.localToWorld(add(ch,rot(V(0,.1,-.15),qB))), back=rot(V(0,0,-1),qB).transformDirection(M), sl=.15+.016*st, sc=this.scarf; if(cut||sc[0].p.distanceTo(root)>4) sc.forEach((s,i)=>{ s.p.copy(root).addScaledVector(UP,-i*sl*.9).addScaledVector(back,i*.03); s.o.set(0,0,0); }); sc[0].p.copy(root);
    { const vl=this.vel.length(), fl=Math.min(3.2,vl*.15), fix=[]; for(let i=1;i<9;i++){ const s=sc[i], o=s.p.clone(), gust=V(Math.sin(t*1.7+i*.5)*.7,Math.sin(t*5+i*.9)*.5,Math.cos(t*1.3+i*.4)*.6).addScaledVector(back,1.1).addScaledVector(R,Math.sin(t*9-i*.8)*fl).addScaledVector(up,Math.sin(t*12-i*.9)*fl); s.o.lerp(gust,damp(6,dt)); s.o.y-=13*dt; s.p.addScaledVector(s.o,dt);
      const a=sc[i-1].p, d=add(s.p,a,-1), l=d.length()||.001, c0=s.p.clone(); s.p.copy(a).addScaledVector(d,sl/l); const rel=add(s.p,root,-1), b=rel.dot(back), c=.02+.012*i; if(b<c&&rel.lengthSq()<1.2) s.p.addScaledVector(back,(c-b)*damp(30,dt)); if(s.p.y<.04) s.p.y=.04; fix[i]=add(s.p,c0,-1); s.o.copy(s.p).sub(o).multiplyScalar(1/dt); } for(let i=1;i<9;i++){ if(i<8) sc[i].o.addScaledVector(fix[i+1],-.85/dt); sc[i].o.clampLength(0,85); } }
    sc.forEach((s,i)=>{ const d=unit(add(sc[Math.min(8,i+1)].p,sc[Math.max(0,i-1)].p,-1),UP), a=unit(reject(R,d),up), n=V().crossVectors(d,a), h=i?.35*Math.sin(t*4-i*.4)+.5*sm(0,4,i):0, wd=.085+.006*i, x=a.multiplyScalar(Math.cos(h)*wd).addScaledVector(n,Math.sin(h)*wd); this.scarfR.set(i,add(s.p,x),add(s.p,x,-1)); }); this.scarfR.done();
    // เส้นใย/สลิง ออกจากมือจริง
    const show=this.line?(this.line.gear?2:1):0; this.rope.forEach((o,i)=>{ o.visible=i<show; if(!o.visible) return; const a=g.localToWorld(tip[i].clone()), e=this.line.s.world(this.line.l).addScaledVector(R,this.line.gear?(i?1:-1)*.5:0), k=Math.min(1,this.line.t*9+.1), d=e.sub(a).multiplyScalar(k); o.position.copy(a).addScaledVector(d,.5); const th=this.line.gear?.03:.04; o.scale.set(th,Math.max(.01,d.length()),th); o.quaternion.setFromUnitVectors(UP,unit(d,UP)); });
    // ฝุ่นตามก้าวที่แตะจริง
    if(!air&&!climb&&A.pr<=0&&sv>6&&Math.floor(ph0*2)!==Math.floor(this.phase*2)) FX.burst(this.pos,2,body?0xffffff:L_().ground,1.6,.14,.3,.5); if(st>=5&&Math.random()<dt*26) FX.burst(add(this.pos,up,1),1,0x25e6cf,2,.09,-.3,.5); }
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
  follow(dt){ this.hold-=dt; const v=P.vel, sp=P.speed, toG=add(G.pos,UP,G.dead?1:G.B.torso.b.y*.8).sub(P.pos), on=P.mode==='body', air=P.mode==='air', hr=P.mode==='horse', gh=flat(toG).length(), s=G.s; let want; this.n.lerp(P.up,damp(4,dt));
    if(on){ want=this.n.clone().multiplyScalar(-.85).addScaledVector(unit(P.tv,V()).multiplyScalar(sm(1,9,sp)),.75); if(this.n.y>.5) want.addScaledVector(flat(this.dir()).normalize(),.9*sm(.5,.8,this.n.y)).addScaledVector(UP,.1); }
    else { want=unit(flat(toG)).addScaledVector(flat(v),air?1/22:hr?1/26:1/40); want.y=clamp(toG.y/Math.max(8,gh),-.9,.85)*.55+(air?clamp(v.y/60,-.35,.25):0)-.06; if(flat(want).length()<.25) want=this.dir(); }
    if(P.lunge) want=unit(P.lunge.w.pos.clone().sub(P.pos)); want=unit(want,this.dir()); const hz=Math.hypot(want.x,want.z);
    const q=sm(4,46,sp)*(hr?.35:1), far=sm(1,11,sp), tall=on||G.dead?0:sm(.45,1.1,(G.B.head.b.y-1)/Math.max(4,gh)); let dist=lerp(lerp(TUNE.camIdle,TUNE.camRun,far),TUNE.camMax,q)+s*.35+(hr?1:0), fov=lerp(lerp(TUNE.fovIdle+8*tall,TUNE.fovRun,far),TUNE.fovMax,q); if(P.charging){ fov-=7*P.charge; dist-=.9*P.charge; } this.fov=lerp(this.fov,fov,damp(fov>this.fov?5:2.6,dt));
    const c=add(add(P.pos,P.up,1.25),v,.035*sm(2,9,this.dist)); this.look.lerp(c,damp(13,dt)); const slack=clamp(this.dist*.26,.35,3); if(this.look.distanceTo(c)>slack) this.look.sub(c).setLength(slack).add(c);
    // เลือกมุมที่เห็นตัวเอง ถ้ามีแขนขามาบัง ให้อ้อมไปด้านที่โล่งกว่า
    let ty=hz>.12?Math.atan2(want.x,want.z):this.yaw, tp=clamp(Math.asin(clamp(want.y,-1,1)),on?-1.05:-.8,.75); if(P.mode==='ground'||hr) tp=Math.min(tp,Math.asin(clamp((this.look.y-.55)/dist,-1,1)));
    let bs=-9,bo=0; this.ways.forEach(([y,x],i)=>{ const sc=this.clear(this.look,this.at(ty+y,clamp(tp+x,-1.25,1.1)).negate(),dist,.7)/dist-Math.hypot(y,x)*.28+(i===this.dodge?.15:0); if(sc>bs){ bs=sc; bo=i; } }); this.dodge=bo; ty+=this.ways[bo][0]; tp=clamp(tp+this.ways[bo][1],-1.25,1.1);
    // สปริงหมุนกล้อง: เร่งและเบรกนุ่ม มีเพดานความเร็ว ไม่สะบัด
    let e=wrap(ty-this.yaw); if(Math.abs(e)>2.6&&Math.abs(this.yv)>.3) e=Math.abs(e)*Math.sign(this.yv); const w=3.4*(P.charging?.45:1)*(P.lunge?1.6:1)*(on||air?1:Math.max(.25,sm(.4,2.2,gh/s))), cap=P.lunge?4:2.7;
    if(this.hold>0){ this.yv=this.pv=0; } else { const wy=w*Math.sqrt(sm(.12,.5,hz)); this.yv=clamp((this.yv+e*wy*wy*dt)/(1+2*w*dt),-cap,cap); this.pv=clamp((this.pv+(tp-this.pitch)*w*w*dt)/(1+2*w*dt),-cap*.7,cap*.7); this.yaw+=this.yv*dt; this.pitch+=this.pv*dt; }
    // ถอยกล้องออก: ชนแล้วขยับเข้าทันที โล่งแล้วค่อยถอยกลับ
    const back=V(), place=l=>{ back.copy(this.look).addScaledVector(this.dir(),-l); back.y=Math.max(.5,back.y); return back; }; place(dist).sub(this.look); const full=back.length(), bd=back.clone().multiplyScalar(1/full), keep=Math.min(full,P.mode==='ground'||hr?2.6:4.4+s*.16), soft=Math.max(keep,this.clear(this.look,bd,full,.7)), hard=Math.max(keep,this.clear(this.look,bd,full,.4)-.05); this.dist=Math.min(hard,lerp(this.dist,soft,damp(soft<this.dist?9:2.6,dt)));
    const pos=add(this.look,bd,this.dist), nn=V(); for(let k=0;k<3;k++){ let m=.32,b=null; for(const f of pillars){ const x=f.dist(pos); if(x<m){ m=x; b=f; } } if(!b) break; b.dist(pos,nn); pos.addScaledVector(nn,.34-m); } pos.y=Math.max(.45,pos.y); cam.position.copy(pos); G.seeThrough(this.look,pos,dt);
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
function resize(){ const W=Math.max(1,innerWidth),H=Math.max(1,innerHeight), was=view.rot; view.rot=H>W; if(was!==view.rot&&P) input.clear(); stage.classList.toggle('rot',view.rot); view.w=view.rot?H:W; view.h=view.rot?W:H; stage.style.width=view.w+'px'; stage.style.height=view.h+'px'; stage.style.transform=view.rot?`translateX(${W}px) rotate(90deg)`:''; ren.setPixelRatio(Math.min(devicePixelRatio||1,cap)); ren.setSize(view.w,view.h,false); cam.aspect=view.w/view.h; cam.updateProjectionMatrix(); }
addEventListener('resize',resize); addEventListener('orientationchange',()=>setTimeout(resize,300));
const input={ stick:{x:0,y:0}, L:null, R:null, ids:new Map(), keys:{},
  // จับท่านิ้วด้วยเวลาที่นิ้วแตะจริง ไม่ใช่เวลาของเฟรม เครื่องช้าก็ยังแยก แตะ/ปัด/ค้าง ถูก
  now(e){ const n=performance.now(), t=e?e.timeStamp:n; return (t>0&&Math.abs(n-t)<5000?t:n)/1000; },
  flickD(){ return Math.min(view.h*.075,42); },
  pt(e){ return view.rot?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}; },
  down(e){ SND.on(); goFull(); if(e.live){ for(const k of this.ids.keys()) if(!e.live.has(k)) this.ids.delete(k); if(this.L&&!e.live.has(this.L.id)||this.R&&!e.live.has(this.R.id)) this.clear(); } // ล้างนิ้วค้างที่ระบบไม่เคยบอกว่ายกแล้ว
    const t=this.now(e); this.ids.set(e.pointerId,t); if(state!=='title'&&[...this.ids.values()].filter(q=>t-q<.5).length>=3){ toTitle(); return; }
    const p=this.pt(e), o={id:e.pointerId,x:p.x,y:p.y,sx:p.x,sy:p.y,t,k:'wait'}; if(state!=='play'){ this.R=this.R||o; return; } if(p.x<view.w*.45){ if(!this.L) this.L=o; } else if(!this.R) this.R=o; },
  hold(o){ o.k='charge'; P.charging=true; P.charge=0; },
  flick(o,dx,dy,l){ if(o.k==='charge'){ P.charging=false; P.charge=0; } o.k='swipe'; P.swipe(dx/l,-dy/l); },
  move(e){ const p=this.pt(e); if(state==='play'&&!this.L&&this.ids.has(e.pointerId)&&this.R?.id!==e.pointerId&&p.x<view.w*.45) this.L={id:e.pointerId,sx:p.x,sy:p.y}; // นิ้วที่วางรอไว้ก่อนเริ่มด่าน ใช้วิ่งต่อได้เลย
    if(this.L&&this.L.id===e.pointerId){ const o=this.L, R=Math.min(view.h*.15,80); let dx=p.x-o.sx, dy=p.y-o.sy, l=Math.hypot(dx,dy); if(l>R){ o.sx+=dx*(1-R/l); o.sy+=dy*(1-R/l); dx*=R/l; dy*=R/l; } const q=l<6?0:1; this.stick.x=dx/R*q; this.stick.y=-dy/R*q; }
    else if(this.R&&this.R.id===e.pointerId){ const o=this.R, dx=p.x-o.sx, dy=p.y-o.sy, l=Math.hypot(dx,dy), age=this.now(e)-o.t; if(state==='play'){ if(o.k!=='swipe'&&l>this.flickD()&&age<.3) this.flick(o,dx,dy,l); else if(o.k==='wait'&&age>=.3) this.hold(o); else if(o.k==='charge') cam3.drag((p.x-o.x)*400/view.h,(p.y-o.y)*400/view.h); } o.x=p.x; o.y=p.y; } },
  up(e){ const off=/cancel/.test(e.type); SND.on(); if(!off) this.move(e); this.ids.delete(e.pointerId); if(this.L&&this.L.id===e.pointerId){ this.L=null; this.stick.x=this.stick.y=0; }
    else if(this.R&&this.R.id===e.pointerId){ const o=this.R; this.R=null; if(off){ P.charging=false; P.release(); return; } const dx=o.x-o.sx, dy=o.y-o.sy, l=Math.hypot(dx,dy), age=this.now(e)-o.t; if(state!=='play'){ menuTouch(dx,dy); return; }
      if(o.k!=='swipe'&&l>this.flickD()*.55&&l/Math.max(age,.02)>view.h&&age<.3) this.flick(o,dx,dy,l); // ปัดสั้นแต่ไว ก็นับเป็นปัด
      if(o.k==='swipe') P.release(); else P.strike(o.k==='charge'&&age>.2?P.charge:0); } },
  tick(){ const o=this.R; if(state==='play'){ if(o&&o.k==='wait'&&this.now()-o.t>.17&&Math.hypot(o.x-o.sx,o.y-o.sy)<this.flickD()) this.hold(o); else if((o&&o.k==='charge'||this.keys.j)&&!P.charging&&P.hurtT<=0&&!P.lunge) P.charging=true; // โดนตีแล้วนิ้วยังกดอยู่ ชาร์จต่อเอง
      if(level===4&&P.charging&&P.mode!=='ground'&&P.charge>.3) done('god'); }
    const k=this.keys; if(!this.L&&(this.kb||k.w||k.a||k.s||k.d)){ const x=(k.d?1:0)-(k.a?1:0), y=(k.w?1:0)-(k.s?1:0), l=Math.hypot(x,y)||1; this.stick.x=x/l; this.stick.y=y/l; this.kb=!!(x||y); } },
  clear(){ this.L=this.R=null; this.stick.x=this.stick.y=0; if(P){ P.charging=false; P.release(); } },
  drop(){ this.ids.clear(); this.keys={}; this.clear(); } };
// นิ้วใช้ touch event ตรงๆ เพราะตอนเครื่องหน่วง เบราว์เซอร์ชอบยิง pointercancel กลางท่าปัดทิ้ง เมาส์ใช้ pointer event
const HAS_TOUCH='ontouchstart' in window, stop=e=>{ if(e.cancelable) e.preventDefault(); };
for(const [n,f] of [['touchstart','down'],['touchmove','move'],['touchend','up'],['touchcancel','up']]) stage.addEventListener(n,e=>{ stop(e); const live=new Set([...e.touches].map(t=>t.identifier)); for(const t of e.changedTouches) input[f]({type:n,timeStamp:e.timeStamp,pointerId:t.identifier,clientX:t.clientX,clientY:t.clientY,live}); },{passive:false});
for(const [n,f] of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['pointercancel','up']]) stage.addEventListener(n,e=>{ if(HAS_TOUCH&&e.pointerType!=='mouse') return; if(f==='down'){ stop(e); try{ stage.setPointerCapture(e.pointerId); }catch{} } input[f](e); });
for(const n of ['contextmenu','touchstart','touchmove','gesturestart','selectstart']) document.addEventListener(n,stop,{passive:false});
// คีย์บอร์ดไว้ลองบนคอม: WASD, Space=ปัดขึ้น, E=ปัดลง, Q/Shift=กลิ้ง, J=ฟัน (กดค้างได้)
const KEY={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'};
addEventListener('keydown',e=>{ if(KEY[e.code]||e.code==='Space') e.preventDefault(); if(e.repeat) return; if(e.code==='Escape'){ if(state!=='title') toTitle(); return; } if(KEY[e.code]) input.keys[KEY[e.code]]=1; if(state!=='play'){ if(e.code==='Space'||e.code==='Enter') menuTouch(0); else if(e.code==='ArrowRight') menuTouch(-99); else if(e.code==='ArrowLeft') menuTouch(99); return; } if(e.code==='Space') P.swipe(0,1); if(e.code==='KeyE') P.swipe(0,-1); if(e.code==='KeyQ') P.swipe(-1,0); if(e.code==='ShiftLeft') P.swipe(1,0); if(e.code==='KeyJ'){ input.keys.j=1; P.charging=true; P.charge=0; } });
addEventListener('keyup',e=>{ if(KEY[e.code]) input.keys[KEY[e.code]]=0; if(e.code==='KeyJ') input.keys.j=0; if(state==='play'){ if(e.code==='Space') P.release(); if(e.code==='KeyJ'&&P.charging) P.strike(P.charge<.2?0:P.charge); } });
let triedFull=false; function goFull(){ if(triedFull||!matchMedia('(pointer: coarse)').matches) return; triedFull=true; addEventListener(HAS_TOUCH?'touchend':'pointerup',()=>{ try{ const r=document.documentElement.requestFullscreen?.(); r?.then(()=>screen.orientation?.lock?.('landscape')?.catch(()=>{})).catch(()=>{}); }catch{} },{once:true}); }

/* ───────── 10 ด่าน คัตซีน คำใบ้ ───────── */
let state='title', level=0, time=0, rt=0, ct=0, P=null, slowT=0, slowV=1, cutN=null;
const slow=(v,t)=>{ slowV=v; slowT=t; };
const timeScaleNow=()=>{ if(state==='cut') return cutScale; if(slowT>0) return slowV; if(state==='play'&&level===4&&P.charging&&P.mode!=='ground'&&P.flow>1) return .32; return 1; };
let cutScale=1, tellT=0; function tell(t,d=2){ $('hint').textContent=t; $('hint').style.opacity=1; tellT=d; }
const HELP={ run:['ลากนิ้วฝั่งซ้ายเพื่อวิ่ง','L','up'], hit:['กดค้างฝั่งขวาให้ขวานเรืองแสง เข้าใกล้ข้อเท้าแล้วปล่อย','R','hold'], trap:['ปัดลงฝั่งขวาเพื่อวางกับดัก','R','down'], roll:['ปัดไปข้างๆ ฝั่งขวาเพื่อกลิ้งหลบ','R','side'], climb:['วิ่งชนขายักษ์เพื่อปีนขึ้นไป','L','up'], jump:['ปัดขึ้นฝั่งขวาเพื่อกระโดด','R','up'], sling:['ปัดขึ้นฝั่งขวาแล้วค้างไว้ ปล่อยนิ้วเพื่อพุ่งต่อ','R','upHold'], god:['ลอยอยู่ กดค้างฝั่งขวา เวลาจะช้าลง','R','hold'] };
const PLAN=[['run','hit','trap','roll','climb','jump'],['climb','trap'],['sling','climb'],['sling'],['sling','god']]; let todo=[], helpT=0;
function done(k){ if(state!=='play') return; const i=todo.indexOf(k); if(i<0) return; todo.splice(i,1); if(tellT<=0||k===helpNow){ tellT=0; helpNow=null; helpWait=.7; helpT=0; } } let helpNow=null, helpWait=1;
function updHelp(dt){ const gh=$('ghost'); if(tellT>0){ tellT-=dt; gh.style.opacity=0; if(tellT<=0){ $('hint').style.opacity=0; helpWait=.4; } return; } if(state!=='play'||!todo.length){ gh.style.opacity=0; if(state!=='play'||!todo.length) $('hint').style.opacity=0; return; } helpWait-=dt; if(helpWait>0){ gh.style.opacity=0; $('hint').style.opacity=0; return; }
  helpT+=dt; if(helpT>8&&todo.length){ helpT=0; helpWait=todo.length>1?1.5:12; todo.push(todo.shift()); helpNow=null; return; } // ยังไม่ทำก็ไม่ค้างบังจอ สลับไปข้ออื่นก่อน
  helpNow=todo[0]; const [t,side,k]=HELP[helpNow], q=rt%1.5/1.5, m=sm(.1,.6,q), D=view.h*.24; if($('hint').textContent!==t) $('hint').textContent=t; $('hint').style.opacity=1; let x=view.w*(side==='L'?.2:.8), y=view.h*.62, s=1, o=1-sm(.75,1,q); if(k==='up') y-=D*m; if(k==='down') y+=D*m; if(k==='side') x+=D*(m-.5)*(Math.floor(rt/1.5)%2?1:-1); if(k==='upHold'){ y-=D*sm(.05,.3,q); s=1-sm(.3,.45,q)*.18; } if(k==='hold'){ y+=(1-sm(0,.15,q))*-14; s=1-sm(.08,.2,q)*.18; } gh.style.opacity=o*.75; gh.style.transform=`translate(${x}px,${y}px) rotate(${side==='L'?18:-18}deg) scale(${s})`; }
function setup(n){ level=n; const L=L_(); if(G) G.dispose(); traps.forEach(t=>scene.remove(t.o)); traps=[]; paintSky(L.sky); ground.material.color.set(L.ground); P=P||new Player(); P.stand=false; G=new Giant(L); surfs=[...G.list,...pillars]; P.reset(V(0,0,-Math.max(17,L.H*.95))); World.setup(L); Tools.setup(); Horse.setup(); G.yaw=Math.PI; cam3.snap(); todo=[...PLAN[n]]; helpWait=.8; helpT=0; tellT=0; slowT=0; $('gname').textContent=L.name; $('flow').innerHTML='<b><i></i></b>'.repeat(TUNE.stacks); $('traps').innerHTML='<i></i>'.repeat(L.traps); save(); }
function show(id,v){ $(id).style.opacity=v?1:0; $(id).style.visibility=v?'visible':'hidden'; } function card(h,...p){ if(h){ $('card').children[0].textContent=h; $('card').children[1].replaceChildren(...p.map(t=>Object.assign(document.createElement('span'),{textContent:t}))); } show('card',!!h); }
function titleText(){ const L=L_(); document.querySelector('#title .lv').textContent=`ด่าน ${level+1} จาก ${LEVELS.length}: ${L.name} สูง ${L.H} เมตร`; }
function toTitle(){ state='title'; stage.classList.remove('cine'); card(''); show('hud',0); setup(level); titleText(); show('title',1); show('black',0); input.clear(); }
function blink(fn){ show('black',1); setTimeout(()=>{ fn(); show('black',0); },320); }
function intro(){ state='intro'; ct=0; show('title',0); show('hud',0); stage.classList.add('cine'); const L=L_(); card(L.name,`พลังของเธอ: ${L.power}`,L.how); SND.roar(.9); }
function menuTouch(dx,dy=0){ if(state==='title'){ if(Math.abs(dy)>40&&Math.abs(dy)>Math.abs(dx)) return; if(Math.abs(dx)>40){ setup((level+(dx<0?1:LEVELS.length-1))%LEVELS.length); titleText(); } else intro(); } else if(state==='intro'&&ct>.6) play(); else if(state==='cut'&&cutN==='end'&&ct>1){ const last=level===LEVELS.length-1; state='wait'; blink(()=>{ if(state!=='wait') return; if(last){ level=0; toTitle(); } else { setup(level+1); intro(); } }); } }
function play(){ state='play'; show('title',0); show('black',0); stage.classList.remove('cine'); card(''); show('hud',1); input.clear(); cam3.snap(); }
function lose(why){ state='lost'; ct=0; slow(.25,1); input.clear(); card(why||'โดนจัดหนัก','ลุกใหม่ ลองอีกที'); setTimeout(()=>{ if(state!=='lost') return; blink(()=>{ if(state!=='lost') return; setup(level); play(); }); },1500); }
/* คัตซีนจบด่าน 3 ช็อต: ฟันช้า → ยักษ์ล้มมุมกว้าง → ยืนบนซาก */
let shotV=null;
function win(){ for(const k in G.meshes) G.setFade(G.meshes[k],false); state='cut'; ct=0; cutN='slash'; cutScale=.06; $('white').style.opacity=.9; stage.classList.add('cine'); show('hud',0); $('hint').style.opacity=0; $('ghost').style.opacity=0; tellT=0; input.clear(); const w=G.weak[4]; G.dead=true; G.dt=0; G.stag=0; G.knee=G.fell=false; G.act={k:'dead',t:0}; if(G.boulder){ scene.remove(G.boulder.o); G.boulder=null; } P.mode='cine'; P.lunge=null; P.line=null; P.charging=false; P.stand=false; P.hurtT=0; P.spin=1; P.att=.75; const out=unit(w.pos.clone().sub(w.b.a.clone().lerp(w.b.b,.3))), sd=G.side, free=k=>cam3.clear(w.pos.clone().addScaledVector(out,1.2),unit(add(out,sd,k)),9,.5), k=free(.5)>=free(-.5)?1:-1; sd.multiplyScalar(k); const o=w.pos.clone().addScaledVector(out,1.2), see=u=>[.4,.1].reduce((n,q)=>n+cam3.clear(o,unit(add(add(out,sd,q),UP,u)),7,.35),0); shotV={out,sd,up:see(.22)>=see(.8)-1.5?.22:.8};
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
  if(!shotV.told&&ct>.9){ shotV.told=true; const L=L_(), nx=LEVELS[level+1], sp=`เร็วสุด ${Math.round(P.stats.top*3.6)} กม./ชม.`; card(`ล้ม${L.name}แล้ว`,`เวลา ${Math.round(P.stats.t)} วินาที ${sp}`,nx?`ได้พลังใหม่: ${nx.power}`:'ล้มครบทุกตัวแล้ว',nx?'แตะเพื่อไปต่อ':'แตะเพื่อกลับหน้าแรก'); SND.ding(); } }
const save=()=>{ try{ localStorage.setItem('giant-level',level); }catch{} };

