/* ล้มยักษ์ : ดราฟแรก (blockout)
   สารบัญ: 1 ค่าปรับสมดุล · 2 ตัวช่วย · 3 ฉาก · 4 เอฟเฟกต์ · 5 พื้นผิวที่วิ่งไต่ได้ · 6 ยักษ์
           7 ผู้เล่น · 8 กล้อง · 9 นิ้วลาก · 10 คัตซีน/ด่าน · 11 ลูปหลัก */
const $ = id => document.getElementById(id);
if (!window.THREE) { $('load').textContent = 'โหลดตัววาดภาพ 3 มิติไม่ได้ ลองเช็กเน็ตแล้วเปิดใหม่'; throw new Error('three missing'); }
const T = THREE;

/* ───────── 1 ค่าปรับสมดุล (แก้ตรงนี้ที่เดียว) ───────── */
/* หนึ่งแถว = หนึ่งศึก  beast=สัตว์ el=ธาตุ pack=มากันแบบไหน (pack.js) forbid=จุดม่วงห้ามตี (ชื่อจุดอยู่ใน Beasts.spots) ray=ยิงแสงตาได้กี่รอบ
   power/how = ข้อความเปิดศึก  drop=ของที่ได้เมื่อชนะ (อาวุธ web|axe|blades|wings หรือของ flask|stake|trap) ข้อความ power ของแถวถัดไปต้องตรงกัน
   run/body/dmg/traps = ค่ากลางของผู้เล่น อาวุธไปคูณต่อเอง */
