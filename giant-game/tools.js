/* อุปกรณ์: กับดัก หมุด ใยขึง ยา หมอบ
   แยก "ปัดลงไวๆ" กับ "ปัดลงค้าง" : ยกนิ้วก่อน .16 วิ = วางกับดัก, ค้างนานกว่านั้น = หมอบ
   ใช้เวลาที่นิ้วแตะจริงเป็นหลัก เครื่องหน่วงก็ไม่สับสน */
const KIT={ hold:.16, stand:.15, crawl:1.2, drinkAt:1, drink:1, heal:45, drinkBelow:80, spare:2,
  spikeHp:.07, spikeStun:1.5, stakeSlow:.08, stakeBoom:.02, pin:5, webRange:62, webSlow:.45, webHold:3, webHp:.03, webMax:4,
  each:{trap:.9,stake:1.1,web:1.8,flask:9} };
/* เส้นหลายท่อนใน mesh เดียว หันหน้าหากล้องเสมอ (เส้นธรรมดาบนมือถือบางจนมองไม่เห็น) */
class Segs { constructor(n,col){ this.n=n; this.g=new T.BufferGeometry(); this.p=new Float32Array(n*12); this.g.setAttribute('position',new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage)); const ix=[]; for(let i=0;i<n;i++) ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2); this.g.setIndex(ix); this.m=mesh(this.g,glow(col,{side:T.DoubleSide}),scene,false); this.m.frustumCulled=false; }
  set(i,a,b,w){ const s=Segs.s, c=cam.position; s.subVectors(b,a).cross(Segs.v.subVectors(a,c)); const l=s.length()||1; s.multiplyScalar(w*Math.max(1,Segs.v.length()*.045)/l*.5); const p=this.p,k=i*12; p[k]=a.x+s.x;p[k+1]=a.y+s.y;p[k+2]=a.z+s.z;p[k+3]=a.x-s.x;p[k+4]=a.y-s.y;p[k+5]=a.z-s.z;p[k+6]=b.x+s.x;p[k+7]=b.y+s.y;p[k+8]=b.z+s.z;p[k+9]=b.x-s.x;p[k+10]=b.y-s.y;p[k+11]=b.z-s.z; }
  done(){ this.g.attributes.position.needsUpdate=true; } free(){ scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); } }
Segs.s=V(); Segs.v=V();
/* จุดที่ใกล้กันที่สุดของสองท่อน → {d2,t,u} */
const segHit={d:0,t:0,u:0};
function segSeg(a,b,c,d){ const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=d.x-c.x,vy=d.y-c.y,vz=d.z-c.z,wx=a.x-c.x,wy=a.y-c.y,wz=a.z-c.z, A=ux*ux+uy*uy+uz*uz,E=vx*vx+vy*vy+vz*vz,B=ux*vx+uy*vy+uz*vz,C=ux*wx+uy*wy+uz*wz,F=vx*wx+vy*wy+vz*wz,D=A*E-B*B;
  let t=D>1e-6?clamp((B*F-C*E)/D,0,1):0, u=E>1e-6?(B*t+F)/E:0; if(u<0||u>1){ u=clamp(u,0,1); t=A>1e-6?clamp((B*u-C)/A,0,1):0; } const x=wx+ux*t-vx*u,y=wy+uy*t-vy*u,z=wz+uz*t-vz*u; segHit.d=Math.sqrt(x*x+y*y+z*z); segHit.t=t; segHit.u=u; return segHit; }
