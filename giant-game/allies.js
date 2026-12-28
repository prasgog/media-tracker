/* เพื่อนช่วยสู้: ไผ่ (ธนู ล่อสายตา) ป่าน (เชือก ดึงขาให้เซ) บุญหาบ (หาบของ โยนยา มีโล่ดีดเราขึ้นฟ้า)
   กติกา: มากลางศึกตามเหตุ ไม่มาพร้อมกันทุกครั้ง / ตีได้แค่ถลอก ไม่เคยลด cap / เปิดช่องได้ทุก 40 วิ / ล้มได้ เราไปยืนข้างๆ เพื่อพยุง ไม่ตายถาวร
   สมองอยู่ใน update() ท่าทางคิดครั้งเดียวต่อภาพใน draw() ทั้งสามคนวาดด้วยสองคำสั่งวาด */
const ALLY={ cap:[1,2,2,2], first:14, gap:22, run:10.5, chip:.004, chipFloor:.5, bait:4.5, baitCd:17, open:40, stun:2, reviveR:2.7, reviveT:1.1, selfUp:32, heal:30, healCd:26, heals:3, stockCd:34, dodge:.72, big:1.14,
  who:{ bow:{ n:'ไผ่', hi:'ไผ่มาช่วยแล้ว! ธนูล่อสายตามันได้', c:[0x5fae3a,0x2f5d2c,0xe8b88a,0xffd84a,0x7a4a22] },
    rope:{ n:'ป่าน', hi:'ป่านมาช่วยแล้ว! เชือกดึงขามันให้เซ', c:[0x3f6fe0,0x22336e,0xb87850,0xffffff,0xf0d890] },
    port:{ n:'บุญหาบ', hi:'บุญหาบมาช่วยแล้ว! มีทั้งยาและของ', c:[0xe85a9a,0x6a2f6a,0xd89a70,0xfff2d0,0xffc23a] } } };