const LEVELS = [
  { name:'หมูป่าเขี้ยวตอ', beast:'boar', H:14, hp:2700, skin:0x8a3a2c, plate:0x3a2420, sky:[0xf6b48a,0xd98a6a], ground:0xc49a6c, tempo:.9, forbid:['belly'], drop:'web',
    story:'มันขวิดหมู่บ้านทุกคืน', power:'พลังดิบ', how:'ล่อให้พุ่งชนเสา เขี้ยวจะติด แล้วรีบฟัน', run:11, body:8, dmg:1.3, traps:4 },
  { name:'ลิงขโมยฟ้า', beast:'monkey', H:17, hp:3200, skin:0xb04a18, plate:0x4a2418, sky:[0xf3cf8e,0x9a6a8a], ground:0xa89a68, tempo:1, forbid:['tail'], drop:'axe',
    story:'ของในบ้านหายหมด มันเก็บไว้บนเสา', power:'ใยโหน', how:'มันชอบทำตามเรา กลิ้งล่อสามที มันจะเวียนหัว', run:11.5, body:9, dmg:1.4, traps:4 },
  { name:'โคถอนเสา', beast:'ox', H:20, hp:3700, skin:0xe2cfa6, plate:0x6a4630, sky:[0xf0a070,0xa84a48], ground:0x8a5240, tempo:.95, forbid:['back'], drop:'blades',
    story:'เสาหินหายไปทีละต้น', power:'ขวาน', how:'มันถือเสาอยู่ ให้เข้าไปชิดตัว ฟันศอกให้มันทำหล่น', run:12, body:10, dmg:1.5, traps:5 },
  { name:'ช้างกลืนลม', beast:'elephant', H:25, hp:4200, skin:0x64505e, plate:0xc79a3a, sky:[0xe8d2b0,0xb08a80], ground:0xbfa078, tempo:.9, forbid:['belly','brow'], drop:'wings',
    story:'ลมหายใจมันดูดหลังคาไปทั้งแถบ', power:'ดาบคู่', how:'มันดูด ให้หมอบ คลื่นพื้นมา ให้กระโดด', run:12, body:11, dmg:1.6, traps:5 },
  { name:'ควายไฟขี้โมโห', beast:'buffalo', el:'fire', H:23, hp:4600, skin:0x36242e, plate:0x9a8a74, sky:[0xffa060,0x8a2c30], ground:0x9a5a44, tempo:1.05, forbid:['brow','back'], drop:'flask',
    story:'ใครมองหน้ามัน บ้านคนนั้นไหม้', power:'ปีก', how:'อย่าตีรัว มันโกรธง่าย รอให้มันหอบแล้วค่อยรุม', run:12.5, body:12, dmg:1.7, traps:5 },
  { name:'สองพี่น้องหมูโค', beast:'boar', beast2:'ox', pack:'brothers', H:20, hp:3100, skin:0x742636, plate:0x2e2a34, sky:[0xf2a89a,0xa8587a], ground:0xb88478, tempo:1, forbid:['belly'], drop:'stake',
    story:'พี่พุ่ง น้องทุบ มาด้วยกันเสมอ', power:'ยาเพิ่ม', how:'ล่อพี่ให้พุ่งชนน้อง', run:12.5, body:12, dmg:1.8, traps:6 },
  { name:'แรดเกราะลาวา', beast:'rhino', el:'lava', H:29, hp:4900, skin:0x94867a, plate:0xc8b49a, sky:[0xff8f5b,0x4a1a2a], ground:0x4e3638, tempo:1, forbid:['shoulder'], drop:'web',
    story:'มันเดินผ่านที่ไหน พื้นแตกเป็นไฟ', power:'หมุดเพิ่ม', how:'เกราะฟันไม่เข้า ล่อให้ชนเสาจนเกราะแตก', run:13, body:14, dmg:1.9, traps:6 },
  { name:'ลิงร้อยเงา', beast:'monkey', pack:'mirage', ray:1, H:24, hp:5200, skin:0x6a2462, plate:0xd8c890, sky:[0xc4aadc,0x5a4a86], ground:0x94849c, tempo:1.1, forbid:['tail','belly'], drop:'stake',
    story:'เห็นห้าตัว จริงตัวเดียว', power:'ใยเพิ่ม', how:'ตัวจริงมีเงาและเท้าทำฝุ่นฟุ้ง', run:13, body:14, dmg:2, traps:6 },
  { name:'โคหมอกขาว', beast:'ox', pack:'fog', ray:2, H:32, hp:6100, skin:0xece2cc, plate:0x5a5048, sky:[0xb4b8bc,0x7a828c], ground:0x6c6662, tempo:1, forbid:['back','knee'], drop:'flask',
    story:'ได้ยินเสียงฝีเท้า แต่มองไม่เห็น', power:'หมุดเพิ่ม', how:'มองหาตาแดงในหมอก แล้วฟังเสียงเท้า', run:13.5, body:16, dmg:2.1, traps:7 },
  { name:'แรดฝาแฝด', beast:'rhino', pack:'twins', H:27, hp:4000, skin:0x5c3626, plate:0xc8b08a, sky:[0xf0c890,0xb8785a], ground:0xb8905e, tempo:1.1, forbid:['shoulder','brow'], drop:'trap',
    story:'ตัวหนึ่งเจ็บ อีกตัวโกรธแทน', power:'ยาเพิ่ม', how:'ล้มให้ใกล้กัน ไม่งั้นอีกตัวจะปลุก', run:13.5, body:16, dmg:2.2, traps:7 },
  { name:'หมูระเบิดแยกร่าง', beast:'boar', el:'bomb', pack:'split', H:34, hp:6200, skin:0x44461a, plate:0x2c341c, sky:[0xd8d070,0x9a8a4a], ground:0xaa9a5a, tempo:1.1, forbid:['belly','knee'], drop:'web',
    story:'ยิ่งผ่า ยิ่งมีหลายตัว', power:'กับดักเพิ่ม', how:'มันพองตัวเมื่อไร ฟันถุงเหลืองให้แตก หรือวิ่งหนีให้ไกล', run:14, body:18, dmg:2.3, traps:7 },
  { name:'พญาควายโลกันตร์', beast:'buffalo', el:'lava', ray:2, H:48, hp:9400, skin:0x26182c, plate:0xf0b040, sky:[0xff7a4b,0x741e40], ground:0x84464c, tempo:1.15, forbid:['brow','back'], drop:null,
    story:'เจ้าของสัตว์ทั้งหมด โกรธที่สุดในโลก', power:'ใยเพิ่ม', how:'รอให้มันโกรธจนหมดแรง แล้วเอาคืนให้หมด', run:15, body:22, dmg:2.6, traps:8 },
];
const TUNE = {
  fallSafe:31,         // ตกเร็วกว่านี้เจ็บ (สูงราว 20 เมตร) เว้นแต่ม้ารับหรือปัดลงกระแทก
  gravity:24, chargeTime:.85, stacks:5, arena:115, leash:36,
  flowRun:.95, flowBody:1.5, flowAir:.6, flowTrap:9, flowTrapHit:20, flowDodge:25, flowIdle:-3, flowHurt:-40,
  fovIdle:48, fovRun:60, fovMax:80, camIdle:6, camRun:7.6, camMax:10.5,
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
  return { burst(pos,n,col,spd,size,g=1,life=.8){ if(Open.on&&col===L_().ground) col=Open.dust; live=2; for(let i=0;i<n;i++){ const o=P[k]; o.l=o.m=life*rnd(.6,1.3); o.p.copy(pos); o.v.set(rnd(-1,1),rnd(-.3,1.2),rnd(-1,1)).multiplyScalar(spd); o.s=size*rnd(.5,1.4); o.g=g; im.setColorAt(k,c.set(col)); k=(k+1)%N; } im.instanceColor.needsUpdate=true; },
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
let G=null; const kV=V();
class Giant {
  constructor(L){ this.L=L; const s=this.s=this.s0=L.H/10, sh=this.sh=Beasts.shape(L.beast), R=(k,a,b)=>{ const m=sh.r[k]||1; return S(a*(m[0]||m),b*(m[1]||m)); }; this.k=1; /* k=ตัวโตกี่เท่า */ this.pos=V(0,0,0); this.yaw=Math.PI; this.move=V(); this.maxHp=this.hp=L.hp; this.slow=Math.pow(1.5/s,.35)*L.tempo;
    this.act={k:'idle',t:0}; this.cd=2.5; this.onT=0; this.kneel=new Spring1(); this.pitch=new Spring1(); this.roll=new Spring1(); this.twist=new Spring1(); this.hip=new Spring1(4.6*s*sh.lg); this.off=new Spring(V());
    this.kneelT=0; this.phase=0; this.dead=false; this.top=0; this.topV=0; this.stag=0; this.trips=0; this.flash=0; this.final=false; this.look=new Spring(V(0,0,-1)); this.hist=[]; this.boulder=null;
    const S=(a,b)=>Object.assign(new Surf(a*s,b*s,true),{own:this}), B=this.B={ pelvis:R('pelvis',.75,.75),torso:R('torso',.85,1.15),chest:R('chest',.75,.75),neck:R('neck',.45,.45),head:R('head',.66,.6) };
    for(const i of [0,1]){ B['ua'+i]=R('ua',.5,.42); B['fa'+i]=R('fa',.42,.38); B['ha'+i]=R('ha',.44,.4); B['th'+i]=R('th',.64,.47); B['sh'+i]=R('sh',.47,.36); B['ft'+i]=S(.36,.32); }
    this.group=new T.Group(); scene.add(this.group); this.ghost=mat(L.skin,{transparent:true,opacity:.28,depthWrite:false}); this.skin=mat(L.skin); this.plate=mat(L.plate);
    this.feet=[-1,1].map(k=>({p:V(k*.8*s,.36*s,0),from:V(),to:V(),t:1,dur:1})); this.hands=[-1,1].map(k=>new Spring(V(k*2*s,4*s,0))); this.handT=[V(),V()]; this.handW=[6,6];
    this.pose(0); this.meshes={};
    for(const k in B){ const b=B[k], o=this.meshes[k]=mesh(capsuleGeo(b.ra,b.rb,b.len),this.skin,this.group); o.matrixAutoUpdate=false; o.frustumCulled=false; }
    const deco=(bone,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,g=BOX)=>{ const o=mesh(g,m,this.meshes[bone]); o.position.set(x*s,y*s,z*s); o.scale.set(sx*s,sy*s,sz*s); o.rotation.set(rx,ry,rz); return o; };
    const eye=this.eye=glow(0xffe14d), dark=mat(0x24141c); // หน้า เขา หู หาง ขน อยู่ใน beasts.js
    // หน้าอยู่ทาง +z ของหัว
    this.jaw=deco('head',dark,0,-.02,.5,.6,.2,.3); 
    this.weak=[['ankle0','sh0',2.1,.08],['ankle1','sh1',2.1,.08],['elbow0','fa0',.05,.065],['elbow1','fa1',.05,.065],['nape','neck',.3,0]].map(([id,bone,t0,w])=>{ const b=B[bone], t=Math.min(t0,b.len/s*.9), big=id==='nape';
      const o=mesh(new T.IcosahedronGeometry(big?.34*s:.25*s,0),glow(0xffe14d),this.meshes[bone],false); const l=V(0,t*s,-(lerp(b.ra,b.rb,clamp(t*s/b.len,0,1))+.02*s)); o.position.copy(l);
      const mk=new T.Sprite(new T.SpriteMaterial({map:markTex,color:0xffe14d,depthTest:false,transparent:true,opacity:.6,fog:false})); scene.add(mk);
      return {id,b,l,o,mk,hp:w*L.hp,max:w*L.hp,broken:false,pos:V(),kind:id.replace(/\d/,'')}; });
    Beasts.dress(this); this.pose(0); }
  dispose(){ scene.remove(this.group); this.group.traverse(o=>{ if(o.geometry&&o.geometry!==BOX) o.geometry.dispose(); }); this.weak.forEach(w=>scene.remove(w.mk)); if(this.boulder){ scene.remove(this.boulder.o); this.boulder.o.geometry.dispose(); } }
  get f(){ return V(Math.sin(this.yaw),0,Math.cos(this.yaw)); }
  get side(){ return V(Math.cos(this.yaw),0,-Math.sin(this.yaw)); }
  /* จัดท่าทั้งตัวจากเป้าหมายไม่กี่จุด: สะโพก ลำตัว มือ เท้า */
  pose(dt){ const s=this.s,B=this.B,f=this.f,r=this.side, k=this.kneel.x, w=9*this.slow;
    const sh=this.sh, pit=this.pitch.x+this.top*1.32+sh.hunch*(1-sm(.2,1,this.pitch.x))*(1-sm(0,.3,this.top)), u=UP.clone().multiplyScalar(Math.cos(pit)).addScaledVector(f,Math.sin(pit)).applyAxisAngle(f,this.roll.x), tf=f.clone().multiplyScalar(Math.cos(pit)).addScaledVector(UP,-Math.sin(pit)).applyAxisAngle(f,this.roll.x);
    const tr=r.clone().applyAxisAngle(f,this.roll.x).applyAxisAngle(u,this.twist.x), cf=tf.clone().applyAxisAngle(u,this.twist.x);
    let P=add(this.pos,UP,this.hip.x).add(this.off.x);
    if(this.top>0){ const a=this.top, hx=-.85*s, hy=(2.5*sh.lg-.35)*s, K=add(this.pos,f,.85*s); K.y=(.4+sh.fat*sm(0,1.4,a))*s; P=add(add(K,f,hx*Math.cos(a)+hy*Math.sin(a)),UP,hy*Math.cos(a)-hx*Math.sin(a)); }
    this.P=P; const C=add(P,u,sh.tl*s), N=add(C,u,sh.nk*s), look=unit(this.look.x), hu=unit(add(u,look,-.12)), Hb=add(N,unit(add(u,cf,sh.nf)),sh.nl*s);
    B.pelvis.place(add(P,r,-.5*s),add(P,r,.5*s),tf,dt); B.torso.place(add(P,u,.3*s),C,cf,dt); B.chest.place(add(C,tr,(.5-sh.sw)*s),add(C,tr,(sh.sw-.5)*s),cf,dt); B.neck.place(N,Hb,cf,dt); B.head.place(Hb,add(Hb,hu,.7*s),look,dt);
    for(const i of [0,1]){ const g=i?1:-1, so=add(add(C,tr,sh.sw*g*s),u,-.05*s);
      const ax=unit(this.hands[i].x.clone().sub(so)), pw=unit(add(add(tr.clone().multiplyScalar(g*.8),cf,-.8),u,-.4)), E=this.el||(this.el=[]), old=unit(reject(E[i]||pw,ax),unit(reject(pw,ax))); E[i]=dt>0?unit(reject(add(old,reject(pw,ax),7*this.slow*dt),ax),old):old; const [e,hnd]=ik(so,this.hands[i].x,1.9*s*sh.ar,1.85*s*sh.ar,E[i]), d=unit(hnd.clone().sub(e));
      B['ua'+i].place(so,e,cf,dt,true); B['fa'+i].place(e,hnd,cf,dt,true); B['ha'+i].place(hnd,add(hnd,d,.55*s),cf,dt,true);
      const h=add(add(P,r,.55*g*s),u,-.2*s), [kn,an]=ik(h,this.feet[i].p,2.45*s*sh.lg,2.35*s*sh.lg,add(this.kf||f,r,g*.18));
      B['th'+i].place(h,kn,f,dt,true); B['sh'+i].place(kn,an,f,dt,true); const a=k*Math.PI*.8, fd=unit(f.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP,-.12-Math.sin(a)*.2)); B['ft'+i].place(add(an,UP,-.02*s),add(an,fd,.95*s),UP,dt); }
    this.list=this._lost?.size?Object.values(B).filter(b=>!b.gone):Object.values(B); if(this.meshes) for(const n in B){ B[n].apply(this.meshes[n]); if(this.k!==1) this.meshes[n].matrix.scale(kV.setScalar(this.k)); } if(this.weak) this.weak.forEach(w=>w.pos.copy(w.b.world(w.l))); }
  /* แขนขาที่มาบังกล้องจะจางลง แทนที่กล้องจะพุ่งเข้าไปชิดหลังตัวละคร */
  seeThrough(a,b,dt){ const p=V(), L=a.distanceTo(b); let any=false; for(const k in this.B){ const o=this.meshes[k], sf=this.B[k], own=P.mode==='body'&&P.surf===sf; let hit=false; if(!sf.gone) for(let l=L;l>.7&&!hit;l-=.5) hit=sf.dist(p.copy(a).lerp(b,l/L))<(own?-.12:l>L-1.2?.7:.2); if(hit) any=true; o.fadeT=hit?.25:Math.max(0,(o.fadeT||0)-dt); this.setFade(o,o.fadeT>0); } return any; }
  setFade(o,on){ if(!!o.faded===on) return; o.faded=on; o.traverse(m=>{ if(!m.material||this.weak.some(w=>w.o===m)) return; if(on){ m.solid=m.material; m.material=this.ghost; } else m.material=m.solid; }); }
  /* สมอง ท่าโจมตี สปริง และการก้าวเดิน อยู่ใน moves.js */
  step(ft,i){ Tools.footDown(ft.p,this.s); const d=ft.p.distanceTo(P.pos); cam3.shake(clamp(.35*this.s/ (4+d*.35),0,.4)); SND.thud(clamp(1.2-d/60,.12,.8)); FX.burst(flat(ft.p),7,L_().ground,2.2*this.s*.7,.25*this.s,.5,.7); }
  finishPose(dt,target){ const d=target?unit(target.clone().sub(this.B.head.a)):this.f, f=this.f; if(d.dot(f)<.25) d.addScaledVector(f,.25-d.dot(f)+.2).normalize(); this.look.to(d,5*this.slow,dt,.8); this.pose(dt); this.skin.emissive.setRGB(this.flash*.6,this.flash*.25,this.flash*.15); this.jaw.position.y=(-.02-.16*(this.act.k==='shake'||this.stag>0||this.dead?1:.2*Math.abs(Math.sin(time*2))))*this.s;
    for(const w of this.weak){ const open=w.kind!=='nape'||/kneel|ropepin/.test(this.act.k); w.o.visible=!w.broken; w.o.material.color.set(w.kind==='nape'?(open?0xff3b2a:0xa8763a):0xffe14d); w.o.scale.setScalar(1+.14*Math.sin(time*7)+(this.final&&w.kind==='nape'?.3:0)); w.o.rotation.y=time*2; w.mk.visible=state==='play'&&!w.broken&&(w.kind!=='nape'||P.mode!=='ground'||open); w.mk.material.color.copy(w.o.material.color); w.mk.position.copy(w.pos); const q=cam.position.distanceTo(w.pos); w.mk.scale.setScalar(q*(w.kind==='nape'&&open?.085:.05)*Math.tan(cam.fov*Math.PI/360)*2); w.mk.material.opacity=clamp(1.1-q/90,.25,.75); } }
  damage(d,at,txt){ if(this.dead) return; this.hp=Math.max(1,this.hp-d); this.flash=1; FX.num(at,txt||String(Math.round(d)),clamp(18+d*.05,18,44),txt?'#ffe14d':'#fff'); if(this.hp<=1&&!this.final){ this.final=true; this.fallKneel(); tell('มันหมดแรงแล้ว ฟันจุดแดงหลังคอ',4); } }
  hitWeak(w,d){ this.damage(d,w.pos); if(w.kind==='nape'||w.broken) return; w.hp-=d; if(w.hp<=0){ w.broken=true; FX.burst(w.pos,26,0xffe14d,9,.3); SND.roar(.8); cam3.shake(.4); if(w.kind==='ankle'){ if(this.weak[0].broken&&this.weak[1].broken) this.fallKneel(); else this.stun(1.3); } else { this.stun(1.6); tell('แขนมันอ่อนแรงแล้ว'); } } }
  armless(i){ return this.weak[2+i].broken||Gore.noArm(this,i); }
  /* ล้ม: ทรุดเข่า แล้วคว่ำแบบมีแรงโน้มถ่วง เด้งหนึ่งที แขนปล่อยไหลตามตัว */
  die(dt){ const s=this.s,f=this.f,r=this.side,END=1.77; this.dt=(this.dt||0)+dt; const t=this.dt, C=this.B.torso.b, dust=(p,n,k)=>FX.burst(p,n,L_().ground,k*s,.3*s,.55,1.8);
    // เข่ากระแทกพื้นก่อน
    const lg=this.sh.lg; if(!this.knee&&this.hip.x<=2.6*s*lg){ this.knee=true; this.hip.x=2.5*s*lg; this.hip.v=Math.abs(this.hip.v)*.2; cam3.shake(.8); SND.thud(1.3); const k=flat(add(this.pos,f,.6*s)); dust(k,26,2); FX.ring(k,.6*s,3*s,.9,0xfff0d0); } if(this.knee&&this.hip.x<2.42*s*lg){ this.hip.x=2.42*s*lg; this.hip.v=Math.max(0,this.hip.v); }
    if(this.knee&&t>1.15){ this.topV+=(.26+1.9*Math.sin(this.top))*dt*1.5/Math.sqrt(s/1.5); this.top+=this.topV*dt;
      if(this.top>=END){ this.top=END; if(!this.fell){ this.fell=true; cam3.shake(1.5); SND.thud(1.6); SND.noise(300,40,1.6,.6); for(const k of [0,.35,.7,1]){ const q=flat(this.B.torso.a.clone().lerp(this.B.head.b,k)); FX.ring(q,s,s*4.5,1.2,0xfff0d0); dust(q,30,3.2); } } else if(this.topV>.12){ cam3.shake(.5); SND.thud(.7); dust(flat(C),16,1.8); } this.topV=this.topV>.12?-this.topV*.24:0; } }
    const a=this.top, down=sm(.7,1.5,a); // ตัวราบไปกับพื้น แขนเหวี่ยงออกแล้วแผ่ หัวตะแคงหากล้อง
    for(const i of [0,1]){ const g=i?1:-1; if(a<.12){ this.handT[i]=add(add(C,r,g*2*s),UP,-3*s); this.handW[i]=3.5; } else { const near=g===(this.camSide||1); this.handT[i]=add(add(C,f,lerp(.6,near?-1.5:2.6,down)*s),r,g*lerp(2.6,near?4.5:3.7,down)*s).setY(lerp(C.y-1.5*s,.42*s,sm(.5,1.2,a))); this.handW[i]=6; } }
    this.springs(dt,-.12,this.fell?0:.05*Math.sin(t*3),0,1,2.55*s*lg); this.walk(dt,1);
    if(a>0){ this.lean??=this.pitch.x; this.pitch.x=lerp(this.lean,.85*a,sm(0,.4,a))-a*1.32; this.pitch.v=0; this.feet.forEach((ft,i)=>{ ft.p.copy(add(add(this.pos,f,lerp(-1.45,-1.72,down)*s),r,(i?1:-1)*.75*s)).setY(lerp(.36,.5,down)*s); }); const h=this.hands; for(const i of [0,1]) h[i].x.y=Math.max(h[i].x.y,.42*s); }
    const cs=this.camSide||1; this.finishPose(dt,a>.5?add(add(this.B.head.a,r,cs*4*s*down),f,4*s*(1-down*.8)):null); }
}
const markTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.strokeStyle='#fff'; x.lineWidth=6; x.translate(32,32); x.rotate(.785); for(let i=0;i<4;i++){ x.rotate(1.5708); x.beginPath(); x.moveTo(20,8); x.lineTo(20,20); x.lineTo(8,20); x.stroke(); } return new T.CanvasTexture(c); })();
const L_=()=>LEVELS[level];

