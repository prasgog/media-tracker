/* สมองยักษ์: เป้าหมาย ท่าโจมตีเป็นแพตเทิร์น เลเซอร์ หนีเข้าถ้ำ
   ทุกท่า = ง้าง (W) → วาบเตือน .25 วิ → ฟาด (B) → เปิดช่องให้สวน (R)  เวลาเป็นวินาทีจริงทั้งหมด
   พอวาบแล้วยักษ์เล็งเสร็จ ไม่เลี้ยวตามอีก หลบหลังวาบ = รอด */
const CUE=.25;
/* แพตเทิร์นประจำตัวยักษ์ v=ความเร็ววิ่ง r=ช่วงระยะ (0 ประชิด 1 กลาง 2 ไกล)
   m=[ท่า,ตัวเลือก] o=สลับมือ q=ง้างสั้นลง hold=ค้างหลอก (ตีช้ากว่าที่คิด) */
const AI=[
  { v:7.2, cd:1.15, on:['swat','shake'], str:[
    {n:'ค้อนคู่',r:[0,1],m:[['slam'],['slam',{o:1,q:1}]]}, {n:'กระทิง',r:[1,2],m:[['dash']]}, {n:'กวาดแล้วทุบช้า',r:[0,1],m:[['sweep'],['slam',{hold:.45}]]}, {n:'แสงตา',r:[1,2],m:[['ray']]}, {n:'ปาหิน',r:[2,2],m:[['volley',{n:2}]]} ],
    p2:[ {n:'กระโจนถล่ม',r:[0,2],m:[['leap'],['sweep',{o:1}]]} ] },
  { v:8.6, cd:1.1, on:['swat','shake','swat','grab'], str:[
    {n:'กวาดไปกลับ',r:[0,1],m:[['sweep'],['sweep',{o:1,q:1}],['slam',{hold:.5}]]}, {n:'ปาหินสาม',r:[1,2],m:[['volley',{n:3}]]}, {n:'กระทืบสาม',r:[0,1],m:[['stomp'],['stomp',{o:1,q:1}],['stomp',{o:1,q:1}]]}, {n:'แสงตา',r:[1,2],m:[['ray']]}, {n:'กลิ้งชน',r:[1,2],m:[['dash'],['slam']]} ],
    p2:[ {n:'ชนสองรอบ',r:[0,2],m:[['dash'],['dash',{q:1}],['slam',{hold:.3}]]} ] },
  { v:10.2, cd:1.05, on:['shake','swat','grab','ram'], str:[
    {n:'ขวิดแล้วกวาด',r:[1,2],m:[['dash'],['sweep',{q:1}]]}, {n:'คว้า',r:[0,1],m:[['grab',{hold:.25}]]}, {n:'กระโจนกระทืบ',r:[0,2],m:[['leap'],['stomp',{q:1}],['stomp',{o:1,q:1}]]}, {n:'แสงคู่',r:[1,2],m:[['ray',{n:2}]]}, {n:'ทุบ กวาด ทุบช้า',r:[0,1],m:[['slam'],['sweep',{o:1,q:1}],['slam',{hold:.55}]]} ],
    p2:[ {n:'กระโจนคู่แล้วแสง',r:[0,2],m:[['leap'],['leap',{q:1}],['ray',{n:1}]]} ] },
  { v:12.5, cd:1.05, on:['swat','ram','shake','grab'], str:[
    {n:'รถไฟเหล็ก',r:[1,2],m:[['dash'],['dash',{q:1}],['sweep',{hold:.35}]]}, {n:'แสงคู่',r:[1,2],m:[['ray',{n:2}]]}, {n:'ค้อนสี่',r:[0,1],m:[['slam'],['slam',{o:1,q:1}],['slam',{o:1,q:1}],['slam',{o:1,hold:.5}]]}, {n:'ปาหินสี่',r:[2,2],m:[['volley',{n:4}]]}, {n:'กวาดกระโจน',r:[0,1],m:[['sweep'],['leap',{q:1}]]} ],
    p2:[ {n:'พายุเหล็ก',r:[0,2],m:[['sweep'],['sweep',{o:1,q:1}],['dash',{q:1}],['leap',{hold:.3}]]} ] },
  { v:15.5, cd:.9, on:['ram','grab','shake','swat'], str:[
    {n:'ราชาประหาร',r:[0,1],m:[['slam'],['sweep',{q:1}],['leap',{hold:.4}]]}, {n:'แสงคู่',r:[1,2],m:[['ray',{n:2}]]}, {n:'บุกทะลวง',r:[1,2],m:[['dash'],['grab',{q:1}]]}, {n:'กระทืบไล่',r:[0,1],m:[['stomp'],['stomp',{o:1,q:1}],['stomp',{o:1,q:1}],['slam',{hold:.5}]]}, {n:'ฝนหิน',r:[2,2],m:[['volley',{n:5}]]} ],
    p2:[ {n:'วันสิ้นโลก',r:[0,2],m:[['leap'],['dash',{q:1}],['leap',{q:1}],['ray',{n:2}]]} ] },
];
const HEAVY=()=>45+Math.min(level,11)*1.2, LIGHT=()=>21+Math.min(level,11)*.8;
const easeOut=x=>{ x=clamp(x,0,1); return 1-(1-x)*(1-x); };
const redC=new T.Color(0xff2010), whiteC=new T.Color(0xffffff);
const starTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.translate(32,32); x.fillStyle='#fff'; for(let i=0;i<4;i++){ x.rotate(Math.PI/2); x.beginPath(); x.moveTo(0,-31); x.lineTo(3.5,0); x.lineTo(-3.5,0); x.fill(); } x.beginPath(); x.arc(0,0,7,0,7); x.fill(); return new T.CanvasTexture(c); })();
const rayGeo=new T.CylinderGeometry(1,1,1,10,1,true).rotateX(Math.PI/2).translate(0,0,.5);