/* ใยหนึ่งเส้น: จุดๆ ต่อกันด้วยสปริง หย่อนกลางตามน้ำหนัก แตะแล้วสั่นเป็นคลื่น */
const WN=13;
class Strand { constructor(a,b,sag,low){ this.a=a.clone(); this.b=b.clone(); this.sag=sag; this.low=low; this.x=[]; this.o=[]; this.v=[]; for(let i=0;i<WN;i++){ this.x.push(V()); this.o.push(V()); this.v.push(V()); } this.at=-1; this.rest(1); }
  base(u,out){ return out.copy(this.a).lerp(this.b,u).addScaledVector(UP,-this.sag*4*u*(1-u)); }
  rest(g){ for(let i=0;i<WN;i++) this.base(i/(WN-1)*g,this.x[i]).add(this.o[i]); }
  step(dt,g,free){ const o=this.o,v=this.v; if(free){ for(let i=0;i<WN;i++){ v[i].y-=20*dt; v[i].multiplyScalar(1-1.5*dt); const x=this.x[i].addScaledVector(v[i],dt); if(x.y<.08){ x.y=.08; v[i].multiplyScalar(.3); } } return; }
    const k=this.at>=0?6:45, c=1400; for(let i=1;i<WN-1;i++) if(i!==this.at) v[i].addScaledVector(o[i],-(k+2*c)*dt).addScaledVector(o[i-1],c*dt).addScaledVector(o[i+1],c*dt).multiplyScalar(1-4*dt); for(let i=1;i<WN-1;i++) if(i!==this.at) o[i].addScaledVector(v[i],dt); this.rest(g); }
  /* จุดบนเส้นที่ใกล้ p ที่สุด (สัดส่วน 0..1) */
  near(p){ const x=this.b.x-this.a.x, z=this.b.z-this.a.z; return clamp(((p.x-this.a.x)*x+(p.z-this.a.z)*z)/(x*x+z*z||1),0,1); }
  y(u){ const q=u*(WN-1), i=Math.min(WN-2,q|0); return lerp(this.x[i].y,this.x[i+1].y,q-i); }
  pluck(u,dv){ const i=clamp(Math.round(u*(WN-1)),1,WN-2); this.v[i].add(dv).clampLength(0,40); } }