/* กับดัก: บนพื้น = หนามดัก, บนตัวยักษ์ = ระเบิดแปะ */
let traps=[]; const trapGeo=new T.ConeGeometry(.5,.55,4), bombGeo=new T.OctahedronGeometry(.38,0);
function addTrap(p,surf,n){ const o=mesh(surf?bombGeo:trapGeo,glow(surf?0xff5a2a:0xffe14d)); const t={o,p:p.clone(),bone:surf,l:surf?surf.local(add(p,n,.15)):null,life:1,grow:0}; traps.push(t); return t; }
function updTraps(dt){ for(const t of traps){ t.grow=Math.min(1,t.grow+dt*5); if(t.used) t.life-=dt*(t.fly?1:4); if(t.bone&&!t.fly) t.p.copy(t.bone.world(t.l)); if(t.stake) continue; t.o.position.copy(t.p).y+=t.bone?0:.25; t.o.rotation.y+=dt*2; const e=t.grow*(1+.4*Math.sin(t.grow*Math.PI)); t.o.scale.setScalar(Math.max(.001,e*(t.bone?1.2+.15*Math.sin(time*12):1.5)*clamp(t.life,0,1))); if(t.used) t.o.scale.y*=1+2.2*t.life; } traps=traps.filter(t=>{ if(t.life<=0) scene.remove(t.o); return t.life>0; }); }

/* ───────── 7 ผู้เล่น ───────── */
/* สีประจำตัวเรา: ฟ้าสด ขาว กรมท่า ห้ามใช้ฟ้ากับยักษ์หรือพื้นใน LEVELS (emissive = สว่างขั้นต่ำ ย้อนแสงก็ยังเห็น) */
const HERO={ main:0x14b8ff, light:0xf4fcff, dark:0x16245c, scarf:0x4cf0ff, line:0xffffff };
const lowQ=new T.Quaternion();
const CTRL={ climb:1.35, // ไต่ไวกว่าเดิมกี่เท่า
  turn:4.5, lag:.6,     // กล้องหันเอง ทิศนิ้วค่อยๆ ตาม (ต่อวินาที) และห่างได้มากสุด (เรเดียน)
  buf:.38,              // สั่งตอนยังขยับไม่ได้ จำไว้นานเท่านี้ (วินาที)
  curve:m=>m<.08?1:sm(-.25,.85,m) };