/* ───── ท่าโจมตี  wind(q 0-1) burst(t วิ) rec(q 0-1)  เขียนเป้าลง o ───── */
const MV={
  slam:{ W:1.0,B:.42,R:1.25,link:.3, gl:(G,A)=>G.B['ha'+A.i].b,
    lock(G,A){ A.at=G.aim(A,.36); G.goTo(A,A.at,3.1,9,.2,.5); FX.ring(A.at,.3,A.r=.95*G.s+1.3,CUE+.22,0xff3020,true); },
    wind(G,A,q,o){ const g=A.i?1:-1; o.pitch=-.3*q; o.twist=g*.45*q; o.hip=(4.75-.25*q)*G.s; G.H(A.i,-.7,g*1.35,10.4,11); G.H(1-A.i,1.6,-g*1.7,5.6,9); },
    burst(G,A,t,o){ const g=A.i?1:-1; G.lunge(A,t); o.pitch=1.22; o.hip=2.9*G.s; o.twist=-g*.3; G.handT[A.i].copy(A.at).setY(.42*G.s); G.handW[A.i]=30; G.H(1-A.i,-.6,-g*2.2,4.4,10); if(t>.05&&t<.26&&P.mode!=='body'){ const c=add(P.pos,UP,.9); if(Math.min(G.B['ha'+A.i].dist(c),G.B['fa'+A.i].dist(c))<.35) G.hitP(HEAVY(),add(unit(flat(P.pos).sub(flat(G.pos))).multiplyScalar(13),UP,6)); } if(!A.hit&&t>.17&&(G.hands[A.i].x.y<.95*G.s||t>.3)){ A.hit=1; G.boom(A.at,A.r,G.armless(A.i)?LIGHT():HEAVY()); } },
    rec(G,A,q,o){ const u=sm(.55,1,q); o.pitch=lerp(1.22,.3,u); o.hip=lerp(2.9,4.4,u)*G.s; o.twist=(A.i?-1:1)*.3*(1-u); if(u<.3){ G.handT[A.i].copy(A.at).setY(.42*G.s); G.handW[A.i]=20; } } },
  sweep:{ W:.95,B:.42,R:1.1,link:.28, gl:(G,A)=>G.B['ha'+A.i].b,
    lock(G,A){ A.at=G.aim(A,.3); G.goTo(A,A.at,3.7,7,.17,.35); if(level<2) tell('กระโดด!',.8); },
    wind(G,A,q,o){ const g=A.i?1:-1; A.off=g*.75*q; o.pitch=.75*q; o.hip=lerp(4.7,2.9,q)*G.s; o.twist=g*.75*q; const a=lerp(.6,2.0,q)*g; G.H(A.i,Math.cos(a)*3.2,Math.sin(a)*3.2,lerp(3,1.3,q),10); G.H(1-A.i,1.2,-g*1.6,3.2,8); },
    burst(G,A,t,o){ const g=A.i?1:-1, k=sm(0,.34,t); G.lunge(A,t,true); G.spin(-g*2.0*(k-(A.k0||0))); A.k0=k; o.noTurn=1; o.pitch=1.2; o.hip=2.5*G.s; o.twist=-g*.5*k; const a=lerp(1.5,-.35,k)*g; G.H(A.i,Math.cos(a)*3.6,Math.sin(a)*3.6,.55,34); G.H(1-A.i,-1,-g*2,3.4,10);
      if(t>.03&&t<.36){ if(!A.w8){ A.w8=1; SND.whoosh(2.2); } const h=G.B['ha'+A.i], fa=G.B['fa'+A.i], cap=Math.min(.86*G.s,1.35), c0=add(P.pos,UP,P.prone?.2:.5), c1=add(P.pos,UP,P.prone?.3:1.3); if(P.pos.y<cap&&P.mode!=='body'&&Math.min(h.dist(c0),h.dist(c1),fa.dist(c0),fa.dist(c1))<.5) G.hitP(LIGHT()+10,add(G.side.multiplyScalar(-g*13),UP,8)); G.scrape(h.b); } },
    rec(G,A,q,o){ const g=A.i?1:-1,u=sm(.4,1,q); o.pitch=lerp(1.05,.2,u); o.hip=lerp(2.7,4.5,u)*G.s; o.twist=-g*.6*(1-u); if(u<.5) G.H(A.i,3,-g*1.6,.8,9); } },
  dash:{ W:1.05,R:1.35,link:.35, gl:(G,A)=>G.B['ua'+A.i].a, dur:A=>A.D,
    lock(G,A){ const at=G.aim(A,.3), d=at.distanceTo(flat(G.pos)); A.v=30+5*G.s; A.L=clamp(d+3.5*G.s,14,62); A.D=A.L/A.v; A.dir=unit(at.sub(flat(G.pos)),G.f); for(let i=1;i<=4;i++) FX.ring(add(G.pos,A.dir,A.L*i/4),.3,1.5*G.s,CUE+.15,0xff3020,true); },
    wind(G,A,q,o){ const g=A.i?1:-1; o.pitch=.75*q+.05*q*Math.sin(A.t*20); o.hip=lerp(4.7,3.3,q)*G.s; o.twist=-g*.55*q; G.H(A.i,1.5,g*1.2,4.4,9); G.H(1-A.i,-1.8,-g*2,3.4,9); // ตะกุยเท้าหลัง
      const c=(A.t*2.4)%1; G.F(A.i,1.1,.85*g,0); G.F(1-A.i,-.9-1.2*c,-.85*g,.5*Math.sin(c*Math.PI)); if(c<(A.pc??1)&&A.t>.2) FX.burst(flat(G.feet[1-A.i].p),6,L_().ground,1.6*G.s,.2*G.s,.6,.6); A.pc=c; },
    burst(G,A,t,o){ const g=A.i?1:-1, q=clamp(t/A.D,0,1), d=A.L*(q-(A.p||0)); A.p=q; o.noTurn=1; G.yaw+=wrap(Math.atan2(A.dir.x,A.dir.z)-G.yaw)*damp(30,G.dt_); G.carry(V(A.dir.x*d,0,A.dir.z*d)); G.pos.y=Math.sin(q*Math.PI)*.35*G.s; o.pitch=1.0; o.hip=3.6*G.s; o.twist=-g*.8; G.H(A.i,1.6,g*1.1,4.2,20); G.H(1-A.i,-2.4,-g*1.6,4.4,20); G.F(A.i,-2.1,.7*g,.9); G.F(1-A.i,1.9,-.7*g,.3); if(!A.w8){ A.w8=1; SND.whoosh(2.5); SND.roar(.4); }
      A.dt=(A.dt||0)+G.dt_; if(A.dt>.05){ A.dt=0; FX.burst(flat(G.pos),5,L_().ground,2*G.s,.28*G.s,.5,.8); }
      if(P.mode!=='body'&&P.pos.y<6*G.s&&flat(P.pos).distanceTo(flat(G.pos))<1.35*G.s+.5) G.hitP(HEAVY()+5,add(add(A.dir.clone().multiplyScalar(18),G.side,Math.sign(P.pos.clone().sub(G.pos).dot(G.side)||1)*6),UP,9));
      G.trample(A,1.5); if(flat(G.pos).length()>=94) A.t=Math.max(A.t,A.w+A.D);
      for(const p of pillars) if(p.alive!==false&&flat(p.a).distanceTo(flat(G.pos))<1.15*G.s+p.ra){ const at=flat(p.a), tg=A.tg; World.hitPillar(p,tg?60:45,A.dir.clone()); cam3.shake(.9); SND.thud(1.6); FX.burst(at.setY(4*G.s),30,0xe2cdb4,8,.3*G.s); G.carry(A.dir.clone().multiplyScalar(-.8*G.s)); if(!tg) tell('มันชนเสาจนมึน'); G.stun(tg?.7:1.9); return; } },
    rec(G,A,q,o){ const g=A.i?1:-1, v=(1-easeOut(q*2.2))*A.v*.22; if(q<.45){ G.carry(A.dir.clone().multiplyScalar(v*G.dt_)); o.noTurn=1; if((A.sk=(A.sk||0)+G.dt_)>.06){ A.sk=0; for(const i of [0,1]) FX.burst(flat(G.feet[i].p),3,L_().ground,1.5*G.s,.22*G.s,.5,.6); } G.F(A.i,-1.0,.9*g,0); G.F(1-A.i,1.5,-.9*g,0); } else G.ftT=[null,null]; const u=sm(.5,1,q); G.pos.y=Math.max(0,G.pos.y-6*G.dt_*G.s); o.pitch=lerp(q<.4?.2:.7,.15,u); o.hip=lerp(3.2,4.5,u)*G.s; G.H(A.i,2.4,g*2,3.2,8); G.H(1-A.i,1.2,-g*2.4,3.6,8); } },
  leap:{ W:1.05,R:1.4,link:.4, gl:G=>G.B.head.b, dur:A=>A.Ta+.14,
    lock(G,A){ A.fr=flat(G.pos); A.at=add(A.fr,G.aim(A,.75).sub(A.fr).clampLength(0,52)); if(A.at.length()>93) A.at.setLength(93); A.r=2.1*G.s+3.4; A.Ta=.72+.03*G.s; FX.ring(A.at,.5,A.r,CUE+A.Ta,0xff3020,true); },
    wind(G,A,q,o){ o.pitch=.6*q; o.hip=lerp(4.7,2.35,q)*G.s; for(const i of [0,1]) G.H(i,-1.9*q+.3,(i?1:-1)*2.2,3.4,9); },
    burst(G,A,t,o){ const q=clamp(t/A.Ta,0,1), p=A.fr.clone().lerp(A.at,q), h=2.4*G.s+3; if(q<1){ const d=add(p,G.pos,-1); d.y=4*h*q*(1-q)-G.pos.y; G.carry(d); o.pitch=lerp(-.15,.7,sm(.35,1,q)); o.hip=lerp(4.9,3.6,q)*G.s; for(const i of [0,1]){ const g=i?1:-1; G.H(i,lerp(-.4,2.2,sm(.5,1,q)),g*1.5,lerp(9.6,3.5,sm(.6,1,q)),15); G.F(i,lerp(-.9,.6,q)+(i?.5:-.3),.9*g,.9*Math.sin(q*Math.PI)); } if(!A.w8){ A.w8=1; SND.whoosh(2.5); FX.burst(flat(G.pos),24,L_().ground,2.4*G.s,.3*G.s,.6,1); } }
      else { o.pitch=1.1; o.hip=2.4*G.s; for(const i of [0,1]){ G.H(i,2.5,(i?1:-1)*1.7,.42,30); G.F(i,.3*(i?1:-1),(i?1:-1)*1.15,0); } if(!A.hit){ A.hit=1; G.carry(V(0,-G.pos.y,0)); for(const i of [0,1]) Tools.footDown(G.feet[i].p,G.s); if(G.act!==A) return; G.boom(A.at,A.r,HEAVY()+8,1.4); G.hip.v-=9*G.s; } } },
    rec(G,A,q,o){ const u=sm(.55,1,q); o.pitch=lerp(1.0,.2,u); o.hip=lerp(2.5,4.5,u)*G.s; if(u<.4) for(const i of [0,1]) G.H(i,2.5,(i?1:-1)*1.7,.45,12); } },
  stomp:{ W:.9,B:.3,R:1.1,link:.16, gl:(G,A)=>G.B['ft'+A.i].b,
    lock(G,A){ A.at=G.aim(A,.3); G.goTo(A,A.at,1.1,5,.17,.1); A.r=.9*G.s+1.7; FX.ring(A.at,.3,A.r,CUE+.16,0xff3020,true); },
    wind(G,A,q,o){ const g=A.i?1:-1; o.pitch=-.18*q; o.roll=g*.16*q; o.hip=4.85*G.s; G.F(A.i,.9*q,.8*g,2.3*sm(0,.8,q)); for(const i of [0,1]) G.H(i,.3,(i?1:-1)*2.6,6.2,8); },
    burst(G,A,t,o){ G.lunge(A,t); o.pitch=.4; o.hip=3.9*G.s; const ft=G.feet[A.i]; G.ftT[A.i]={p:A.at.clone().setY(.36*G.s),w:36}; for(const i of [0,1]) G.H(i,-.6,(i?1:-1)*2.4,4,12); if(!A.hit&&t>.13&&(ft.p.y<.7*G.s||t>.24)){ A.hit=1; Tools.footDown(ft.p,G.s); if(G.act!==A) return; G.boom(A.at,A.r,LIGHT()+9,.8); } },
    rec(G,A,q,o){ o.pitch=lerp(.45,.15,q); o.hip=lerp(4,4.6,q)*G.s; if(q>.35) G.ftT=[null,null]; } },
  volley:{ W:1.1,R:1.2,link:.3, gl:G=>G.B.ha1.b, dur:A=>.62*A.n+.1,
    lock(){},
    wind(G,A,q,o){ const u=sm(.55,.95,q); A.i=1; o.pitch=lerp(1.15,-.3,u); o.hip=lerp(2.9,4.6,u)*G.s; o.twist=.5*u; if(q<.55) G.H(1,2.5,1.2,.45,10); else G.H(1,-1.3,1.2,10,10); G.H(0,1.6,-1.8,lerp(3,6,u),8); if(q>.5&&!A.rk){ A.rk=1; G.newRock(); cam3.shake(.2); SND.thud(.5); } },
    burst(G,A,t,o){ A.c??=0; const k=Math.floor(t/.62), u=t/.62-k; o.want=Math.atan2(P.pos.x-G.pos.x,P.pos.z-G.pos.z); o.tk=1; if(k<A.n){ if(u<.3){ o.pitch=.55; o.twist=-.55; G.H(1,3.6,.6,6.4,26); if(A.c===k&&u>.17){ A.c=k+1; G.throwRock(A,k); } } else { if(!G.rock&&k<A.n-1) G.newRock(); o.pitch=-.25; o.twist=.5; G.H(1,-1.2,1.3,10,15); } } o.hip=4.5*G.s; G.H(0,1.4,-2,5,8); },
    rec(G,A,q,o){ o.pitch=.35*(1-q); o.hip=4.4*G.s; G.H(1,2.4,.4,2.6,7); } },
  grab:{ W:1.0,B:.4,R:1.2,link:.3, gl:(G,A)=>G.B['ha'+A.i].b,
    lock(G,A){ A.on=P.mode==='body'&&P.surf?.giant; A.at=A.on?add(P.pos,P.up,.6):add(G.aim(A,.36),UP,.9); if(!A.on){ G.goTo(A,A.at,3.0,9,.2,.4); FX.ring(A.at,.2,.75*G.s+.8,CUE+.2,0xff3020,true); } A.loc=A.on?{s:P.surf,l:P.surf.local(A.at)}:null; },
    wind(G,A,q,o){ const g=A.i?1:-1; if(P.mode==='body'&&P.surf?.giant){ G.handT[A.i]=add(P.pos,P.up,lerp(2.6,1.7,q)*G.s); G.handW[A.i]=9; } else { o.pitch=.35*q; o.twist=g*.5*q; o.hip=lerp(4.7,3.9,q)*G.s; G.H(A.i,-.8,g*3.2,6.5+.25*Math.sin(A.t*18),9); G.H(1-A.i,2,-g*1.8,4,8); } },
    burst(G,A,t,o){ const g=A.i?1:-1; if(!A.on){ G.lunge(A,t); o.pitch=1.15; o.hip=2.9*G.s; o.twist=-g*.35; } const at=A.loc?A.loc.s.world(A.loc.l):A.at; G.handT[A.i].copy(at); G.handW[A.i]=30; if(!A.hit&&t>.12&&t<.32){ const h=G.B['ha'+A.i], c=add(P.pos,P.up,.8); if(h.dist(c)<.35+.1*G.s||G.hands[A.i].x.distanceTo(at)<.8*G.s&&c.distanceTo(at)<.7*G.s+.7){ if(P.inv>0) G.hitP(1,V()); else { A.hit=1; G.catch(A.i); } } } if(!A.w8){ A.w8=1; SND.whoosh(1.8); } },
    rec(G,A,q,o){ if(A.on) return; o.pitch=lerp(.9,.2,q); o.hip=lerp(3.1,4.5,q)*G.s; } },
  swat:{ W:.75,B:.34,R:.7,link:.2, gl:(G,A)=>G.B['ha'+A.i].b,
    lock(G,A){ A.at=add(P.pos,P.up,.4); A.n=P.up.clone(); A.loc=P.surf?{s:P.surf,l:P.surf.local(A.at)}:null; },
    wind(G,A,q,o){ G.handT[A.i]=add(P.pos,P.up,lerp(2.6,1.9,q)*G.s); G.handW[A.i]=10; o.twist=(A.i?-1:1)*.2*q; },
    burst(G,A,t){ const at=A.loc?A.loc.s.world(A.loc.l):A.at; G.handT[A.i].copy(at); G.handW[A.i]=32; if(!A.hit&&t>.15){ A.hit=1; cam3.shake(.4); SND.thud(1); FX.burst(at,8,G.L.plate,5,.15*G.s); if(P.pos.distanceTo(at)<.45*G.s+.9) G.hitP(G.armless(A.i)?LIGHT()*.5:LIGHT()+4,add(add(A.n,UP,.6),G.side,(A.i?-1:1)*.5).multiplyScalar(13)); else if(P.mode==='body'){ G.damage(G.maxHp*.025,at,'ตบโดนตัวเอง'); P.gain(14); } } },
    rec(){} },
  shake:{ W:.75,B:1.0,R:.8,link:.2, gl:G=>G.B.torso.b,
    lock(){ tell('มันจะสลัด วิ่งให้เร็ว หรือกดค้างเกาะไว้',1.6); },
    wind(G,A,q,o){ o.pitch=.55*q; o.hip=lerp(4.7,3.6,q)*G.s; for(const i of [0,1]) G.H(i,1.4,(i?1:-1)*1.5,4.2,9); },
    burst(G,A,t,o){ const k=clamp(3/G.s,.6,1)*sm(0,.1,t)*(1-sm(.8,1,t)); o.twist=Math.sin(t*19)*.75*k; o.roll=Math.sin(t*15)*.3*k; o.pitch=.2+Math.sin(t*12)*.25*k; for(const i of [0,1]) G.H(i,1,(i?1:-1)*3.2,5.5,12); if(!A.w8){ A.w8=1; SND.roar(.8); } if(t>.12&&t<.85&&P.mode==='body'&&P.surf?.giant&&P.speed<Math.min(TUNE.armorSpeed,G.L.body*.7)&&P.charge<=0) G.hitP(LIGHT()*.7,add(P.up.clone(),UP,.7).multiplyScalar(13)); },
    rec(G,A,q,o){ o.pitch=.35*(1-q); } },
  /* เอาตัวกระแทกเสา บี้คนที่เกาะอยู่ */
  ram:{ W:1.1,R:1.4,link:.3, gl:G=>G.B.neck.b, dur:A=>A.D+.15,
    lock(G,A){ tell('มันจะเอาตัวกระแทกเสา กระโดดออก!',1.2); const to=flat(A.p.a).sub(flat(G.pos)); A.dir=unit(to); A.L=Math.max(.1,to.length()-1.35*G.s-A.p.ra); A.D=clamp(A.L/(26+5*G.s),.12,.6); },
    wind(G,A,q,o){ const c=flat(A.p.a).sub(flat(G.pos)); A.bk??=P.pos.clone().sub(G.P).dot(G.f)<0?Math.PI:0; o.want=Math.atan2(c.x,c.z)+A.bk; o.tk=2; o.pitch=(A.bk?.45:-.2)*q; o.hip=lerp(4.7,3.8,q)*G.s; for(const i of [0,1]) G.H(i,1.8,(i?1:-1)*2.4,5.5,8); },
    burst(G,A,t,o){ const q=clamp(t/A.D,0,1), d=A.L*(q*q-(A.p0||0)); A.p0=q*q; o.noTurn=1; G.carry(A.dir.clone().multiplyScalar(d)); G.pos.y=Math.sin(q*Math.PI)*.25*G.s; o.pitch=A.bk?-.3:.35; o.hip=4*G.s; const e=A.bk?-1:1; for(const i of [0,1]){ G.F(i,(i?1.3:-1.2)*e,(i?1:-1)*.9,.4*(1-q)); G.H(i,1.5*-e,(i?1:-1)*2.6,6,14); }
      if(q>=1&&!A.hit){ A.hit=1; G.pos.y=0; const at=flat(A.p.a).setY(6*G.s); cam3.shake(1); SND.thud(1.7); FX.burst(at,40,0xe2cdb4,9,.3*G.s); World.hitPillar(A.p,55,A.dir.clone()); if(P.mode==='body'&&P.surf?.giant&&P.pos.y>2.6*G.s) G.hitP(HEAVY()+8,add(P.up.clone().multiplyScalar(12),UP,8)); else G.damage(G.maxHp*.03,at,'เจ็บเอง'); } },
    rec(G,A,q,o){ o.pitch=.5*(1-q); o.hip=lerp(3.5,4.6,q)*G.s; o.roll=Math.sin(q*9)*.1*(1-q); G.ftT=[null,null]; } },
  /* แสงทำลาย: อ้าปากชาร์จ แล้วกวาดสูงจากพื้น 1 เมตร */
  ray:{ W:1.25,R:1.5,link:.5, gl:G=>G.mouth(), dur:A=>A.n+(A.n-1)*.5,
    lock(G,A){ const to=G.aim(A,0).sub(flat(G.pos)); A.c=Math.atan2(to.x,to.z); A.sg=wrap(A.c-G.yaw)>0?-1:1; },
    wind(G,A,q,o){ if(!A.say){ A.say=1; tell('หมอบ! ปัดลงค้าง',2.6); SND.tone(110,900,1.2,.16,'sawtooth'); } const b=sm(0,.45,q)*(1-sm(.75,1,q)), k=sm(.65,.95,q); o.pitch=-.35*b+1.15*sm(.7,1,q); o.hip=lerp(4.7,2.7,sm(.6,1,q))*G.s; for(const i of [0,1]) G.H(i,lerp(-1,2.7,k),(i?1:-1)*lerp(2.8,2,q),lerp(4.6,.42,k),10); A.orb=q; if(A.c!==undefined) G.setBeam(A,A.c+A.sg*1.2,false); if((A.pt=(A.pt||0)+G.dt_)>.03){ A.pt=0; FX.burst(add(G.mouth(),V(rnd(-1,1),rnd(-1,1),rnd(-1,1)),G.s),1,0xff5a3a,.5,.12*G.s,0,.3); } },
    burst(G,A,t,o){ const k=Math.floor(t/1.5), u=t-k*1.5, sg=A.sg*(k%2?-1:1), on=u<1; A.orb=1; o.pitch=1.15; o.hip=2.7*G.s; o.noTurn=1; const ang=A.c+sg*lerp(1.2,-1.2,sm(-.12,1.08,Math.min(u,1))); G.yaw+=wrap(A.c+wrap(ang-A.c)*.5-G.yaw)*damp(12,G.dt_); for(const i of [0,1]) G.H(i,2.7,(i?1:-1)*2,.42,14); G.setBeam(A,ang,on); if(on&&A.kk!==k){ A.kk=k; A.la=undefined; SND.noise(300,2400,1,.4,'bandpass'); SND.tone(70,50,1,.4,'sawtooth'); if(k) tell('มาอีกรอบ หมอบไว้!',1); } if(!on&&u>1.5-CUE&&A.k2!==k){ A.k2=k; G.cue(A,true); } if(on){ cam3.shake(.22); G.beamHit(A); } },
    rec(G,A,q,o){ A.orb=0; const u=sm(.55,1,q); o.pitch=lerp(1.2,.2,u)+.04*Math.sin(A.t*9)*(1-u); o.hip=lerp(2.6,4.5,u)*G.s; if(u<.5) for(const i of [0,1]) G.H(i,2.7,(i?1:-1)*2,.42,10); } },
  roar:{ W:.8,B:.9,R:.35,link:.1, gl:G=>G.B.head.b,
    lock(G){ FX.ring(G.pos,1,2.6*G.s+5,CUE+.05,0xff3020,true); },
    wind(G,A,q,o){ o.pitch=.7*q; o.hip=lerp(4.7,3.3,q)*G.s; for(const i of [0,1]) G.H(i,1.4*q,(i?1:-1)*1.2,4.6,9); },
    burst(G,A,t,o){ o.pitch=-.4+.03*Math.sin(t*50); o.hip=4.9*G.s; A.open=1; for(const i of [0,1]) G.H(i,-1.2,(i?1:-1)*3.1,5.8+.1*Math.sin(t*43+i),14); if(!A.hit&&t>.05){ A.hit=1; SND.roar(1.5); cam3.shake(1); for(const r of [1,1.6,2.4]) FX.ring(G.pos,.5,(2.6*G.s+5)*r,.5*r,0xffb090); const d=P.pos.distanceTo(add(G.pos,UP,clamp(P.pos.y,0,9*G.s))); if(d<2.6*G.s+5) G.hitP(LIGHT()*.6,add(unit(flat(P.pos).sub(flat(G.pos))).multiplyScalar(20),UP,9)); } },
    rec(){} },
};
/* ท่าที่ไม่ใช่การตี */
const FREE={
  fake(G,A,o){ const q=sm(0,.3,A.t)*(1-sm(.36,.5,A.t)), g=A.i?1:-1; o.pitch=-.25*q; o.twist=g*.4*q; o.speed=.5; o.turn=1; G.H(A.i,lerp(.6,-.6,q),g*1.5,lerp(4.5,10,q),13); if(A.t>.55) G.end(.05); },
  hop(G,A,o){ const D=.3+.045*G.s, q=clamp(A.t/D,0,1); if(!A.fr){ A.fr=1; A.p=0; SND.whoosh(1); FX.burst(flat(G.pos),8,L_().ground,1.5*G.s,.2*G.s,.5,.6); } const e=easeOut(q), d=A.d.clone().multiplyScalar(e-A.p); A.p=e; d.y=Math.sin(q*Math.PI)*.55*G.s-G.pos.y; G.carry(d); const lx=clamp(A.d.dot(G.side)/(3*G.s),-1,1); o.roll=-lx*.28*Math.sin(q*Math.PI); o.hip=lerp(4.1,3.7,q)*G.s; o.pitch=.3; for(const i of [0,1]) G.F(i,i?.3:-.3,(i?1:-1)*1.0-lx*.7*(1-q),.45*Math.sin(q*Math.PI)); if(q>=1){ const i=lx>0?1:0; G.end(null); G.step(G.feet[i],i); } },
  kneel(G,A,o){ o.kneel=1; o.hip=2.5*G.s; o.noTurn=1; o.pitch=(G.final?.85:.55)+Math.sin(time*2)*.04; if(G.final&&A.t>(A.say||6)){ A.say=A.t+7; tell('วิ่งชนตัวมันเพื่อปีน แล้วฟันจุดแดงหลังคอ',3); } if(A.sl){ G.carry(A.sl.clone().multiplyScalar(G.dt_)); A.sl.multiplyScalar(Math.exp(-4*G.dt_)); if(A.sl.length()<1) A.sl=null; } for(const i of [0,1]) G.H(i,2.9,(i?1:-1)*1.7,.45,9);
    if(!G.final&&(A.t>(A.len||6.5)||A.hp-G.cap>G.maxHp*.4)){ G.weak.forEach(w=>{ if(w.kind==='ankle'&&!w.gone){ w.broken=false; w.hp=w.max*.6; } }); G.trips=0; G.begin('roar',{q:1}); } },
  pin(G,A,o){ const j=Math.sin(A.t*17)*(.6+.4*Math.sin(A.t*2.3)); o.noTurn=1; o.hip=(3.5+.12*j)*G.s; o.pitch=.55+.1*Math.sin(A.t*5); o.twist=.3*Math.sin(A.t*7)+.05*j; o.roll=.1*Math.sin(A.t*4.1); A.open=.5+.5*Math.sin(A.t*6); for(const i of [0,1]) G.H(i,.6+.4*Math.sin(A.t*6+i*2),(i?1:-1)*(2.6+.25*j),4.2+1.1*Math.sin(A.t*5+i*3),10); if((A.d=(A.d||0)+G.dt_)>.35){ A.d=0; FX.burst(flat(G.feet[G.r2^=1].p),4,L_().ground,1.4*G.s,.16*G.s,.6,.5); } if((A.rl=(A.rl||0)+G.dt_)>A.len){ SND.roar(.7); G.end(.2); } },
  sleep(G,A,o){ const c=World.cave, b=Math.sin(A.t*1.7); o.kneel=1; o.noTurn=1; o.hip=(2.05+.06*b)*G.s; o.pitch=1.28+.05*b; for(const i of [0,1]) G.H(i,2.6,(i?1:-1)*.9,.42,5); A.see=G.at(3.4,1.2,0); if(A.t>.8){ G.sleeping=true; G.cap=Math.max(G.cap,Math.min(G.maxHp*A.cap,G.cap+G.maxHp*.03*G.dt_)); G.hp=Math.min(G.cap,G.hp+G.maxHp*.06*G.dt_); if((A.z=(A.z||0)+G.dt_)>.9){ A.z=0; FX.num(add(G.B.head.b,UP,.8*G.s),'+ฟื้นพลัง',20,'#7dff9a'); SND.noise(140,60,.8,.12); } }
    if(c.closed){ G.sleeping=false; G.noHeal=true; tell('ถ้ำถล่มทับมันแล้ว! ฟันหลังคอ',3); G.damage(G.maxHp*.05,G.B.torso.b,'ถ้ำถล่ม'); G.fallKneel(9); } else if(G.cap>=G.maxHp*A.cap-1&&G.hp>=G.cap-1){ G.sleeping=false; tell('มันฟื้นแล้ว!',2); G.begin('roar'); } },
  /* ปากถ้ำปิด: ทุบหินสี่ทีแล้วหมดแรง */
  pound(G,A,o){ const k=A.t/.75, n=Math.floor(k), u=k-n; o.want=Math.atan2(World.cave.pos.x-G.pos.x,World.cave.pos.z-G.pos.z); o.turn=1; if(n>=4){ G.noHeal=true; tell('มันเข้าถ้ำไม่ได้ หมดแรงแล้ว! ฟันหลังคอ',3); G.fallKneel(10); return; } const up=u<.6; o.pitch=up?-.3:.7; o.hip=(up?4.8:3.7)*G.s; o.Q=up?1.4:3; for(const i of [0,1]) G.H(i,up?-.3:3.3,(i?1:-1),up?10.5:4.2,up?12:30); if(!up&&u>.74&&A.n!==n){ A.n=n; cam3.shake(.7); SND.thud(1.4); FX.burst(G.at(3.4,0,4),22,0x8a7a70,8,.25*G.s); } },
};