const Allies=(()=>{
  const NB=29, NG=72, body=new T.InstancedMesh(BOX,mat(0xffffff),NB*3), glo=new T.InstancedMesh(BOX,glow(0xffffff,{fog:false}),NG), m0=new T.Matrix4().makeScale(0,0,0), mM=new T.Matrix4(), mI=new T.Matrix4(), mT=new T.Matrix4(), q0=new T.Quaternion(), q1=new T.Quaternion(), eu=new T.Euler(0,0,0,'YXZ'), sc=V(), col=new T.Color();
  for(const o of [body,glo]){ o.frustumCulled=false; o.visible=false; for(let i=0;i<o.count;i++){ o.setMatrixAt(i,m0); o.setColorAt(i,col.set(0xffffff)); } scene.add(o); } body.castShadow=body.receiveShadow=true; body.name='allies';
  const v1=V(), v2=V(), v3=V(), v4=V(), v5=V(), v6=V(), v7=V(), sp3=(x,y,z)=>new Spring(V(x,y,z));
  let list=[], shots=[], fT=0, gap=0, cue={}, openT=0, last=0, said={}, lastSay=-99, queue=null, drawn=0, healN=0, tipT=0;
  const stat={ chip:0, bait:0, open:0, heal:0, stock:0, down:0, revive:0, self:0, dodge:0, launch:0, came:[] };
  const hyp=(x,z)=>Math.sqrt(x*x+z*z), fdist=(a,b)=>hyp(a.x-b.x,a.z-b.z), giants=()=>Pack.list.filter(g=>!g.dead&&!g.dummy);
  /* พูดเมื่อช่องข้อความว่างเท่านั้น ไม่ทับคำเตือน */
  function say(t,d=2,key,gapS=7){ if(key){ if(said[key]) return; } if(tellT>0||UI.urgent()||time-lastSay<gapS){ return; } if(key) said[key]=1; lastSay=time; tell(t,d); }
  function chip(g,k,at){ if(g.final||g.dead||g.sleeping) return; const lo=Math.min(g.hp,g.cap*ALLY.chipFloor), h=g.hp; g.hp=Math.max(lo,h-g.maxHp*k); stat.chip+=h-g.hp; g.flash=Math.max(g.flash,.35); FX.burst(at,5,0xffffff,5,.12*g.s,.6,.4); }
  const eye=(g,out)=>{ const b=g.B.head, s=g.s; return out.copy(b.a).addScaledVector(b.y,.35*s).addScaledVector(b.z,b.ra+.1*s); };

  /* ── มาถึง ── */
  function clearAt(x,z,r){ if(hyp(x,z)>88) return false; for(const p of pillars) if(hyp(p.a.x-x,p.a.z-z)<p.ra+r) return false; for(const h of World.houses) if(h.alive&&hyp(h.pos.x-x,h.pos.z-z)<4.6*h.s+r*.4) return false; for(const g of giants()) if(hyp(g.pos.x-x,g.pos.z-z)<4.2*g.s+4) return false; return !(World.cave&&hyp(World.cave.pos.x-x,World.cave.pos.z-z)<9*G.s); }
  function call(kind,quiet){ if(list.some(a=>a.kind===kind)) return null; const c=flat(P.pos); let x=c.x, z=c.z; for(let i=0;i<40;i++){ const a=cam3.yaw+(i%2?1:-1)*(.42+.13*(i>>1)), d=13+(i%5)*2.5; x=c.x+Math.sin(a)*d; z=c.z+Math.cos(a)*d; if(clearAt(x,z,1.5)) break; }
    const g=G.pos, l=hyp(x-g.x,z-g.z)||1, a={ kind, slot:list.length, pos:V(x,0,z), to:V(x,0,z), from:V(x+(x-g.x)/l*24,0,z+(z-g.z)/l*24), vel:V(), yaw:Math.atan2(g.x-x,g.z-z), st:'in', t:0, hp:2, inv:0, j:null, cd:2.5, big:6, want:V(x,0,z), wt:0, side:list.length%2?1:-1, seen:new WeakMap(), plan:null, up:0, tossT:0, tx:0, tz:0, spin:0, air:0, ph:rnd(1), alive:true, seed:rnd(9),
      hw:[V(x,1.2,z),V(x,1.2,z)], S:{ hip:new Spring1(.95), lean:new Spring1(), roll:new Spring1(), tw:new Spring1(), hy:new Spring1(), hp:new Spring1(), h:[sp3(-.35,.95,.1),sp3(.35,.95,.1)], f:[sp3(-.16,0,0),sp3(.16,0,0)] }, run:0, lp:V(x,0,z), sv:0, aimP:0 };
    a.pos.copy(a.from); list.push(a); stat.came.push(kind); paint(a); SND.tone(392,392,.22,.14,'triangle'); SND.tone(587,587,.5,.12,'triangle'); if(!quiet) queue={t:ALLY.who[kind].hi,d:2.6,w:5}; return a; }
  function cues(dt){ fT+=dt; gap-=dt; if(P.hp<36&&P.hp>0) cue.help=cue.help||1; if(World.total>0&&World.alive()<=World.total/2) cue.town=cue.town||1; if(Pack.list.some(g=>g.phase2)) cue.p2=cue.p2||1;
    if(fT<ALLY.first||gap>0||G.final||list.length>=ALLY.cap[Math.min(level,99)]&&level<ALLY.cap.length||list.length>=3) return; const w={help:'port',town:'bow',p2:'rope'};
    for(const k in w) if(cue[k]===1){ cue[k]=2; const kind=[w[k],'bow','rope','port'].find(n=>!list.some(a=>a.kind===n)); if(kind){ call(kind); gap=ALLY.gap; } return; } }

  /* ── โดนตี ล้ม ลุก ── */
  function hurt(a,x,z,heavy){ if(a.inv>0||/^(in|fly|down|up|roll)$/.test(a.st)||state!=='play') return false; a.hp-=heavy?2:1; const dx=a.pos.x-x, dz=a.pos.z-z, l=hyp(dx,dz)||1, k=heavy?11:7; a.vel.set(dx/l*k,heavy?9:5.5,dz/l*k); a.st='fly'; a.t=0; drop(a); a.yaw=Math.atan2(-dx,-dz); FX.burst(v1.copy(a.pos).setY(1),8,0xffffff,5,.13); SND.hit(.5); return true; }
  function drop(a){ if(a.j?.snap) a.j.snap(); a.j=null; a.want.copy(a.pos); }
  function near(a){ return P.hp>0&&/ground|horse/.test(P.mode)&&fdist(P.pos,a.pos)<ALLY.reviveR+(P.mode==='horse'?1:0); }
  function revive(a,who){ a.st='up'; a.t=0; a.hp=2; a.inv=1.6; a.up=0; stat[who]++; if(who==='revive'){ P.gain(12); say('ขอบใจนะ!',1.2,null,3); } SND.ding(); FX.burst(v1.copy(a.pos).setY(.8),14,0x7dff9a,3,.12,-.3,.7); }

  /* ── หลบท่ายักษ์: ตัดสินใจหนึ่งครั้งต่อท่า พลาดได้ ── */
  const LONG={clubslam:8,blast:14}; const away={x:0,z:0,k:''};
  function threat(g,A,a){ const s=g.s, gx=a.pos.x-g.pos.x, gz=a.pos.z-g.pos.z, d=hyp(gx,gz)||1; away.k='roll'; away.x=gx/d; away.z=gz/d;
    if(A.k==='ray'){ away.k='prone'; return d<80; } if(A.k==='sweep') return d<5*s+1; if(A.k==='clubsweep') return d<8.5*s; if(A.k==='breath') return d<(A.L||6*s)+2;
    const L=A.L&&A.dir?A.L+2:(LONG[A.k]||0)*s; if(A.dir&&L){ const al=gx*A.dir.x+gz*A.dir.z, px=gx-A.dir.x*al, pz=gz-A.dir.z*al, p=hyp(px,pz); if(al<-1.5*s||al>L||p>1.5*s+2) return false; const e=p>.05?1/p:0; away.x=e?px*e:A.dir.z; away.z=e?pz*e:-A.dir.x; return true; }
    if(A.at){ const x=a.pos.x-A.at.x, z=a.pos.z-A.at.z, l=hyp(x,z); if(l>(A.r||1.3*s+1)+1.2) return false; if(l>.2){ away.x=x/l; away.z=z/l; } return true; } return false; }
  function dodge(a,dt){ for(const g of giants()){ const A=g.act; if(A.lk&&A.w!==undefined&&!a.seen.has(A)&&A.t<A.w+.6){ a.seen.set(A,1); if(threat(g,A,a)&&Math.random()<ALLY.dodge) a.plan={t:rnd(.03,.16),x:away.x,z:away.z,k:away.k,g,A}; }
      if(g.rocks) for(const b of g.rocks) if(b.at&&!a.seen.has(b)&&fdist(b.at,a.pos)<b.r+1){ const tl=(b.p.y-.5*g.s)/Math.max(1,-b.v.y); if(b.v.y<0&&tl<.45){ a.seen.set(b,1); if(Math.random()<ALLY.dodge){ const x=a.pos.x-b.at.x, z=a.pos.z-b.at.z, l=hyp(x,z)||1; a.plan={t:.02,x:x/l,z:z/l,k:'roll'}; } } }
      hits(g,A,a); }
    const p=a.plan; if(p&&(p.t-=dt)<=0){ a.plan=null; if(a.st!=='go') return; stat.dodge++; drop(a); a.t=0; if(p.k==='prone'){ a.st='prone'; a.pg=p.g; a.pA=p.A; } else { a.st='roll'; a.inv=.42; a.vel.set(p.x*13.5,0,p.z*13.5); a.yaw=Math.atan2(p.x,p.z); a.spin=0; } } }
  /* ท่าที่ไม่ได้มาทางระเบิด: กวาด พุ่ง ไฟ แสง */
  function hits(g,A,a){ const s=g.s, t=A.t-(A.w??1e9); if(g.beam?.on&&a.st!=='prone'){ const B=g.beam, x=a.pos.x-B.a.x, z=a.pos.z-B.a.z, al=x*B.d.x+z*B.d.z; if(al>-2&&al<B.L&&Math.abs(x*B.d.z-z*B.d.x)<B.r+.5) hurt(a,a.pos.x-B.d.x,a.pos.z-B.d.z,true); }
    if(!(t>0)||t>1.6) return; const gx=a.pos.x-g.pos.x, gz=a.pos.z-g.pos.z, d=hyp(gx,gz);
    if(A.k==='sweep'){ if(t<.36&&d<6*s){ v1.copy(a.pos); v1.y+=.8; const h=g.B['ha'+A.i], f=g.B['fa'+A.i]; if(h&&Math.min(h.dist(v1),f.dist(v1))<.6) hurt(a,g.pos.x,g.pos.z,false); } }
    else if(A.k==='clubsweep'){ if(t>.12&&t<.44&&d<8*s&&d>3*s&&gx*Math.sin(g.yaw)+gz*Math.cos(g.yaw)>d*.7) hurt(a,g.pos.x,g.pos.z,true); }
    else if(A.k==='breath'){ if(t<1.5&&d<(A.L||6*s)&&Math.abs(wrap(Math.atan2(gx,gz)-g.yaw))<.17+.5/Math.max(1,d)) hurt(a,g.pos.x,g.pos.z,false); }
    else if(A.dir&&A.D&&t<A.D&&d<1.3*s+.5) hurt(a,g.pos.x,g.pos.z,true); }
  { const o=World.blast; World.blast=function(pos,r=6,power=1,dir){ if(state==='play') for(const a of list){ const d=fdist(a.pos,pos); if(d<r*.92&&pos.y<r) hurt(a,pos.x,pos.z,d<r*.55); } return o.call(this,pos,r,power,dir); }; }

  /* ── งานของแต่ละคน ── */
  const usable=g=>!g.final&&!g.held&&!g.sleeping&&!(g.stag>0)&&!/kneel|pin|sleep|pound|rise|tired|dizzy|stuck|fetch|cast/.test(g.act.k);
  const shoot=(k,from,o)=>{ const s={k,p:from.clone(),a:from.clone(),d:V(0,0,1),t:0,...o}; shots.push(s); return s; };
  const job={
    bow(a,dt,g){ if(a.big>0) a.big-=dt; if(!a.j){ if(a.cd>0||g.final) return; const d=fdist(a.pos,g.pos); if(d>13*g.s+26||a.mv>3) return; const big=a.big<=0&&P.mode!=='body'&&!g.held&&usable(g); a.j={k:'aim',t:0,big,d:big?1.15:.62,g}; if(big) SND.tone(500,900,1,.05,'triangle'); }
      const j=a.j; j.t+=dt; a.face=j.g.pos; eye(j.g,v1); a.aimP=Math.atan2(v1.y-1.5,fdist(a.pos,j.g.pos)); if(j.t<j.d||j.shot){ if(j.t>j.d+.3) a.j=null; return; } j.shot=1; a.cd=j.big?1.2:rnd(1.5,2.4); if(j.big) a.big=ALLY.baitCd; SND.whoosh(.35); shoot('arrow',a.hw[0],{g:j.g,big:j.big,a_:a,T:clamp(a.pos.distanceTo(v1)/62,.22,.9)}); },
    rope(a,dt,g){ const s=g.s; let j=a.j; if(!j){ if(a.cd>0||openT>0||!usable(g)||g.goal?.k==='cave'&&World.cave.closed) return; let b=null,bd=1e9; for(const k of ['sh0','sh1']){ const q=g.B[k]; if(q.gone) continue; const d=fdist(q.b,a.pos); if(d<bd){ bd=d; b=q; } } if(!b) return; j=a.j={k:'rope',ph:0,t:0,g,b,len:0,x:0,snap:()=>{ if(j.ph>1){ SND.noise(2600,300,.18,.25); FX.burst(b.b,8,0xf0d890,6,.14); } a.cd=11; }}; }
      j.t+=dt; const f=j.b.b, d=fdist(f,a.pos), R=3*s+6; a.face=f; if(!usable(j.g)&&j.ph<4||j.b.gone||j.g.dead){ if(j.ph>1) j.snap(); a.cd=5; a.j=null; return; }
      if(j.ph===0){ if(d<R+2){ j.ph=1; j.t=0; } else if(j.t>7){ a.cd=4; a.j=null; } else { const e=R/d; a.want.set(f.x+(a.pos.x-f.x)*e,0,f.z+(a.pos.z-f.z)*e); a.hurry=1; } return; }
      a.want.copy(a.pos); if(j.ph===1){ if(d>R+9){ j.ph=0; j.t=0; } else if(j.t>1.05){ j.ph=2; j.t=0; SND.whoosh(.6); } return; }
      if(j.ph===2){ j.x=Math.min(1,j.t/.32); if(j.x>=1){ j.ph=3; j.t=0; j.len=d; SND.zip(); say('ป่านคล้องขามันได้แล้ว',1.4,'hook'); } return; }
      const A=j.g.act; if(j.ph===3){ j.g.slowMul*=.8; if(/dash|leap|ram|hop/.test(A.k)&&A.t>(A.w||0)||d>j.len+7){ j.snap(); a.j=null; hurt(a,2*a.pos.x-f.x,2*a.pos.z-f.z,false); return; } if(d>j.len){ const k=(d-j.len)/d*Math.min(1,dt*7); a.pos.x+=(f.x-a.pos.x)*k; a.pos.z+=(f.z-a.pos.z)*k; if((j.du=(j.du||0)-dt)<0){ j.du=.09; FX.burst(a.pos,2,L_().ground,2,.16,.6,.5); } }
        if(j.t>2.1){ if(A.k==='idle'||A.w!==undefined&&A.t<A.w-CUE){ j.g.stun(ALLY.stun); if(j.g.stag>0){ openT=ALLY.open; stat.open++; stat.last=fT; (stat.opens??=[]).push(+fT.toFixed(1)); tell('ป่านดึงขามันเซแล้ว! รีบฟัน',2); cam3.shake(.4); FX.burst(f,14,L_().ground,5,.2*s,.8,.8); } j.ph=4; j.t=0; } else if(j.t>5){ j.snap(); a.j=null; } } return; }
      if(j.t>.9){ a.j=null; a.cd=6; } },
    port(a,dt,g){ a.stock=(a.stock??8)-dt; let j=a.j; if(!j){ // พยุงเพื่อนที่ล้ม
        const o=list.find(q=>q!==a&&q.st==='down'&&q.t>6); if(o&&giants().every(x=>fdist(x.pos,o.pos)>4*x.s+3)){ a.want.copy(o.pos).x+=1.1; a.hurry=1; if(fdist(a.pos,o.pos)<1.9) a.j={k:'lift',t:0,o}; return; }
        if(a.tossT>0||P.hp<=0||fdist(a.pos,P.pos)>34||P.mode==='held') return; const k=P.kit||{}, M=P.kitMax||{}; let it=null; if(P.hp<45&&healN<ALLY.heals&&a.cd<=0&&Tools.heal<=0&&!(P.drink>0)) it='heal'; else if(a.stock<=0&&P.mode!=='body') it=k.stake<=1&&M.stake?'stake':k.web===0&&M.web?'web':null; if(it) a.j={k:'toss',t:0,it}; return; }
      j.t+=dt; if(j.k==='toss'){ a.face=P.pos; a.want.copy(a.pos); if(j.t>.38&&!j.did){ j.did=1; if(j.it==='heal'){ a.cd=ALLY.healCd; healN++; } else a.stock=ALLY.stockCd; SND.whoosh(.4); shoot(j.it,a.hw[1],{T:clamp(a.pos.distanceTo(P.pos)/22,.45,1.3)}); say(j.it==='heal'?'บุญหาบโยนยามาให้':'บุญหาบโยนของมาเพิ่ม',1.4); } if(j.t>.75) a.j=null; }
      else if(j.k==='lift'){ a.face=j.o.pos; a.want.copy(a.pos); if(j.o.st!=='down') a.j=null; else if((j.o.up+=dt/2.4)>=1){ revive(j.o,'self'); a.j=null; } }
      else if(j.k==='shield'){ a.want.copy(a.pos); if(j.t>.7) a.j=null; } } };
  /* ที่ยืนประจำ */
  function place(a,g){ const s=g.s, gx=g.pos.x, gz=g.pos.z; let x,z; if(a.kind==='bow'){ const c=World.center, R=clamp(8*s+9,20,46); let an=World.total>0?Math.atan2(gx-c.x,gz-c.z):Math.atan2(P.pos.x-gx,P.pos.z-gz)+1.2*a.side; const cur=Math.atan2(a.pos.x-gx,a.pos.z-gz); if(g.bait?.a===a) an=cur+.9*a.side; else an=cur+clamp(wrap(an-cur),-.8,.8); x=gx+Math.sin(an)*R; z=gz+Math.cos(an)*R; if(hyp(x,z)>84){ a.side*=-1; const k=80/hyp(x,z); x*=k; z*=k; } }
    else if(a.kind==='rope'){ const R=4.5*s+9, an=Math.atan2(P.pos.x-gx,P.pos.z-gz)+1.5*a.side; const cur=Math.atan2(a.pos.x-gx,a.pos.z-gz), q=cur+clamp(wrap(an-cur),-.7,.7); x=gx+Math.sin(q)*R; z=gz+Math.cos(q)*R; }
    else { const dx=P.pos.x-gx, dz=P.pos.z-gz, l=hyp(dx,dz)||1, R=Math.max(l+4.5,4*s+6); const k=Math.sin(time*.35+a.seed)*.35; const an=Math.atan2(dx,dz)+k*8/Math.max(8,l); x=gx+Math.sin(an)*R; z=gz+Math.cos(an)*R; }
    const l=hyp(x,z); if(l>90){ x*=90/l; z*=90/l; } a.want.set(x+rnd(-1.5,1.5),0,z+rnd(-1.5,1.5)); }
  function solid(a){ const p=a.pos; for(const q of pillars){ const x=p.x-q.a.x, z=p.z-q.a.z, l=hyp(x,z), m=q.ra+.6; if(l<m){ const e=1/(l||.01); p.x+=x*e*(m-l)+z*e*.05; p.z+=z*e*(m-l)-x*e*.05; } } World.push(p,.5); for(const o of list) if(o!==a&&o.st!=='down'){ const x=p.x-o.pos.x, z=p.z-o.pos.z, l=hyp(x,z); if(l<1.4&&l>.01){ p.x+=x/l*(1.4-l)*.3; p.z+=z/l*(1.4-l)*.3; } } for(const g of Pack.list) if(!g.dummy&&!g.dead) for(const f of g.feet) if(f.p.y<1.2*g.s){ const x=p.x-f.p.x, z=p.z-f.p.z, l=hyp(x,z), m=.6*g.s+.4; if(l<m&&l>.01){ p.x+=x/l*(m-l); p.z+=z/l*(m-l); } } const l=hyp(p.x,p.z); if(l>97){ p.x*=97/l; p.z*=97/l; } }

  function step(a,dt){ a.t+=dt; a.inv-=dt; a.cd-=dt; if(a.tossT>0) a.tossT-=dt; const v=a.vel, p=a.pos;
    if(a.st==='in'){ const q=Math.min(1,a.t/1.25), was=p.y; p.lerpVectors(a.from,a.to,q); p.y=4*8*q*(1-q); a.vy=(p.y-was)/dt; if(q>=1){ p.y=0; a.st='go'; a.t=0; a.S.hip.v=-9; v.set(0,0,0); a.wt=.7; a.want.copy(p); FX.burst(p,16,L_().ground,5,.2,.7,.7); FX.ring(p,.4,4.5,.5,ALLY.who[a.kind].c[0]); SND.thud(.5); } return; }
    if(a.st==='fly'){ v.y-=24*dt; p.addScaledVector(v,dt); a.spin-=(a.hp>0?0:9)*dt; if(p.y<=0&&v.y<0){ p.y=0; FX.burst(p,8,L_().ground,3,.18,.6,.6); SND.thud(.3); a.spin=0; if(a.hp<=0){ a.st='down'; a.up=0; stat.down++; const w=ALLY.who[a.kind].n; say(`${w}ล้ม! ไปยืนข้างๆ เพื่อพยุง`,2.2,null,12); } else { a.st='go'; a.inv=.8; a.S.hip.v=-6; } a.t=0; } solid(a); return; }
    if(a.st==='down'){ const e=Math.exp(-6*dt); v.multiplyScalar(e); v.y=0; p.addScaledVector(v,dt); solid(a); p.y=0; const n=near(a); a.up=n?a.up+dt/ALLY.reviveT*(P.speed<3?1:.55):Math.max(0,a.up-dt*.25*(list.some(q=>q.j?.o===a)?0:1)); a.helped=n; if(a.up>=1) revive(a,'revive'); else if(a.t>ALLY.selfUp) revive(a,'self'); return; }
    if(a.st==='up'){ if(a.t>.6){ a.st='go'; a.t=0; a.wt=0; } return; }
    dodge(a,dt); if(a.st==='fly') return;
    if(a.st==='roll'){ p.addScaledVector(v,dt); p.y=0; a.spin=Math.min(1,a.t/.46); if(a.t>.46){ a.st='go'; a.spin=0; a.wt=.15; v.multiplyScalar(.4); } solid(a); return; }
    if(a.st==='prone'){ v.set(0,0,0); if(a.t>.5&&(a.pg.act!==a.pA||!a.pg.beam)||a.t>6){ a.st='go'; a.t=0; } return; }
    const g=G; a.face=null; a.hurry=0; if((a.wt-=dt)<=0&&!a.j){ a.wt=rnd(.35,.8); place(a,g); } if(giants().length&&!G.final) job[a.kind](a,dt,g); else if(a.j) drop(a);
    const A=g.act; if(A.k==='swell'&&A.lk){ const x=p.x-g.pos.x, z=p.z-g.pos.z, l=hyp(x,z)||1, R=A.r+4; if(l<R){ drop(a); a.want.set(g.pos.x+x/l*R*1.1,0,g.pos.z+z/l*R*1.1); a.hurry=1; } }
    let dx=a.want.x-p.x, dz=a.want.z-p.z; const l=hyp(dx,dz), go=l>(a.mv>1?.7:2.6)||a.hurry&&l>.7, sp=go?Math.min(ALLY.run*(a.hurry?1.15:l>9?1:.72),l*4):0; if(l>.01){ dx/=l; dz/=l; }
    for(const q of pillars){ const x=p.x-q.a.x, z=p.z-q.a.z, d=hyp(x,z); if(d<q.ra+4&&x*dx+z*dz<0){ const s=x*dz-z*dx>0?1:-1, k=(q.ra+4-d)/4; dx+=(-z/d*s*-1)*k; dz+=(x/d*s*-1)*k; } } { const x=p.x-g.pos.x, z=p.z-g.pos.z, d=hyp(x,z), m=2.6*g.s+2; if(d<m&&!g.final){ dx+=x/d*(m-d); dz+=z/d*(m-d); } } const n=hyp(dx,dz)||1, e=damp(go?7:10,dt); v.x+=(dx/n*sp-v.x)*e; v.z+=(dz/n*sp-v.z)*e; v.y=0; p.addScaledVector(v,dt); p.y=0; solid(a);
    a.mv=hyp(v.x,v.z); const f=a.face||(a.mv<1?g.pos:null), w=f?Math.atan2(f.x-p.x,f.z-p.z):Math.atan2(v.x,v.z); a.yaw+=wrap(w-a.yaw)*damp(a.face?9:11,dt); }

  function flyShots(dt){ for(const s of shots){ s.t+=dt; const q=Math.min(1,s.t/s.T), was=v3.copy(s.p); if(s.k==='arrow'){ if(s.g.dead||s.g.gone){ s.done=1; continue; } eye(s.g,v2); s.p.lerpVectors(s.a,v2,q); s.p.y+=Math.sin(q*Math.PI)*1.6; if(q>=1){ s.done=1; const g=s.g; chip(g,s.big?ALLY.chip*2:ALLY.chip,s.p); if(s.big&&usable(g)&&P.mode!=='body'&&s.a_.st!=='down'){ g.bait={a:s.a_,t:ALLY.bait}; stat.bait++; SND.tone(900,1500,.12,.1,'triangle'); FX.num(s.p,'!',34,'#a8ff6a'); say('ไผ่ล่อสายตามันแล้ว รีบเข้าไป',1.8,'bait'); } } }
      else { v2.copy(P.pos); v2.y+=1; s.p.lerpVectors(s.a,v2,q); s.p.y+=Math.sin(q*Math.PI)*(2+s.a.distanceTo(v2)*.16); if(q>=1){ s.done=1; if(P.hp<=0) continue; SND.ding(); if(s.k==='heal'){ Tools.heal=Math.max(Tools.heal,Math.min(ALLY.heal,100-P.hp)); stat.heal++; FX.burst(s.p,16,0x7dff9a,3,.13,-.4,.8); FX.num(s.p,'+ยา',24,'#7dff9a'); } else { const n=s.k==='stake'?2:1; P.kit[s.k]=Math.min(P.kitMax[s.k],P.kit[s.k]+n); stat.stock++; FX.num(s.p,s.k==='stake'?'+หมุด':'+ใย',22,'#ffe14d'); } } }
      if(s.p.distanceToSquared(was)>1e-6) s.d.copy(s.p).sub(was).normalize(); } if(shots.length) shots=shots.filter(s=>!s.done); }

  /* ── ปัดขึ้นใกล้โล่ (หรือลอยอยู่ใกล้เพื่อน) = ถูกดีดขึ้นฟ้า ── */
  function launch(p){ if(!list.length||state!=='play'||!/ground|air/.test(p.mode)||p.lunge||p.line||p.hurtT>.35||p.standT>0||p.roping) return false; let b=null,bd=9; for(const a of list){ if(a.st!=='go'||a.tossT>0||a.j&&a.kind==='rope'&&a.j.ph>1) continue; const air=p.mode==='air', d=fdist(a.pos,p.pos), y=p.pos.y-a.pos.y; if(air?d>3.2||y>5:a.kind!=='port'||d>2.4) continue; if(d<bd){ bd=d; b=a; } } if(!b) return false;
    const g=G, s=g.s, dx=g.pos.x-p.pos.x, dz=g.pos.z-p.pos.z, l=hyp(dx,dz)||1, k=Math.min(l/1.4,9+1.5*s); p.cut(); p.mode='air'; p.surf=null; p.air=0; p.slam=false; p.pos.y=Math.max(p.pos.y,1.7); p.vel.set(dx/l*k,clamp(Math.sqrt(48*(4+5.2*s)),20,31),dz/l*k); p.noAtt=.25; p.inv=Math.max(p.inv,.3); p.dashes=3; p.spin=.7; p.gain(6); b.tossT=2.5; b.j={k:'shield',t:0}; if(b.kind!=='port') b.j=null; b.S.hip.v=8; b.heave=.5; stat.launch++; SND.whoosh(1.2); SND.thud(.5); FX.ring(b.pos,.5,4,.4,0xffc23a); FX.burst(v1.copy(p.pos),10,0xffe6a0,4,.14); done('jump'); return true; }
  { const f=Player.prototype.swipe; Player.prototype.swipe=function(x,y){ if(y>.45&&launch(this)) return; return f.call(this,x,y); }; }
  /* ยักษ์หันไปไล่คนที่ยิงตา ใช้ระบบเป้าหมายเดิม */
  { const f=Giant.prototype.pickGoal; Giant.prototype.pickGoal=function(on,d){ const r=f.call(this,on,d), b=this.bait; if(!b||on||r.k==='cave'||b.a.st==='down'||!list.includes(b.a)) return r; return {k:'ally',pos:b.a.pos,tg:b.a}; }; }

  /* ───── ท่าทาง ───── */
  let bi=0, gi=0; const P0=n=>Array.from({length:n},()=>V()), H=V(), tu=V(), ch=V(), hd=V(), E=V(), Hn=V(), pole=V(), axx=V(), qB=new T.Quaternion(), qH=new T.Quaternion(), qN=new T.Quaternion(), F2=P0(2), H2=P0(2), Hp=P0(2);
  const box=(x,y,z,q,a,b,c)=>{ body.setMatrixAt(bi++,mI.compose(v7.set(x,y,z),q,sc.set(a,b,c)).premultiply(mM)); };
  const off=(o,q,x,y,z,a,b,c)=>{ v6.set(x,y,z).applyQuaternion(q); box(o.x+v6.x,o.y+v6.y,o.z+v6.z,q,a,b,c); };
  const seg=(a,b,w,d)=>{ v6.copy(b).sub(a); const l=v6.length()||1e-3; q0.setFromUnitVectors(UP,v6.multiplyScalar(1/l)); box((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,q0,w,l+.05,d); };
  const gbox=(x,y,z,q,a,b,c,color)=>{ if(gi>=NG) return; glo.setColorAt(gi,col.set(color)); glo.setMatrixAt(gi++,mI.compose(v7.set(x,y,z),q,sc.set(a,b,c))); };
  const gseg=(a,b,w,color)=>{ v6.copy(b).sub(a); const l=v6.length()||1e-3; q0.setFromUnitVectors(UP,v6.multiplyScalar(1/l)); gbox((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,q0,w,l,w,color); };
  const limb=(a,t,l1,l2,x,y,z)=>{ axx.copy(t).sub(a); const L=axx.length()||1e-3, d=clamp(L,Math.abs(l1-l2)+.01,(l1+l2)*.998); axx.multiplyScalar(1/L); const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1); pole.set(x,y,z); pole.addScaledVector(axx,-pole.dot(axx)); if(pole.lengthSq()<1e-6) pole.set(axx.y,-axx.x,.01); pole.normalize(); E.copy(a).addScaledVector(axx,l1*c).addScaledVector(pole,l1*Math.sqrt(1-c*c)); Hn.copy(a).addScaledVector(axx,d); };
  function paint(a){ const c=ALLY.who[a.kind].c, k=a.slot*NB, set=(n,x)=>body.setColorAt(k+n,col.set(x)), [top,leg,skin,acc,gear]=c; /* 0 ตัว 1 สะโพก 2 หัว 3 ตา 4-7 แขน 8-13 ขา 14+ ของติดตัว */ set(0,top); set(1,leg); set(2,skin); set(3,0x1c1420); for(const i of [0,1]){ set(4+i*2,top); set(5+i*2,skin); set(8+i*3,leg); set(9+i*3,a.kind==='rope'?skin:acc); set(10+i*3,0x3a2620); }
    const G14={ bow:[acc,acc,leg,gear,0xf6f0dc,gear,gear,gear,gear,0xffffff,acc,acc,acc,acc,acc], rope:[acc,0x2a1a18,0x2a1a18,gear,gear,gear,gear,acc,acc,acc,gear,gear,gear,gear,gear], port:[acc,0x5a3a6a,gear,0x8a5a34,0x8a5a34,0x6fc0a0,0xf2e2b8,gear,gear,0xc83a5a,acc,acc,acc,acc,acc] }[a.kind]; G14.forEach((x,i)=>set(14+i,x)); body.instanceColor.needsUpdate=true; }

  const hold=(v,x,y,z,k)=>{ v.x+=(x-v.x)*k; v.y+=(y-v.y)*k; v.z+=(z-v.z)*k; };
  function pose(a,dt){ const S=a.S, st=a.st, j=a.j, t=time+a.seed, kind=a.kind, k0=a.big, B=kind==='rope'?1.22:kind==='bow'?.86:1; void k0; mM.makeRotationY(a.yaw).setPosition(a.pos); const sv0=a.st==='go'?hyp(a.vel.x,a.vel.z):0; a.sv+=(sv0-a.sv)*damp(14,dt); const sv=a.sv; a.run+=(sm(.2,1.4,sv)-a.run)*damp(13,dt); const run=a.run, fast=sm(5,11,sv), cy=Math.cos(a.yaw), sy=Math.sin(a.yaw), mx=sv>.1?(a.vel.x*cy-a.vel.z*sy)/sv:0, mz=sv>.1?(a.vel.x*sy+a.vel.z*cy)/sv:1;
    const str=lerp(.18,.5,sm(1,10,sv)), rate=Math.min(4,sv*.42/(2*str)*1.05), D=sv>.05?clamp(2*str*rate/sv,.12,.62):.6; a.ph+=rate*dt; if(rate>0&&run>.5&&Math.floor(a.ph*2)!==a.pf){ a.pf=Math.floor(a.ph*2); if(sv>6) FX.burst(a.pos,1,L_().ground,1.6,.13,.4,.45); }
    let hip=.95+.012*Math.sin(t*2.4), lean=.06, roll=0, tw=.05*Math.sin(t*.9), hy=.25*Math.sin(t*.5), hpit=0, wh=17, wf=22, tum=0, pv=.95; const h=H2, f=F2; h[0].set(-.36*B,.96,.1); h[1].set(.36*B,.96,.12); f[0].set(-.17*B,0,.1); f[1].set(.18*B,0,-.1);
    const T2=Math.PI*2, sw=Math.cos(a.ph*T2); for(const i of [0,1]){ const p=(a.ph+i*.5)%1; let z,y; if(p<D){ z=str*(1-2*p/D); y=0; } else { const u=(p-D)/(1-D); z=-str*Math.cos(Math.PI*u); y=lerp(.1,.44,fast)*Math.sin(Math.PI*Math.pow(u,.8)); } hold(f[i],(i?.11:-.11)*B+mx*z,y,mz*z,run); const c=(i?1:-1)*sw; hold(h[i],(i?.33:-.33)*B,1.08+.12*Math.abs(c),.12+c*lerp(.2,.42,fast),run); }
    hip+=run*(-.05-.05*fast+.045*Math.cos(2*T2*a.ph)); lean+=run*(.1+.32*fast); tw+=-sw*.24*run; roll+=.05*sw*run;
    if(kind==='port'){ lean+=.1; hip-=.03; } const g=G, d=Math.max(1,fdist(a.pos,g.pos)); hy+=clamp(wrap(Math.atan2(g.pos.x-a.pos.x,g.pos.z-a.pos.z)-a.yaw),-1.1,1.1)*.8; hpit=clamp(Math.atan2(g.B.head.b.y-1.6,d),-.2,.7);
    const planted=(w,x)=>{ hold(f[0],-w,0,x,1-run); hold(f[1],w,0,-x,1-run); };
    if(st==='go'&&G.final&&!j){ const b=Math.abs(Math.sin(t*6)); hip+=.1*b-.05; f[0].y=f[1].y=.12*b*(1-run); h[0].set(-.4,1.9+.15*b,.1); h[1].set(.4,1.95-.15*b,.1); }
    if(j){ if(j.k==='aim'){ const q=sm(.08,j.d*.9,j.t)*(j.shot?1-sm(j.d,j.d+.06,j.t):1), c=Math.cos(a.aimP), s=Math.sin(a.aimP); planted(.24,.24); tw=.95; hy=.1; wh=24; const r=j.big?Math.sin(t*50)*.012*q:0; h[0].set(-.06+r,1.44+.62*s,.6*c); h[1].set(.1,1.5+.62*s*(.55-.75*q)-.02,lerp(.5*c,-.12,q)); lean=-.12*s; if(j.shot) h[1].z-=.3; }
      else if(j.k==='rope'){ if(j.ph===1||j.ph===0&&0){ const w=j.t*13; h[1].set(.22+.16*Math.sin(w),1.98,.1+.16*Math.cos(w)); h[0].set(-.4,1.15,.3); planted(.26,.2); tw=.15*Math.sin(w); wh=40; } else if(j.ph===2){ const q=sm(0,.2,j.t); h[1].set(.15,lerp(2,1.35,q),lerp(-.2,.75,q)); lean=.35*q; planted(.24,-.3); wh=40; } else if(j.ph>=3){ const y=j.ph===4?1:0, p=Math.sin(j.t*5.2), q=j.ph===4?sm(0,.15,j.t):0; hip=.72-.06*p-.12*q; lean=-.42-.12*p-.35*q; f[0].set(-.2,0,.46+.04*p); f[1].set(.22,0,.16); h[0].set(-.08,1.0,.58-.12*p-.3*q); h[1].set(.12,.95,.34-.14*p-.3*q); hpit=.1; wh=26; void y; } }
      else if(j.k==='toss'){ const u=sm(0,.26,j.t), q=sm(.28,.44,j.t); h[1].set(.36,lerp(.95,.6,u)+1.2*q,lerp(.1,-.45,u)+1.0*q); lean+=.3*u-.42*q; hip-=.14*u*(1-q); tw=-.4*u+.8*q; planted(.2,.25); wh=30; }
      else if(j.k==='lift'){ hip=.62; lean=.95; h[0].set(-.2,.45+.08*Math.sin(t*7),.6); h[1].set(.2,.5+.08*Math.sin(t*7),.6); planted(.22,.2); hpit=-.3; }
      else if(j.k==='shield'){ const q=sm(0,.1,j.t)*(1-sm(.4,.7,j.t)); hold(h[0],-.3,2.0,.08,q); hold(h[1],.3,2.0,.08,q); lean=0; planted(.28,.1); wh=38; } }
    if(a.heave>0){ a.heave-=dt; const q=sm(0,.2,a.heave); if(!j){ hold(h[0],-.28,1.95,.15,q); hold(h[1],.28,1.95,.15,q); } wh=34; }
    if(st==='in'){ const u=clamp((a.vy||0)/20,-1,1); hip=1; lean=.45; f[0].set(-.15,.35,-.4+.2*u); f[1].set(.16,.55,.25); h[0].set(-.75,1.5+.3*u,-.1); h[1].set(.7,1.6-.2*u,.1); }
    else if(st==='fly'){ const w=t*15; hip=.95; lean=-.25; h[0].set(-.6,1.5+.25*Math.sin(w),.3*Math.cos(w)); h[1].set(.6,1.5+.25*Math.cos(w),.3*Math.sin(w)); f[0].set(-.22,.35,.3*Math.sin(w)); f[1].set(.22,.4,.3*Math.cos(w)); tum=a.spin; }
    else if(st==='down'){ const br=Math.sin(t*3), w=a.helped?.1:sm(0,.4,Math.sin(t*1.1)+.4), n=Math.sin(t*9)*w; hip=.17; lean=-.62+.05*br; f[0].set(-.24,.02,.78); f[1].set(.2,.02,.62); h[0].set(-.42,.05,-.42); h[1].set(.25+.22*n,lerp(.5,1.35,w),.25); hy=clamp(wrap(Math.atan2(P.pos.x-a.pos.x,P.pos.z-a.pos.z)-a.yaw),-1.2,1.2); hpit=.15; roll=.1; if(a.helped){ h[1].set(.3,1.05+.04*br,.45); lean+=.25*a.up; } wh=12; }
    else if(st==='up'){ const q=sm(0,.5,a.t); hip=lerp(.2,.95,q)+.12*Math.sin(q*Math.PI); lean=lerp(-.5,.3,q)*(1-q*.8); h[1].set(.35,lerp(1.1,1.5,q),.4); f[0].set(-.18,0,lerp(.7,.1,q)); f[1].set(.18,0,lerp(.5,-.1,q)); }
    else if(st==='prone'){ hip=.17; lean=1.42; f[0].set(-.2,.03,-.82); f[1].set(.2,.03,-.78); h[0].set(-.2,.36,.72); h[1].set(.2,.34,.7); hpit=-.35; hy=0; wh=26; }
    else if(st==='roll'){ hip=.6; lean=1.1; for(const i of [0,1]){ f[i].set(i?.12:-.12,.38,.3); h[i].set(i?.24:-.24,.7,.48); } tum=a.spin*T2; pv=.62; wh=34; }
    hip=S.hip.to(hip,st==='roll'?26:17,dt,.6); hip=clamp(hip,.14,1.15); lean=S.lean.to(lean,13,dt,.6); roll=S.roll.to(roll,10,dt,.6); tw=S.tw.to(tw,18,dt,.7); hy=S.hy.to(hy,9,dt,.7); hpit=S.hp.to(hpit,9,dt,.75); for(const i of [0,1]){ S.h[i].to(h[i],wh,dt,.6); S.f[i].to(f[i],run>.5?34:wf,dt,.8); h[i].copy(S.h[i].x); f[i].copy(S.f[i].x); if(!tum&&st!=='fly'&&st!=='in') f[i].y=Math.max(0,f[i].y); }
    if(tum){ mT.makeTranslation(0,pv,0); mM.multiply(mT); mM.multiply(mT.makeRotationX(tum)); mM.multiply(mT.makeTranslation(0,-pv,0)); if(st==='roll') mM.elements[13]-=.28*Math.sin(Math.min(1,a.spin)*Math.PI); } mM.scale(sc.setScalar(ALLY.big));
    const o=a.slot*NB; bi=o; H.set(0,hip,0); tu.set(-Math.sin(roll),Math.cos(lean)*Math.cos(roll),Math.sin(lean)).normalize(); qB.setFromUnitVectors(UP,tu).multiply(q1.setFromAxisAngle(UP,tw)); qH.setFromEuler(eu.set(lean*.4,-tw*.4,roll*.4)); ch.copy(H).addScaledVector(tu,.54); qN.setFromEuler(eu.set(lean*.3-hpit,hy,roll*-.3)); hd.copy(ch).addScaledVector(tu,.15).add(v5.set(0,.14,0).applyQuaternion(qN));
    box(tu.x*.33,hip+tu.y*.33,tu.z*.33,qB,.42*B,.58,.27*(kind==='rope'?1.15:1)); box(0,hip,0,qH,.35*B,.22,.25); box(hd.x,hd.y,hd.z,qN,.27,.29,.28); off(hd,qN,0,.0,.145,.18,.045,.02);
    for(const i of [0,1]){ const s=i?1:-1; v4.set(s*.26*B,-.05,0).applyQuaternion(qB).add(ch); limb(v4,h[i],.33,.33,s*.5,-.5,-.35); seg(v4,E,.13*(kind==='rope'?1.3:1),.13); seg(E,Hn,.11*(kind==='rope'?1.25:1),.11); Hp[i].copy(Hn); a.hw[i].copy(Hn).applyMatrix4(mM); }
    for(const i of [0,1]){ const s=i?1:-1; v4.set(s*.11*B,-.06,0).applyQuaternion(qH).add(H); v5.copy(f[i]); v5.y+=.08; const lie=st==='down'||st==='prone'; limb(v4,v5,.46,.45,s*(lie?.3:.12),lie?.9:.1,st==='prone'?-.1:1); seg(v4,E,.17,.17); seg(E,Hn,kind==='port'?.17:.14,.14); q1.setFromEuler(eu.set(lie?-1.1:clamp(f[i].y*1.6,0,1)*run,s*.15,0)); off(Hn,q1,0,-.02,.07,.15,.1,.28); }
    if(kind==='bow'){ // หมวกฟางปีกกว้าง ขนนก กระบอกธนู คันธนูยาว
      off(hd,qN,0,.15,-.01,.78,.05,.78); off(hd,qN,0,.235,-.02,.34,.15,.34); off(hd,qN,-.2,.36,-.1,.04,.36,.1); v5.set(.1,.05,-.24).applyQuaternion(qB).add(ch); eu.set(0,0,-.5); q1.setFromEuler(eu).premultiply(qB); off(v5,q1,0,-.1,0,.16,.6,.16); off(v5,q1,0,.28,0,.13,.18,.13);
      const aim=j&&j.k==='aim'; q1.setFromEuler(eu.set(aim?-a.aimP:lerp(.35,1.15,run),aim?0:.2,aim?.12:.5)); const hb=Hp[0], pull=aim&&!j.shot?sm(.08,j.d*.9,j.t):0; for(const s of [1,-1]){ q0.setFromEuler(eu.set(-s*(.28+.16*pull),0,0)).premultiply(q1); off(hb,q0,0,s*.36,-.03,.07,.76,.09); } off(hb,q1,0,0,.02,.09,.24,.12);
      v4.set(0,.7,-.3-.1*pull).applyQuaternion(q1).add(hb); v5.set(0,-.7,-.3-.1*pull).applyQuaternion(q1).add(hb); if(pull>0){ seg(v4,Hp[1],.018,.018); seg(Hp[1],v5,.018,.018); } else { v3.copy(v4).add(v5).multiplyScalar(.5); seg(v4,v3,.018,.018); seg(v3,v5,.018,.018); }
      if(pull>0){ v1.copy(Hp[1]).applyMatrix4(mM); v2.copy(Hp[0]).applyMatrix4(mM); v3.copy(v2).sub(v1).normalize(); v2.addScaledVector(v3,.25); gseg(v1,v2,.045,j.big?0xc8ff5a:0xfff6dc); if(j.big) gbox(v2.x,v2.y,v2.z,q1,.16*pull,.16*pull,.16*pull,0xc8ff5a); } }
    else if(kind==='rope'){ // ผ้าคาดหัว จุก ขดเชือกสะพายเฉียง
      off(hd,qN,0,.07,0,.3,.075,.31); off(hd,qN,0,.17,-.02,.29,.08,.3); off(hd,qN,0,.29,-.08,.12,.2,.12); eu.set(0,0,.72); q1.setFromEuler(eu).premultiply(qB); v5.set(0,-.2,0).applyQuaternion(qB).add(ch); for(const s of [1,-1]){ off(v5,q1,s*.2,0,.0,.12,.72,.42); off(v5,q1,0,s*.36,0,.5,.12,.42); } off(hd,qN,-.12,.02,-.24,.07,.05,.24+.1*fast); off(H,qH,0,.08,0,.45,.09,.3); }
    else { // ผ้าโพกหัว เป้ใหญ่กว่าตัว เสื่อม้วน โล่กลม
      off(hd,qN,0,.15,-.01,.33,.12,.34); v5.set(0,-.12,-.34).applyQuaternion(qB).add(ch); off(v5,qB,0,.05,0,.6,.78,.36); off(v5,qB,0,.02,-.2,.42,.4,.1); off(v5,qB,-.36,-.1,0,.14,.34,.26); off(v5,qB,.36,-.1,0,.14,.34,.26); off(v5,qB,0,.55,.02,.82,.2,.2); off(v5,qB,0,.38,.0,.5,.16,.3);
      const up=j&&j.k==='shield'?1:a.heave>0?1:0; const hs=Hp[0]; if(up) q1.setFromEuler(eu.set(-1.5,0,0)); else q1.setFromEuler(eu.set(0,-.75,.08)).premultiply(st==='down'||st==='prone'||st==='roll'?qB:qH); const oy=up?0:-.05; off(hs,q1,0,oy,.1,.92,.56,.08); q0.copy(q1).multiply(eq); off(hs,q0,0,oy,.1,.92,.56,.082); off(hs,q1,0,oy,.16,.2,.2,.1); }
    while(bi<o+NB) body.setMatrixAt(bi++,m0);
    // เชือก
    if(j&&j.k==='rope'){ const C=0xffe9a8; if(j.ph===1){ const w=j.t*13, c=a.hw[1], r=.55+.25*Math.sin(j.t*3); for(let i=0;i<8;i++){ const p=i/8*T2+w, q=p+T2/8; v1.set(c.x+Math.sin(p)*r,c.y+.35+.06*Math.sin(p*2),c.z+Math.cos(p)*r); v2.set(c.x+Math.sin(q)*r,c.y+.35+.06*Math.sin(q*2),c.z+Math.cos(q)*r); gseg(v1,v2,.05,C); } } else if(j.ph>=2&&j.ph<4||j.ph===4&&j.t<.5){ const e=v5.copy(a.hw[0]).lerp(j.b.b,j.ph===2?j.x:1), wd=.05+.006*a.pos.distanceTo(cam.position), sag=j.ph===2?-1.4*j.x:lerp(.5,.06,sm(0,.6,j.t)), wob=j.ph===3?.05*Math.sin(j.t*40):0; v1.copy(a.hw[0]); for(let i=1;i<=8;i++){ const u=i/8; v2.copy(a.hw[0]).lerp(e,u); v2.y=Math.max(.1,v2.y-(sag+wob)*4*u*(1-u)); gseg(v1,v2,wd,C); v1.copy(v2); } if(j.ph>2){ const b=j.b, r=b.rb+.12*G.s; for(let i=0;i<8;i++){ const p=i/8*T2, q=p+T2/8; v1.copy(b.b).addScaledVector(b.x,Math.sin(p)*r).addScaledVector(b.z,Math.cos(p)*r); v2.copy(b.b).addScaledVector(b.x,Math.sin(q)*r).addScaledVector(b.z,Math.cos(q)*r); gseg(v1,v2,wd*1.6,C); } } } }
    // ป้ายขอความช่วยเหลือ: กากบาทเขียวลอย กับวงพยุงใต้ตัว
    if(st==='down'){ const y=2.1+.15*Math.sin(t*4), k=clamp(cam.position.distanceTo(a.pos)*.03,.5,1.6); q0.setFromAxisAngle(UP,Math.atan2(cam.position.x-a.pos.x,cam.position.z-a.pos.z)); q1.copy(q0); gbox(a.pos.x,a.pos.y+y,a.pos.z,q1,.62*k,.2*k,.1,0x6dff8a); gbox(a.pos.x,a.pos.y+y,a.pos.z,q1,.2*k,.62*k,.11,0x6dff8a); for(let i=0;i<8;i++){ const w=i/8*T2, on=a.up*8>i; q1.setFromAxisAngle(UP,w); gbox(a.pos.x+Math.sin(w)*1.5,.08,a.pos.z+Math.cos(w)*1.5,q1,.7,on?.14:.05,.16,on?0x6dff8a:0xffffff); } } }
  const eq=new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2);
  const show=()=>/^(play|lost)$/.test(state)&&!Open.on;
  function draw(){ const vis=list.length>0&&show(); body.visible=vis; if(!vis){ glo.visible=false; drawn=time; return; } const dt=clamp(time-drawn,0,.05); if(dt<=0) return; drawn=time; gi=0; for(const a of list) pose(a,dt);
    for(const s of shots){ const k=clamp(cam.position.distanceTo(s.p)*.012,.6,2); if(s.k==='arrow'){ v1.copy(s.p).addScaledVector(s.d,-1.5*k); gseg(v1,s.p,.07*k,s.big?0xc8ff5a:0xfff6dc); if(s.big){ v2.copy(v1).addScaledVector(s.d,-3*k); gseg(v2,v1,.035*k,0x9be04a); } } else { q1.setFromEuler(eu.set(s.t*9,s.t*5,0)); gbox(s.p.x,s.p.y,s.p.z,q1,.24*k,.32*k,.24*k,s.k==='heal'?0x7dff9a:s.k==='stake'?0xffc23a:0xf4fbff); } }
    body.instanceMatrix.needsUpdate=true; for(let i=list.length*NB;i<NB*3;i++) body.setMatrixAt(i,m0); glo.count=Math.max(1,gi); glo.visible=gi>0; if(gi>0){ glo.instanceMatrix.needsUpdate=true; glo.instanceColor.needsUpdate=true; } }
  { const f=scene.onBeforeRender; scene.onBeforeRender=function(...a){ f.apply(this,a); draw(); }; }

  return { get list(){ return list; }, get shots(){ return shots; }, stat, call, draw, hurt, launch, chip,
    setup(){ for(const g of Pack.list) g.bait=null; list=[]; shots=[]; fT=0; gap=0; cue={}; openT=8; said={}; lastSay=-99; queue=null; healN=0; tipT=0; Object.assign(stat,{chip:0,bait:0,open:0,opens:[],heal:0,stock:0,down:0,revive:0,self:0,dodge:0,launch:0,came:[]}); body.visible=glo.visible=false; drawn=time; },
    update(dt){ if(state==='lost'){ for(const a of list) if(a.st==='fly'||a.st==='in') step(a,dt); return; } if(state!=='play'||Open.on||!P||!G||G.dummy) return; cues(dt); if(!list.length) return; openT-=dt; for(const g of Pack.list) if(g.bait&&(g.bait.t-=dt)<=0) g.bait=null;
      if(queue){ queue.w-=dt; if(tellT<=.2&&!UI.urgent()){ tell(queue.t,queue.d); lastSay=time; queue=null; } else if(queue.w<=0) queue=null; }
      if(!said.lift){ const b=list.find(a=>a.kind==='port'&&a.st==='go'); if(b&&(tipT+=dt)>7&&P.mode==='ground'&&fdist(b.pos,P.pos)<14) say('เข้าใกล้โล่บุญหาบ แล้วปัดขึ้น จะดีดเราขึ้นฟ้า',2.6,'lift'); }
      for(const a of list) step(a,dt); flyShots(dt); } };
})();