const cQ=new T.Quaternion(), cR=V(), cU=V(), cF=V();
class Player {
  constructor(){ this.g=new T.Group(); this.g.matrixAutoUpdate=false; scene.add(this.g); const cloth=mat(HERO.main,{emissive:0x07568c}), skin=mat(0xc98a62), dark=mat(HERO.dark,{emissive:0x070d2a}), teal=mat(HERO.light,{emissive:0x5a626c});
    const b=(m,x,y,z)=>{ const o=mesh(BOX,m,this.g); o.scale.set(x,y,z); o.frustumCulled=false; return o; };
    this.m={ torso:b(cloth,.42,.6,.26), hips:b(dark,.34,.22,.24), head:b(skin,.27,.3,.28), hair:b(dark,.31,.17,.32), eyes:b(dark,.19,.045,.03), arm:[0,1].map(()=>[b(cloth,.13,1,.13),b(skin,.11,1,.11)]), leg:[0,1].map(()=>[b(dark,.17,1,.17),b(teal,.15,1,.15)]), foot:[0,1].map(()=>b(dark,.15,.1,.28)) };
    this.axe=new T.Group(); this.g.add(this.axe); const h=mesh(BOX,mat(0x6a4630),this.axe); h.scale.set(.06,1.15,.06); h.position.y=.35; this.blade=mesh(BOX,mat(0xdfe6ea,{emissive:0x000000}),this.axe); this.blade.scale.set(.07,.4,.42); this.blade.position.set(0,.78,.2);
    this.scarf=Array.from({length:9},()=>({p:V(),o:V()})); this.scarfR=new Ribbon(9,HERO.scarf); this.trail=Array.from({length:14},()=>[V(),V(),0]); this.trailR=new Ribbon(27,0xffffff,.55);
    this.rope=[0,1].map(()=>{ const o=mesh(new T.CylinderGeometry(1,1,1,5),glow(0xffffff),scene,false); o.visible=false; return o; });
    this.sp={ hipY:new Spring1(.95), lean:new Spring1(), roll:new Spring1(), tw:new Spring1(), feet:[new Spring(V(-.13,0,0)),new Spring(V(.13,0,0))], hands:[new Spring(V(-.4,.9,0)),new Spring(V(.4,.9,0))], axe:new Spring(V(0,1,.3)), bl:new Spring(V(0,0,1)), hw:new Spring1(), hx:new Spring1(), hz:new Spring1(), ly:new Spring1(), lp:new Spring1() };
    this.flask=new T.Group(); this.g.add(this.flask); { const f=mesh(BOX,glow(0xff7a3a),this.flask,false); f.scale.set(.12,.16,.12); const n=mesh(BOX,mat(0xe8dcc0),this.flask,false); n.scale.set(.055,.09,.055); n.position.y=.12; this.flask.visible=false; }
    this.vf=V(0,0,-1); this.an={ cap:0,pr:0,pd:false,kd:0,hit:0,ht:0,hp:100,dk:0,hr:0,bal:0,bt:0,tired:0,cov:0,dT:0,wk:0,side:1,sy:0,py:0,mouth:V(0,1.6,.3),hard:[0,0,0,0],lk:[null,null],stp:[0,0],bp:0,  lo:0,lp:V(999,0,0),ro:V(),pv:V(),d:V(0,0,1),mode:'',key:'',land:0,lat:0,lon:0,run:0,idle:0,tuck:0,fa:0,pvt:.98,cl:0,ar:0,th:0,big:1,tt:0,heat:0,att:0,sw:1,chg:0,heavy:false,fix:[0,0],of:[V(),V()],oh:[V(),V()],fp:[0,0],sd:[0,0,0,0] };
    this.reset(V(0,0,20)); }
  reset(pos){ Object.assign(this,{pos:pos.clone(),vel:V(),up:UP.clone(),vup:UP.clone(),fwd:V(0,0,1),mode:'ground',surf:null,l:V(),tv:V(),hp:100,flow:0,charge:0,charging:false,noAtt:0,inv:0,roll:0,rollDir:V(),att:0,attK:1,lunge:null,line:null,phase:0,speed:0,hurtT:0,sinceHurt:9,spin:0,stats:{t:0,top:0,hits:0},lastTrap:V(999,0,0),air:0,combo:0,runT:0,offT:0,bufQ:null,ref:null,wallT:0});
    this.scarf.forEach(s=>{ s.p.copy(pos); s.o.copy(pos); }); }
  get stacks(){ return Math.min(TUNE.stacks,Math.floor(this.flow/(100/TUNE.stacks)+.001)); }
  /* ความเร็วไว้คิดแรงกับเกราะ: ไต่ไวขึ้นเพื่อคุมง่าย แต่ไม่ให้ตีแรงขึ้นหรือทนขึ้นตาม */
  get pace(){ return this.mode==='body'?this.speed/CTRL.climb:this.speed; }
  gain(x){ const a=this.stacks; this.flow=clamp(this.flow+x,0,100); if(this.stacks>a) SND.ding(); }
  max(){ if(this.prone||this.drink>0||this.standT>0) return this.drink>0?.2:KIT.crawl; const L=L_(), base=this.mode==='body'?L.body:L.run; return base*(1+.07*this.stacks)*(.8+.2*sm(0,2,this.runT))*(this.charging?.85:1)*(this.an.kd>0?.3:1); }
  hurt(d,kick){ if(this.mode==='cine'||this.hp<=0) return; if(this.inv>0){ if((this.roll>0||Horse.hop>0)&&!this.dodged){ this.dodged=true; this.gain(TUNE.flowDodge); slow(.25,.4); tell('หลบสวย'); } return; } Tools.drop(this); if(this.pace>TUNE.armorSpeed) d*=.5; this.hp-=d; this.inv=.9; this.gain(TUNE.flowHurt); this.cut(); this.charging=false; this.charge=0; this.lunge=null; this.mode='air'; this.noAtt=.6; this.vel.copy(kick); this.hurtT=.7; this.sinceHurt=0; cam3.shake(.7); SND.hit(1); slow(.15,.1); FX.burst(this.pos,10,0xff4b3a,6,.15); if(this.hp<=0) lose(); }
  cut(boost){ if(!this.line) return; if(boost&&this.mode==='air'){ this.vel.multiplyScalar(1.12); this.vel.y+=4; } this.line=null; }
  camDir(st){ const y=cam3.yaw,p=cam3.pitch; return {f:V(Math.sin(y),0,Math.cos(y)),r:V(-Math.cos(y),0,Math.sin(y)),look:V(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p))}; }
  /* ทิศวิ่งของนิ้ว: กล้องหันเองแล้วทิศไม่เหวี่ยงตามทันที ยกนิ้วหรือเปลี่ยนทิศนิ้ว = ยึดจอปัจจุบัน */
  frame(dt,st,mag){ const e0=this.ref, a=Math.atan2(st.y,st.x); if(!e0||mag<.1||cam3.hold>0||Math.abs(wrap(a-e0.a))>.5){ this.ref=e0||{q:new T.Quaternion()}; this.ref.y=cam3.yaw; this.ref.a=a; this.ref.q.copy(cam.quaternion); }
    else { const e=wrap(cam3.yaw-e0.y), k=damp(CTRL.turn,dt); e0.y=cam3.yaw-clamp(e*(1-k),-CTRL.lag,CTRL.lag); const g=e0.q.angleTo(cam.quaternion); if(g>1e-4) e0.q.slerp(cam.quaternion,Math.max(k,1-CTRL.lag/g)); } const y=this.ref.y; return {f:V(Math.sin(y),0,Math.cos(y)),r:V(-Math.cos(y),0,Math.sin(y))}; }
  /* สั่งเร็วไปนิด (ยังพุ่ง ยังเซ ยังกลิ้ง) จำไว้ แล้วทำให้ทันทีที่ขยับได้ */
  later(k,x,y){ this.bufQ={k,x,y,t:rt}; }
  flush(){ const b=this.bufQ; if(!b) return; if(rt-b.t>CTRL.buf||this.hp<=0||this.mode==='held'||this.roping){ this.bufQ=null; return; } if(this.lunge||this.ult||this.hurtT>.3||this.standT>0||b.k==='swipe'&&(b.y>.45&&this.mode==='air'&&b.jump||Math.abs(b.y)<=.6&&b.y<=.45&&this.roll>0)||b.k==='strike'&&Weapons.S.cd>0) return; this.bufQ=null; if(b.k==='strike'){ this.strike(b.x); return; } this.swipe(b.x,b.y); if(b.rel) this.release(); }
  /* ── คำสั่งจากนิ้ว ── */
  swipe(x,y){ if(Weapons.tryUlt(x,y)) return; this.swHold={x,y,t:0,t0:rt,at:input.evT&&performance.now()/1000-input.evT<.5?input.evT:performance.now()/1000}; if(this.mode==='horse'&&Horse.swipe(x,y)) return; if(this.standT>0){ this.bufSw={x,y}; return; } const deg=Math.atan2(y,x), up=y>.45, down=y<-.6; if(this.lunge||this.hurtT>.35){ this.later('swipe',x,y); return; } if(Weapons.gesture('flick',{x,y,up,down})) return; const tier=this.can('gear')?3:this.can('sling')?2:1;
    if(down){ if(this.mode==='air'){ this.slam=true; this.vel.y=Math.min(this.vel.y,0)-24; this.cut(); SND.whoosh(); } else if(this.mode==='body') this.trap(); else this.swHold.pend=true; /* บนพื้น รอดูก่อนว่าปัดไวหรือค้าง */ return; }
    if(tier>=3&&(up||this.mode!=='ground')){ this.shoot(x,y,true); return; }
    if(up){ if(tier>=2&&this.shoot(x,y,false)) return; if(this.mode==='body') this.leave(9); else if(this.mode==='ground'){ this.mode='air'; this.vel.y=tier?12.5:10; this.air=0; SND.whoosh(.6); } else if(this.mode==='air'){ this.later('swipe',x,y); this.bufQ.jump=true; return; } done('jump'); return; }
    // ปัดข้าง: กลิ้งหลบ
    if(this.roll<=0){ const {r}=this.camDir(); this.roll=.42; this.inv=Math.max(this.inv,.36); this.dodged=false; this.rollDir.copy(r).multiplyScalar(Math.sign(x)); const on=this.mode==='body', cur=on?this.tv:flat(this.vel), v=reject(cur,this.rollDir).multiplyScalar(this.mode==='ground'?.6:.9).addScaledVector(this.rollDir,(12+2.2*G.s)*Weapons.def[this.weapon].roll); if(on) this.tv.copy(reject(v,this.up)); else { this.vel.x=v.x; this.vel.z=v.z; } SND.whoosh(.8); done('roll'); } else this.later('swipe',x,y); }
  leave(k){ this.slam=false; const n=this.up; this.vel.copy(this.tv).addScaledVector(this.surf.vel,.6).addScaledVector(n,k).addScaledVector(UP,k*.6); this.mode='air'; this.noAtt=k>=6?.55:.35; this.offT=k>=6?1:0; /* ตั้งใจโดดออก ไม่ดูดกลับ */ this.air=0; SND.whoosh(.6); }
  /* หาจุดเกาะ: ใยช่วยเล็งเยอะ สลิงคู่เล็งตามทิศที่ปัด */
  shoot(x,y,gear){ const {f,r,look}=this.camDir(), st=input.stick, range=55+G.s*6; let aim; if(gear) aim=unit(look.clone().multiplyScalar(1-.45*Math.abs(x)).addScaledVector(r,x*.95).addScaledVector(UP,y*.65)); else aim=unit(f.clone().multiplyScalar(.55+st.y*.4).addScaledVector(r,st.x*.6+x*.4).addScaledVector(UP,.75));
    let best=null,bs=-9; for(const s of surfs) for(const t of [.12,.35,.6,.85,1]){ const q=s.point(t,this.pos), d=q.clone().sub(this.pos), l=d.length(); if(l<5||l>range||(!gear&&q.y<this.pos.y+4)||q.y<1) continue; const a=d.multiplyScalar(1/l).dot(aim); if(a<(gear?.6:.15)) continue; const sc=a*(gear?1.6:1)-l/range*.3+(s.giant?(gear?.3:.16):0)-(s===this.surf&&this.mode==='body'?.35:0); if(sc>bs){bs=sc;best={s,q};} }
    if(!best){ if(this.mode==='ground'){ this.mode='air'; this.vel.y=13; } else if(this.dashes>0){ this.dashes--; if(this.mode==='body') this.leave(6); if(gear) this.vel.lerp(aim.multiplyScalar(24+3*G.s),.8); else this.vel.addScaledVector(f,6).setY(Math.max(this.vel.y,0)+9); SND.whoosh(); } return true; }
    if(this.mode==='body') this.leave(6); if(this.mode==='ground'){ this.vel.y=Math.max(this.vel.y,9); this.mode='air'; this.pos.y+=.1; }
    const d=best.q.distanceTo(this.pos); this.line={s:best.s,l:best.s.local(best.q),len:d*.96,t:0,gear,held:true}; this.noAtt=.28; const dir=unit(best.q.clone().sub(this.pos)); if(gear) this.vel.addScaledVector(dir,16+2*G.s).addScaledVector(r,x*(9+G.s)); else this.vel.addScaledVector(unit(reject(add(f,r,st.x*.6),dir)),7); SND.zip(); done('sling'); return true; }
  release(){ if(this.bufQ?.k==='swipe') this.bufQ.rel=true; Tools.released(this); if(this.line) this.line.held=false; }
  /* ── ฟัน: ยิ่งชาร์จ ยิ่งเร็ว ยิ่งสแตกเยอะ ยิ่งแรง ── */
  strike(c){ this.charging=false; if(this.ult) return; if(this.hurtT>.3||this.lunge||c<=.25&&Weapons.S.cd>0&&!/fists|blades/.test(this.weapon)){ this.later('strike',c); return; } if(Weapons.gesture(c>0?'release':'tap',{c})) return; const L=L_(), full=c>=.98, reach=4+13*c+Weapons.def[this.weapon].reach*G.s*(c>.3?1:.3), look=this.camDir().look, best=Weapons.pick(reach,-.2);
    this.att=1; this.attK=1.0+.25*this.stacks+(c>.3?-.2:.8); this.combo^=1; SND.whoosh(.7+c); const power={c,full,spd:Math.max(this.speed,this.vel.length()*(this.mode==='air'?1:0)),st:this.stacks};
    if(best&&(c>.25||best.pos.distanceTo(this.pos)>2.6+.3*G.s)&&!(c<=.25&&best.pos.distanceTo(this.pos)>5+.3*G.s)){ this.cut(); if(this.mode==='body') this.leave(2); this.lunge={w:best,t:0,power,v:Math.max(26+c*16,power.spd*1.25)}; this.inv=Math.max(this.inv,.4); this.mode='air'; }
    else if(best&&best.pos.distanceTo(this.pos)<=2.6+.3*G.s) this.connect(best,power);
    else { const q=nearest(this.pos,s=>s.giant); if(q.d<2.6){ const d=this.calc(power)*.35; G.damage(d,add(this.pos,this.up,1)); this.spend(power); this.impact(add(this.pos,this.up,.6),d,c); } else if(c>.3&&this.mode!=='body'){ const v=unit(this.mode==='air'?add(this.vel,look,8):add(this.fwd,this.vel,.1)); this.vel.addScaledVector(v,10+16*c); } } }
  calc(q){ return 11*L_().dmg*(1+1.6*q.c)*(1+q.spd/26)*(1+.16*q.st)*(q.full?1+.22*q.st:1); }
  spend(q){ if(q.full){ this.flow=0; let n=0; for(const t of traps) if(t.bone&&!t.used){ t.used=true; n++; FX.burst(t.p,16,0xff8a3a,10,.35); const G=Pack.own(t.bone); G.damage(G.maxHp*KIT.stakeBoom+14*L_().dmg*(1+.16*q.st),t.p); FX.ring(t.p,.3,3,.3,0xffb060); } if(n){ cam3.shake(.5+n*.1); SND.thud(1.4); G.stun(1); } } else this.gain(4); }
  impact(at,d,c){ this.stats.hits++; slow(.05,.05+.07*c); cam3.shake(.15+.4*c); SND.hit(.6+.5*c); FX.burst(at,8+20*c|0,0xfff0c0,6+8*c,.14+.12*c); }
  connect(w,q){ let d=this.calc(q,w)*(w.kind==='nape'?(G.act.k==='kneel'?2.4:TUNE.napeGuard):1); const last=G.final&&w.kind==='nape'; this.spend(q); w.hit?w.hit(d):G.hitWeak(w,d); this.impact(w.pos,d,Math.max(.3,q.c)); if(w.kind==='nape'&&!/kneel|pin/.test(G.act.k)) tell('มันเกร็งคออยู่ ทำให้คุกเข่าก่อนจะแรงกว่า',2); done('hit'); if(last) win(); }
  /* ── ฟิสิกส์ ── */
  update(dt){ const L=L_(), st=input.stick, mag=Math.min(1,Math.hypot(st.x,st.y)), {f,r}=this.frame(dt,st,mag); this.stats.t+=dt; this.flush();
    for(const k of ['noAtt','inv','roll','hurtT','offT']) this[k]=Math.max(0,this[k]-dt); this.sinceHurt+=dt; Tools.pre(dt,this); if(this.att>0) this.att=Math.max(0,this.att-dt*2.6*this.attK);
    if(this.charging) this.charge=Math.min(1,this.charge+dt/timeScaleNow()/TUNE.chargeTime*(1+.1*this.stacks)); else this.charge=0;
    const old=this.pos.clone(); this.runT=mag>.5?this.runT+dt:Math.max(0,this.runT-dt*3);
    if(this.lunge) this.doLunge(dt); else if(this.mode==='body') this.doBody(dt,st,mag,f,r); else if(this.mode==='ground') this.doGround(dt,st,mag,f,r); else if(this.mode==='air') this.doAir(dt,st,mag,f,r); else if(this.mode==='horse') Horse.ride(dt,st,mag,f,r);
    const d=flat(this.pos).length(); if(d>TUNE.arena){ this.pos.multiplyScalar(1).setX(this.pos.x*TUNE.arena/d).setZ(this.pos.z*TUNE.arena/d); const e=unit(flat(this.pos)), o=this.vel.dot(e); if(o>0) this.vel.addScaledVector(e,-o); }
    const moved=this.mode==='body'?this.tv.length():this.mode==='ground'?flat(this.vel).length():this.vel.length(); this.speed=lerp(this.speed,moved,damp(14,dt)); this.stats.top=Math.max(this.stats.top,this.speed);
    const step=Math.min(1.2,moved*dt); if(this.mode==='body') this.gain(Math.min(1.2,moved*dt/CTRL.climb)*TUNE.flowBody*.9); else if(this.mode==='ground'&&mag>.3) this.gain(step*TUNE.flowRun*.85); else if(this.mode==='air') this.gain(step*TUNE.flowAir*.6); if(moved<1&&!this.charging) this.gain(TUNE.flowIdle*dt); if(this.stats.t>2&&this.speed>5) done('run'); }
  steer(v,want,max,acc,dt){ // เกินความเร็วสูงสุดได้จากแรงเหวี่ยง แล้วค่อยๆ ลดลงเอง ไม่ตัดทิ้งทันที
    const sp=v.length(), w=want.length(); if(w<.05){ v.multiplyScalar(Math.exp(-(sp>max*1.35?3.5:13)*dt)); return; } /* ยกนิ้ว = หยุด */ const goal=want.clone().multiplyScalar(Math.max(max,sp-6*dt)/1); goal.multiplyScalar(1); const dv=goal.sub(v), l=dv.length(); v.addScaledVector(dv,Math.min(1,(acc+sp*4)*dt/Math.max(l,.001))); }
  doGround(dt,st,mag,f,r){ const want=f.clone().multiplyScalar(st.y).addScaledVector(r,st.x), h=flat(this.vel); this.legAssist(want,mag,st.y>.85&&cam3.hold<=0); if((this.wallT=(this.wallT||0)-dt)>0&&want.dot(this.wallN)<-.1*want.length()){ const l=want.length(), t=V(-this.wallN.z,0,this.wallN.x), s=want.dot(t)*.6+h.dot(t)*.1+(this.wallS||0)*.3; this.wallS=s<0?-1:1; want.copy(t).multiplyScalar(this.wallS*l); } else if(this.wallT<-.4) this.wallS=0; /* ชนบ้าน เลาะข้างไปเลย ไม่ติด */ if(this.roll<=.1) this.steer(h,want,this.max()*CTRL.curve(mag),60,dt); this.vel.copy(h); this.pos.addScaledVector(h,dt); this.pos.y=0; this.up.copy(UP); this.dashes=3; if(h.lengthSq()>.3) this.turn(unit(h),dt,20);
    const c=add(this.pos,UP,.6), q=nearest(c); if(q.d<(q.s?.giant&&mag>.4&&this.noAtt<=0?.75:.42)){ const n=V(); q.s.dist(c,n); const nh=unit(flat(n)); if(mag>.4&&want.dot(nh)<-.35*want.length()&&this.noAtt<=0&&!this.roping){ this.attach(q.s,add(c,n,-q.d)); done('climb'); } else if(q.d<.42){ this.pos.addScaledVector(nh,.42-q.d); const i=this.vel.dot(nh); if(i<0) this.vel.addScaledVector(nh,-i); } } }
  /* วิ่งเข้าหายักษ์แล้วจะลอดหว่างขา: ช่วยเบนเข้าหาขาข้างที่ใกล้แนววิ่งที่สุด */
  /* ดันนิ้วขึ้นตรงๆ = อยากเข้าหายักษ์เสมอ กันวิ่งเร็วจนวนรอบขาไม่เข้าสักที */
  legAssist(want,mag,seek){ if(mag<.6||this.noAtt>0||this.roping) return; const w=unit(want); let best=null,bs=seek?-1.1:.8; for(const k of ['sh0','sh1','ft0','ft1','ha0','ha1']){ const b=G.B[k]; if(Math.min(b.a.y,b.b.y)>2.2+b.rb) continue; const d=flat(b.a.clone().lerp(b.b,.5).sub(this.pos)), l=d.length(); if(l>2.4*G.s+5||l<.1) continue; const a=w.dot(d.multiplyScalar(1/l))-(seek?l/G.s*.5:0); if(a>bs){ bs=a; best=d; } } if(best) want.lerp(best.multiplyScalar(want.length()),seek?.92:.7); }
  /* กันตัวจมในเนื้อ: ดันออกมาที่ผิว แล้วให้ไถลไปตามผิวแทน */
  pushOut(gap){ for(let i=0;i<2;i++){ const c=add(this.pos,UP,.6), q=nearest(c); if(q.d>=gap) return i?this.hitN:null; const n=this.hitN=V(); q.s.dist(c,n); this.pos.addScaledVector(n,gap-q.d); if(this.pos.y<0) this.pos.y=0; const v=this.vel.dot(n)-q.s.vel.dot(n); if(v<0) this.vel.addScaledVector(n,-v); } return this.hitN; }
  attach(s,at){ this.offT=0; const from=this.pos.clone(), n=normalAt(at), v=this.vel.clone().addScaledVector(s.vel,-.5), sp=v.length(); this.cut(); this.mode='body'; this.surf=s; this.lift=from.sub(at).clampLength(0,2); this.pos.copy(at).add(this.lift); this.l=s.local(this.pos); this.tv=reject(v,n); if(sp>6&&this.tv.length()>1) this.tv.setLength(Math.max(this.tv.length(),Math.min(sp*.75,this.max()*1.8))); if(at.y<2&&n.y<.3&&this.tv.y<.5) this.tv=unit(reject(UP,n)).multiplyScalar(Math.max(2,this.tv.length())); /* ชนเท้าจากพื้น ไต่ขึ้น ไม่มุดลง */ this.up.lerp(n,.5).normalize(); this.dashes=3; FX.burst(at,5,0xffffff,3,.1); SND.noise(900,200,.1,.15); }
  /* นิ้วชี้ทางไหนบนจอ ตัวไปทางนั้นบนผิว: หาเวกเตอร์บนผิวที่พอมองจากกล้องแล้วตรงกับนิ้ว  ผิวหันขอบให้กล้อง = อ้อมไปอีกด้าน แล้วรอกล้องตาม */
  along(st,mag,n){ const w=V(); if(mag<.1) return w; const q=this.ref.q; cR.set(1,0,0).applyQuaternion(q); cU.set(0,1,0).applyQuaternion(q); cF.set(0,0,-1).applyQuaternion(q); w.addScaledVector(cR,st.x/mag).addScaledVector(cU,st.y/mag); const a=w.dot(n), nf=n.dot(cF), k=a>0?-nf+.2*Math.exp(-nf*nf*8):nf<.1?Math.max(-nf,.05):-nf;
    w.addScaledVector(cF,a*k/(k*k+.01)); w.addScaledVector(n,-w.dot(n)); if(w.lengthSq()<1e-6) return w.set(0,0,0); return w.normalize().multiplyScalar(a>.8?lerp(1,clamp(Math.abs(k)/.3,.05,1),sm(.8,.98,a)):1); }
  doBody(dt,st,mag,f,r){ if(this.onTop()) return this.doTop(dt,st,mag,f,r); let p=this.surf.world(this.l).sub(this.lift), n=normalAt(p); const want=this.along(st,mag,n), s0=this.surf; let m=this.max()*CTRL.curve(mag);
    if(s0.giant&&st.y>.75*mag&&mag>.3){ const np=(s0.own||G).weak[4], gs=(s0.own||G).s, d=np.pos.clone().sub(p), l=d.length(); if(l<2.8*gs){ d.addScaledVector(n,-d.dot(n)); if(d.lengthSq()>.01&&want.dot(d.normalize())>.1) want.lerp(d.multiplyScalar(want.length()),.5); if(l<.75*gs) m*=.4; } } // ดันขึ้นใกล้หลังคอ พาไปหาจุดแดงและชะลอให้ตีทัน
    if(Math.abs(s0.y.y)>.6&&Math.abs(want.y)<.6){ const R=lerp(s0.ra,s0.rb,clamp(this.l.y/s0.len,0,1)); m=Math.min(m,Math.max(6,5.5*R)); } // แขนขาเล็ก วิ่งวนรอบไม่ให้ไวจนกล้องตามไม่ทัน
    if(this.roll<=.1) this.steer(this.tv,want,m,60,dt); if(mag>.2) this.tv.addScaledVector(reject(V(0,-9,0),n),dt*(this.tv.y<0?1:.15)); // วิ่งลงได้ความเร็วเพิ่ม
    p.addScaledVector(this.tv,dt); let q=nearest(p); if(q.s!==this.surf&&this.surf.dist(p)-q.d<.05) q={s:this.surf,d:this.surf.dist(p)}; const nn=V(); q.s.dist(p,nn); p.addScaledVector(nn,-q.d); const sp=this.tv.length(); n=normalAt(p); this.tv=reject(this.tv,n); if(this.tv.length()>.1) this.tv.setLength(sp);
    this.lift.multiplyScalar(1-damp(16,dt)); this.surf=q.s; this.pos.copy(p).add(this.lift); this.pos.y=Math.max(0,this.pos.y); this.l=q.s.local(this.pos); this.up.lerp(n,damp(16,dt)).normalize(); if(sp>.6) this.turn(unit(this.tv),dt,12); this.vel.copy(this.tv);
    if(p.y<.35&&(this.tv.y<-.5||p.y<.02)){ this.mode='ground'; this.pos.addScaledVector(unit(flat(n)),.5); this.pos.y=0; this.noAtt=.3; this.vel=flat(this.tv); } }
  doAir(dt,st,mag,f,r){ this.air+=dt; const want=f.clone().multiplyScalar(st.y).addScaledVector(r,st.x), grav=TUNE.gravity*(this.vel.y<0?1.1:1)*(this.charging?.55:1), ln=this.line; this.vel.y-=grav*dt*(ln?.75:1);
    const h=flat(this.vel), cap=Math.max(h.length(),Weapons.run()); this.vel.addScaledVector(want,26*dt); { const h2=flat(this.vel); if(h2.length()>cap&&!ln){ h2.setLength(cap); this.vel.x=h2.x; this.vel.z=h2.z; } }
    if(ln){ ln.t+=dt; const a=ln.s.world(ln.l), d=a.clone().sub(this.pos), l=d.length(); d.multiplyScalar(1/l); const vmax=Math.min(80,(ln.gear?46:38)+7*G.s);
      if(ln.gear){ this.vel.addScaledVector(d,(80+10*G.s)*dt); this.vel.addScaledVector(reject(this.vel,d),-(1.1+ln.t*4)*dt); if(l<3.2) this.noAtt=0; if((!ln.held&&ln.t>.28)||l<1.4||ln.t>2.6) this.cut(true); }
      else { ln.len=Math.max(4,Math.min(ln.len,l+.5)-5.5*dt); if(l>ln.len){ this.pos.addScaledVector(d,(l-ln.len)*Math.min(1,14*dt)); const o=this.vel.dot(d); if(o<0) this.vel.addScaledVector(d,-o); } this.vel.addScaledVector(unit(this.vel),(13-this.vel.length()*.33)*dt); if((!ln.held&&ln.t>.45)||ln.t>4) this.cut(true); }
      this.vel.clampLength(0,vmax); if(l>140) this.cut(); }
    this.vel.clampLength(0,Math.min(92,42+9*G.s)); this.pos.addScaledVector(this.vel,dt); if(this.noAtt>0&&!this.pierce) this.pushOut(.4); if(this.noAtt<=0) this.pierce=false; this.up.lerp(UP,damp(5,dt)).normalize(); if(flat(this.vel).length()>2) this.turn(unit(flat(this.vel)),dt,8);
    if(this.noAtt<=0){ const c=add(this.pos,UP,.6), q=nearest(c), n=V(); if(q.d<2.6){ q.s.dist(c,n); const to=-want.dot(n), near=.75+(q.s.giant&&to>.25&&!(this.offT>0)?.9+.2*Math.min(4,G.s):0); /* ดันนิ้วเข้าหาตัวมัน = คว้าได้ไกลขึ้น */ if(q.d<(to<-.4&&q.s.giant?.2:near)){ this.attach(q.s,add(c,n,-q.d)); if(q.s.giant) done('climb'); return; } } }
    if(this.pos.y<=0){ this.pos.y=0; const hard=this.vel.y<-22, fall=this.slam?0:Math.min(45,Math.max(0,-this.vel.y-TUNE.fallSafe)*1.7); this.slam=false; this.mode='ground'; this.cut(); if(fall>4&&this.hurtT<=0&&this.hp>0){ this.hp-=fall; this.sinceHurt=0; tell('ตกแรงไป ให้ม้ารับ หรือปัดลงก่อนถึงพื้น',2); SND.hit(1); if(this.hp<=0) lose('ตกลงมาตาย'); } this.sp.hipY.v=Math.max(-9,this.vel.y*.35); FX.burst(this.pos,hard?16:6,L_().ground,hard?6:3,.16,.6,.5); if(hard){ cam3.shake(.35); FX.ring(this.pos,.3,4,.35,0xfff0d0); } SND.thud(hard?.5:.15); this.vel.y=0; } }
  doLunge(dt){ const u=this.lunge; u.t+=dt; if(u.kind) return Weapons.lunge(this,u,dt); const d=u.w.pos.clone().sub(this.pos), l=d.length(), dir=d.multiplyScalar(1/l); u.v=Math.min(u.v,Math.min(100,36+11*G.s)); let go=dir; if(u.n&&u.t<.8&&dir.dot(u.n)<.1) go=unit(add(reject(dir,u.n),UP,.25)); /* มีเนื้อขวาง อ้อมผิวไป */ this.vel.copy(go).multiplyScalar(u.v); this.turn(unit(flat(go),this.fwd),dt,30); this.pos.addScaledVector(go,Math.min(l,u.v*dt)); this.pos.y=Math.max(0,this.pos.y); this.att=Math.max(this.att,.55); u.n=l>1.8+.4*G.s&&u.t<.8?this.pushOut(.4):null;
    if(l<1.3+.28*G.s||u.t>1.5){ this.lunge=null; this.mode='air'; this.att=.62; const god=this.can('god')&&u.power.c>.5, away=unit(u.w.pos.clone().sub(u.w.b.a.clone().lerp(u.w.b.b,.5))); if(god){ this.noAtt=.45; this.pierce=true; this.vel.copy(dir).multiplyScalar(u.v*.8).addScaledVector(UP,8); } else { this.noAtt=.3; this.vel.copy(away).multiplyScalar(5).addScaledVector(UP,u.w.pos.y>3?9:5); } this.spin=1; if(u.t<=1.5||l<4) this.connect(u.w,u.power); } }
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
    A.th+=((swing||this.lunge||this.charging&&!climb||X.two?1:0)*(horse||Weapons.freeHands(this)?0:1)-A.th)*damp(18,dt); const big=1.2+.3*strk+(this.att>0?.25:0); A.big+=(big-A.big)*damp(20,dt); const axd=unit(S.axe.x,UP), pts=[], tip=[]; let grip;
    for(const i of [1,0]){ const s=i?1:-1, sh=add(ch,rot(V(s*.27,-.05,0),qB)), ht=reach[2+i]; if(!i&&A.th>.01) ht.lerp(add(grip,axd,-.18*A.big),A.th); const v=add(ht,sh,-1).normalize(), [e,h]=ik(sh,ht,.33,.33,V(s*.35,-.3-v.z,v.y-.2).lerp(V(s,.3,-.1),flatK)); seg(m.arm[i][0],sh,e); seg(m.arm[i][1],e,h); if(i) grip=h; tip[i]=h;
      const hp=add(H,rot(V(s*.11,-.06,0),qH)), ft=add(reach[i],V(0,.07,0)), l=add(ft,hp,-1).normalize(), [k,a]=ik(hp,ft,.46,.46,V(s*(.12+X.knee),l.z,-l.y+.02).lerp(V(s,.25,.1),flatK)); seg(m.leg[i][0],hp,k); seg(m.leg[i][1],k,a); A.fp[i]+=(pit[i]-A.fp[i])*damp(sv>4?34:18,dt); const qF=Q(A.fp[i],run<.5&&!air&&!climb?s*.25:0,0); m.foot[i].quaternion.copy(qF); m.foot[i].position.copy(a).add(rot(V(0,-.02,.08),qF)); pts.push(e,k,add(a,V(0,.03,0))); }
    { const z=unit(reject(S.bl.x,axd),unit(reject(V(0,.3,1),axd))), x=V().crossVectors(axd,z); this.axe.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axd,z)); this.axe.position.copy(grip); this.axe.scale.setScalar(A.big); }
    /* ขวดยา อยู่ในมือซ้าย ปากขวดหันเข้าหาปาก */
    if(this.flask.visible=A.dk>.04){ const n=unit(add(A.mouth,tip[0],-1),UP).lerp(UP,1-X.sip).normalize(); this.flask.quaternion.setFromUnitVectors(UP,n); this.flask.position.copy(tip[0]).addScaledVector(n,.03); this.flask.scale.setScalar(sm(0,.4,A.dk)); }
    if(A.fa){ const c=Math.cos(A.fa), s=Math.sin(A.fa); M.multiply(new T.Matrix4().makeTranslation(0,pv,0)).multiply(new T.Matrix4().makeRotationX(A.fa)).multiply(new T.Matrix4().makeTranslation(0,-pv,0)); let lo=1e9; if(air){ pts.push(H,ch,hd,m.hair.position); pts.forEach((p,i)=>{ lo=Math.min(lo,p.clone().applyMatrix4(M).y-(i<6?.1:.2)); }); lo=Math.min(0,lo); } else { const f2=A.fa+Math.sign(A.fa)*Math.min(.22,Math.abs(A.fa)*.8,(TAU-Math.abs(A.fa))*.8), c2=Math.cos(f2); lo=Math.min(this.low(V(0,c,-s))+pv*(1-c),this.low(V(0,c2,-Math.sin(f2)))+pv*(1-c2)); if(lo>0) lo*=Math.min(1,Math.min(Math.abs(A.fa),TAU-Math.abs(A.fa))*2.5); } A.lo+=(lo-A.lo)*damp(air?45:lo<A.lo?85:60,dt); M.setPosition(add(V().setFromMatrixPosition(M),air?UP:up,-A.lo)); }
    else if(!air&&!climb&&!horse&&(flatK>0||A.tuck>.05||A.lo<-.002)){ const lo=Math.min(0,this.low(UP)); A.lo=lo<A.lo?lo:A.lo+(lo-A.lo)*damp(30,dt); M.setPosition(add(org,up,-A.lo)); } else A.lo=0;
    g.matrixWorldNeedsUpdate=true; const gl=Math.max(st/5*.45,strk*(strk>=.98?.8+.2*Math.sin(t*40):.7)); this.blade.material.emissive.setRGB(gl*.1,gl*.9,gl*.8); g.updateMatrixWorld(true);
    // รอยฟัน: เก็บตามเวลาในเกม สโลว์แล้วไม่หด และจางเองที่หาง
    const tr=this.trail, now=[...Weapons.edge(this),this.lunge||this.spin>.3||swing&&this.att<.9&&this.att>.25?1:0]; if(cut) tr.forEach(q=>{ q[0].copy(now[0]); q[1].copy(now[1]); q[2]=0; }); A.heat+=(now[2]-A.heat)*(now[2]>A.heat?1:damp(11,dt)); A.tt+=dt; if(A.tt>=.0105){ A.tt=0; tr.pop(); tr.unshift(now); } else tr[0]=now; let hot=0; tr.forEach((q,i)=>{ hot+=q[2]; const k=(1-i/(tr.length-1))*q[2]*A.heat; q[3]=q[0].clone().lerp(q[1],k); }); const mid=(n,i)=>{ const p=j=>tr[clamp(j,0,tr.length-1)][n]; return p(i).clone().add(p(i+1)).multiplyScalar(.5625).addScaledVector(p(i-1),-.0625).addScaledVector(p(i+2),-.0625); }; tr.forEach((q,i)=>{ this.trailR.set(i*2,q[0],q[3]); if(i<tr.length-1) this.trailR.set(i*2+1,mid(0,i),mid(3,i)); }); this.trailR.done(); this.trailR.m.visible=hot>0&&A.heat>.06; this.trailR.m.material.color.set(st>2?0x7ffff0:0xffffff);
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