Object.assign(Giant.prototype,{ slowMul:1, sleeping:false, phase2:false, goal:null, beam:null, agg:0, healN:0, noHeal:false, seq:null, rock:null, held:null, focus:0, bored:0, cy:0, onN:0, strN:0, wreck:0, irk:0, r2:0, dt_:0, rate:1,
  hand(i){ return this.hands[i].x; },
  start(k,o={}){ this.act={k,t:0,...o}; },
  /* จุดเทียบกับตัวยักษ์ หน่วยเป็นเท่าของตัว */
  at(f,sd,up){ return add(add(this.pos,this.f,f*this.s),this.side,sd*this.s).setY(this.pos.y+up*this.s); },
  H(i,f,sd,up,w){ this.handT[i]=this.at(f,sd,up); this.handW[i]=w; },
  /* เท้าอิสระ (ตอนกระโจน พุ่ง ยกขา) */
  F(i,f,sd,up,w=16){ this.ftT[i]={p:this.at(f,sd,up+.36),w}; },
  carry(d){ const o=this.pos.clone(); this.pos.add(d); this.pos.y=Math.max(0,this.pos.y); const l=flat(this.pos).length(); if(l>95){ this.pos.x*=95/l; this.pos.z*=95/l; } const e=this.pos.clone().sub(o); for(const i of [0,1]){ this.hands[i].x.add(e); if(this.ftT[i]) this.feet[i].p.add(e); } },
  spin(a){ this.yaw+=a; const q=new T.Quaternion().setFromAxisAngle(UP,a); for(const i of [0,1]) this.F(i,i?.4:-.2,(i?1:-1)*1.15,0,14); for(const i of [0,1]) for(const v of [this.hands[i].x,this.feet[i].p]) v.sub(this.pos).applyQuaternion(q).add(this.pos); },
  /* จุดที่จะตี: เล็งไปข้างหน้าทางที่เป้ากำลังวิ่ง */
  aim(A,lead){ if(A.tg) return flat(A.tg.pos||A.tg.a); const v=flat(P.vel).clampLength(0,L_().run*1.2); return flat(P.pos).addScaledVector(v,P.mode==='ground'||P.mode==='horse'?lead*.85:lead*.4); },
  goTo(A,at,off,max,dur,h){ const d=flat(at).sub(flat(this.pos)), l=d.length(), s=this.s, raw=l-off*s, m=clamp(raw,-1.2*s,max*s), k=clamp(Math.abs(m)/(max*s),0,1); A.go={d:unit(d,this.f).multiplyScalar(m),p:0,dur:dur*lerp(.7,1.25,k),h:h*clamp(Math.abs(m)/(3*s),0,1)}; A.yf=Math.atan2(d.x,d.z); if(raw>max*s) at.copy(add(flat(this.pos),unit(d),off*s+m).setY(at.y)); },
  lunge(A,t,still){ const g=A.go; if(!g) return; const q=clamp(t/g.dur,0,1), e=easeOut(q), big=g.h>.12; if(g.p<1){ if(big&&q<1&&A.k!=='stomp'){ const n=A.i?0:1; this.F(n,1.5,(n?1:-1)*.85,.35*(1-q),18); this.F(1-n,-1.3,(n?-1:1)*.85,.15*(1-q),18); } const d=g.d.clone().multiplyScalar(e-g.p); g.p=e; d.y=big?Math.sin(q*Math.PI)*g.h*this.s-this.pos.y:0; this.carry(d); } if(!still) this.yaw+=wrap(A.yf-this.yaw)*damp(18,this.dt_); },
  mouth(){ return this.B.head.world(V(0,.15*this.s,.7*this.s)); },
  /* ตีโดนผู้เล่น: ความเร็วยังเป็นเกราะ แต่ต้องเร็วกว่าวิ่งปกติ */
  hitP(d,kick,raw){ if(P.mode==='cine'||P.hp<=0||state!=='play') return false; if(P.inv>0&&!(P.roll>0||Horse.hop>0||P.sinceHurt<.95)) P.inv=0; /* พุ่งฟันไม่กันตาย ต้องกลิ้งหลบเอง */ const had=P.inv>0, hp=P.hp, sp=P.speed; if(raw||sp<=Math.max(TUNE.armorSpeed,L_().run*1.35)) P.speed=Math.min(sp,TUNE.armorSpeed); P.hurt(d,kick); if(P.speed<sp) P.speed=sp; if(!had&&P.hp<hp){ const k=this.act.k; (this.log??={})[k]=(this.log[k]||0)+1; this.bored=0; P.hurtT=d>35?.7:.42; return true; } return false; },
  /* แรงระเบิดบนพื้น */
  boom(at,r,d,pw=1){ const g=flat(at), dir=unit(flat(P.pos).sub(g)); World.blast(g,r,pw,this.f); FX.ring(g,.5,r*1.15,.45,0xfff0d0); FX.burst(g,20,L_().ground,1.6*this.s+3,.22*this.s,.8,1); cam3.shake(clamp(1.1-P.pos.distanceTo(g)/60,.15,.9)); SND.thud(1.1); const far=flat(P.pos).distanceTo(g); /* แรงระเบิดเป็นโดม ตรงกลางสูง ขอบต่ำพอกระโดดพ้น */ if(far<r&&P.pos.y<1.25+(r-far)*.55&&P.mode!=='body') this.hitP(d,add(dir.multiplyScalar(13),UP,9)); },
  quake(at,r,d){ this.boom(at,r,d); },
  scrape(p){ if((this.sc=(this.sc||0)+this.dt_)>.025){ this.sc=0; FX.burst(flat(p),4,L_().ground,2*this.s,.2*this.s,.6,.6); } const A=this.act; A.hs??=[]; for(const h of World.houses) if(h.alive&&!A.hs.includes(h)&&flat(h.pos).distanceTo(flat(p))<1.2*this.s+1.5){ A.hs.push(h); World.blast(h.pos,1.2*this.s+1,1,this.f); } for(const q of [...pillars]) if(!A.hs.includes(q)&&flat(q.a).distanceTo(flat(p))<.9*this.s+q.ra){ A.hs.push(q); World.hitPillar(q,40,this.f); cam3.shake(.5); SND.thud(1.2); } },
  trample(A,k){ A.hs??=[]; for(const h of World.houses) if(h.alive&&!A.hs.includes(h)&&flat(h.pos).distanceTo(flat(this.pos))<k*this.s+1.5){ A.hs.push(h); World.blast(h.pos,k*this.s+1,1,A.dir||this.f); } },
  /* ก้อนหิน */
  newRock(){ this.rock={o:mesh(new T.DodecahedronGeometry(.55*this.s,0),mat(0x5a3f45)),p:this.B.ha1.b.clone(),v:V(),g:0}; },
  throwRock(A,n){ const b=this.rock; if(!b) return; this.rock=null; const v=flat(P.vel).clampLength(0,L_().run*1.2), tt=clamp(P.pos.distanceTo(b.p)/(34+4*this.s),.75,1.7), at=A.tg?flat(A.tg.pos||A.tg.a):add(P.pos,v,tt*(n%2?.35:.9)); b.v.copy(add(at,b.p,-1)).multiplyScalar(1/tt); b.v.y+=10*tt; const tl=(b.v.y+Math.sqrt(Math.max(0,b.v.y*b.v.y+40*(b.p.y-.5*this.s))))/20; b.at=flat(add(b.p,b.v,tl)); b.r=.7*this.s+1.7; FX.ring(b.at,.4,b.r,tl,0xff3020,true); SND.whoosh(2); (this.rocks??=[]).push(b); },
  updRocks(dt){ const s=this.s, r=this.rock; if(r){ r.g=Math.min(1,r.g+dt*7); r.p.copy(this.B.ha1.b); r.o.position.copy(r.p); r.o.scale.setScalar(Math.max(.01,r.g)); if(this.act.k!=='volley'){ r.r=1; (this.rocks??=[]).push(r); this.rock=null; } } if(!this.rocks?.length) return; const as=f=>{ const k=this.act.k; this.act.k='volley'; f(); this.act.k=k; };
    this.rocks=this.rocks.filter(b=>{ b.v.y-=20*dt; b.p.addScaledVector(b.v,dt); b.o.rotation.x+=dt*5; b.o.position.copy(b.p); const v=b.v.length()>12; if(v&&b.p.distanceTo(add(P.pos,UP,.9))<.55*s+.6) as(()=>this.hitP(LIGHT()+12,unit(b.v).multiplyScalar(13).add(V(0,7,0)))); if(b.p.y>.5*s) return true; if(v){ as(()=>this.boom(b.p,b.r,LIGHT()+6,.7)); FX.burst(b.p,14,0x5a3f45,9,.4); } scene.remove(b.o); b.o.geometry.dispose(); return false; }); },
  /* คว้าตัว: กำ ยก แล้วทุ่ม */
  catch(i){ this.cancel(); this.held={i,t:0}; P.cut(); P.lunge=null; P.charging=false; P.charge=0; SND.hit(1); slow(.3,.15); this.start('hold',{i}); },
  doHold(dt,o){ const h=this.held, i=h.i, g=i?1:-1, s=this.s; h.t+=dt; o.noTurn=1; if(P.hp<=0||P.mode==='cine'){ this.held=null; this.end(1); return; } if(h.t<.75){ o.pitch=-.25; o.twist=g*.1; this.H(i,1.9,g*.9,8.6,10); } else { o.pitch=1.1; o.hip=3*s; o.Q=3; this.H(i,3.2,g*.6,1.0,26); } this.H(1-i,.4,-g*2.6,3.6,8); P.mode='air'; P.surf=null; P.vel.set(0,0,0); P.noAtt=.3; P.hurtT=Math.max(P.hurtT,.45); if(h.t>.96){ this.held=null; P.inv=0; const at=flat(P.pos); P.pos.y=Math.max(.2,P.pos.y); this.start('grab',{i,w:0,n:1,n0:0,hit:1,lk:1,at:add(at,UP,.5)}); this.act.t=MV.grab.B+.01; World.blast(at,1.2*s+1.5,.8,this.f); cam3.shake(1); this.hitP(HEAVY()+10,add(this.f.multiplyScalar(17),UP,9)); } },
  placeHeld(){ if(this.held){ P.pos.copy(this.B['ha'+this.held.i].world(V(0,.45*this.s,.42*this.s))).addScaledVector(UP,-.7); P.pos.y=Math.max(0,P.pos.y); P.vel.set(0,0,0); } },
  /* แสง: จากปากลงพื้น แล้วพุ่งเรียดพื้น เสาบังแสงได้ */
  setBeam(A,ang,on){ const s=this.s, d=V(Math.sin(ang),0,Math.cos(ang)), a=add(flat(this.pos),d,3.9*s).setY(1); let L=78; for(const p of pillars){ const c=flat(p.a).sub(flat(a)), k=c.dot(d); if(k>0&&k<L&&Math.abs(c.x*d.z-c.z*d.x)<p.ra) L=k; } this.beam={m:this.mouth(),a,b:add(a,d,L),r:.75,on,ang,d,L}; },
  beamHit(A){ const B=this.beam, dt=this.dt_, s=this.s, rel=flat(P.pos).sub(flat(this.pos)), an=Math.atan2(rel.x,rel.z), l=rel.length(), k=l-3.9*s, w=(B.r+.35)/Math.max(l,1), last=A.la; A.la=B.ang; const side=wrap(an-B.ang), was=last===undefined?side:wrap(an-last), cross=Math.abs(side)<w||side*was<0&&Math.abs(side)<1&&Math.abs(was)<1;
    if(cross&&!(P.mode==='body'&&P.surf?.giant)){ const y=P.pos.y, bh=k>0?1:lerp(B.m.y,1,clamp(l/(3.9*s),0,1)); if(!P.prone&&y<bh+B.r&&y+1.7>bh-B.r&&k<B.L) this.hitP(70,add(B.d.clone().multiplyScalar(10),UP,8),true); }
    A.ln=(A.ln||0)+dt; if(A.ln>.08){ A.ln=0; World.line(B.a.clone(),B.b.clone(),B.r+.6,1); } A.ex=(A.ex||0)+dt; if(A.ex>.075){ A.ex=0; A.en=(A.en||0)+1; const q=A.en%3===0?clamp(k,4,Math.max(4,B.L)):rnd(3,Math.max(4,Math.min(58,B.L))); (this.later??=[]).push({t:.45,p:add(B.a,B.d,q).setY(0),r:rnd(2.4,3.4)+.45*s}); FX.burst(add(B.a,B.d,rnd(0,Math.min(50,B.L))).setY(.4),3,0xffb060,6,.3,.6,.5); } },
  drawBeam(){ const B=this.beam, A=this.act, orb=A.k==='ray'?A.orb||0:0; if(!this.rayO){ if(!B&&!orb) return; const g=this.rayO=new T.Group(); scene.add(g); const m=(c,o)=>glow(c,{transparent:true,opacity:o,depthWrite:false,fog:false,blending:o<1?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide}), ball=new T.IcosahedronGeometry(1,1); g.c=[m(0xfff4e0,1),m(0xff5a20,.5)]; g.ball=ball; g.q=[0,1,2,3].map(i=>mesh(rayGeo,g.c[i&1],g,false)); g.orb=[0,1].map(i=>mesh(ball,g.c[i],g,false)); g.hit=mesh(ball,g.c[1],g,false); [...g.q,...g.orb,g.hit].forEach(o=>o.frustumCulled=false); }
    const g=this.rayO, s=this.s, m=this.mouth(), f=1+.18*Math.sin(time*70); g.visible=!!B||orb>0; if(!g.visible) return; g.orb.forEach((o,i)=>{ o.visible=orb>0; o.position.copy(m); o.scale.setScalar(Math.max(.01,orb*orb*(i?.75:.42)*s*f)); o.rotation.y=time*9; }); g.hit.visible=!!B?.on; const w=B?B.on?B.r*f:.07:0; g.q.forEach((o,i)=>{ o.visible=!!B; if(!B) return; const p=i<2?m:B.a, q=i<2?B.a:B.b, k=w*(i&1?1.35:.6); o.position.copy(p); o.lookAt(q); o.scale.set(k,k,p.distanceTo(q)); }); if(B){ g.hit.position.copy(B.a); g.hit.scale.setScalar(1.4*f*B.r+.3*s); if(A.k!=='ray') this.beam=null; } },
  updLater(dt){ if(this.later?.length) this.later=this.later.filter(e=>{ e.t-=dt; if(e.t>0) return true; World.blast(e.p,e.r,.8,V()); FX.burst(e.p,9,0xffa040,9,.45,.5,.6); return false; }); },
  /* วาบเตือนก่อนฟาด */
  cue(A,quiet){ this.gl=1; SND.tone(1500,2300,.16,.13,'triangle'); if(!quiet&&!A.tg&&P.pos.distanceTo(this.pos)<14*this.s&&A.k!=='shake') slow(.45,.13); },
  begin(k,o={}){ const M=MV[k]; if(k==='ram'&&!(o.p=this.nearPillar(40+4*this.s))) return this.begin('shake'); this.ftT=[null,null]; this.start(k,o); const A=this.act, i=o.i??(o.o&&this.li!==undefined?1-this.li:this.sideOf(A)); A.i=k==='stomp'||k==='dash'?i:this.armless(i)&&!this.armless(1-i)?1-i:i; this.li=A.i; A.n0=o.hold||0; A.w=M.W*(o.q?.74:1)+A.n0; A.n=o.n||1; SND.noise(160,420,.45,.12); if(!this.seq?.i) SND.roar(.25); },
  sideOf(A){ if(P.mode==='body'&&P.surf?.giant&&!A.tg){ const id=Object.keys(this.B).find(k=>this.B[k]===P.surf)||''; if(/^(ua|fa|ha)0/.test(id)) return 1; if(/^(ua|fa|ha)1/.test(id)) return 0; } const t=A.tg?flat(A.tg.pos||A.tg.a):P.pos; return t.clone().sub(this.pos).dot(this.side)>0?1:0; },
  nearPillar(m){ let b=null,bd=m; for(const p of pillars){ if(p.alive===false) continue; const d=flat(p.a).distanceTo(flat(this.pos)); if(d<bd){ bd=d; b=p; } } return b; },
  combo(str,tg){ this.seq={m:str.m,i:0,n:str.n,tg}; const [k,o={}]=str.m[0]; this.begin(k,{...o,tg}); },
  end(cd){ this.start('idle'); this.ftT=[null,null]; if(cd!==null&&cd!==undefined) this.cd=Math.max(.05,cd)*(this.phase2?.7:1); if(this.pos.y>0) this.carry(V(0,-this.pos.y,0)); },
  doMove(o){ const A=this.act,M=MV[A.k], on=P.mode==='body'&&P.surf?.giant; if(A.t<A.w){ if(A.k==='swat'&&!on){ this.end(.4); return; } if(A.t>=A.w-CUE&&!A.lk){ A.lk=1; M.lock(this,A); this.cue(A); } o.tk=A.lk?0:2.2; if(A.tg) o.want=Math.atan2((A.tg.pos||A.tg.a).x-this.pos.x,(A.tg.pos||A.tg.a).z-this.pos.z); if(A.k==='sweep'){ o.want=(A.yf??o.want)+(A.off||0); o.tk=2.5; } else if(A.yf!==undefined){ o.want=A.yf; o.tk=2.5; } o.Q=1.35; M.wind(this,A,sm(0,1,Math.min(1,A.t/(A.w-A.n0-CUE*.5))),o); if(A.n0&&A.t>A.w-A.n0-CUE) for(const i of [0,1]) this.handT[i].y+=.06*this.s*Math.sin(A.t*40); return; }
    if(!A.lk){ A.lk=1; M.lock(this,A); } const B=M.dur?M.dur(A):M.B, t=A.t-A.w; if(t<B){ o.Q=2.7; M.burst(this,A,t,o); return; }
    if(A.pw===undefined){ A.pw=1; M.burst(this,A,B-1e-4,o); if(this.act!==A) return; } // เฟรมยาวแค่ไหน จังหวะโดนก็ไม่หาย
    this.beam=null; const nx=this.seq&&this.seq.i+1<this.seq.m.length&&!(on&&!A.tg)&&state==='play', R=nx?M.link:M.R*(this.phase2?.88:1), q=(t-B)/R; o.Q=1.2; o.turn=nx?1:q>.75?.6:0; if(q<1){ M.rec(this,A,nx?q*.6:q,o); return; }
    if(nx){ const S=this.seq, [k,p={}]=S.m[++S.i]; this.begin(k,{...p,tg:S.tg&&S.tg.alive!==false?S.tg:undefined}); } else { this.seq=null; this.strN++; this.end(this.ai.cd*(A.k==='roar'?.3:A.tg?3:1)*rnd(.8,1.15)); /* พังบ้านแล้วเว้นช่วง ให้คนเล่นมาขวางทัน */ } },
  /* เลือกว่าจะไปทำอะไร: หนีไปนอน / ไล่คน / พังเสาที่คนยืน / พังหมู่บ้าน */
  pickGoal(on,dist){ const s=this.s, c=World.cave, hs=World.houses.filter(h=>h.alive), me={k:'player',pos:P.pos}, low=this.cap/this.maxHp; if(!this.final&&!this.noHeal&&this.healN<(level>=2?2:1)&&low<(this.healN?.25:.45)) return {k:'cave',pos:add(c.pos,c.out,c.closed?3.4*s:0)};
    if(on) return me; if(P.mode==='body'&&pillars.includes(P.surf)){ this.focus=4; return {k:'pillar',pos:flat(P.surf.a),tg:P.surf}; } if(!hs.length) return me; if(dist<5*s+5) this.focus=Math.max(this.focus,2.5); if(this.bored<3){ if(this.focus>0) return me; } else if(this.wreck>=(this.wk0??=this.wreck+2)){ this.bored=0; this.wk0=undefined; }
    let b=null,bd=1e9; for(const h of hs){ const d=flat(h.pos).distanceTo(flat(this.pos))+(this.goal?.tg===h?-8:0); if(d<bd){ bd=d; b=h; } } const p=this.wreck%4===3?this.nearPillar(30+2*s):null; return p?{k:'pillar',pos:flat(p.a),tg:p}:{k:'village',pos:b.pos,tg:b}; },
  brain(sp,o,on,play){ const s=this.s, ai=this.ai, me=flat(this.pos), dist=flat(P.pos).distanceTo(me); if(!play) return; this.focus-=sp; this.cd-=sp; this.st=(this.st??0)-sp;
    if(!this.phase2&&this.cap<this.maxHp*.5&&!this.final){ this.phase2=true; tell('มันเอาจริงแล้ว! เร็วขึ้นกว่าเดิม',2.4); this.begin('roar'); return; }
    const g=this.goal=this.pickGoal(on,dist), to=flat(g.pos).sub(me), d=to.length(), dir=unit(to,this.f), run=ai.v*(this.phase2?1.15:1)*(g.k==='cave'?1.55:g.k==='village'?.72:1), R0=g.k==='player'?3.6*s+2:g.k==='cave'?.5*s:5.5*s; o.want=Math.atan2(to.x,to.z); o.turn=1;
    if(g.k==='cave'){ const shut=World.cave.closed; if(!this.fled){ this.fled=1; tell(shut?'มันหนีไปถ้ำ แต่ถ้ำปิดแล้ว!':'มันจะหนีไปนอนในถ้ำ ปิดปากถ้ำให้ทัน!',3); SND.roar(.5); } if(d<R0+1){ this.fled=0; this.healN++; if(shut) this.start('pound'); else this.start('sleep',{cap:Math.min(.8,this.cap/this.maxHp+.25)}); return; } o.vel=dir.multiplyScalar(run); return; } this.fled=0;
    const face=Math.abs(wrap(o.want-this.yaw)); this.sg??=1;
    // มีคนอยู่บนตัว: วิ่งวนไม่หยุด แล้วหาทางเอาออก
    if(on){ o.want=this.yaw+this.sg*1.2; o.turn=.45; o.vel=this.f.multiplyScalar(run*.5); if(this.st<=0){ this.st=rnd(1.2,2); this.sg*=-1; } if(me.length()>70) o.want=Math.atan2(-this.pos.x,-this.pos.z); if(this.cd<=0){ this.seq=null; this.begin(ai.on[this.onN++%ai.on.length]); } return; }
    if(d>R0*1.35) o.vel=dir.clone().multiplyScalar(run*clamp(1.5-face,.25,1)).addScaledVector(this.side,Math.sin(time*1.7)*run*.22);
    else { o.vel=this.side.multiplyScalar(this.sg*run*.55).addScaledVector(dir,clamp((d-R0)*.9,-run*.6,run*.6)); if(this.st<=0){ this.st=rnd(.8,1.5); this.sg*=-1; if(g.k==='player'&&this.cd>.35){ const b=this.hopN=(this.hopN||0)+1; this.start('hop',{d:b%3?this.side.multiplyScalar(this.sg*2.7*s):dir.clone().multiplyScalar(-2.6*s)}); return; } } }
    if(this.irk>.045) this.cd=0; if(this.cd>0) return; if(g.k!=='player'){ if(d<R0*2.2+8&&face<1){ const c=g.k==='pillar'?['dash']:[['slam','slam'],['sweep'],['leap'],['slam','sweep'],['dash']][this.wreck%5]; this.wreck++; this.combo({n:'พังหมู่บ้าน',m:c.map((k,i)=>[k,i?{o:1,q:1}:{}])},g.tg); } return; }
    if(this.irk>.045&&d<5*s+4){ this.irk=0; this.combo({n:'สวนกลับ',m:[['stomp',{q:1}],['sweep',{q:1}]]}); return; }
    const band=d<5*s+3?0:d<11*s+8?1:2, list=this.phase2?[...ai.p2,...ai.str]:ai.str; if(this.strN%3===2&&band<2&&!this.fk){ this.fk=1; this.start('fake',{i:this.r2^=1}); return; } this.fk=0; for(let k=0;k<list.length;k++){ const q=list[(this.cy+k)%list.length]; if(band>=q.r[0]&&band<=q.r[1]){ this.cy+=k+1; this.bored++; this.combo(q); return; } } },
  /* แขนที่กำลังฟาด เกาะไม่ได้ ไม่งั้นมือจะอุ้มผู้เล่นไปแทนที่จะตบโดน */
  solid(){ const A=this.act, B=this.B, h=A.k==='swat'||A.k==='grab'||A.k==='hold'||P.mode!=='body'&&A.t<A.w+.5&&/slam|sweep/.test(A.k)?A.i:-1, arm=h<0?[]:[B['fa'+h],B['ha'+h],B['ua'+h]], ok=h>=0&&!arm.includes(P.surf), key=(ok?h:-1)+'/'+pillars.length+'/'+this.list.length+'/'+Gore.ver; if(key===this.sk) return; this.sk=key; surfs=[...this.list.filter(b=>!ok||!arm.includes(b)),...pillars,...Gore.surfs]; },
  update(dt,play){ const s=this.s; this.ai??=AI[Math.min(level,AI.length-1)]; this.dt_=dt; this.ftT??=[null,null]; if(this.dead){ this.tidy(); return this.die(dt); }
    const mul=this.slowMul??1, rate=this.rate=(this.phase2?1.1:1)*mul, sp=dt*rate, A=this.act; A.t+=sp; this.flash=Math.max(0,this.flash-dt*5); this.agg=Math.max(0,this.agg-dt*.06); this.irk=Math.max(0,this.irk-dt*.006); this.gl=Math.max(0,(this.gl||0)-dt*3.6);
    const on=P.mode==='body'&&!!P.surf?.giant, br=Math.sin(time*2.1), run=clamp(this.move.length()/(3*s),0,1), sw=Math.sin(this.phase); this.onT=on?this.onT+dt:0; if(!this.held&&A.k==='hold') this.end(1);
    const o={pitch:.16+.02*br+.22*run,roll:sw*.06,twist:-sw*.12*run,kneel:0,hip:(4.75-.035*br-.4*run)*s,turn:0,tk:0,want:Math.atan2(P.pos.x-this.pos.x,P.pos.z-this.pos.z),vel:null,Q:1.15};
    for(const i of [0,1]){ const g=i?1:-1, c=Math.sin(this.phase+(i?0:Math.PI)); this.H(i,.9+.4*run+c*1.3*run,g*(2.1+.05*br),4.6+.12*br+.5*run+.5*run*c,6+4*run); }
    if(A.k!=='hop'&&!MV[A.k]) this.ftT=[null,null];
    if(this.stag>0){ this.stag-=dt; o.pitch=-.24+Math.sin(time*22)*.03; o.twist=Math.sin(time*9)*.14; o.hip=4.2*s; o.vel=this.f.multiplyScalar(-.8*s); for(const i of [0,1]) this.H(i,-.4,(i?1:-1)*3,6+.4*Math.sin(time*8+i),8); }
    else if(this.held) this.doHold(dt,o); else if(A.k==='idle') this.brain(sp,o,on,play); else if(MV[A.k]) this.doMove(o); else FREE[A.k]?.(this,A,o);
    const N=this.act; if(o.speed) o.vel=this.f.multiplyScalar(this.ai.v*o.speed);
    // หมุนตัว เดิน
    const mx=(o.tk?o.tk*2.6:o.turn*3)*rate, yt=o.noTurn?0:clamp(wrap(o.want-this.yaw)*6,-mx,mx); this.yv=lerp(this.yv||0,yt,damp(o.noTurn?30:11,dt)); this.yaw+=this.yv*dt; this.move.lerp((o.vel||V()).multiplyScalar(mul),damp(o.vel?5:9,dt)); if(o.kneel) this.move.set(0,0,0); this.pos.addScaledVector(this.move,dt); this.fence(N);
    this.springs(dt,o,rate); this.walk(dt,o.kneel); this.updRocks(dt); this.updLater(dt); this.solid();
    this.finishPose(dt,N.see||(N.k==='ray'&&this.beam?this.beam.a:N.at&&N.k!=='leap'?N.at:N.tg?N.tg.pos||N.tg.a:this.goal?.k==='village'&&N.k==='idle'?this.goal.pos:P.pos)); this.placeHeld(); this.dress(); this.drawBeam(); },
  /* ไม่เดินทะลุเสา ไม่ออกนอกลาน */
  fence(A){ if(!/dash|ram|leap|sleep/.test(A.k)) for(const p of pillars){ const d=flat(this.pos).sub(flat(p.a)), m=1.15*this.s+p.ra, l=d.length(); if(l<m){ const n=unit(d); this.pos.addScaledVector(n,m-l).addScaledVector(V(n.z,0,-n.x),this.move.length()*.7*this.dt_*(this.sg||1)); } } const l=flat(this.pos).length(); if(l>95){ this.pos.x*=95/l; this.pos.z*=95/l; } },
  /* die() ใน game.js ยังเรียกแบบเดิม (dt,ก้ม,เอียง,บิด,คุกเข่า,สะโพก) */
  springs(dt,o,rate=1,tw,kn,hp){ const s=this.s, old=typeof o==='number'; if(old){ o={pitch:o,roll:rate,twist:tw,kneel:kn,hip:hp,Q:.8}; rate=this.slow; } const w=6.5*o.Q*rate, mv=clamp(this.move.length()/(2*s),0,1); this.pitch.to(o.pitch,w,dt,.8); this.roll.to(o.roll,w,dt,.6); this.twist.to(o.twist,w,dt,.65); this.kneel.to(o.kneel,6.5*rate,dt,.9); this.hip.to(o.hip*(old?1:this.sh.lg)-Math.abs(Math.sin(this.phase))*.16*s*mv,w,dt,.7); this.off.to(this.side.multiplyScalar(Math.sin(this.phase)*.2*s*mv),7*rate,dt);
    for(const i of [0,1]){ const t=this.handT[i]; t.y=Math.max(t.y,.42*s); const h=this.hands[i], n=V(); h.v.clampLength(0,60*s); h.to(t,this.handW[i]*(old?this.slow*1.1:rate),dt,.72); for(const k of ['torso','pelvis','head']){ const q=.5*s-this.B[k].dist(h.x,n); if(q>0){ h.x.addScaledVector(n,q); h.v.addScaledVector(n,Math.max(0,-h.v.dot(n))); } } { const a=this.B['ua'+i].a, d=h.x.clone().sub(a), l=d.length()||1, m=1.1*s; if(l<m){ d.multiplyScalar(1/l); h.x.addScaledVector(d,m-l); h.v.addScaledVector(d,Math.max(0,-h.v.dot(d))); } } if(h.x.y<.42*s){ h.x.y=.42*s; h.v.y=Math.max(0,h.v.y); } } },
  /* เท้าปักพื้นจริง ก้าวสั้นยาวตามความเร็ว */
  walk(dt,kn){ const s=this.s,f=this.f,r=this.side, v=Math.min(this.move.length()/s,4); this.feet.forEach((ft,i)=>{ const g=i?1:-1; if(kn||this.dead){ ft.t=1; ft.p.lerp(add(add(this.pos,f,-1.45*s),r,g*.75*s).setY(.36*s),damp(7,dt)); return; }
      const F=this.ftT[i]; if(F){ ft.t=1; ft.fr=1; ft.p.lerp(F.p,damp(F.w,dt)); ft.p.y=Math.max(.36*s,ft.p.y); return; }
      const dur=ft.d0||.4, ideal=add(add(this.pos,r,g*.78*s),this.move,(1-(ft.t<1?ft.t:0))*dur+dur*.55).setY(.36*s), o=this.feet[1-i];
      if(ft.t<1){ ft.t=Math.min(1,ft.t+dt/ft.dur); if(!ft.trap) ft.to.lerp(ideal,damp(9,dt)); const k=sm(0,1,ft.t); ft.p.lerpVectors(ft.from,ft.to,k); ft.p.y+=Math.sin(k*Math.PI)*(.55+.12*v)*s; this.phase=(i?0:Math.PI)+k*Math.PI-Math.PI/2; if(ft.t>=1) this.step(ft,i); }
      else { const e=ft.p.distanceTo(ideal), hi=ft.p.y>.5*s; if(hi||ft.fr&&e>.5*s||o.t>=1&&e>(.45+(this.last===i?.35:0)+.12*v)*s){ ft.fr=0; ft.t=0; ft.d0=(.54-.06*v)*Math.pow(s/1.5,.35)/(this.slowMul??1); ft.dur=hi?.22:ft.d0; ft.from.copy(ft.p); ft.to.copy(ideal); this.last=i; const tr=traps.find(q=>!q.bone&&!q.used&&q.p.distanceTo(flat(ideal))<1.5*s); ft.trap=!!tr; if(tr) ft.to.copy(tr.p).setY(.36*s); } } }); },
  /* ตาแดงตอนง้าง ดาววาบตอนจะฟาด ปากอ้า */
  dress(){ const A=this.act, M=MV[A.k], w=M&&A.t<A.w?clamp(A.t/A.w,0,1):0, c=this.eye.color; c.set(this.sleeping?0x3a2a20:this.phase2?0xff7a30:0xffe14d); if(w) c.lerp(redC,w); if(this.gl>.05) c.lerp(whiteC,this.gl); if(!this.star){ this.star=new T.Sprite(new T.SpriteMaterial({map:starTex,color:0xffffff,depthTest:false,transparent:true,fog:false})); scene.add(this.star); } const st=this.star; st.visible=this.gl>.02&&!!M; if(st.visible){ st.position.copy(M.gl(this,A)); const q=cam.position.distanceTo(st.position); st.scale.setScalar(Math.max(.01,clamp(q*.32,1.2*this.s,6*this.s)*Math.sin(this.gl*Math.PI))); st.material.rotation=this.gl*1.2; st.material.color.set({grab:0xff6aff,sweep:0x7ef0ff,ray:0xff5a3a}[A.k]||0xffffff); } const op=A.k==='ray'?1:A.open||(w?.35:0); if(op) this.jaw.position.y=(-.02-.26*op)*this.s; },
  tidy(){ this.beam=null; this.held=null; if(this.rayO) this.rayO.visible=false; if(this.star) this.star.visible=false; for(const b of [...(this.rocks||[]),this.rock]) if(b){ scene.remove(b.o); b.o.geometry.dispose(); } this.rocks=[]; this.rock=null; this.later=[]; this.pos.y=0; this.sleeping=false; },
  cancel(){ this.beam=null; this.seq=null; this.sleeping=false; if(this.held){ this.held=null; P.noAtt=.2; } if(this.pos.y>0) this.carry(V(0,-this.pos.y,0)); this.ftT=[null,null]; },
  /* เซ: ยกเลิกท่าตีที่ทำอยู่ แต่ไม่ทำให้ลุกจากท่าคุกเข่า โดนถี่ๆ จะเซสั้นลง */
  stun(t){ if(this.dead||this.act.k==='kneel'||this.act.k==='pin') return; if(time-(this.stT??-9)<5) t*=.5; this.stT=time; this.cancel(); this.stag=Math.max(this.stag,t); if(this.act.k!=='idle') this.start('idle'); this.cd=Math.max(this.cd,.5); },
  pin(sec=4){ if(this.dead||this.act.k==='kneel') return; this.cancel(); this.stag=0; SND.roar(.9); cam3.shake(.6); this.start('pin',{len:sec}); this.move.set(0,0,0); },
  /* สะดุดใย: ถ้ากำลังพุ่งหรือวิ่งเร็ว ล้มคุกเข่าไถลไป ถ้าเดินช้าแค่เซ */
  trip(){ if(this.dead||this.act.k==='kneel') return false; const A=this.act, fast=/dash|ram|leap/.test(A.k)&&A.t>A.w; if(fast||this.move.length()>this.ai.v*.85){ this.fallKneel(6.5,fast&&A.dir?A.dir.clone().multiplyScalar(26):this.move.clone().multiplyScalar(1.4)); tell('สะดุดล้ม! รีบขึ้นหลังมัน',2.5); return true; } this.stun(1.2); return false; },
  fallKneel(len,slide){ if(this.dead) return; if(this.act.k!=='kneel'){ this.cancel(); this.start('kneel',{hp:this.cap,len,sl:slide||null}); this.stag=0; cam3.shake(.7); SND.roar(1); FX.burst(flat(this.pos),26,L_().ground,2.4*this.s,.3*this.s,.6,1.2); if(!this.final) tell('ยักษ์คุกเข่า รีบขึ้นไปฟันหลังคอ',3); } else this.act.t=0; },
});
{ const g=Giant.prototype, dmg=g.damage, disp=g.dispose;
  g.damage=function(d,at,txt){ if(this.dead) return; const zz=this.sleeping&&!txt; if(zz) d*=3; const h=this.hp; dmg.call(this,d,at,txt); const l=(h-this.hp)/this.maxHp; this.agg=Math.min(1,this.agg+l*8); if(!txt){ this.focus=Math.max(this.focus,5+Math.min(9,l*120)); } if(zz&&!this.final&&this.act.k==='sleep'){ this.sleeping=false; tell('มันตื่นแล้ว! ระวังสวน',1.8); this.begin(P.mode==='body'?'shake':'sweep',{q:1}); } };
  /* ข้อเท้าแข็งตอนมันยืนมั่นคง ฟันตอนมันเปิดช่อง (พักท่า เซ โดนตรึง) ถึงจะเจ็บเต็ม และฟันรัวใส่ขาจะโดนสวน */
  g.open=function(){ const A=this.act, M=MV[A.k]; return this.stag>0||this.sleeping||/kneel|pin|pound/.test(A.k)||!!M&&A.t>A.w+(M.dur?M.dur(A)||0:M.B); };
  const hw=g.hitWeak; g.hitWeak=function(w,d){ if(w.kind==='ankle'&&P.mode!=='body'){ if(!this.open()) d*=.5; this.irk+=d/this.maxHp; } hw.call(this,w,d); };
  g.dispose=function(){ this.tidy(); if(this.rayO){ scene.remove(this.rayO); this.rayO.ball.dispose(); this.rayO.c.forEach(m=>m.dispose()); } if(this.star){ scene.remove(this.star); this.star.material.dispose(); } disp.call(this); };
  g.addStake??=function(b){}; }