const Tools={ webs:[], pinT:0, spare:0, heal:0, webCd:0, bnc:null, told:{}, fill:{},
  setup(){ P.kitMax={trap:L_().traps,stake:6,web:3,flask:3}; P.kit={...P.kitMax}; P.prone=false; P.swHold=null; P.drink=0; P.standT=0; P.bufSw=null; this.webs.forEach(w=>this.freeWeb(w)); this.webs=[]; (this.ropes||[]).forEach(t=>this.freeRope(t)); this.ropes=[]; this.pinT=0; this.spare=KIT.spare; this.heal=0; this.webCd=0; this.bnc=null; this.fill={trap:0,stake:0,web:0,flask:0}; P.does=null; },
  once(k,t,d){ if(this.told[k]) return; this.told[k]=1; tell(t,d||3); },
  empty(t){ tell(t+'หมด ลงไปเติมที่ม้า',1.4); },
  stakes(){ return traps.filter(t=>t.stake&&!t.used&&Pack.own(t.bone)===G); },
  /* ── หมอบ ดื่มยา ── (เรียกก่อนผู้เล่นขยับทุกก้าว) */
  pre(dt,p){ const h=p.swHold; if(this.heal>0){ const k=Math.min(this.heal,KIT.heal*2*dt); this.heal-=k; p.hp=Math.min(100,p.hp+k); }
    if(p.standT>0){ p.standT-=dt; if(p.standT<=0&&p.bufSw){ const b=p.bufSw; p.bufSw=null; p.swipe(b.x,b.y); if(b.rel) p.release(); } }
    if(h){ h.t=rt-h.t0; if(!paused) h.t=Math.max(h.t,performance.now()/1000-h.at); }
    const lie=h&&h.y<-.6&&h.t>=KIT.hold&&p.mode==='ground'&&p.hurtT<=.2&&p.hp>0&&!p.lunge&&state==='play';
    if(!lie){ if(p.prone||p.drink>0) this.stand(p); return; }
    if(!p.prone&&!p.drink){ p.prone=true; p.proneT=0; p.roll=0; p.standT=0; p.bufSw=null; p.sp.hipY.v-=5; FX.burst(p.pos,6,L_().ground,3,.13,.6,.45); SND.noise(700,120,.12,.2); }
    p.proneT+=dt; p.noAtt=Math.max(p.noAtt,.08); p.charging=false; const k=Math.exp(-9*dt); if(flat(p.vel).length()>KIT.crawl){ p.vel.x*=k; p.vel.z*=k; }
    // ดื่มยา: ลุกขึ้นคุกเข่า โดนลำแสงได้ จึงหยุดเองถ้ายักษ์เล็งลำแสง
    const beam=Pack.beam(); if(p.drink>0){ if(beam){ p.drink=0; p.prone=true; } else { p.drink+=dt/KIT.drink; p.vel.x*=k; p.vel.z*=k; if(p.drink>=1){ p.kit.flask--; this.heal=KIT.heal; p.drink=0; p.prone=true; h.t0=rt; h.at=performance.now()/1000; h.t=KIT.hold; h.keep=true; FX.burst(add(p.pos,UP,1),14,0x7dff9a,3,.12,-.4,.8); SND.ding(); } } }
    else if(h.t>=KIT.drinkAt&&p.hp<KIT.drinkBelow&&p.kit.flask>0&&!beam&&this.heal<=0){ p.drink=.001; p.prone=false; h.pend=false; } },
  stand(p){ p.prone=false; p.drink=0; p.standT=p.mode==='ground'?KIT.stand:0; p.sp.hipY.v+=3; },
  /* โดนตี: ยาหก (ยังไม่เสียขวด) */
  drop(p){ if(p.drink>0) tell('ยังดื่มไม่หมด โดนตีก่อน',1.2); p.prone=false; p.drink=0; p.does=null; p.standT=0; p.bufSw=null; this.bnc=null; if(p.swHold) p.swHold.pend=false; },
  /* ยกนิ้ว: ตัดสินว่าเป็นปัดไวหรือปัดค้าง จากเวลาที่ยกจริง */
  released(p){ const h=p.swHold; p.swHold=null; if(p.bufSw) p.bufSw.rel=true; if(!h||!h.pend||state!=='play') return; const held=input.lift?input.evT-h.at:h.t; if(held<KIT.hold){ p.prone=false; p.standT=0; if(p.mode==='ground'||p.mode==='horse') p.trap(); } },
  refill(p,k){ const one=(n)=>{ if(p.kit[n]>=p.kitMax[n]) return 0; if(n==='flask'){ if(this.spare<=0) return 0; this.spare--; } p.kit[n]++; return 1; };
    if(k>=1){ for(const n in p.kit) while(one(n)); return; } let got=0; for(const n in p.kit){ if(p.kit[n]>=p.kitMax[n]||n==='flask'&&this.spare<=0){ this.fill[n]=0; continue; } this.fill[n]+=k/KIT.each[n]; if(this.fill[n]>=1){ this.fill[n]=0; got+=one(n); } } if(got) SND.ding(); },
  /* ── วางของ ── */
  spike(p){ if(p.kit.trap<=0) return this.empty('กับดัก'); p.kit.trap--; addTrap(flat(p.pos)); if(p.pos.distanceTo(p.lastTrap)>3) p.gain(TUNE.flowTrap); p.lastTrap.copy(p.pos); SND.ding(); p.sp.hipY.v-=4; p.does={k:'trap',t:.45}; done('trap'); },
  stake(p){ if(p.kit.stake<=0) return this.empty('หมุด'); if(this.pinT>0) return tell('ตรึงอยู่แล้ว รีบฟัน',1); if(this.stakeCd>0) return; if(this.stakes().some(t=>t.p.distanceTo(add(p.pos,p.lift||V(),-1))<Math.max(1.5,1.1*G.s))) return tell('ใกล้หมุดเก่าไป วิ่งไปปักที่อื่น',1.3);
    p.kit.stake--; this.stakeCd=.5; const s=G.s, b=p.surf, n=p.up.clone(), L=1.1+.42*s, o=new T.Group(), at=(()=>{ const q=V(), d=b.dist(p.pos,q); return add(p.pos,q,-d); })(), rod=mesh(new T.CylinderGeometry(.13+.035*s,.02,L,6),this.mStake,o), cap=mesh(new T.CylinderGeometry(.24+.07*s,.24+.07*s,.16+.03*s,8),this.mCap,o), ring=mesh(new T.TorusGeometry(.17+.05*s,.04+.012*s,5,10),this.mCap,o); cap.position.y=L*.5; ring.position.y=L*.34; ring.rotation.x=Math.PI/2; scene.add(o);
    let out=flat(n); if(out.lengthSq()<.05) out=flat(at.clone().sub(G.pos)); out=unit(out,G.f); const an=flat(at).addScaledVector(out,at.y*.45+2.2*s), t={o,p:at,bone:b,l:b.local(at),nl:b.local(add(b.a,n)),life:1,grow:0,stake:true,L,sink:1,hits:0,age:0,anchor:an,len0:0,vib:1,rope:new Segs(8,0xf3ead8),peg:mesh(trapGeo,this.mCap)}; t.peg.scale.setScalar(.35+.1*s); traps.push(t); this.ropes.push(t);
    p.does={k:'stake',t:.45}; if(p.pos.distanceTo(p.lastTrap)>3) p.gain(TUNE.flowTrap); p.lastTrap.copy(p.pos); done('trap'); G.addStake(b);
    const c=this.stakes().length; if(c<3) this.once('s'+c,c===1?'ปักหมุดแล้ว มันช้าลง ครบสามตัวจะตรึงมันได้':'อีกตัวเดียว จะตรึงมันได้',2.5); },
  web(p){ const a=p.surf; if(p.topS!==a) return tell('ขึ้นไปยืนบนยอดเสาก่อน ถึงขึงใยได้',1.5); if(p.kit.web<=0) return this.empty('ใย'); if(this.webCd2>0) return; const f=flat(p.camDir().f), s=G.s; let best=null,bs=1e9;
    for(const q of pillars){ if(q===a||q.alive===false||this.webs.some(w=>!w.gone&&(w.p===a&&w.q===q||w.p===q&&w.q===a))) continue; const d=flat(q.b.clone().sub(a.b)), l=d.length(); if(l>KIT.webRange) continue; const sc=l*(1.25-.45*d.dot(f)/l); if(sc<bs){ bs=sc; best=q; } }
    p.kit.web--; this.webCd2=.5; const top=c=>add(c.top,UP,.15), low=c=>c.a.clone().lerp(c.b,clamp((1.1*s-c.a.y)/(c.b.y-c.a.y),.05,.9)), A=top(a), lines=[]; let post=null; if(best){ const B=top(best), D=A.distanceTo(B), a0=low(a), b0=low(best); lines.push(new Strand(A,B,D*.07),new Strand(a0,b0,.12*s,true),new Strand(A,b0,D*.03),new Strand(B,a0,D*.03)); }
    else { const g=flat(A).addScaledVector(f,clamp(A.y*.8,12,30)).clampLength(0,TUNE.arena-4), h=1.4*s; post=mesh(BOX,this.mStake); post.scale.set(.3+.06*s,h*2,.3+.06*s); post.position.copy(g); g.y=h; lines.push(new Strand(A,g,A.distanceTo(g)*.05),new Strand(low(a),g.clone().setY(.85*s),.1*s,true)); }
    const w={p:a,q:best,lines,post,grow:0,t:0,st:'on',gone:0,seg:new Segs(lines.length*(WN-1)+10,0xf4fbff)}; this.webs.push(w); const on=this.webs.filter(x=>!x.gone); if(on.length>KIT.webMax) this.snap(on[0]); p.gain(TUNE.flowTrap); SND.zip(); p.does={k:'web',t:.45}; done('trap'); this.once('w','ขึงใยแล้ว ยักษ์เดินชนจะพันขา เธอกระโดดเด้งบนใยได้',3); },
  /* ── เท้ายักษ์ลงพื้น / กวาดขา ── */
  footDown(at,r){ if(G.dead||G.act.k==='kneel') return; const g=flat(at); for(const t of traps) if(!t.bone&&!t.used&&t.p.distanceTo(g)<.85*r+.9){ t.used=true; t.life=1; const w=G.weak[0].pos.distanceTo(at)<G.weak[1].pos.distanceTo(at)?G.weak[0]:G.weak[1]; FX.burst(t.p,22,0xffe14d,9,.3); FX.ring(t.p,.4,2+G.s,.35,0xffe14d); SND.hit(1.2); cam3.shake(.3); tell('กับดักทำงาน'); G.hitWeak(w,G.maxHp*KIT.spikeHp); P.gain(TUNE.flowTrapHit); this.stagger(this.dashing(),KIT.spikeStun); return; } },
  dashing(){ return /dash|ram|charge|rush|lunge|leap|pounce|run/i.test(G.act.k)||G.move.length()>3*G.s; },
  /* สะดุด: กำลังพุ่ง = ล้มหนัก, สะดุดครบสามครั้ง = คุกเข่า */
  stagger(fast,t){ if(G.dead||G.act.k==='kneel') return; G.trips++; if(G.trips>=3) return G.fallKneel(); if(fast){ tell('มันสะดุดล้ม รีบเข้าไป',2); cam3.shake(.7); if(!G.trip) G.stun(t+1); else if(G.trip()===false) G.stun(t); } else G.stun(t); },
  snap(w){ if(w.gone) return; w.gone=.001; w.st='gone'; if(this.bnc&&this.bnc.w===w) this.bnc=null; for(const l of w.lines) for(let i=0;i<WN;i++){ if(!i||i===WN-1||i===l.at) l.v[i].set(0,0,0); l.v[i].addScaledVector(l.o[i],-3).clampLength(0,18); l.v[i].y+=rnd(3); } SND.noise(2600,300,.18,.3); const c=w.lines[0].x[6]; FX.burst(c,14,0xf4fbff,7,.13,.5,.7); },
  freeWeb(w){ w.seg.free(); if(w.post) scene.remove(w.post); },
  freeRope(t){ t.rope.free(); scene.remove(t.peg); t.o.children.forEach(c=>c.geometry.dispose()); },
  /* หมุดหลุด: ปลิวออกจากเนื้อ */
  popStakes(){ for(const t of this.stakes()){ t.used=true; t.fly=t.nw.clone().multiplyScalar(9).addScaledVector(UP,6); FX.burst(t.p,16,0xf3ead8,10,.28); FX.ring(t.p,.3,3,.3,0xfff0d0); } cam3.shake(.6); SND.thud(1.2); SND.noise(1800,200,.25,.4); },
  update(dt){ if(P.does&&(P.does.t-=dt)<=0) P.does=null; if(this.stakeCd>0) this.stakeCd-=dt; if(this.webCd2>0) this.webCd2-=dt; if(this.webCd>0) this.webCd-=dt; this.updStakes(dt); this.updWebs(dt);
    let m=1-KIT.stakeSlow*this.stakes().filter(t=>t.sink<=0).length; for(const w of this.webs) if(w.st==='tangle') m*=KIT.webSlow; G.slowMul=Math.max(.3,m);
    if(P.topS&&P.mode==='body'&&state==='play'&&P.kit.web>0) this.once('top','ยืนบนยอดเสา ปัดลงเพื่อขึงใยดักขายักษ์',3); },
  updStakes(dt){ const live=this.stakes(); if(this.pinT>0){ this.pinT-=dt; if(this.pinT<=0||G.dead) { this.pinT=0; this.popStakes(); } }
    else if(!G.dead&&live.length>=3&&live.every(t=>t.sink<=0)){ this.pinT=KIT.pin; G.pin(KIT.pin); P.gain(TUNE.flowTrapHit); tell('ตรึงมันไว้ได้แล้ว รีบฟัน',2.5); cam3.shake(.6); SND.roar(.8); live.forEach(t=>{ t.vib=2; FX.ring(t.anchor,.4,2+G.s,.4,0xfff0d0); }); }
    this.ropes=this.ropes.filter(t=>{ if(traps.includes(t)) return true; scene.remove(t.o); this.freeRope(t); return false; });
    for(const t of this.ropes){ t.age+=dt; const s=G.s, nw=t.nw=t.bone.x.clone().multiplyScalar(t.nl.x).addScaledVector(t.bone.y,t.nl.y).addScaledVector(t.bone.z,t.nl.z), ax=unit(add(nw,UP,.25)); // ตอกสองที แล้วจมเข้าเนื้อ
      if(t.sink>0){ const hit=t.age>.3?2:t.age>.1?1:0; if(hit>t.hits){ t.hits=hit; FX.burst(t.p,hit>1?14:7,0xfff0c0,6,.16); SND.hit(.5+.2*hit); cam3.shake(.12*hit); } const g=[1,.5,0][t.hits]; t.sink+=(g-t.sink)*damp(38,dt); if(g===0&&t.sink<.03){ t.sink=0; t.vib=1.6; } }
      if(t.fly){ t.fly.y-=22*dt; t.fp=(t.fp||t.o.position.clone()).addScaledVector(t.fly,dt); t.o.position.copy(t.fp); t.o.rotateX(dt*14); } else { t.o.position.copy(t.p).addScaledVector(ax,t.L*(.18+.36*t.sink)); t.o.quaternion.setFromUnitVectors(UP,ax); } t.o.scale.setScalar(clamp(t.life,.001,1)*Math.min(1,t.grow*1.3+.2));
      const on=!t.used&&!G.dead; t.rope.m.visible=t.peg.visible=on; if(!on) continue; const head=add(t.p,ax,t.L*(.42+.36*t.sink)), k=sm(.05,.3,t.age); if(!t.len0) t.len0=head.distanceTo(t.anchor); // เชือกตึงเสมอ: ยักษ์เดินหนี สมอบนพื้นไถลตาม / เดินเข้าหา สมอดึงกลับ
      const d=flat(t.anchor.clone().sub(head)), hl=d.length()||1, max=Math.sqrt(Math.max(1,t.len0*t.len0*1.06-head.y*head.y)), min=Math.sqrt(Math.max(1,t.len0*t.len0*.9-head.y*head.y)), want=clamp(hl,Math.min(min,max),max); if(Math.abs(want-hl)>.01){ t.anchor.copy(flat(head)).addScaledVector(d,want/hl); t.vib=Math.max(t.vib,.5); t.drag=(t.drag||0)+Math.abs(want-hl); if(t.drag>1.2){ t.drag=0; FX.burst(t.anchor,4,L_().ground,3,.18,.7,.5); } }
      t.vib=Math.max(this.pinT>0?.8:.06,t.vib-dt*2.2); const e=head.clone().lerp(t.anchor,k), sd=unit(V(d.z,0,-d.x)), pt=i=>{ const u=i/8; return head.clone().lerp(e,u).addScaledVector(sd,Math.sin(u*Math.PI)*Math.sin(time*55+t.L)*t.vib*.16); }; let a=pt(0); for(let i=0;i<8;i++){ const b=pt(i+1); t.rope.set(i,a,b,.07+.014*s); a=b; } t.rope.done(); t.rope.m.material.color.setHex(this.pinT>0?0xffd08a:0xf3ead8); t.peg.position.copy(t.anchor).y=.1; } },
  updWebs(dt){ const s=G.s; for(const w of this.webs){ if(w.gone){ w.gone+=dt; for(const l of w.lines) l.step(dt,1,true); this.drawWeb(w,Math.max(0,1-w.gone/1.3)); continue; }
      if(G.dead||!pillars.includes(w.p)||w.q&&!pillars.includes(w.q)||w.p.alive===false||w.q&&w.q.alive===false){ this.snap(w); continue; }
      const g=w.grow=Math.min(1,w.grow+dt*3.2); if(g>=1&&!w.set){ w.set=1; w.lines.forEach(l=>l.pluck(.5,V(0,-10,0))); }
      if(w.st==='on'&&g>=1) this.legs(w); for(const l of w.lines){ if(l.at>=0){ const p=l.bone.world(l.bl), b=l.base(l.at/(WN-1),V()); l.o[l.at].copy(p).sub(b); } l.step(dt,g); }
      if(w.st==='tangle'){ w.t+=dt; const wk=(w.who||G).act.k==='kneel'; if(w.t>KIT.webHold||wk){ this.snap(w); if(!wk) tell('ใยขาดแล้ว',1); } } else if(g>=1) this.touch(w,dt);
      this.drawWeb(w,1); }
    this.webs=this.webs.filter(w=>{ if(w.gone>1.3){ this.freeWeb(w); return false; } return true; }); this.bounce(dt); },
  /* แข้งหรือเท้ายักษ์ตัดเส้นใย */
  legs(w){ if(G.act.k==='kneel') return; for(const l of w.lines) for(const k of ['sh0','sh1','ft0','ft1','th0','th1']){ const b=G.B[k], R=Math.max(b.ra,b.rb); if(Math.min(l.a.y,l.b.y)-l.sag>Math.max(b.a.y,b.b.y)+R) continue; for(let i=2;i<WN-2;i+=2){ const h=segSeg(l.x[i-1],l.x[i+1],b.a,b.b); if(h.d<R+.15){ const j=l.at=i, p=l.x[j].clone(), n=V(); b.dist(p,n); l.bone=b; l.bl=b.local(add(p,n,Math.max(0,.1-b.dist(p)))); w.st='tangle'; w.t=0; const fast=this.dashing(); FX.burst(p,16,0xf4fbff,6,.15,.3,.7); SND.zip(); SND.noise(900,120,.4,.4); cam3.shake(.3); P.gain(fast?30:16); G.damage(G.maxHp*KIT.webHp,p,'ใยพันขา'); if(fast) this.stagger(true,1.4); else tell('ใยพันขามันแล้ว มันช้าลง',1.6); return; } } } },
  /* ตัวเราแตะใย: ผ่านเฉยๆ ใยสั่น ตกใส่ = เด้ง */
  touch(w,dt){ const p=P; if(p.mode==='cine'||this.bnc) return; for(const l of w.lines){ const u=l.near(p.pos), y=l.y(u), c=Segs.v.copy(l.a).lerp(l.b,u), dx=p.pos.x-c.x, dz=p.pos.z-c.z; if(dx*dx+dz*dz>1.7) continue; const dy=p.pos.y-y; if(dy>.35||dy<-1.9) continue;
      if(!l.low&&p.mode==='air'&&!p.line&&!p.lunge&&p.vel.y<-1.5&&dy>-1&&u>.03&&u<.97&&this.webCd<=0){ this.bnc={w,l,u,y,t:0,v:-p.vel.y}; p.vel.x*=.8; p.vel.z*=.8; SND.noise(300,900,.15,.25); return; }
      const v=p.vel.length(); if(v>3) l.pluck(u,p.vel.clone().multiplyScalar(7*dt)); } },
  /* เด้งแบบเตียงสปริง: ใยยุบตามน้ำหนัก แล้วดีดกลับ */
  bounce(dt){ const b=this.bnc, p=P; if(!b) return; if(p.mode!=='air'||p.line||p.lunge){ this.bnc=null; return; } b.t+=dt; const d=b.y-p.pos.y; p.vel.y+=(150*d+TUNE.gravity)*dt; p.air=0; const i=clamp(Math.round(b.u*(WN-1)),1,WN-2); if(d>0){ b.l.o[i].y=-d; b.l.v[i].set(0,p.vel.y,0); }
    if(p.vel.y>0&&(d<=.1||b.t>.6)){ const {f,r}=p.camDir(), st=input.stick; p.vel.y=clamp(b.v*.75+9,16,32)+level; p.vel.addScaledVector(f,st.y*7).addScaledVector(r,st.x*7); p.dashes=3; p.spin=1; p.gain(8); p.noAtt=.2; this.bnc=null; this.webCd=.3; b.l.pluck(b.u,V(0,25,0)); SND.whoosh(1.2); SND.tone(180,520,.2,.2); } },
  drawWeb(w,k){ const wd=.11*k, S=w.seg; let n=0; for(const l of w.lines) for(let i=0;i<WN-1;i++) S.set(n++,l.x[i],l.x[i+1],wd*(l.low?1.4:1)); const A=w.lines[0].x,B=w.lines[1].x; for(let i=0;i<10;i++){ const j=i+1, q=i%2; S.set(n++,A[j],B[j+(q?1:0)],wd*.55*(w.grow>=1?1:0)); } S.done(); if(w.post) w.post.scale.y=2.8*G.s*w.grow*k+.001; } };