/* ───────── 8 กล้อง: นิ่ง=แคบ เร็ว=กว้าง ปรับเอง หันเองด้วยนิ้วได้ ───────── */
/* ช่องมองทะลุ: ทุกอย่างที่อยู่ระหว่างกล้องกับตัวเราจะโปร่งเป็นจุดๆ รอบตัวเรา (ยักษ์ บ้าน เสา ม้า ต้นไม้ เนิน) ทำในตัวระบายสีของการ์ดจอ ไม่ต้องไล่ทีละชิ้น
   วัสดุที่ไม่อยากให้โปร่ง: Cut.skip(root) / ShaderMaterial ที่เขียนเอง: ใส่ Cut.pars ก่อน main, Cut.main บรรทัดแรกใน main, และ Object.assign(uniforms,Cut.uni) */
const Cut=(()=>{ const h={x:0,y:0,z:1,w:1}, e={x:0,y:0,z:0,w:0}, p={x:0,y:0,z:0,w:0}, uni={lmH:{value:h},lmE:{value:e},lmP:{value:p}};
  const pars=`\n#ifndef NOCUT\nuniform highp vec4 lmH; uniform highp vec4 lmE; uniform highp vec4 lmP;\n#endif\n`, main=`
#ifndef NOCUT
  { highp float lmD=1./gl_FragCoord.w; if(lmD<lmE.x){ highp vec2 lmQ=gl_FragCoord.xy-lmH.xy; highp vec2 lmN=lmQ*lmH.zw; float lmA=smoothstep(1.,.5,dot(lmN,lmN))*smoothstep(lmE.x,lmE.x-.3,lmD);
    lmA*=smoothstep(.05,.3,lmP.w+lmD*(lmP.x*lmQ.x+lmP.y*lmQ.y+lmP.z)); lmA=max(lmA,smoothstep(lmE.z,lmE.z*.55,lmD))*lmE.y;
    if(lmA>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.96+.02) discard; } }
#endif
`;
  for(const k of ['lambert','basic','toon','phong','standard']){ const l=T.ShaderLib[k]; Object.assign(l.uniforms,uni); l.fragmentShader=l.fragmentShader.replace('void main() {',pars+'void main() {'+main); }
  const no=m=>{ if(!m||m.defines?.NOCUT) return; (m.defines||={}).NOCUT=1; m.needsUpdate=true; }, skip=o=>o.traverse(m=>[].concat(m.material||[]).forEach(no)); no(ground.material); no(sky.material);
  const c=V(), q=V(), r=V(), u=V(), f=V(); let on=0, R=1.5, n=0, sz=new T.Vector2();
  return { uni, pars, main, skip, cover:0, hh:false,
    /* ม้าไม่ยืนบังภาพ: ฉากล้มซ่อนไปเลย ตอนเล่นซ่อนเมื่อมายืนใกล้หน้ากล้องกว่าตัวเรามาก */
    horse(){ if(!P||!Horse.ink) return; const cut=state==='cut'||state==='wait'; if(cut) this.hh=true; else if(Horse.mounted||state!=='play') this.hh=false; else { const a=cam.position.distanceTo(P.pos), b=cam.position.distanceTo(Horse.pos); this.hh=b<a*(this.hh?.75:.6)&&b<14; } for(const o of Horse.ink) o.visible=!this.hh; },
    /* w,h = ขนาดภาพจริงเป็นพิกเซล */
    update(dt=0,w,h2){ if(!w){ ren.getDrawingBufferSize(sz); w=sz.x; h2=sz.y; } const live=state==='play'&&P.g.visible&&!P.ult; on=live?1:0; this.horse(); if(n--<=0&&P){ skip(P.g); n=90; } // อาวุธที่เพิ่งหยิบก็ไม่โปร่ง
      R+=((this.cover?3:1.55)*(P.mode==='body'?1.15:1)-R)*damp(this.cover?7:3,dt); this.cover=0; /* block() ตั้งใหม่ทุกภาพ */ e.y=on; if(!on){ e.x=0; return; } cam.updateMatrixWorld(); const m=cam.matrixWorld.elements; r.set(m[0],m[1],m[2]); u.set(m[4],m[5],m[6]); f.set(-m[8],-m[9],-m[10]);
      c.copy(P.pos).addScaledVector(P.up,.95); q.subVectors(c,cam.position); const d=Math.max(.5,q.dot(f)), t=Math.tan(cam.fov*Math.PI/360), k=h2/2/t; h.x=w/2+q.dot(r)/d*k; h.y=h2/2+q.dot(u)/d*k; h.z=d/(k*R); h.w=d/(k*(R+.35)); e.x=d-(P.mode==='horse'?.4:.15); e.z=Math.min(1.5,d*.3);
      // พื้นที่เรายืนอยู่ห้ามทะลุ ยกเว้นกล้องอยู่อีกฝั่งของพื้นนั้น
      const g=c.copy(cam.position).sub(P.pos).dot(P.up); if(g>.4){ p.x=r.dot(P.up)/k; p.y=u.dot(P.up)/k; p.z=f.dot(P.up)+(h.x-w/2)*p.x+(h.y-h2/2)*p.y; p.w=g-.02; } else { p.x=p.y=p.z=0; p.w=9; } } }; })();
