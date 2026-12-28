/* เชือกวนขา ฟื้นเลือดจากการตี แอบหลังยักษ์
   1) กดค้างใกล้ขา 1.7 วิ = P.roping ตัวเอกวิ่งวนเอง เชือกพันขาเป็นรอบๆ ครบแล้ว G.topple() ล้มคว่ำดิ้น (act 'ropepin' แล้ว 'roperise')
      ชื่อท่ามีคำว่า pin/rise เพื่อให้กติกาแผล มือร้อน และฝูงยักษ์ ใช้ของเดิมได้เลย
   2) Rope.heal: ตีโดนยักษ์เท่านั้นถึงได้เลือดคืน  3) P.hidden 0..1 และ g.unseen (แยกรายตัว) ยักษ์จำที่สุดท้ายไว้ใน g.lastP */
const ROPE={ hold:1.7, reach:3, reachM:8, turns:2.35, turnS:.27, more:.55, moreMax:1.7, slack:4, cool:13, down:5.6, downMin:4, slow:.42, step:.34, max:92,
  heal:{ light:.045, base:1.5, heavy:1.3, cap:8, wound:1.7, shut:.55, rally:.3, rallyT:4, bud:30, fill:7 },
  see:{ in:1.05, out:1.5, rise:1.3, lose:.35, noise:.82, lost:.82, amb:2.1 } };