Tools.mStake=mat(0x5a4636); Tools.mCap=mat(0xd9dde0); Tools.stakeCd=0; Tools.webCd2=0;
Object.assign(Player.prototype,{ prone:false, drink:0, does:null, standT:0, bufSw:null, refill(k){ Tools.refill(this,k); },
  trap(){ if(this.mode==='body') this.surf.giant?Tools.stake(this):Tools.web(this); else if(this.mode==='ground'||this.mode==='horse') Tools.spike(this); } });
Object.defineProperty(Player.prototype,'trapN',{ get(){ return this.kit?this.kit.trap:0; }, set(v){ if(this.kit) this.kit.trap=v; } });
/* จำเวลาจริงของนิ้ว และแยก "ยกนิ้วเอง" ออกจาก "ระบบตัดนิ้ว" (อย่างหลังไม่วางของ) */
for(const k of ['down','move','up']){ const f=input[k]; input[k]=function(e){ const off=/cancel/.test(e.type); this.evT=this.now(e); if(k==='up'){ if(off&&P&&this.R&&this.R.id===e.pointerId&&P.swHold) P.swHold.pend=false; this.lift=!off; } try{ return f.call(this,e); } finally{ if(k==='up') this.lift=false; } }; }
{ const f=input.clear; input.clear=function(){ if(P&&P.swHold) P.swHold.pend=false; return f.call(this); }; }
addEventListener('keyup',e=>{ if(e.code==='KeyE'&&state==='play'&&P.swHold&&P.swHold.y<-.6) P.release(); });