const cam3={ yaw:Math.PI,pitch:-.05,look:V(),dist:5,tr:0,fov:50,hold:0,ease:1,roll:0,yv:0,pv:0,lift:0,dodge:0,want:0,dn:0,px:0,py:0,vx:0,vy:0,grip:false,n:V(0,1,0),from:null,
  shake(x){ this.tr=Math.min(1.5,Math.max(this.tr,x)); },
  /* นิ้วลาก (หน่วย = จุดบนจอสูง 400): หมุนตามแบบนุ่ม ปล่อยแล้วไหลต่อนิดเดียว จากนั้นกล้องอัตโนมัติไม่ยุ่ง 2.5 วิ */
  drag(dx,dy){ this.px-=dx*.0082; this.py-=dy*.006; this.vx-=dx*.0082; this.vy-=dy*.006; this.hold=2.5; this.ease=0; this.yv=this.pv=0; },
  fling(){ this.px+=clamp(this.sx||0,-7,7)*.075; this.py+=clamp(this.sy||0,-4,4)*.05; this.sx=this.sy=0; },
  hand(dt){ const g=damp(18,dt); this.sx=lerp(this.sx||0,this.vx/Math.max(dt,.001),damp(20,dt)); this.sy=lerp(this.sy||0,this.vy/Math.max(dt,.001),damp(20,dt)); this.vx=this.vy=0; const k=damp(26,dt); this.yaw+=this.px*k; this.px-=this.px*k; const p=this.pitch+this.py*k; this.pitch=clamp(p,-1.2,1.05); this.py-=this.py*k; if(p!==this.pitch) this.py=0; },
  snap(){ const d=G.pos.clone().sub(P.pos); this.yaw=Math.atan2(d.x,d.z); this.pitch=-.15; this.yv=this.pv=this.dodge=this.hold=this.roll=this.px=this.py=this.want=0; this.ease=1; this.n.copy(P.up); this.look.copy(P.pos).y+=1.25; const f=this.from; this.from=null; for(let i=0;i<50;i++) this.follow(.05); this.from=f; },
  /* กล้องถอยไปทาง d ได้ไกลแค่ไหนก่อนชนอะไร (r = ระยะเผื่อ, hardOnly = นับแต่ของแข็งในฉาก ไม่นับยักษ์) */
  clear(p,d,max,r,hardOnly){ let t=.35; const q=V(); for(let i=0;i<24&&t<max;i++){ q.copy(p).addScaledVector(d,t); let m=1e9; for(const s of surfs) if(!hardOnly||!s.giant) m=Math.min(m,s.dist(q)); if(hardOnly) m=Math.min(m,this.house(q)); if(m<r*Math.min(1,.45+t*.25)) return t; t+=Math.max(.12,m-r*.5); } return max; },
  house(q){ let m=1e9; if(q.y<8&&(!Open.on||Open.vil)) for(const h of World.houses) if(h.alive){ const x=q.x-h.pos.x, z=q.z-h.pos.z; m=Math.min(m,Math.max(Math.sqrt(x*x+z*z)-3.5*h.s,q.y-6.2*h.s)); } return m; },
  ways:[[0,0],[.5,0],[-.5,0],[.8,0],[-.8,0],[0,-.5],[0,.45],[.6,-.4],[-.6,-.4]],
  at(yaw,pitch){ return V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)); },
  follow(dt){ this.hold-=dt; const v=P.vel, sp=P.speed, free=Open.idle, toG=free?this.at(this.yaw,0).multiplyScalar(70):Pack.frame(add(G.pos,UP,G.dead?1:G.B.torso.b.y*.8).sub(P.pos)), on=P.mode==='body', air=P.mode==='air', hr=P.mode==='horse', gh=flat(toG).length(), s=free?1:G.s, rope=!!P.roping; this.n.lerp(P.up,damp(3,dt)); this.hand(dt);
    const man=this.hold>0||input.R?.k==='look'; if(input.R?.k==='look') this.hold=2.5; if(!man&&this.ease<1&&sp>1) this.ease=Math.min(1,this.ease+dt/1.6);
    // 1 อยากมองไปทางไหน: dz = ช่วงที่ยอมให้เอียงได้โดยไม่หมุน จะได้ไม่เวียนหัวตอนวิ่งวน
    let want, dz=.24, gain=2.3, cap=1.6;
    if(on){ const up=this.n.y; want=this.n.clone().multiplyScalar(-1).addScaledVector(unit(P.tv,V()).multiplyScalar(sm(1,9,sp)),.4); want.y-=.12; if(up>.45) want.addScaledVector(flat(this.dir()).normalize(),1.1*sm(.45,.8,up)).addScaledVector(UP,.35*sm(.45,.8,up)); dz=.45; gain=1.9; cap=1.7; }
    else if(free){ const h=flat(v), l=h.length(), e=l>.5?wrap(Math.atan2(h.x,h.z)-this.yaw):0; want=this.at(this.yaw+(Math.abs(e)>2.4?0:e),0); want.y=air?clamp(v.y/60,-.3,.15)-.1:-.17; dz=.06; gain=(hr?1.5:1)*sm(1,9,l); cap=1.5; }
    else { want=unit(flat(toG)).addScaledVector(flat(v),air?1/40:0); want.y=air?clamp(toG.y/Math.max(8,gh),-.9,.6)*.45+clamp(v.y/60,-.3,.12)-.12:-.17-.05*sm(1.5,4,s); if(flat(want).length()<.25) want=this.dir(); gain*=on||air?1:Math.max(.15,sm(.4,2.2,gh/s)); if(rope){ gain=3; cap=2.2; } }
    if(P.lunge){ want=unit(P.lunge.w.pos.clone().sub(P.pos)); want.y=clamp(want.y,-.75,.45); gain=2.6; cap=2.2; } want=unit(want,this.dir()); const hz=Math.hypot(want.x,want.z);
    // 2 ระยะ: ใกล้ยักษ์ตัวใหญ่ถอยออกและยกสูงขึ้น
    const q=sm(6,46,sp)*(hr?.35:1), far=sm(1,11,sp), tall=on||G.dead||free?0:sm(.45,1.1,(G.B.head.b.y-1)/Math.max(4,gh)), big=Math.min(s,4); let dist=lerp(lerp(TUNE.camIdle,TUNE.camRun,far),TUNE.camMax,q)+(free?0:P.mode==='held'?s*2.2:on?1.2+big*1.05:big*(.35+.55*tall))+(hr?1.2:0)+(rope?3:0), fov=lerp(lerp(TUNE.fovIdle+8*tall,TUNE.fovRun,far),TUNE.fovMax,q)+Pack.wide; if(P.charging){ fov-=5*P.charge; dist-=.6*P.charge; } this.fov=lerp(this.fov,fov,damp(fov>this.fov?4:2.2,dt));
    const c=add(add(P.pos,P.up,1.25),v,.035*sm(2,9,this.dist)); this.look.lerp(c,damp(13,dt)); const slack=clamp(this.dist*.2,.35,2.2); if(this.look.distanceTo(c)>slack) this.look.sub(c).setLength(slack).add(c);
    let ty=hz>.12?Math.atan2(want.x,want.z):this.yaw, tp=clamp(Math.asin(clamp(want.y,-1,1)),on?-.95:-.8,on?.7:.5);
    // 3 โดนบังนานเกินครึ่งวิ ค่อยอ้อมไปด้านที่โล่งกว่า (ระหว่างนั้นช่องมองทะลุช่วยอยู่แล้ว)
    if(!man&&(this.dn-=dt)<=0){ this.dn=.12; let bs=-9,bo=0; const D=Math.min(dist,14); this.ways.forEach(([y,x],i)=>{ const sc=this.clear(this.look,this.at(ty+y,clamp(tp+x,-1.2,1)).negate(),D,.7)/D-Math.hypot(y,x)*.34+(i===this.dodge?.22:0); if(sc>bs){ bs=sc; bo=i; } }); if(bo===this.dodge) this.want=0; else if((this.want+=.12)>.45){ this.dodge=bo; this.want=0; } }
    if(!on||hz>.3) ty+=this.ways[this.dodge][0]; tp=clamp(tp+this.ways[this.dodge][1],-1.15,1);
    // 4 หมุนเอง: เร่งและเบรกนุ่ม มีเพดานความเร็ว ใกล้พอแล้วหยุด
    let e=wrap(ty-this.yaw); if(Math.abs(e)>2.7&&Math.abs(this.yv)>.2) e=Math.abs(e)*Math.sign(this.yv); const out=Math.sign(e)*Math.max(0,Math.abs(e)-dz)+e*.12, k=this.ease*this.ease;
    if(man){ this.yv*=1-damp(20,dt); this.pv=0; } else { const tv=clamp(out*gain*Math.sqrt(sm(.12,.5,hz)),-cap,cap)*k; this.yv+=(tv-this.yv)*damp(5,dt); this.pv+=(clamp((tp-this.pitch)*2.2,-1,1)*k-this.pv)*damp(6,dt); this.yaw+=this.yv*dt; this.pitch+=this.pv*dt; }
    // 5 ถอยกล้องออก: เสา บ้าน เนิน ดันกล้องเข้ามา แขนขายักษ์ไม่ดันแต่จะโปร่งแทน
    const back=V(), place=l=>{ back.copy(this.look).addScaledVector(this.dir(),-l); back.y=Math.max(.6,back.y); return back; }; place(dist).sub(this.look); const full=back.length(), bd=back.clone().multiplyScalar(1/full), keep=Math.min(full,4.6), soft=Math.max(keep,this.clear(this.look,bd,full,.8,true)); this.dist=lerp(this.dist,soft,damp(soft<this.dist?11:2.2,dt)); this.dist=Math.min(this.dist,full);
    const pos=add(this.look,bd,this.dist), nn=V(); for(let k=0;k<3;k++){ let m=.5,b=null; for(const f of surfs) if(!f.giant){ const x=f.dist(pos); if(x<m){ m=x; b=f; } } if(!b) break; b.dist(pos,nn); pos.addScaledVector(nn,.52-m); } pos.y=Math.max(.5,pos.y); cam.position.copy(pos); this.block(pos,dt);
    // 6 เงยให้เห็นหัวยักษ์ โดยตัวเองอยู่ช่วงล่างของจอเสมอ
    const aim=bd.clone().negate(), ap=Math.asin(clamp(aim.y,-1,1)), half=this.fov*Math.PI/360, hd=G.B.head.b.clone().sub(pos), he=Math.atan2(hd.y+.9*s,flat(hd).length()), near=clamp((this.dist-2)/5.5,.3,1), low=k=>Math.atan(k*near*Math.tan(half)), see=free?0:sm(-.2,.4,flat(hd).normalize().dot(flat(aim).normalize()));
    if(man){ const x=Math.max(0,this.pitch-ap-.02); if(x>0||this.up_) this.lift=lerp(this.lift,clamp(x+low(.25),low(.1),low(.8)),damp(9,dt)); this.up_=x>0; } else this.lift=lerp(this.lift,G.dead?0:clamp((he-ap-half*.8)*see,low(on?.12:air?.16:.26),low(on?.3:air?.42:.6)),damp(2.6,dt)*(.15+.85*k));
    const lat=v.dot(V(-Math.cos(this.yaw),0,Math.sin(this.yaw))); this.roll=lerp(this.roll,clamp(lat*.004,-.12,.12)*(air?1:.3)*(man?.3:1),damp(4,dt)); cam.up.set(0,1,0); cam.lookAt(add(pos,this.at(Math.atan2(aim.x,aim.z),Math.min(1.45,ap+this.lift)),8)); cam.rotateZ(-this.roll);
    if(this.from){ const o=this.from; o.t+=dt/.8; const k=sm(0,1,o.t); cam.position.lerpVectors(o.p,cam.position.clone(),k); cam.quaternion.copy(o.q.clone().slerp(cam.quaternion,k)); if(cam.fov!==this.fov||k<1){ cam.fov=lerp(o.f,this.fov,k); cam.updateProjectionMatrix(); } if(k>=1) this.from=null; const f=this.fov; this.fov=cam.fov; this.finish(dt); this.fov=f; return; }
    this.finish(dt); },
  /* มีอะไรคั่นกลางไหม: ยักษ์ทุกตัวโปร่งทั้งท่อน ของอื่นเปิดช่องมองทะลุให้กว้างขึ้น */
  block(pos,dt){ let hit=false; for(const g of Pack.list.length?Pack.list:[G]) if(!g.dummy&&!g.dead) hit=g.seeThrough(this.look,pos,dt)||hit; if(!hit){ const d=pos.clone().sub(this.look), l=d.length(); hit=this.clear(this.look,d.multiplyScalar(1/l),l,.3,true)<l-.1; } this.cT=hit?.35:Math.max(0,(this.cT||0)-dt); Cut.cover=this.cT>0?1:0; },
  dir(){ return V(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch)); },
  shot(pos,look,fov,dt,k){ if(k===undefined) cam.position.copy(pos); else cam.position.lerp(pos,damp(k,dt)); cam.position.y=Math.max(.5,cam.position.y); cam.up.set(0,1,0); cam.lookAt(look); this.fov=fov; this.finish(dt); },
  finish(dt){ this.tr=Math.max(0,this.tr-dt*1.6); const a=this.tr*this.tr*(calm?.2:1); if(a>0){ cam.rotateX(Math.sin(rt*71)*.03*a); cam.rotateY(Math.sin(rt*83+1)*.03*a); cam.rotateZ(Math.sin(rt*59+2)*.025*a); } if(Math.abs(cam.fov-this.fov)>.02){ cam.fov=this.fov; cam.updateProjectionMatrix(); } Cut.update(dt); } };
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
    const p=this.pt(e), o={id:e.pointerId,x:p.x,y:p.y,sx:p.x,sy:p.y,t,k:'wait',path:[[p.x,p.y,t]]}; if(state!=='play'){ this.R=this.R||o; return; } if(p.x<view.w*.45){ if(!this.L) this.L=o; } else if(!this.R) this.R=o; },
  hold(o){ o.k='charge'; if(Weapons.gesture('hold',{o})) return; P.charging=true; P.charge=0; },
  flick(o,dx,dy,l){ if(o.k==='charge'){ P.charging=false; P.charge=0; } o.k='swipe'; P.swipe(dx/l,-dy/l); },
  move(e){ const p=this.pt(e); if(state==='play'&&!this.L&&this.ids.has(e.pointerId)&&this.R?.id!==e.pointerId&&p.x<view.w*.45) this.L={id:e.pointerId,sx:p.x,sy:p.y}; // นิ้วที่วางรอไว้ก่อนเริ่มด่าน ใช้วิ่งต่อได้เลย
    if(this.L&&this.L.id===e.pointerId){ const o=this.L, R=Math.min(view.h*.125,66); let dx=p.x-o.sx, dy=p.y-o.sy, l=Math.hypot(dx,dy); if(l>R){ o.sx+=dx*(1-R/l); o.sy+=dy*(1-R/l); dx*=R/l; dy*=R/l; } const dz=R*.12, q=l<=dz?0:Math.min(1,(Math.min(l,R)-dz)/(R*.68-dz))/Math.min(l,R); this.stick.x=dx*q; this.stick.y=-dy*q; } // ขยับนิดเดียวไม่นับ ลากราว 2 ใน 3 = เต็มความเร็ว
    else if(this.R&&this.R.id===e.pointerId){ const o=this.R, dx=p.x-o.sx, dy=p.y-o.sy, l=Math.hypot(dx,dy), age=this.now(e)-o.t; if(state==='play'){ o.path.push([p.x,p.y,this.now(e)]); this.looks(o,dx,dy,l,age); if(Weapons.track(o,dx,dy,l,age)){} else if(o.k==='look') cam3.drag((p.x-o.x)*400/view.h,(p.y-o.y)*400/view.h); else if(o.k!=='swipe'&&l>this.flickD()&&age<.3&&(o.k!=='charge'||this.pace(o)>view.h*.85)) this.flick(o,dx,dy,l); else if(o.k==='wait'&&age>=.3) this.hold(o); else if(o.k==='charge'&&!Weapons.gesture('drag',{o,dx,dy,mx:p.x-o.x,my:p.y-o.y})) cam3.drag((p.x-o.x)*400/view.h,(p.y-o.y)*400/view.h); } o.x=p.x; o.y=p.y; } },
  up(e){ const off=/cancel/.test(e.type); SND.on(); if(!off) this.move(e); this.ids.delete(e.pointerId); if(this.L&&this.L.id===e.pointerId){ this.L=null; this.stick.x=this.stick.y=0; }
    else if(this.R&&this.R.id===e.pointerId){ const o=this.R; this.R=null; if(off){ P.charging=false; P.release(); return; } const dx=o.x-o.sx, dy=o.y-o.sy, l=Math.hypot(dx,dy), age=this.now(e)-o.t; if(state!=='play'){ menuTouch(dx,dy); return; }
      if(Weapons.track(o,dx,dy,l,age,true)){ P.release(); return; } if(o.k==='look'){ cam3.fling(); P.release(); done('look'); return; }
      if(o.k!=='swipe'&&l>this.flickD()*.55&&l/Math.max(age,.02)>view.h&&age<.3) this.flick(o,dx,dy,l); // ปัดสั้นแต่ไว ก็นับเป็นปัด
      if(o.k==='charge') cam3.fling(); if(o.k==='swipe') P.release(); else P.strike(o.k==='charge'&&age>.2?P.charge:0); } },
  /* ความเร็วนิ้วช่วงท้าย (จุดต่อวินาที) */
  pace(o){ const a=o.path, e=a[a.length-1], n=a.length, v=(b,m)=>Math.hypot(e[0]-b[0],e[1]-b[1])/Math.max(m,e[2]-b[2]); if(n<2) return 0; let i=n-2; while(i>0&&e[2]-a[i][2]<.05) i--; return Math.max(v(a[i],.012),v(a[n-2],.018)); },
  /* ลากช้าก่อนเริ่มชาร์จ = หันกล้อง ถ้าเริ่มช้าแล้วสะบัดทันทีก็ยังนับเป็นปัด */
  looks(o,dx,dy,l,age){ if(P.mode==='held') return; if(!o.mt&&l>6) o.mt=age; if(o.k==='charge'&&o.mt<.15&&age<.4&&l>this.flickD()*.6&&this.pace(o)<view.h*.85&&P.weapon!=='wings'&&!Weapons.S.swap&&!Weapons.S.pull&&!Weapons.wantsFan(dx,dy)){ P.charging=false; P.charge=0; o.k='look'; } if(o.k==='wait'&&o.path.length>2&&l>this.flickD()*.6&&l/Math.max(age,.02)<view.h*.95&&this.pace(o)<view.h*.85&&!Weapons.wantsFan(dx,dy)){ o.k='look'; cam3.drag((o.x-o.sx)*400/view.h,(o.y-o.sy)*400/view.h); } else if(o.k==='look'&&age<.24&&l>this.flickD()&&this.pace(o)>view.h*1.7) o.k='wait'; },
  tick(){ const o=this.R; if(state==='play'){ if(o) Weapons.tick(o,this.now()); if(o&&o.k==='wait'&&this.now()-o.t>.17&&Math.hypot(o.x-o.sx,o.y-o.sy)<this.flickD()){ const l=Math.hypot(o.x-o.sx,o.y-o.sy); if(l>this.flickD()*.3&&P.mode!=='held'&&this.now()-o.path[o.path.length-1][2]<.08&&!Weapons.wantsFan(o.x-o.sx,o.y-o.sy)) o.k='look'; else this.hold(o); } else if((o&&o.k==='charge'||this.keys.j)&&!P.charging&&P.hurtT<=0&&!P.lunge&&!Weapons.noCharge()) P.charging=true; // โดนตีแล้วนิ้วยังกดอยู่ ชาร์จต่อเอง
      if(P.can('god')&&P.charging&&P.mode!=='ground'&&P.charge>.3) done('god'); }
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
const timeScaleNow=()=>{ if(state==='cut') return cutScale; if(slowT>0) return slowV; if(state==='play'&&P.can('god')&&P.charging&&P.mode!=='ground'&&P.flow>1) return .32; return 1; };
let cutScale=1; // คำใบ้ การ์ด และหน้าจออยู่ใน ui.js
function setup(n){ level=n; const L=L_(); if(G) G.dispose(); traps.forEach(t=>scene.remove(t.o)); traps=[]; paintSky(L.sky); ground.material.color.set(L.ground); P=P||new Player(); P.stand=false; G=new Giant(L); surfs=[...G.list,...pillars]; P.reset(V(0,0,-Math.max(17,L.H*.95))); World.setup(L); Tools.setup(); Horse.setup(); Weapons.setup(); Gore.setup(); Beasts.setup(); Pack.setup(); Open.setup(); Rope.setup(); Allies.setup(); Tree.setup(); G.yaw=Math.PI; cam3.snap(); slowT=0; UI.setup(); Toon.setup(); save(); }
function show(id,v){ $(id).style.opacity=v?1:0; $(id).style.visibility=v?'visible':'hidden'; } function card(h,...p){ if(h){ $('card').children[0].textContent=h; $('card').children[1].replaceChildren(...p.map(t=>Object.assign(document.createElement('span'),{textContent:t}))); } show('card',!!h); }
function titleText(){ const L=L_(); document.querySelector('#title .lv').textContent=`ด่าน ${level+1} จาก ${LEVELS.length}: ${L.name} สูง ${L.H} เมตร`; }
function toTitle(){ state='title'; stage.classList.remove('cine'); card(''); show('hud',0); setup(level); titleText(); show('title',1); show('black',0); input.clear(); }
function blink(fn){ show('black',1); setTimeout(()=>{ fn(); show('black',0); },320); }
function menuTouch(dx,dy=0){ if(state==='title'){ if(Math.abs(dy)>40&&Math.abs(dy)>Math.abs(dx)) return; if(Math.abs(dx)>40){ setup((level+(dx<0?1:LEVELS.length-1))%LEVELS.length); titleText(); } else intro(); } else if(state==='lost') UI.touch(); else if(state==='intro'&&ct>.6) play(); else if(state==='cut'&&cutN==='end'&&ct>1){ const last=level===LEVELS.length-1; state='wait'; blink(()=>{ if(state!=='wait') return; if(last){ level=0; toTitle(); } else { setup(level+1); intro(); } }); } }
function play(){ state='play'; show('title',0); show('black',0); stage.classList.remove('cine'); card(''); show('hud',1); input.clear(); cam3.snap(); }
/* คัตซีนจบด่าน 3 ช็อต: ฟันช้า → ยักษ์ล้มมุมกว้าง → ยืนบนซาก */
let shotV=null;
function win(){ if(Pack.fall(G)) return; for(const k in G.meshes) G.setFade(G.meshes[k],false); state='cut'; ct=0; cutN='slash'; cutScale=.06; $('white').style.opacity=.9; stage.classList.add('cine'); show('hud',0); $('hint').style.opacity=0; $('ghost').style.opacity=0; tellT=0; input.clear(); Weapons.drop(); const w=G.weak[4]; G.dead=true; G.dt=0; G.stag=0; G.knee=G.fell=false; G.act={k:'dead',t:0}; if(G.boulder){ scene.remove(G.boulder.o); G.boulder=null; } P.mode='cine'; P.lunge=null; P.line=null; P.charging=false; P.stand=false; P.hurtT=0; P.spin=1; P.att=.75; const out=unit(w.pos.clone().sub(w.b.a.clone().lerp(w.b.b,.3))), sd=G.side, free=k=>cam3.clear(w.pos.clone().addScaledVector(out,1.2),unit(add(out,sd,k)),9,.5), k=free(.5)>=free(-.5)?1:-1; sd.multiplyScalar(k); const o=w.pos.clone().addScaledVector(out,1.2), see=u=>[.4,.1].reduce((n,q)=>n+cam3.clear(o,unit(add(add(out,sd,q),UP,u)),7,.35),0); shotV={out,sd,up:see(.22)>=see(.8)-1.5?.22:.8};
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
  if(!shotV.told&&ct>.9){ shotV.told=true; const L=L_(), nx=LEVELS[level+1], sp=`เร็วสุด ${Math.round(P.stats.top*3.6)} กม./ชม.`; card(`ล้ม${L.name}แล้ว`,...[UI.saved(UI.last)].filter(Boolean),`เวลา ${Math.round(P.stats.t)} วินาที ${sp}`,Weapons.dropText()||(nx?'ยักษ์ตัวต่อไปรออยู่':'ล้มครบทุกตัวแล้ว'),nx?'แตะเพื่อไปต่อ':'แตะเพื่อกลับหน้าแรก'); SND.ding(); } }
const save=()=>{ try{ localStorage.setItem('giant-level',level); }catch{} };