const Rope=(()=>{
  const S={ k:null, g:null, T:0, need:3, dir:1, held:0, cool:0, th:[], t:0, R:0, Rk:0, phi:0, last:0, loose:new Spring1(0), wob:0, v:0, rev:0, fresh:false, st:{x:0,y:0,m:0}, freshT:0, finger:null, end:V(), endV:0, heave:0, c:V(), cv:V(), slip:0, turnN:0, bud:0, lost:0, lostT:9, tapN:0, healN:0, healT:0, visT:0, told:false, cam:null };
  const legs=g=>[0,1].map(i=>!g.B['sh'+i].gone?g.B['sh'+i]:g.B['th'+i]);
  const living=()=>Pack.list.length?Pack.list:[G];
  const downed=g=>g.dead||g.final||g.held||g.top>0||/kneel|pin|sleep|pound|rise|hold|dead/.test(g.act.k);
  const reach=g=>{ let d=1e9; for(const b of legs(g)) d=Math.min(d,Math.hypot(b.b.x-P.pos.x,b.b.z-P.pos.z)-b.rb); return d; };
  const mid=(g,o)=>{ const a=g.feet[0].p, b=g.feet[1].p; return o.set((a.x+b.x)/2,0,(a.z+b.z)/2); };
  const t0=V(), t1=V(), t2=V(), n0=V(), q0=new T.Quaternion(), ax=V(), hand=V(), pA=V(), pB=V();
  let line=null;

  /* ───── เชือก ───── */
  function find(){ let b=null,bd=1e9; for(const g of living()){ if(downed(g)) continue; const d=reach(g); if(d<ROPE.reach*g.s+ROPE.reachM&&d<bd){ bd=d; b=g; } } return b; }
  const canHold=()=>state==='play'&&P.charging&&P.mode==='ground'&&P.weapon!=='wings'&&!P.lunge&&!P.ult&&!P.prone&&P.hurtT<=0&&P.hp>0&&!Weapons.S.pull&&!Weapons.S.swap&&!Weapons.S.arcT;
  function begin(g){ const again=S.k==='loose'&&S.g===g; if(!again){ S.T=0; S.turnN=0; S.th.length=0; S.k0=0; } S.k='run'; S.g=g; S.t=0; S.slip=0; S.need=ROPE.turns+ROPE.turnS*g.s+Math.min(ROPE.moreMax,ROPE.more*(g.ropeN||0));
    mid(g,S.c); const x=P.pos.x-S.c.x, z=P.pos.z-S.c.z, d=Math.hypot(x,z)||1; S.phi=Math.atan2(z,x); const tv=(-z*P.vel.x+x*P.vel.z)/d; S.dir=Math.abs(tv)>.8?Math.sign(tv):again?S.dir:1; S.R=d; S.Rk=0; S.v=Math.max(4,Math.hypot(P.vel.x,P.vel.z)); S.rev=0; S.fresh=false; S.freshT=0; S.st.m=Math.hypot(input.stick.x,input.stick.y); S.st.x=input.stick.x; S.st.y=input.stick.y;
    if(!S.th.length) S.th.push(S.phi-S.dir*.6); S.finger=input.R; if(input.R) input.R.k='done'; P.roping=true; P.charging=false; P.charge=0; P.cut(); Pack.set(g); S.loose.v=0; if(!again) S.loose.x=.5; SND.zip(); SND.whoosh(.8); done('rope'); tell('วิ่งพันขามัน อย่าเพิ่งปล่อยนิ้ว',2); }
  function stop(){ if(!P.roping) return; P.roping=false; }
  /* กล้องวงกว้างอยู่ต่อจนเห็นมันล้มถึงพื้น แล้วค่อยไหลกลับ */
  const viewing=()=>state==='play'&&(S.k==='run'||S.k==='bound'&&S.t<4&&P.mode==='ground'&&S.g.act.k==='ropepin'&&(S.g.act.ph<2||S.g.act.r<.5));
  function unview(){ if(!S.cam) return; S.cam=null; cam3.from={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov,t:0}; cam3.look.copy(P.pos).y+=1.25; cam3.yv=cam3.pv=0; }
  /* ปล่อยก่อน = หลวมค้างไว้พักหนึ่ง กลับมาพันต่อได้ / โดนตี = ขาดเลย */
  function let_(){ if(S.k!=='run') return; stop(); if(S.T<.25){ slip(); return; } S.k='loose'; S.t=0; S.end.copy(hand); S.endV=0; tell('เชือกหลวมแล้ว กดค้างอีกทีเพื่อพันต่อ',1.8); }
  function slip(){ stop(); if(!S.k) return; S.k='slip'; S.slip=0; S.end.copy(hand); S.endV=0; }
  function cut(quiet){ if(!S.k||S.k==='slip') return; const g=S.g; stop(); SND.noise(2600,500,.18,.35); if(g&&!g.gone) for(const b of legs(g)) FX.burst(t0.copy(b.a).lerp(b.b,.6),7,0xf6e2b0,5+g.s*2,.12+.04*g.s,.8,.7); S.k='slip'; S.slip=.35; S.end.copy(hand); S.endV=0; if(!quiet) tell('เชือกขาดแล้ว',1.4); }
  function fell(){ const g=S.g; stop(); S.k='bound'; S.t=0; S.heave=.75; g.ropeN=(g.ropeN||0)+1; g.ropeCd=ROPE.cool+4*g.ropeN; S.loose.x=0; S.loose.v=0; P.gain(TUNE.flowTrapHit); P.vel.multiplyScalar(.15); slow(.3,.35); g.topple(Math.max(ROPE.downMin,ROPE.down-.8*(g.ropeN-1))); tell('ล้มแล้ว! รีบขึ้นไปฟันหลังคอ',2.6); }
  /* ขาที่มัดอยู่ขาดกลางท่าพุ่ง = สะดุดล้มทันที */
  const lunging=g=>/^(dash|leap|ram|leapperch)$/.test(g.act.k)&&g.act.t>g.act.w+.04;

  /* วิ่งวน: แทน doGround ตอน P.roping */
  function run(p,dt,st,f,r){ const g=S.g, s=g.s; S.t+=dt; mid(g,t0); const cv=t1.copy(t0).sub(S.c).multiplyScalar(damp(9,dt)); S.c.add(cv); S.cv.lerp(cv.multiplyScalar(1/dt),damp(8,dt));
    let x=p.pos.x-S.c.x, z=p.pos.z-S.c.z; const d=Math.hypot(x,z)||.01; x/=d; z/=d;
    /* นิ้วซ้ายที่ดันค้างมาก่อนไม่นับ ต้องดันใหม่ ถึงจะแปลว่าอยากเปลี่ยนวงหรือวนกลับ */
    const m=Math.hypot(st.x,st.y), o=S.st; if(m<.35) S.fresh=true, S.freshT=0; else if(m>.6&&((S.fresh&&S.freshT<=0&&o.m<.6)||(st.x*o.x+st.y*o.y)/(m*(o.m||1))<.3)){ S.fresh=true; S.freshT=.3; } o.m=m; const lk=damp(6,dt); o.x+=(st.x-o.x)*lk; o.y+=(st.y-o.y)*lk; let rad=0;
    if(S.fresh&&m>.5){ const wx=f.x*st.y+r.x*st.x, wz=f.z*st.y+r.z*st.x; rad=(wx*x+wz*z)/m; const tg=(-wx*z+wz*x)/m*S.dir; if(S.freshT>0){ S.freshT-=dt; if(tg<-.6&&S.rev<=0){ S.dir*=-1; S.v*=.25; S.rev=.7; S.freshT=-1; SND.whoosh(.6); } else if(S.freshT<=0) S.freshT=-1; } } S.rev=Math.max(0,S.rev-dt);
    let spread=0; for(const ft of g.feet) spread=Math.max(spread,Math.hypot(ft.p.x-S.c.x,ft.p.z-S.c.z)); const lo=spread+.75*s+.9, want=clamp(lo+.55*s+1+rad*(1.6*s+2.5),lo,lo+3*s+4); S.R+=(want-S.R)*damp(3.5,dt);
    const k=clamp(S.T/S.need,0,1), top=Math.max(L_().run*(1.12+.3*k)*(1+.05*p.stacks),Math.PI*2*S.R/(2.7-.4*k)); S.v+=(top-S.v)*damp(2.6,dt); const vr=clamp((S.R-d)*5,-S.v*.7,S.v*.7);
    t2.set(-z*S.dir*S.v+x*vr+S.cv.x,0,x*S.dir*S.v+z*vr+S.cv.z); p.vel.lerp(t2,damp(12,dt)); p.vel.y=0; p.pos.addScaledVector(p.vel,dt); p.pos.y=0; p.up.copy(UP); p.dashes=3; if(p.vel.lengthSq()>1) p.turn(unit(p.vel),dt,14);
    t0.copy(p.pos).y+=.6; const q=nearest(t0); if(q.d<.42){ q.s.dist(t0,n0); n0.y=0; if(n0.lengthSq()<1e-6) n0.set(x,0,z); n0.normalize(); p.pos.addScaledVector(n0,.42-q.d); if(!q.s.own){ const e=p.vel.dot(n0); if(e<0) p.vel.addScaledVector(n0,-e); p.pos.addScaledVector(t1.set(x,0,z),(S.R<want+1?1:-1)*6*dt); } }
    /* นับรอบจากมุมที่วิ่งได้จริง */
    const a=Math.atan2(p.pos.z-S.c.z,p.pos.x-S.c.x), da=wrap(a-S.phi); S.phi=a; const gain=da*S.dir; if(gain>-.05) S.T+=Math.max(0,gain)/(Math.PI*2);
    const e=S.phi-S.dir*Math.acos(clamp(lo*.55/Math.max(d,1),0,1)); let l=S.th[S.th.length-1], n=0; let de=wrap(e-l); while(Math.abs(de)>ROPE.step&&n++<6){ l+=Math.sign(de)*ROPE.step; S.th.push(l); de=wrap(e-l); } if(S.th.length>ROPE.max){ S.k0+=S.th.length-ROPE.max; S.th.splice(0,S.th.length-ROPE.max); }
    if(Math.floor(S.T)>S.turnN){ S.turnN=Math.floor(S.T); S.loose.v-=7; S.wob=1; g.roll.v+=S.dir*.5; g.hip.v-=.5*s; FX.num(t0.copy(g.B.sh0.a).lerp(g.B.sh1.a,.5),'รอบ '+S.turnN,26,'#ffe9a8'); SND.tone(260+110*S.turnN,420+130*S.turnN,.16,.16,'triangle'); SND.noise(700,240,.18,.22); cam3.shake(.18); }
    if(S.T>=S.need||S.T>S.need*.45&&lunging(g)){ if(S.T<S.need) tell('มันพุ่งทั้งที่ขาติดเชือก!',1.6); fell(); return; }
    if(d>lo+5*s+14) { tell('มันหนีไปไกล เชือกหลุดมือ',1.6); let_(); } else if(downed(g)) let_(); }

  function update(dt){ if(state!=='play'){ if(P.roping) slip(); S.held=0; if(S.k&&state!=='lost'&&S.k!=='slip') slip(); }
    const real=dt/Math.max(.05,timeScaleNow()); let g=S.g; for(const x of living()) x.ropeCd=Math.max(0,(x.ropeCd||0)-dt); S.heave=Math.max(0,S.heave-dt);
    if(S.k&&(!g||g.gone||g.dead||!living().includes(g))){ S.k=null; stop(); if(line) line.m.visible=false; }
    if(P.roping){ P.charging=false; P.charge=0; if(living().length>1) Pack.set(g); if(S.finger?input.R!==S.finger:!input.keys.j) let_(); else if(P.mode!=='ground') slip(); }
    else if(canHold()){ S.held+=real; if(S.held>=ROPE.hold-.17){ const n=find(); if(n){ if(n.ropeCd>0){ if(!S.told) tell('มันระวังขาอยู่ รออีกหน่อยค่อยพันใหม่',1.6); S.told=true; } else { S.held=0; begin(n); } } } } else { S.held=0; S.told=false; }
    S.wob=Math.max(0,S.wob-dt*1.8); g=S.g;
    if(S.k==='run'){ const k=clamp(S.T/S.need,0,1); S.loose.to(.3*(1-k),13,dt,.28); g.slowMul=(g.slowMul??1)*(1-ROPE.slow*k); g.bind=k; }
    else if(S.k==='loose'){ S.t+=dt; S.loose.to(.45,9,dt,.3); g.slowMul=(g.slowMul??1)*(1-ROPE.slow*.5*clamp(S.T/S.need,0,1)); if(lunging(g)&&S.T>S.need*.6){ tell('มันพุ่งทั้งที่ขาติดเชือก!',1.6); fell(); } else if(S.t>ROPE.slack||downed(g)) slip(); }
    else if(S.k==='bound'){ S.t+=dt; S.loose.to(.02+.05*Math.abs(Math.sin(time*7)),12,dt,.4); if(g.act.k!=='ropepin') cut(true); }
    else if(S.k==='slip'){ S.slip+=dt; if(S.slip>.75){ S.k=null; if(line) line.m.visible=false; } }
    for(const x of living()) if(x!==g||S.k!=='run'&&S.k!=='bound') x.bind=Math.max(0,(x.bind||0)-dt*2.5);
    recover(dt); sneak(dt); hud_(); }

  /* จุดบนเส้นที่พัน: ขอบรอบขาสองข้างที่ระดับ k (0 ข้อเท้า 1 ใต้เข่า) ตั้งฉากกับแนวขาจริง ขาขยับหรือล้มเชือกก็ตาม */
  function ringPt(g,L,th,k,lo,o){ const c=Math.cos(th), s=Math.sin(th); n0.set(c,0,s).applyQuaternion(q0); let m=-1e9; for(const b of L){ const u=1-k, x=b.a.x+(b.b.x-b.a.x)*u, y=b.a.y+(b.b.y-b.a.y)*u, z=b.a.z+(b.b.z-b.a.z)*u, r=b.ra+(b.rb-b.ra)*u+.05*g.s, d=x*n0.x+y*n0.y+z*n0.z+r; if(d>m){ m=d; o.set(x+n0.x*r,y+n0.y*r,z+n0.z*r); } } return o.addScaledVector(n0,lo); }
  const FREEN=12;
  function draw(dt){ const p=P, i=p.lost?.has('arm')?1:0; p.m.arm[i][1].localToWorld(hand.set(0,.5,0)); if(!S.k){ if(line) line.m.visible=false; return; } const g=S.g; if(!line) line=new Segs(ROPE.max+FREEN+2,0xf6dfa6); line.m.visible=true; const L=legs(g), s=g.s, n=S.th.length, w=.075+.028*s;
    ax.set(0,0,0); for(const b of L) ax.addScaledVector(b.y,-1); if(ax.y<-.2) ax.negate(); q0.setFromUnitVectors(UP,unit(ax,UP)); const sl=S.k==='slip'?sm(0,.75,S.slip):0, dp=S.k==='loose'?sm(0,ROPE.slack,S.t)*.35:sl; let j=0;
    const per=Math.PI*2/ROPE.step, lx=S.loose.x;
    for(let q=0;q<n;q++){ const age=(n-1-q)/per, at=(q+S.k0)/per, k=clamp((.16+.17*at)*(1-dp),.04,.86), lo=s*(lx*(.35+.65*Math.exp(-age*1.1))+.1*S.wob*Math.sin(q*1.9+time*38)*Math.exp(-age)+.9*sl)+.02*s; ringPt(g,L,S.th[q],k,Math.max(.01,lo),pB); if(sl>0) pB.y=lerp(pB.y,.08,sl); if(q) line.set(j++,pA,pB,w); pA.copy(pB); }
    /* ช่วงจากขาถึงมือ: ตึงตอนวิ่ง หย่อนตอนปล่อย สั่นเหมือนสปริง */
    if(S.k==='run'||S.heave>0) S.end.copy(hand); else { S.endV-=22*dt; S.end.y=Math.max(.06,S.end.y+S.endV*dt); if(S.k==='bound'&&S.t>1){ S.end.lerp(pB,damp(3,dt)); } }
    const from=t2.copy(pB), len=from.distanceTo(S.end), grow=S.k==='run'?sm(0,.22,S.t):1, sag=(S.k==='run'?.04+.12*Math.max(0,lx):.3)*Math.min(len,8), tw=S.k==='run'?.05+.16*S.wob:0; t0.copy(S.end).sub(from); n0.set(-t0.z,0,t0.x).normalize();
    pA.copy(S.end); for(let q=1;q<=FREEN;q++){ const u=q/FREEN; pB.copy(S.end).lerp(from,u*grow); const b=Math.sin(Math.PI*u); pB.y=Math.max(.06,pB.y-sag*b+tw*Math.sin(time*31+u*9)*b); pB.addScaledVector(n0,tw*Math.sin(time*37+u*12)*b); line.set(j++,pA,pB,w*.85); pA.copy(pB); }
    line.g.setDrawRange(0,j*6); line.done(); }

  /* กล้องตอนวน: หยุดหมุนตาม ถอยให้เห็นขากับคนทั้งวง */
  function view_(dt){ const g=S.g, s=g.s, mx=t0.copy(S.c).lerp(P.pos,.3); let c=S.cam; if(!c){ c=S.cam={p:cam.position.clone(),l:add(cam.position,cam3.dir(),Math.max(6,flat(cam.position).distanceTo(S.c))),yaw:cam3.yaw,f:cam3.fov}; }
    const dn=S.k==='bound'; if(dn) mx.lerp(flat(g.B.chest.a),.45); const D=S.R+(dn?5.4:3.5)*s+5.5, h=1.9*s+2.6; let hit=0; for(const e of [-1,1]){ t1.set(S.c.x-Math.sin(c.yaw+e*.25)*D,h,S.c.z-Math.cos(c.yaw+e*.25)*D); for(const p of pillars) if(segSeg(t1,mx,p.a,p.b).d<p.ra+1) hit-=e; } c.yaw+=clamp(hit,-1,1)*1.3*dt; /* เสาบัง เลื่อนวงกล้องหนีช้าๆ */
    const mv=damp(3.4,dt); t1.set(S.c.x-Math.sin(c.yaw)*D,h,S.c.z-Math.cos(c.yaw)*D); c.p.lerp(t1,mv); mx.y=(dn?1.6:1.9)*s+.6; c.l.lerp(mx,damp(4.5,dt)); for(const p of pillars){ const d=p.dist(c.p,n0); if(d<.5) c.p.addScaledVector(n0,.5-d); } c.p.y=Math.max(.6,c.p.y); c.f=lerp(c.f,62,mv);
    cam.position.copy(c.p); cam.up.set(0,1,0); cam.lookAt(c.l); const d=unit(add(c.l,c.p,-1)); cam3.yaw=Math.atan2(d.x,d.z); cam3.pitch=Math.asin(clamp(d.y,-1,1)); cam3.dist=5; cam3.fov=c.f; cam3.roll=cam3.lift=0; g.seeThrough(add(P.pos,UP,1.2),cam.position,dt); cam3.finish(dt); }

  /* ───── ฟื้นเลือดจากการตี ───── */
  function heal(d,g,heavy){ if(state!=='play'||P.hp<=0||P.hp>=100||P.mode==='cine') return; const H=ROPE.heal, x=clamp(d/(11*L_().dmg),0,6), w=g.woundT>0||g.act.k==='ropepin'?H.wound:g.open()?1:H.shut; let h;
    if(heavy) h=Math.min(H.cap,H.base+H.heavy*x)*w; else { S.tapN=Math.min(12,S.tapN+1); h=H.light*Math.min(x,2)*(Gore.q?.heavy?4:1)*w/(1+S.tapN*.12); }
    if(S.lostT<H.rallyT&&S.lost>0){ const r=S.lost*(heavy?H.rally*clamp(x/3,.4,1):.008); S.lost-=r; h+=r; } h=Math.min(h,S.bud,100-P.hp); if(h<=0) return; S.bud-=h; P.hp+=h; S.healN+=h; S.sum=(S.sum||0)+h; if(heavy||S.healN>2){ const n=clamp(Math.round(S.healN*1.2),2,11); t0.copy(P.pos).addScaledVector(P.up,1); FX.burst(t0,n,0x6dff9c,1.5+n*.12,.075,-.45,.65); if(S.healN>=2.5) FX.num(add(P.pos,P.up,2.1),'+'+Math.round(S.healN),16,'#7dff9a'); if(heavy) SND.tone(620,930,.12,.07,'sine'); S.healN=0; } }
  function recover(dt){ const H=ROPE.heal; S.bud=Math.min(H.bud,S.bud+H.fill*dt); S.lostT+=dt; if(S.lostT>H.rallyT) S.lost=0; S.tapN=Math.max(0,S.tapN-dt*1.5); }

  /* ───── แอบ ───── */
  const E=ROPE.see, eye=V(), chest=V();
  const covered=g=>{ for(const p of pillars) if(p.alive!==false&&segSeg(eye,chest,p.a,p.b).d<p.ra*.85) return true; if(chest.y<3) for(const h of World.houses) if(h.alive){ const dx=chest.x-eye.x, dz=chest.z-eye.z, l=dx*dx+dz*dz, u=l>1?((h.pos.x-eye.x)*dx+(h.pos.z-eye.z)*dz)/l:0; if(u>.02&&u<.99&&Math.hypot(eye.x+dx*u-h.pos.x,eye.z+dz*u-h.pos.z)<2.2*h.s&&eye.y+(chest.y-eye.y)*u<4.6*h.s) return true; } return false; };
  /* 0 = มองไม่เห็น  1 = เห็นเต็มตา */
  function vision(g){ if(g.sleeping) return 0; const dx=P.pos.x-g.pos.x, dz=P.pos.z-g.pos.z, d=Math.hypot(dx,dz)||.1, a=Math.abs(wrap(Math.atan2(dx,dz)-g.yaw)); let v=1-sm(E.in,E.out,a); if(v>0){ eye.copy(g.B.head.a); chest.copy(P.pos).addScaledVector(P.up,1); if(covered(g)) v=0; } return v*(1-.6*sm(45,95,d)); }
  const busy=()=>P.att>0||!!P.lunge||!!P.ult||P.charging||P.roping||!!Weapons.S.spin||!!Weapons.S.pound;
  function spot(g,why){ const was=g.unseen||0; g.unseen=0; if(was>.5){ g.wary=Math.min(4,(g.wary||0)+1); if(g.lost_&&!g.dead){ g.lost_=false; g.focus=6; g.cd=Math.max(g.cd,.45); if(g.act.k==='search') g.end(.45); if(!why){ FX.num(add(g.B.head.b,UP,1.1*g.s),'!',46,'#ff5a3a'); SND.tone(420,900,.18,.18,'square'); tell('มันเห็นแล้ว!',1.2); } } } }
  function sneak(dt){ if(state!=='play'){ P.hidden=0; return; } let m=1; const loud=P.speed>L_().run*E.noise&&P.mode==='ground', b=busy(), on=P.mode==='body'?P.surf?.own:null; for(const g of living()){ g.lastP??=P.pos.clone(); g.wary=Math.max(0,(g.wary||0)-dt*.05); if((g.visT=(g.visT||0)-dt)<=0){ g.visT=.07; g.vis=vision(g); } let u=g.unseen||0; const near=flat(P.pos).distanceTo(flat(g.pos))<2.6*g.s+6, noise=loud&&near||P.mode==='horse'&&near;
      if(on===g||g.held||P.mode==='held'||g.top>0||downed(g)&&!g.sleeping) u=Math.max(0,u-dt*3); else if(g.vis>.12){ u=Math.max(0,u-dt*g.vis/(g.lost_?1.1:E.lose)); /* กำลังหาอยู่ ต้องเห็นชัดๆ พักหนึ่งถึงจะรู้ตัว */ if(u<=.35&&g.lost_) { g.unseen=.6; spot(g); u=0; } } else if(noise){ u=Math.max(0,u-dt*.8); if(u<=.35&&g.lost_){ g.unseen=.6; spot(g); u=0; } } else if(!b) u=Math.min(1,u+dt/(E.rise*(1+.45*g.wary)));
      g.unseen=u; if(u<.2) g.lastP.copy(P.pos); if(u>E.lost&&!g.lost_&&!downed(g)){ g.lost_=true; g.srch=0; } if(u<.3) g.lost_=false; m=Math.min(m,u); }
    P.hidden=m; if(m>.7&&!S.tipS){ S.tipS=1; tell('มันมองไม่เห็นแล้ว ตีทีแรกจะแรงมาก',2.6); } }

  /* ตาเล็กๆ กลางล่างจอ ปรือลงเมื่อซ่อนตัวได้ กับขอบจอหม่น */
  let mark=null, lid=null, dim=null, mk=-1; function hud_(){ if(!mark){ dim=document.createElement('div'); dim.style.cssText='position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 55%,transparent 42%,#0a1430cc 115%)'; $('hurt').before(dim); mark=document.createElement('div'); mark.style.cssText='position:absolute;left:50%;bottom:calc(64px + var(--sb));width:26px;height:26px;margin-left:-13px;opacity:0;color:#dff2ff;filter:drop-shadow(0 1px 2px #000a)'; mark.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M2 13q10 7 20 0M5 17l-1.5 2.5M12 18.5V21M19 17l1.5 2.5"/><g><path fill="currentColor" fill-rule="evenodd" d="M2 12Q12 2 22 12 12 22 2 12zm10-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></g></svg>'; lid=mark.querySelector('g'); lid.style.transformOrigin='12px 14px'; $('hud').append(mark); }
    const h=state==='play'?P.hidden||0:0, k=Math.round(h*40)/40; if(k===mk) return; mk=k; mark.style.opacity=sm(.08,.4,k); mark.style.color=k>E.lost?'#8fe8ff':'#dff2ff'; const o=1-sm(.25,E.lost,k); lid.style.transform=`scaleY(${Math.max(.02,o).toFixed(2)})`; lid.style.opacity=o>.06?1:0; dim.style.opacity=(.75*sm(.2,1,k)).toFixed(2); }

  return { S, setup(){ if(P.roping) P.roping=false; Object.assign(S,{k:null,g:null,T:0,held:0,heave:0,finger:null,bud:ROPE.heal.bud,lost:0,lostT:9,tapN:0,healN:0,sum:0,cam:null,told:false}); S.th.length=0; P.hidden=0; if(line) line.m.visible=false; if(typeof HELP!=='undefined'&&!HELP.rope){ HELP.rope=['กดค้างใกล้ขามัน แล้วไม่ปล่อย จะวิ่งพันเชือกให้มันล้ม','R','hold']; HELP.sneak=['เดินเบาๆ ไปข้างหลังมัน มันจะมองไม่เห็น','L','up']; for(const k in WPLAN) if(k!=='wings') WPLAN[k].splice(2,0,'rope'); WPLAN.wings.push('sneak'); } },
    update, heal, run, draw, view:view_, viewing, unview, hud:hud_, cut, let:let_, spot, busy, downed };
})();

/* ───── ล้มคว่ำดิ้น ───── */
{ const END=1.77, g=Giant.prototype, wr=(o,k,f)=>{ const old=o[k]; o[k]=function(...a){ return f.call(this,old,...a); }; };
  Object.assign(g,{ bind:0, unseen:0, wary:0, ropeN:0, ropeCd:0, lost_:false,
    /* เลือกทางล้มที่ไม่ทับเสา บ้าน หรือตัวเรา */
    topple(len=6.5){ if(this.dead||this.final||/kneel|pin/.test(this.act.k)) return; const s=this.s; this.cancel(); this.stag=0; let by=0,bs=1e9; for(let i=0;i<9;i++){ const dy=Math.ceil(i/2)*(i%2?1:-1)*.38, y=this.yaw+dy, a=add(flat(this.pos),V(Math.sin(y),0,Math.cos(y)),2*s), b=add(flat(this.pos),V(Math.sin(y),0,Math.cos(y)),8*s); let c=Math.abs(dy)*.9+(flat(b).length()>100?2:0); for(const p of pillars) if(segSeg(a,b,flat(p.a),add(flat(p.a),UP,1)).d<1.7*s+p.ra) c+=1.5; for(const h of World.houses) if(h.alive&&segSeg(a,b,h.pos,add(h.pos,UP,1)).d<1.5*s+3) c+=3; if(segSeg(a,b,flat(P.pos),add(flat(P.pos),UP,1)).d<1.6*s+1) c+=2; if(c<bs){ bs=c; by=dy; } }
      this.start('ropepin',{r:0,v:0,len,ph:0,yaw:this.yaw+by,hp:this.cap,lean:this.pitch.x}); this.move.set(0,0,0); this.wound(len+2,.26); this.unseen=0; this.lost_=false; SND.roar(1); cam3.shake(.5); FX.burst(flat(this.pos),16,L_().ground,2*s,.25*s,.6,.9); } });

  FREE.ropepin=(G,A,o)=>{ const s=G.s, dt=G.dt_, lg=G.sh.lg, f=G.f, r=G.side, C=G.B.torso.b; A.r+=dt; o.kneel=1; o.hip=2.52*s; o.want=A.yaw; o.tk=1.3; o.Q=1.7; o.twist=0; o.roll=0; o.pitch=.5;
    const dust=(p,n,k)=>FX.burst(p,n,L_().ground,k*s,.3*s,.6,1.6);
    if(A.ph===0){ /* ขามัดติดกัน เข่าทรุด แขนควานหาที่จับ */ const q=Math.min(1,A.r/.55); o.pitch=-.12+.75*q; o.roll=.2*Math.sin(A.r*13)*(1-q); for(const i of [0,1]) G.H(i,1.2+1.4*Math.sin(A.r*12+i*2.4),(i?1:-1)*2.6,6.2+1.6*Math.cos(A.r*12+i*2.4)-2*q,16); if(A.r>.42&&G.hip.x<2.95*s*lg||A.r>1){ A.ph=1; A.lean=G.pitch.x; cam3.shake(.7); SND.thud(1.2); dust(flat(add(G.pos,f,.6*s)),20,2); FX.ring(flat(add(G.pos,f,.6*s)),.6*s,3*s,.7,0xfff0d0); } return; }
    if(A.ph===1){ o.noTurn=1; A.v+=(.55+2.5*Math.sin(G.top))*dt*2/Math.sqrt(s/1.5); G.top+=A.v*dt; const u=sm(.25,1.4,G.top); for(const i of [0,1]) G.H(i,lerp(1.8,6.2,u),(i?1:-1)*lerp(2.4,2,u),lerp(5,.5,u),13);
      if(G.top>=END){ G.top=END; if(!A.fell){ A.fell=1; cam3.shake(1.25); SND.thud(1.6); SND.noise(300,40,1.2,.55); for(const k of [0,.35,.7,1]){ const q=flat(G.B.torso.a.clone().lerp(G.B.head.b,k)); FX.ring(q,s,s*4,.9,0xfff0d0); dust(q,22,3); } const a=flat(G.B.pelvis.a), b=flat(G.B.head.b); for(const p of [...pillars]) if(p.alive!==false&&segSeg(a,b,flat(p.a),add(flat(p.a),UP,1)).d<1.1*s+p.ra) World.hitPillar(p,70,f.clone()); for(const h of World.houses) if(h.alive&&segSeg(a,b,h.pos,add(h.pos,UP,1)).d<1.1*s+2) World.blast(h.pos,2,.7,f.clone()); } A.v=A.v>.5?-A.v*.2:0; if(!A.v){ A.ph=2; A.r=0; } } return; }
    /* ดิ้น: เป็นพักๆ แรงแล้วหอบ แขนสลับยันพื้น ขามัดติดกันสะบัดเหมือนปลา ใกล้หลุดยิ่งดิ้นแรง */
    o.noTurn=1; G.top=END; const t=A.r, end=sm(A.len-1.6,A.len,t), b=clamp(.35+.75*Math.sin(t*2.3-.6)+end,.12,1.15), j=Math.sin(t*(9+4*end)); A.b=b; A.kick=Math.max(0,Math.sin(t*6.2))*b; A.sway=Math.sin(t*3.1)*b; A.arch=.05+.2*Math.max(0,Math.sin(t*2.3-.2))*b+.02*j; o.roll=.3*Math.sin(t*3.7)*b; o.twist=.38*Math.sin(t*3.7+.8)*b;
    for(const i of [0,1]){ const g=i?1:-1, q=t*5.2+i*2.6, up=Math.max(0,Math.sin(q)); G.handT[i]=add(add(C,f,(.5+1.7*Math.cos(q)*b)*s),r,g*(2.1+.7*up*b)*s).setY((.42+2.3*up*b)*s); G.handW[i]=11+6*b; if(up<.04&&!A['h'+i]&&b>.4){ A['h'+i]=1; dust(flat(G.hands[i].x),5,1.8); SND.thud(.35); cam3.shake(.12); } if(up>.4) A['h'+i]=0; }
    if(A.kick<.03&&A.k1&&b>.35){ A.k1=0; dust(flat(G.feet[0].p),7,1.8); SND.thud(.4); } if(A.kick>.4) A.k1=1; A.open=.35+.5*Math.max(0,Math.sin(t*4)); A.see=add(add(G.B.head.a,r,(4*Math.sin(t*1.9)+(Math.sin(t*1.1)>0?2.5:-2.5))*s),f,3*s).setY(1.2*s+1.5*s*A.arch*4); if((A.say=(A.say??1.4)-dt)<=0){ A.say=2.1; SND.roar(.55); }
    if(t>A.len){ SND.roar(1.2); SND.noise(2600,400,.25,.5); cam3.shake(.6); for(const i of [0,1]) FX.burst(G.B['sh'+i].b.clone(),9,0xf6e2b0,7+2*s,.13+.05*s,.8,.8); G.woundT=0; G.rage=Math.min(.95,(G.rage||0)+.3); tell('มันดึงเชือกขาดแล้ว โกรธด้วย!',2); G.start('roperise',{lean:G.pitch.x+END*1.32}); G.act.r=0; } };
  FREE.roperise=(G,A,o)=>{ const s=G.s, r=G.side, f=G.f; A.r+=G.dt_; const T1=1.25+.12*s, q=clamp(A.r/T1,0,1); o.kneel=1; o.noTurn=1; o.hip=2.5*s; o.pitch=.7; o.roll=.05*Math.sin(A.r*16)*(1-q); G.top=END*(1-q*q*(3-2*q)); const C=G.B.torso.b; for(const i of [0,1]){ const k=i?1:-1; G.handT[i]=add(add(C,f,.2*s),r,k*1.7*s).setY(.42*s); G.handW[i]=14; } A.open=.6; if(q>=1){ G.top=0; G.hip.x=2.5*s*G.sh.lg; G.hip.v=0; G.focus=8; G.begin('roar',{q:1}); } };

  wr(g,'update',function(f,dt,play){ if(this.top>0&&!this.dead&&!/ropepin|rise/.test(this.act.k)) this.top=Math.max(0,this.top-dt*1.7); f.call(this,dt,play); });
  /* ตัวราบ: มุมลำตัวผูกกับ top ไม่ผ่านสปริง (เหมือน die) */
  wr(g,'springs',function(f,dt,o,...a){ if(typeof o!=='object'||this.dead) return f.call(this,dt,o,...a); const A=this.act, my=/ropepin|roperise/.test(A.k); if(!my&&this.bind>0&&!o.kneel){ const k=this.bind; o.roll+=.13*k*Math.sin(time*6.5); o.pitch+=.16*k+.05*k*Math.sin(time*9); o.hip-=.35*k*this.s; }
    if(my){ const k=A.k, c=this.clutch; this.clutch=null; A.k='pin'; f.call(this,dt,o,...a); A.k=k; this.clutch=c; } else f.call(this,dt,o,...a);
    if(this.top>0&&A.k!=='rise'){ const t=this.top; this.pitch.x=lerp(A.lean??o.pitch,.85*t-(A.k==='ropepin'?A.arch||0:0),sm(0,.4,t))-t*1.32; this.pitch.v=0; for(const h of this.hands) h.x.y=Math.max(h.x.y,.42*this.s); } });
  wr(g,'walk',function(f,dt,kn){ const A=this.act; if(!(this.top>.05)||this.dead||A.k==='rise') return f.call(this,dt,kn); const s=this.s, F=this.f, r=this.side, d=sm(.7,1.5,this.top), w=A.k==='ropepin'?.42:.75, kc=A.kick||0, sw=(A.sway||0)*.5; this.feet.forEach((ft,i)=>{ const g=i?1:-1; ft.t=1; ft.fr=1; ft.p.lerp(add(add(this.pos,F,(lerp(-1.45,-1.72,d)+.75*kc)*s),r,(g*w+sw)*s).setY((lerp(.36,.5,d)+(2.1+.4*g*Math.sin(time*5))*kc)*s),damp(20,dt)); }); });
  /* เชือกรัด: เท้าถูกดึงเข้าหากัน (ขยับเฉพาะตอนจัดท่า ไม่ยุ่งกับการก้าวจริง) */
  const mv=V(); wr(g,'pose',function(f,dt){ const k=this.bind||0; this.kf=this.top>.6&&!this.dead?UP.clone().negate():null; if(k<=0||this.top>0||!this.feet) return f.call(this,dt); const a=this.feet[0].p, b=this.feet[1].p; mv.copy(b).sub(a); const l=mv.length()||1, c=clamp(l-.85*this.s,0,.75*this.s)*k*.5; mv.multiplyScalar(c/l); a.add(mv); b.sub(mv); f.call(this,dt); a.sub(mv); b.add(mv); });
  for(const k of ['stun','pin']) wr(g,k,function(f,...a){ if(/ropepin|roperise/.test(this.act.k)) return; return f.apply(this,a); });
  wr(g,'trip',function(f){ if(/ropepin|roperise/.test(this.act.k)) return false; return f.call(this); });
  wr(g,'fallKneel',function(f,...a){ if(/ropepin|roperise/.test(this.act.k)&&!this.final) return; return f.apply(this,a); });
  wr(g,'dispose',function(f){ if(Rope.S.g===this){ Rope.cut(true); Rope.S.g=null; } f.call(this); });

  /* ── มองไม่เห็นเรา: เล็งที่ที่เห็นครั้งสุดท้าย ── */
  const blind=(x,k=.32)=>x.unseen>k&&!!x.lastP;
  wr(g,'aim',function(f,A,l){ if(A.tg||!blind(this)) return f.call(this,A,P.roping?l*.2:l); /* โดนพันขาอยู่ เล็งไม่ทันคนที่วิ่งวน */ return flat(this.lastP); });
  wr(g,'doMove',function(f,o){ if(!this.act.tg&&blind(this)) o.want=Math.atan2(this.lastP.x-this.pos.x,this.lastP.z-this.pos.z); return f.call(this,o); });
  wr(g,'finishPose',function(f,dt,tg){ if(tg===P.pos&&blind(this,.45)&&!this.dead) tg=this.act.see||add(this.lastP,UP,1); return f.call(this,dt,tg); });
  wr(g,'pickGoal',function(f,on,dist){ if(!this.lost_||on) return f.call(this,on,dist); this.focus=0; this.bored=9; this.wk0=undefined; const r=f.call(this,false,99); if(r.k==='player'){ if(!this.roam||flat(this.pos).distanceTo(this.roam)<4*this.s+3) this.roam=V(rnd(-42,42),0,rnd(-42,42)); r.pos=this.roam; } return r; });
  wr(g,'brain',function(f,sp,o,on,play){ if(!play||on||!blind(this)){ f.call(this,sp,o,on,play); if(play&&!on&&this.vis<.15&&this.goal?.k==='player') o.turn*=.5; /* อยู่นอกสายตา มันหันหาช้าลง */ return; } if(this.lost_&&!this.srch&&!this.final&&this.goal?.k!=='cave'){ this.srch=1; this.seq=null; this.start('search',{y0:Math.atan2(this.lastP.x-this.pos.x,this.lastP.z-this.pos.z),sg:Math.random()<.5?1:-1}); this.srN=(this.srN||0)+1; return; }
    const p=P.pos; P.pos=this.lost_&&this.roam?this.roam.clone():this.lastP.clone(); try{ if(this.lost_&&this.goal?.k==='player') this.cd=Math.max(this.cd,.5); f.call(this,sp,o,on,play); } finally{ P.pos=p; } });
  /* มองหา: ก้มดู หันซ้ายขวา ป้องตา เดินไปดูที่ที่เห็นครั้งสุดท้าย */
  FREE.search=(G,A,o)=>{ const s=G.s, t=A.t, e=Math.sin(t*1.75)*A.sg, up=sm(.2,.6,t); if(!A.q){ A.q=1; FX.num(add(G.B.head.b,UP,1.2*s),'?',44,'#ffe9a8'); SND.tone(300,210,.35,.14,'triangle'); if(G.srN<3) tell('มันหาเราไม่เจอแล้ว',1.6); } const d=flat(G.lastP).sub(flat(G.pos)); o.want=A.y0+e*.62; o.turn=.55; o.pitch=.3+.12*Math.sin(t*3.1); o.twist=.38*e; o.hip=(4.35+.12*Math.sin(t*3.8))*s; if(d.length()>3*s&&t>.8) o.vel=d.normalize().multiplyScalar(G.ai.v*.32); const i=A.sg>0?1:0, k=i?1:-1; G.H(i,1.25,k*.55,lerp(5,8.15,up),9); G.H(1-i,.7+.3*e,-k*2.3,4.2,7); A.see=add(add(G.B.head.a,G.f,6*s),G.side,Math.sin(t*2.6)*7*s*A.sg).setY(1.5*s); if(t>3.6) G.end(.35); };

  /* ── ดาเมจที่เราทำ: ซุ่มตีแรงขึ้น แล้วคืนเลือด ── */
  const mine=(x,at)=>!Gore.q?.trap&&!Gore.q?.ally&&(P.att>0||P.lunge||P.ult||P.spin>0||Weapons.S.spin||Weapons.S.pound||Weapons.S.axe||Weapons.S.missiles.length>0||Weapons.S.shots.length>0||Weapons.S.ram)&&P.sinceHurt!==0;
  const ambush=x=>x.unseen>ROPE.see.lost&&!x.final&&!x.dead&&!/kneel|pin|sleep|rise|tired/.test(x.act.k);
  wr(g,'damage',function(f,d,at,txt){ if(this.dead||txt||!at||!mine(this,at)) return f.call(this,d,at,txt); const hv=Gore.heavy(d), am=ambush(this), fl=this.flash, w=this.woundT>0; this.flash=0; f.call(this,d,at,txt); const hit=this.flash>=1; if(!hit){ this.flash=fl; } else Rope.heal(d*(this.armor>0?.5:1),this,P.ult||Gore.q?.c>=.5||!Gore.q&&hv); /* ฟันรัวไม่นับเป็นหนัก แม้ดาบที่สามจะตัดขาได้ */
    if(am&&hit){ Rope.spot(this,'hit'); FX.num(add(at,UP,.8),'ซุ่มตี!',38,'#8fe8ff'); FX.burst(at,20,0x8fe8ff,9,.16+.04*this.s); SND.hit(1.4); slow(.12,.18); cam3.shake(.5); this.stun(1.8); this.focus=6; } else if(hit) Rope.spot(this,'hit'); });
  Rope.ambush=ambush;
}

/* ───── ตัวเรา ───── */
{ const p=Player.prototype, wr=(k,f)=>{ const old=p[k]; p[k]=function(...a){ return f.call(this,old,...a); }; }; p.roping=false; p.hidden=0;
  wr('doGround',function(f,dt,st,mag,a,b){ if(this.roping&&Rope.S.k==='run') return Rope.run(this,dt,st,a,b); if(Rope.S.heave>.2&&this.noAtt<=0){ this.vel.multiplyScalar(Math.exp(-9*dt)); this.turn(unit(flat(Rope.S.c).sub(flat(this.pos)),this.fwd),dt,10); return; } return f.call(this,dt,st,mag,a,b); });
  wr('strike',function(f,c){ if(this.roping){ this.charging=false; Rope.let(); return; } return f.call(this,c); });
  wr('swipe',function(f,x,y){ if(this.roping) Rope.let(); return f.call(this,x,y); });
  wr('hurt',function(f,d,k){ const h=this.hp; f.call(this,d,k); if(this.hp<h){ const S=Rope.S; S.lost=(S.lostT<ROPE.heal.rallyT?S.lost:0)+(h-this.hp); S.lostT=0; if(this.roping) Rope.cut(); } });
  /* คอมันนอนราบอยู่ ฟันได้เต็มแรงเหมือนตอนคุกเข่า / ซุ่มตีแรงกว่าปกติ */
  wr('calc',function(f,q,w){ let d=f.call(this,q,w); const g=w?.own||G; if(w?.kind==='nape'&&g.act.k==='ropepin') d*=1.9/TUNE.napeGuard; if(Rope.ambush(g)) d*=ROPE.see.amb; return d; });
  wr('animate',function(f,dt){ f.call(this,dt); Rope.draw(dt); });
  wr('more',function(f,dt,X){ f.call(this,dt,X); const S=Rope.S, {feet,hands,run,air,climb,horse,loc}=X; if(air||climb||horse||X.flat>.2) return; const mix=(k,o)=>{ for(const n in o) X[n]=lerp(X[n],o[n],k); };
    const pull=this.roping?1:sm(0,.25,S.heave); if(pull>0&&S.g&&!S.g.gone){ /* ดึงเชือก: ตัวเอนออกนอกวง มือยื่นเข้าหาขา */ const v=loc(flat(S.c).sub(flat(this.pos))).setY(0).normalize(), hv=this.roping?0:1, j=Math.sin(time*23)*.02; mix(pull,{roll:-v.x*.42*(1-hv),lean:hv?-.42:.34,tw:v.x*.5*(1-hv),hipY:hv?.72:.9}); hands[0].lerp(V(v.x*.52-.06,1.2+j,.12+v.z*.52),pull); hands[1].lerp(V(v.x*.36+.1,1.05-j,.1+v.z*.36+(hv?.05:0)),pull*(this.weapon==='axe'?.35:.9)); if(hv){ feet[0].lerp(V(-.22,0,.42),pull); feet[1].lerp(V(.22,0,.14),pull); } X.w=34; X.noLook=!hv; return; }
    /* ย่อง: ย่อตัวต่ำ ก้าวนุ่ม มือชิดอก */
    const near=G?1-sm(3*G.s+10,5*G.s+22,flat(this.pos).distanceTo(flat(G.pos))):0, want=near*sm(.12,.55,this.hidden||0)*(1-sm(8,11,X.sv))*(Rope.busy()?0:1); this.snk=(this.snk||0)+(want-(this.snk||0))*damp(want?6:12,dt); const k=this.snk; if(k<.01) return; const br=Math.sin(time*2.6)*.012; mix(k,{hipY:.68+br,lean:.72,roll:X.roll*.5,tw:X.tw*.6}); X.knee=Math.max(X.knee,.35*k); X.lp+=.42*k; hands[0].lerp(V(-.3,.82+br,.42+.1*Math.sin(this.phase*6.283)*run),k*.85); hands[1].lerp(V(.34,.78-br,.3-.1*Math.sin(this.phase*6.283)*run),k*.7); for(const i of [0,1]) feet[i].y*=1-.35*k; });
  { const mt=Horse.mount; Horse.mount=function(...a){ if(P.roping) return; return mt.apply(this,a); }; }
  const fol=cam3.follow; cam3.follow=function(dt){ if(Rope.viewing()&&(Rope.S.cam||!this.from)) return Rope.view(dt); Rope.unview(); return fol.call(this,dt); };
}
