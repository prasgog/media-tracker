/* ม้า: วิ่งตามอยู่ข้างล่าง รอรับ และเป็นที่เติมของ
   สารบัญ: ค่าปรับ · รูปร่าง · คิดเอง (ตาม/รับ/หลบ/กลัว) · ขี่ · ขยับตัว · ท่าทาง */
const HT={ min:26, stack:1.6, catchMax:54, ring:s=>3*s+4, refillEvery:{trap:1.6,stake:2.2,web:3,flask:20}, hopInv:.30, saddle:1.72 };
const Horse=(()=>{
  const TAU=Math.PI*2, v3=o=>o&&o.isVector3;
  /* ── รูปร่าง: ใช้รูปทรงเดียววาดซ้ำทั้งตัว เบาเครื่อง (2 ครั้งต่อภาพ) ── */
  const lump=new T.LatheGeometry([[.001,-.1],[.62,-.08],[.95,.02],[1,.14],[.8,.88],[.7,.98],[.42,1.06],[.001,1.08]].map(p=>new T.Vector2(...p)),9), NL=30, NB=26;
  const imL=new T.InstancedMesh(lump,mat(0xffffff),NL), imB=new T.InstancedMesh(BOX,mat(0xffffff),NB); for(const o of [imL,imB]){ o.castShadow=o.receiveShadow=true; o.frustumCulled=false; scene.add(o); }
  const C={ coat:0x9a5530, dark:0x7a3f26, mane:0x2b1a1e, sock:0xe9dcc6, hoof:0x2a2024, saddle:0x4a2a1e, cloth:0x18b7a6, bag:0xcfa66a, rope:0xf3ead8 };
  const col=new T.Color(), mx=new T.Matrix4(), X=V(),Y=V(),Z=V(); let iL=0,iB=0;
  const part=(im,i,a,b,rx,rz,hint,c)=>{ Y.copy(b).sub(a); const l=Y.length()||1e-4; Y.multiplyScalar(1/l); X.copy(hint).addScaledVector(Y,-hint.dot(Y)); if(X.lengthSq()<1e-6) X.set(Y.y,Y.z,Y.x).addScaledVector(Y,-(Y.x*Y.y+Y.y*Y.z+Y.z*Y.x)); X.normalize(); Z.crossVectors(X,Y); mx.makeBasis(X.multiplyScalar(rx),Y.multiplyScalar(l),Z.multiplyScalar(rz)).setPosition(a); im.setMatrixAt(i,mx); im.setColorAt(i,col.set(c)); };
  const L=(a,b,rx,rz,hint,c)=>part(imL,iL++,a,b,rx,rz,hint,c), B=(a,b,w,d,hint,c)=>{ const m=add(a,b,1).multiplyScalar(.5), h=add(b,a,-1); part(imB,iB++,m,add(m,h),w,d,hint,c); };
  // ซ้ายหลัง ขวาหลัง ซ้ายหน้า ขวาหน้า / จังหวะก้าวของแต่ละแบบ
  const LEG=[[-1,0],[1,0],[-1,1],[1,1]], WALK=[0,.5,.25,.75], TROT=[0,.5,.5,0], GAL=[0,.13,.52,.38];
  const legs=LEG.map(([s,f])=>({s,f,off:0,on:true,u:0,p:V(),from:V(),n:0}));
  const sp={ pit:new Spring1(), roll:new Spring1(), flex:new Spring1(), bend:new Spring1(), y:new Spring1(), neck:new Spring1(.95), head:new Spring1(-.6), ny:new Spring1(), rear:new Spring1(), hang:new Spring1(), fall:new Spring1(), mane:new Spring1() };
  const tail=Array.from({length:5},()=>({p:V(),v:V()})), seatV={pos:V(),up:V(0,1,0),fwd:V(0,0,1),hands:[V(),V()],feet:[V(),V()]};
  let wrapped=false, tick=0, avoidA=0;
  const H={ pos:V(4,0,-20), vel:V(), mounted:false, yaw:0, v:0, yv:0, vy:0, slip:V(), hop:0, state:'wait', phase:0, noMount:0, rearT:0, fallT:0, scareCd:0, rideT:9, side:1, want:V(), mag:0, set:V(), down:0, hang:0, leap:0, idle:0, tapT:0, acc:0, landT:9, flee:0, fleeD:V(), catches:0, fx:0,
    get f(){ return V(Math.sin(this.yaw),0,Math.cos(this.yaw)); }, get r(){ return V(Math.cos(this.yaw),0,-Math.sin(this.yaw)); },
    setup(){ if(!wrapped){ wrapped=true; // ครอบเสียง/แรงกระแทกของยักษ์หลังทุกไฟล์โหลดครบ ม้าจะได้ตกใจตามจริง
        const q=Giant.prototype.quake; Giant.prototype.quake=function(at,r,d){ const o=q.apply(this,arguments); H.scare(at,r); return o; }; const b=World.blast; World.blast=function(p,r){ const o=b.apply(this,arguments); H.scare(p,r); return o; };
        if(String(Player.prototype.refill).length<40) Player.prototype.refill=function(k){ const a=this.rf||(this.rf={}); for(const n in HT.refillEvery) if(this.kit[n]<this.kitMax[n]){ a[n]=(a[n]||0)+k/HT.refillEvery[n]; if(a[n]>=1){ a[n]=0; this.kit[n]++; } } else a[n]=0; }; }
      this.pos.copy(P.pos).add(V(3.4,0,-.6)); this.yaw=0; Object.assign(this,{mounted:false,v:0,yv:0,vy:0,hop:0,state:'wait',noMount:0,rearT:0,fallT:0,scareCd:0,rideT:9,side:-1,down:0,hang:0,leap:0,idle:0,flee:0,landT:9,cutN:null}); this.vel.set(0,0,0); this.slip.set(0,0,0); this.want.set(0,0,0); for(const k in sp){ sp[k].x=k==='neck'?.95:k==='head'?-.6:0; sp[k].v=0; } this.snap(); this.pose(1/60); },
    snap(){ for(const l of legs){ l.on=true; l.p.copy(this.home(l)); } for(const [i,t] of tail.entries()){ t.p.copy(this.pos).addScaledVector(this.f,-1).setY(1.4-i*.2); t.v.set(0,0,0); } },
    home(l,yaw=this.yaw){ const s=Math.sin(yaw), c=Math.cos(yaw), x=l.s*(l.f?.17:.19), z=l.f?.56:-.8; return V(this.pos.x+x*c+z*s,0,this.pos.z-x*s+z*c); },
    seat(){ return seatV; },
    whinny(v=1){ SND.tone(900,1500,.12,.05*v,'sawtooth'); for(let i=0;i<4;i++) setTimeout(()=>SND.tone(1400-i*190,1050-i*190,.13,.05*v,'sawtooth'),90+i*95); },

    /* ── ตกใจ: ใกล้มากล้ม ไกลหน่อยยกขาหน้า ── */
    scare(at,r){ const d=Math.hypot(this.pos.x-at.x,this.pos.z-at.z), away=unit(V(this.pos.x-at.x,0,this.pos.z-at.z),this.f); if(this.pos.y>.5||state!=='play') return;
      if(d<r&&!this.mounted){ this.fallT=1.15; this.slip.addScaledVector(away,11); this.vy=4; this.v*=.3; this.whinny(1.2); FX.burst(add(this.pos,UP,.6),12,L_().ground,5,.2,.7,.7); return; }
      if(d<r*1.6+9&&this.scareCd<=0){ this.scareCd=3; this.whinny(.8); if(this.v<7) this.rearT=this.mounted?.55:.85; else { this.slip.addScaledVector(away,3.5); this.v*=.86; sp.neck.v+=5; } if(!this.mounted&&d<r+5){ this.flee=.7; this.fleeD.copy(away); } } },

    /* ── คำสั่งจากนิ้วตอนขี่ (คืน true = ม้ารับไปแล้ว) ── */
    swipe(x,y){ if(!this.mounted) return false; if(y>.45){ this.dismount(); this.leap=.24; done('jump'); return true; } if(y<-.6){ this.down=.001; return true; }
      if(this.hop<=0&&this.pos.y<.1){ const r=P.camDir().r; this.slip.addScaledVector(r,Math.sign(x)*16); this.vy=6.2; this.hop=.5; P.inv=Math.max(P.inv,HT.hopInv); P.dodged=false; SND.whoosh(.8); sp.neck.v+=4; FX.burst(this.pos,6,L_().ground,3,.16,.6,.5); done('roll'); } return true; },
    /* กระโดดออกจากหลังม้า เอาความเร็วม้าไปด้วย */
    dismount(vy=13+level*.8){ if(!this.mounted) return; const st=input.stick, {f,r}=P.camDir(), w=f.multiplyScalar(st.y).addScaledVector(r,st.x), go=flat(this.vel); if(go.length()<8) go.addScaledVector(unit(w,this.f),8-go.length()); else go.addScaledVector(this.f,3); this.off(.75); this.rideT=0; P.mode='air'; P.air=0; P.noAtt=.12; P.dashes=3; P.up.copy(UP); P.pos.copy(this.pos).setY(this.pos.y+1.1); P.vel.copy(go).setY(vy); P.sp.hipY.v=3; sp.y.v=-5; SND.whoosh(1); FX.burst(this.pos,8,L_().ground,3,.16,.6,.5); },
    off(t){ this.mounted=false; this.noMount=t; this.hang=0; this.down=0; this.leap=0; if(P.prone&&this.pr) P.prone=false; this.pr=false; },
    mount(fall){ this.mounted=true; this.pr=false; this.down=this.leap=this.hang=0; this.rearT=this.fallT=0; const pv=flat(P.vel); P.cut(); if(fall){ this.catches++; const k=clamp(-P.vel.y/26,.2,1); sp.y.v=-5.5*k; sp.neck.v-=4*k; this.vel.lerp(pv.clampLength(0,40),.7); if(this.vel.length()>4) this.yaw+=clamp(wrap(Math.atan2(this.vel.x,this.vel.z)-this.yaw),-.6,.6); this.v=Math.max(this.v*.6,this.vel.dot(this.f)); FX.burst(this.pos,8+14*k|0,L_().ground,3+3*k,.2,.6,.7); FX.ring(this.pos,.5,2+3*k,.4,0xfff0d0); cam3.shake(.12+.25*k); SND.thud(.25+.35*k); P.gain(4+8*k); this.whinny(); } else { SND.thud(.2); sp.y.v=-2.5; this.v=Math.max(this.v,P.speed*.8); }
      P.mode='horse'; P.vel.copy(this.vel); this.set.copy(this.vel); P.roll=0; P.spin=0; P.line=null; P.surf=null; P.an.fa=0; done('horse'); },

    /* ── ขี่: เรียกจาก Player.update ── */
    ride(dt,st,mag,f,r){ this.want.copy(f).multiplyScalar(st.y).addScaledVector(r,st.x); this.mag=mag; P.dashes=3; P.gain(clamp(this.v/30,0,1.2)*9*dt);
      if(this.down>0){ this.down+=dt; const held=!!P.swHold; if(!held&&this.down<.2&&!this.hang){ this.down=0; const p=P.pos.clone(); P.mode='ground'; P.pos.copy(this.pos).addScaledVector(this.f,-1.6).setY(0); P.trap(); P.pos.copy(p); P.mode='horse'; done('trap'); } else if(held&&this.down>=.2&&!this.hang) this.hang=this.want.dot(this.r)>.2?1:this.want.dot(this.r)<-.2?-1:(add(G.pos,this.pos,-1).dot(this.r)>0?-1:1); else if(!held){ this.down=0; this.hang=0; } } },

    /* ── คิดเอง ── */
    /* จุดอันตรายบนพื้นตอนนี้ */
    threats(){ const s=G.s, o=[], A=G.act; if(G.dead) return o; if(A&&A.k!=='idle'&&A.k!=='kneel'){ if(v3(A.at)&&A.k!=='swat'&&A.at.y<2*s) o.push([A.at,s+3.2]); } for(const ft of G.feet) if(ft.t<1) o.push([ft.to,.7*s+1.8]); if(G.boulder&&v3(G.boulder.at)) o.push([G.boulder.at,.8*s+3.2]);
      const b=G.beam; if(b&&v3(b.a)&&v3(b.b)){ const a=flat(b.a), d=flat(b.b).sub(a), l=d.lengthSq()||1; o.push([a.addScaledVector(d,clamp(add(flat(this.pos),a,-1).dot(d)/l,0,1)),(b.r||1)+4]); } return o; },
    landing(){ const vy=P.vel.y, h=Math.max(0,P.pos.y-1.2), g=TUNE.gravity*1.08, t=(vy+Math.sqrt(Math.max(0,vy*vy+2*g*h)))/g, p=flat(add(P.pos,P.vel,t)), d=p.length(), m=TUNE.arena-4; if(d>m) p.multiplyScalar(m/d); return {p,t,top:P.pos.y+Math.max(0,vy)*Math.max(0,vy)/(2*g)}; },
    /* เลือกทิศที่โล่ง: เสา บ้าน ขายักษ์ ขอบลาน */
    clearDir(yaw,look,wide,ring){ const near=[]; const add2=(x,z,r)=>{ const dx=x-this.pos.x, dz=z-this.pos.z; if(dx*dx+dz*dz<(look+r)*(look+r)) near.push([dx,dz,r]); }; for(const s of pillars) add2(s.a.x,s.a.z,s.ra+1.5); for(const h of World.houses) if(h.alive!==false&&v3(h.pos)) add2(h.pos.x,h.pos.z,(h.r||3.2)+1.4); if(!G.dead) for(const k of ['sh0','sh1','ft0','ft1','ha0','ha1']){ const b=G.B[k]; if(Math.min(b.a.y,b.b.y)<3+b.rb) add2((b.a.x+b.b.x)/2,(b.a.z+b.b.z)/2,b.ra+b.len*.3+1.2); }
      let best=0,bs=-9; for(const o of wide){ const x=Math.sin(yaw+o), z=Math.cos(yaw+o); let c=Math.cos(o)*.8-Math.abs(wrap(o-avoidA))*.06; for(const [dx,dz,r] of near){ const al=dx*x+dz*z, d2=dx*dx+dz*dz; if(al<0&&d2>r*r) continue; const miss=Math.sqrt(Math.max(0,d2-al*al)); if(al<look&&miss<r) c-=(1.4-al/look)*(1.2-miss/r); } const ex=this.pos.x+x*look, ez=this.pos.z+z*look, e=Math.hypot(ex,ez)-(TUNE.arena-5); if(e>0) c-=e*.12; if(ring){ for(const k of [.4,1]){ const gx=this.pos.x+x*look*k-G.pos.x, gz=this.pos.z+z*look*k-G.pos.z, q=ring-Math.hypot(gx,gz); if(q>0) c-=q/ring*1.3; } } if(c>bs){ bs=c; best=o; } } avoidA=best; return yaw+best; },
    think(dt){ const s=G.s, me=flat(this.pos), g=flat(G.pos), ring=G.dead?0:HT.ring(s), pp=flat(P.pos); let goal=null, max=30, acc=20, stop=1.2, catchIt=null; this.pace=0;
      if(this.fallT>0){ this.state='fall'; return {v:0,acc:14,yaw:this.yaw}; } if(state!=='play'){ this.state='wait'; return {v:0,acc:12,yaw:this.yaw}; }
      if(P.mode==='air'&&!P.lunge&&!P.line&&P.hurtT<.5){ const q=this.landing(); if((this.state==='catch'||q.top>5||this.rideT<4)&&!(this.noMount>.45)) catchIt=q; }
      if(catchIt){ this.state='catch'; return {c:catchIt}; }
      // หลบเท้า กำปั้น ก้อนหิน ลำแสง
      for(const [c,r] of this.threats()){ const d=V(me.x-c.x,0,me.z-c.z), l=d.length(); if(l<r){ const out=add(unit(d,this.f),unit(me.clone().sub(g),this.f),.7); this.fleeD.copy(unit(out)); this.flee=Math.max(this.flee,.35); } }
      if(this.flee>0){ this.state='dodge'; return {v:28,acc:34,yaw:this.clearDir(Math.atan2(this.fleeD.x,this.fleeD.z),7,WIDE,0)}; }
      const pv=flat(P.vel), ps=P.mode==='ground'?pv.length():0; this.state='follow';
      if(P.mode==='ground'){ const d=add(me,pp,-1), l=d.length(), pd=unit(pv,this.f), al=d.dot(pd), miss=Math.abs(d.x*pd.z-d.z*pd.x); if(ps>2.5&&al>0&&al<16&&miss<1.6){ this.state='wait'; return {v:al>9?Math.min(this.v,5):0,acc:22,yaw:this.yaw}; } // เขาวิ่งมาหา ยืนรอให้ขึ้น
        if(ps>3){ const rr=V(pd.z,0,-pd.x), sd=d.dot(rr); if(Math.abs(sd)>1) this.side=Math.sign(sd); goal=pp.clone().addScaledVector(rr,this.side*3.8).addScaledVector(pv,.3); max=Math.max(12,ps*1.5+4); this.pace=ps; stop=.6; } else if(l>2.7){ goal=pp.clone().addScaledVector(unit(d,this.f),1.9); max=26; stop=.5; } }
      else { goal=add(pp,pv,P.line?.45:.3); max=36; acc=26; stop=2.2; }
      if(goal){ const d=goal.clone().sub(g); if(d.length()<ring) goal=add(g,unit(d.lengthSq()>4?d:me.clone().sub(g),this.f),ring+.5); const e=goal.length(); if(e>TUNE.arena-6) goal.multiplyScalar((TUNE.arena-6)/e); const to=goal.sub(me), l=to.length(); if(l>stop||this.pace>3){ const v=Math.min(max,this.pace+Math.sqrt(2*11*Math.max(0,l-stop*.6))*(this.pace?.6:1)*(this.pace?Math.sign(to.dot(pv)):1)); return {v:Math.max(l>stop?1.6:0,v),acc,yaw:this.clearDir(Math.atan2(to.x,to.z),4+this.v*.45,WIDE,me.distanceTo(g)>ring*.95?ring*.9:0)}; } }
      this.state='wait'; let yaw=this.yaw; if(P.mode==='ground'&&this.v<1&&!G.dead){ const a=Math.atan2(pp.x-me.x,pp.z-me.z), e1=a+1.35, e2=a-1.35; yaw=Math.abs(wrap(e1-yaw))<Math.abs(wrap(e2-yaw))?e1:e2; if(Math.abs(wrap(yaw-this.yaw))<.5) yaw=this.yaw; } return {v:0,acc:12,yaw}; },

    /* ── ขยับตัว ── */
    update(dt){ if(dt<=0) return; if(state==='cut'||state==='wait'){ this.scene(); }
      if(this.mounted&&P.mode!=='horse'){ const hit=P.hurtT>0; this.off(hit?1.1:.3); this.rideT=0; if(hit){ this.scareCd=0; this.rearT=this.v<7?.7:0; this.flee=.5; this.fleeD.copy(this.f); this.whinny(1); } }
      if(P.mode==='horse'&&!this.mounted) P.mode='air';
      for(const k of ['noMount','hop','rearT','fallT','scareCd','flee']) this[k]=Math.max(0,this[k]-dt); this.rideT+=dt; this.landT=P.mode==='air'?0:this.landT+dt; tick++;
      if(this.leap>0&&P.mode==='air'&&level>=2){ this.leap-=dt; if(!P.swHold) this.leap=0; else if(this.leap<=0) P.shoot(P.swHold.x,P.swHold.y,level>=3); } // ปัดขึ้นค้างจากหลังม้า = กระโดดแล้วยิงสลิงต่อเลย
      const f0=this.f; let q;
      if(this.mounted){ this.state='ride'; this.flee=0; const boost=add(P.vel,this.set,-1).dot(f0); if(boost>2) this.v=Math.min(44,this.v+boost*.7); const max=(HT.min+HT.stack*P.stacks)*(this.hang?.9:1); let mag=this.rearT>.15?0:this.mag, w=Math.atan2(this.want.x,this.want.z), err=mag>.15?wrap(w-this.yaw):0;
        if(mag>.15){ if(Math.abs(err)>2.2&&this.v>9){ q={v:0,acc:34,yaw:this.yaw+Math.sign(err||1)*.5}; if(tick%6===0) FX.burst(this.pos,2,L_().ground,3,.16,.5,.5); } // ดึงกลับหลัง = เบรกไถลแล้วค่อยหัน
          else { if(this.v>5) w=this.clearDir(w,3+this.v*.42,NARROW,0); q={v:max*Math.max(.3,mag)*(1-.3*sm(.6,1.8,Math.abs(err))),acc:this.v<14?22:12,yaw:w}; } } else q={v:0,acc:9,yaw:this.yaw}; if(this.v>max) q.acc=5; }
      else { if(!(tick%3)||!this.plan||P.mode==='air') this.plan=this.think(dt); q=this.plan; if(q.c&&P.mode!=='air') q=this.plan=this.think(dt); }
      if(q.c){ // รับคนตก: วิ่งให้ไปถึงจุดตกพอดีเวลา ยอมไถลตัวเล็กน้อย
        const c=q.c, to=c.p.clone().sub(flat(this.pos)), l=to.length(), sp1=clamp(l/Math.max(.12,c.t-.18),0,HT.catchMax), wv=l>.05?to.multiplyScalar(sp1/l):to; const dv=wv.sub(this.vel), dl=dv.length(); this.vel.addScaledVector(dv,Math.min(1,95*dt/Math.max(dl,.01))); const vl=this.vel.length(); if(vl>1.5){ const e=wrap(Math.atan2(this.vel.x,this.vel.z)-this.yaw); this.yv=lerp(this.yv,clamp(e*11,-11,11),damp(18,dt)); } else this.yv*=1-damp(8,dt); this.yaw+=this.yv*dt; this.v=this.vel.dot(this.f);
        // ดูดเข้าอานช่วงท้าย จะได้ไม่พลาดเส้นยาแดง
        if(P.vel.y<0&&c.t<.5&&P.noAtt<=.2){ const d=add(flat(this.pos),flat(P.pos),-1), m=d.length(); if(m<4.5&&m>.01) P.pos.addScaledVector(d,Math.min(1,Math.min(m/Math.max(c.t,.04),16)*dt/m)); } }
      else { const err=wrap(q.yaw-this.yaw), fast=clamp(this.v/32,0,1), rate=this.mounted?lerp(4.6,1.75,Math.sqrt(fast)):lerp(5,2.6,fast); this.yv=lerp(this.yv,clamp(err*(this.mounted?5:6),-rate,rate),damp(9,dt)); this.yaw+=this.yv*dt; const tv=q.v*(this.mounted?1:clamp(1.25-Math.abs(err)*.6,.12,1)); this.v+=clamp(tv-this.v,-(tv<this.v?Math.max(q.acc,this.mounted?0:24):0)*dt,q.acc*dt); this.vel.copy(this.f).multiplyScalar(this.v); }
      this.slip.multiplyScalar(Math.exp(-(this.hop>0?2.2:7)*dt)); this.pos.addScaledVector(this.vel,dt).addScaledVector(this.slip,dt); this.vy-=26*dt; this.pos.y+=this.vy*dt; if(this.pos.y<=0){ if(this.air&&this.vy<-3){ sp.y.v=this.vy*.45; SND.thud(.25); FX.burst(this.pos,6,L_().ground,3,.16,.6,.5); } this.pos.y=0; this.vy=0; } this.air=this.pos.y>.05; this.block();
      if(state==='play') this.tryMount(); if(this.mounted){ this.stock(dt); } else if(state==='play'&&P.mode==='ground'&&P.speed<2&&flat(P.pos).distanceTo(flat(this.pos))<3.1&&this.v<3) this.stock(dt); else this.near=0;
      this.pose(dt); if(this.mounted){ P.pos.copy(seatV.pos).addScaledVector(seatV.up,-1); P.up.copy(seatV.up); P.fwd.copy(seatV.fwd); P.vel.copy(this.vel).addScaledVector(this.slip,1); this.set.copy(P.vel); P.air=0; if(this.hang){ P.prone=true; this.pr=true; } else if(this.pr){ P.prone=false; this.pr=false; } } },
    /* ชนเสา บ้าน ขายักษ์ ขอบลาน: ดันออกแล้วไถลไปตามข้าง */
    block(){ const c=V(this.pos.x,1.1,this.pos.z), n=V(), push=(nx,nz,d)=>{ this.pos.x+=nx*d; this.pos.z+=nz*d; c.x=this.pos.x; c.z=this.pos.z; const i=this.vel.x*nx+this.vel.z*nz; if(i<0){ if(i<-14&&this.mounted){ cam3.shake(.3); SND.thud(.4); sp.neck.v+=5; } this.vel.x-=nx*i; this.vel.z-=nz*i; this.v=this.vel.dot(this.f); } const j=this.slip.x*nx+this.slip.z*nz; if(j<0){ this.slip.x-=nx*j; this.slip.z-=nz*j; } };
      for(const s of pillars){ if(Math.abs(s.a.x-c.x)>9||Math.abs(s.a.z-c.z)>9) continue; const d=s.dist(c,n); if(d<.75){ const l=Math.hypot(n.x,n.z)||1; push(n.x/l,n.z/l,.75-d); } }
      if(!G.dead) for(const k of ['sh0','sh1','ft0','ft1']){ const s=G.B[k], d=s.dist(c,n); if(d<.7){ const l=Math.hypot(n.x,n.z); if(l>.05) push(n.x/l,n.z/l,Math.min(.5,.7-d)); } }
      for(const h of World.houses) if(h.alive!==false&&v3(h.pos)){ const dx=c.x-h.pos.x, dz=c.z-h.pos.z, l=Math.hypot(dx,dz)||1, r=(h.r||3.2)+.5; if(l<r) push(dx/l,dz/l,r-l); }
      const d=Math.hypot(c.x,c.z), m=TUNE.arena-2; if(d>m) push(-c.x/d,-c.z/d,d-m); },
    tryMount(){ if(this.mounted||this.noMount>0||P.hp<=0||P.lunge||P.roll>.02||this.fallT>.3||P.mode==='cine'||P.mode==='horse') return; const d=add(flat(P.pos),flat(this.pos),-1), z=clamp(d.dot(this.f),-.8,.8), l=add(d,this.f,-z).length();
      if(P.mode==='air'){ if(P.vel.y<=1&&!(P.line&&P.line.held)&&P.pos.y<2.1+this.pos.y&&l<1.45) this.mount(true); }
      else if(P.mode==='ground'&&!P.prone&&P.hurtT<=.2){ if(this.landT<.12&&l<1.9&&this.state==='catch') this.mount(true); else if(l<1.15&&P.speed>2.2&&flat(P.vel).dot(d)<-.25*P.speed*d.length()) this.mount(false); } },
    /* เติมของ: ขี่อยู่ หรือยืนข้างๆ สักครู่ */
    stock(dt){ this.near=(this.near||0)+dt; if(!P.kit||!P.refill||this.near<.5) return; const k0={...P.kit}; P.refill(dt); for(const k in P.kit) if(P.kit[k]>k0[k]){ SND.ding(); SND.noise(700,300,.09,.12); const c={trap:0xffe14d,stake:0xdfe6ea,web:0xffffff,flask:0xff5a6a}[k]||0xffe14d, p=add(add(this.pos,UP,1.5),this.f,-.5); for(let i=0;i<4;i++) FX.burst(p,1,c,1.6,.2,.35,.6); FX.num(add(p,UP,.7),'+1',18,'#'+c.toString(16).padStart(6,'0')); sp.y.v-=.5; break; } },
    /* คัตซีน: ยืนดูยักษ์ล้มข้างๆ เจ้าของ */
    scene(){ if(cutN===this.cutN) return; this.cutN=cutN; if(cutN!=='fall') return; const f=P.fwd, r=V(f.z,0,-f.x); this.pos.copy(P.pos).addScaledVector(r,2.1).addScaledVector(f,-.3).setY(0); this.yaw=Math.atan2(f.x,f.z)+.35; this.vel.set(0,0,0); this.slip.set(0,0,0); this.v=0; this.snap(); },

    /* ── ท่าทาง: ทุกอย่างคำนวณสด กีบที่แตะพื้นปักอยู่กับที่จริง ── */
    rider(){ const g=H.gal||0, c=Math.cos(TAU*(H.phase-.62)), h=H.hangX||0, a=Math.abs(h); return { y:1+.09*g+.035*c*g+.03*(H.trot||0)*Math.cos(2*TAU*H.phase), lean:.06+.5*g-.55*(H.rearX||0)*-1+.05*c*g+.35*a, tw:clamp(-H.yv*.12,-.3,.3), feet:[V(-.43,.13+.3*a*(h>0?1:0),.1-.12*g),V(.43,.13+.3*a*(h<0?1:0),.1-.12*g)], hands:[V(-.13,1.24-.1*g,.5+.1*g+.05*c*g),V(.15,1.27-.1*g,.47+.1*g+.05*c*g)] }; },
    pose(dt){ const v=Math.max(Math.abs(this.v),this.vel.length()*.9), S=sp, w=(1-sm(9,12.5,v)), gal=this.gal=1-w, trot=this.trot=sm(1.9,4,v)*w, off=gal>.5?GAL:v>2.6?TROT:WALK, air=this.air, rear=this.rearX=clamp(S.rear.to(this.rearT>0?1:0,this.rearT>0?9:7,dt,.62),-.1,1.15), hs=this.hangX=S.hang.to(this.hang,11,dt,.8), fall=S.fall.to(this.fallT>.35?1:0,10,dt,.7);
      this.idle=v<.4&&rear<.1&&!this.mounted?this.idle+dt:0; const freq=lerp(lerp(.85,1.95,sm(.4,7,v)),lerp(2.0,3.15,sm(11,34,v)),gal), str=lerp(.5,lerp(.95,1.35,gal),sm(1,7,v)), D=v>.2?clamp(str*freq/v,.12,.66):.66, ph0=this.phase; const F=this.f, R=this.r, t=time;
      const ideal=legs.map(l=>this.home(l)), step=v>.35||Math.abs(this.yv)>.5||legs.some((l,i)=>l.p.distanceTo(ideal[i])>.2); if(step) this.phase=(this.phase+freq*dt)%1; const ph=this.phase, c1=o=>Math.cos(TAU*(ph-o)), yaw2=this.yaw+this.yv*.12;
      /* กีบ */
      legs.forEach((l,i)=>{ let e=off[i]-l.off; e-=Math.round(e); l.off+=e*damp(5,dt); const p=((ph+l.off)%1+1)%1, free=air||rear>.25&&l.f||fall>.4; if(free){ l.on=false; l.free=1; return; } if(l.free){ l.free=0; l.on=false; l.u=.6; l.from.copy(l.p); }
        if(l.p.distanceTo(ideal[i])>2.2){ l.p.copy(ideal[i]); l.on=true; }
        if(l.on){ l.p.y=0; if(step&&p>=D&&(v>.35||l.p.distanceTo(ideal[i])>.12)){ l.on=false; l.u=0; l.from.copy(l.p); } }
        if(!l.on){ const T_=(1-D)/freq; l.u=Math.min(1,l.u+dt/T_); const left=(1-l.u)*T_, h=this.home(l,this.yaw+this.yv*(left+.04)).addScaledVector(this.vel,left).addScaledVector(this.slip,left*.5).addScaledVector(unit(this.vel,F),v>.2?D*v/freq*(l.f?.46:.5):0), k=l.u*l.u*(3-2*l.u), hi=lerp(lerp(.1,.26,trot),l.f?.46:.4,gal); l.p.lerpVectors(l.from,h,k); l.p.y=hi*Math.sin(Math.PI*Math.pow(l.u,.8)); if(l.u>=1){ l.on=true; l.p.y=0; if(v>2) this.clop(l,v); } } });
      /* ลำตัว: โยกตามจังหวะขา เอียงตอนเลี้ยว */
      const br=Math.sin(t*1.7), pit=S.pit.to(gal*.12*c1(.12)*(1-rear)+(air?clamp(this.vy*.035,-.22,.3):0)-fall*.28,24,dt,.55), roll=S.roll.to(clamp(-this.yv*v*.016,-.42,.42)-clamp(this.slip.dot(R)*.022,-.4,.4)-hs*.1,10,dt,.6), flex=S.flex.to(gal*.17*c1(.86)+(1-gal)*trot*.015*c1(0)+(air?.1:0),26,dt,.6), bend=S.bend.to(clamp(this.yv*.11,-.28,.28),9,dt,.7), by=S.y.to(gal*.075*c1(.8)+trot*.045*Math.cos(2*TAU*(ph-.33))+(1-gal)*(1-trot)*.012*br-fall*.42-(air?0:gal*.05),22,dt,.5);
      const y0=this.pos.y, cr=Math.cos(roll), sr=Math.sin(roll), pr=pit+rear*.78; const bp=(x,y,z)=>{ let a=pr+(z>0?flex:-flex)*.8, ly=y-1.25, zz=z; const ca=Math.cos(a), sa=Math.sin(a); let Y1=ly*ca+zz*sa, Z1=zz*ca-ly*sa; if(rear){ const q=pr, cy=Math.sin(q)*-.66, cz=-.66*Math.cos(q); Y1-=cy*rear; Z1-=(cz+.66)*rear; Y1-=.1*rear; } let yy=Y1+1.25+by, xx=x+bend*Z1*Math.abs(Z1); const X1=xx*cr-yy*sr, Y2=xx*sr+yy*cr; return V(this.pos.x+R.x*X1+F.x*Z1,y0+Y2,this.pos.z+R.z*X1+F.z*Z1); };
      iL=iB=0; const up=unit(add(bp(0,1.8,0),bp(0,1.2,0),-1)), side=unit(add(bp(.5,1.25,0),bp(-.5,1.25,0),-1)), fw=unit(add(bp(0,1.4,.4),bp(0,1.4,-.4),-1));
      L(bp(0,1.2,-.25),bp(0,1.3,.92),.33,.40,side,C.coat); L(bp(0,1.21,.3),bp(0,1.29,-1.0),.35,.38,side,C.coat); L(bp(0,1.2,-.62),bp(0,1.36,-1.06),.33,.36,side,C.coat);
      /* คอ หัว แผงคอ: ตามหลังตัวนิดๆ พยักสวนจังหวะ */
      const graze=this.idle>2.5&&!(this.idle%11>7.5)?1:0, look=!this.mounted&&this.idle>.3&&!graze?clamp(wrap(Math.atan2(P.pos.x-this.pos.x,P.pos.z-this.pos.z)-this.yaw),-1.1,1.1)*.8:0; const na=S.neck.to(lerp(lerp(.98,.8,trot),.56,gal)-gal*.2*c1(.2)+trot*.04*Math.cos(2*TAU*ph)+rear*.25+fall*.2+(this.scareCd>2.3?.3:0)-graze*1.95+br*.015,graze?3.5:13,dt,.5), ha=S.head.to(lerp(-.75,-.42,gal)-gal*.12*c1(.35)-graze*.45+(this.scareCd>2.3?.35:0)+rear*-.2+(this.idle>.3&&Math.sin(t*.9)>.93?.3*Math.sin(t*16):0),12,dt,.45), ny=S.ny.to(clamp(this.yv*.26,-.55,.55)+look,8,dt,.6), dir=(a,y)=>{ const yy=this.yaw+y; return V(Math.sin(yy)*Math.cos(a)-R.x*sr*Math.sin(a),Math.sin(a),Math.cos(yy)*Math.cos(a)-R.z*sr*Math.sin(a)); };
      const pb=pr*.55, n0=bp(0,1.36,.72), n1=add(n0,dir(na-.12+pb,ny*.4),.5), n2=add(n1,dir(na+.16+pb,ny*.75),.44), hd=dir(ha+pb*.5,ny), n3=add(n2,hd,.56), nu=unit(reject(UP,hd)), hs2=V().crossVectors(nu,hd); for(const q of [n1,n2,n3]) q.y=Math.max(.16,q.y);
      L(n0,add(n1,dir(na,ny*.5),.05),.2,.3,side,C.coat); L(n1,add(n2,dir(na,ny),.04),.145,.2,side,C.coat); L(add(n2,hd,-.1),n3,.125,.17,hs2,C.coat); L(add(n2,hd,.27),add(n3,hd,.05),.085,.115,hs2,C.dark);
      const ear=(this.scareCd>2.2?-.5:.25)+gal*-.45; for(const s of [-1,1]){ const e=add(add(n2,nu,.1),hs2,s*.075); B(e,add(add(add(e,nu,.17),hd,.09*ear),hs2,s*.03),.06,.05,hs2,C.dark); const y=add(add(add(n2,hd,.16),nu,.05),hs2,s*.115); B(add(y,nu,-.03),add(y,nu,.03),.03,.06,hs2,C.mane); } B(add(add(n2,hd,.12),nu,.13),add(add(n2,hd,.5),nu,.075),.055,.03,hs2,C.sock);
      const mw=S.mane.to(-this.yv*.5+Math.sin(t*3)*.12,7,dt,.4); for(let i=0;i<6;i++){ const k=i/5, a=k<.5?n0.clone().lerp(n1,k*2):n1.clone().lerp(n2,k*2-1), nb=unit(add(up,F,-1.1)), wv=Math.sin(t*(4+7*gal)-i*.9)*(.05+.1*gal); const p=add(a,nb,lerp(.24,.15,k)-.03), q=add(add(add(p,nb,.12+.05*gal),F,-(.05+.16*gal)),R,mw*.12+wv).addScaledVector(UP,-.06+wv*.6); B(p,q,.07,.21,side,C.mane); }
      /* หาง: เชือกห้าข้อ ลู่ลมตามความเร็ว */
      const tb=bp(0,1.42,-1.08); tail[0].p.copy(tb); const wag=Math.sin(t*2.2)*.5+Math.sin(t*5.1)*.2; for(let i=1;i<5;i++){ const q=tail[i], o=q.p.clone(); if(q.p.distanceTo(tb)>3) q.p.copy(tb).addScaledVector(UP,-.2*i); q.v.addScaledVector(UP,-13*dt).addScaledVector(F,-(1.5+v*.75+(i===1?6:0))*dt).addScaledVector(R,(wag+Math.sin(t*11-i*1.1)*gal*1.6)*4*dt); q.v.multiplyScalar(Math.exp(-3.2*dt)); q.p.addScaledVector(q.v,dt); const a=tail[i-1].p, d=add(q.p,a,-1), l=d.length()||1; q.p.copy(a).addScaledVector(d,.21/l); const bk=add(q.p,tb,-1).dot(F)+.1; if(bk>0) q.p.addScaledVector(F,-bk); q.p.y=Math.max(.06,q.p.y); q.v.copy(add(q.p,o,-1).multiplyScalar(1/dt)).clampLength(0,60); } for(let i=0;i<4;i++) L(tail[i].p,add(tail[i+1].p,add(tail[i+1].p,tail[i].p,-1),.15),[.07,.1,.105,.075][i],[.07,.1,.1,.07][i],side,C.mane);
      /* ขา */
      legs.forEach((l,i)=>{ const s=l.s; if(l.free){ // ลอยหรือยกขาหน้า: ตะกุยอากาศ
          const k=t*(rear>.2?11:7)+i*1.9; const q=fall>.4?bp(s*.34,.25+by*-.6,l.f?.75:-.75):l.f?(rear>.25?bp(s*.17,.72+.16*Math.sin(k),1.02+.14*Math.cos(k)):bp(s*.17,.62,.98+.05*Math.sin(k))):bp(s*.19,.45,-1.35+.05*Math.sin(k)); q.y=Math.max(.03,q.y); l.p.lerp(q,damp(air?26:18,dt)); if(l.p.distanceTo(q)>.8) l.p.copy(q); }
        const ho=l.p, fetY=add(ho,UP,.09); let pitch;
        if(l.f){ const sh=bp(s*.2,1.28,.68), rc=clamp(add(ho,sh,-1).dot(F),-.8,.8), el=bp(s*.21,.98,.56+rc*.34), [kn,an]=ik(el,fetY,.47,.47,F.clone().addScaledVector(up,.1)); L(sh,add(el,up,-.04),.14,.2,side,C.coat); L(add(el,up,.06),kn,.105,.125,side,C.coat); L(kn,an,.062,.07,side,C.sock); const cn=unit(add(an,kn,-1)); pitch=l.on?0:clamp(cn.dot(F)*-1.1,-.4,1.3); this.hoof(an,F,side,pitch); }
        else { const hp=bp(s*.19,1.3,-.72), rc=clamp(add(ho,hp,-1).dot(F),-.9,.9), st=bp(s*.235,.93+Math.max(0,ho.y-y0)*.18,-.5+rc*.3), [hk,an]=ik(st,fetY,.5,.5,F.clone().negate()); L(add(hp,up,.08),add(st,up,-.05),.17,.27,side,C.coat); L(add(st,up,.05),hk,.12,.15,side,C.coat); L(hk,an,.066,.078,side,i?C.sock:C.dark); const cn=unit(add(an,hk,-1)); pitch=l.on?0:clamp(cn.dot(F)*-1,-.3,1.3); this.hoof(an,F,side,pitch); } });
      /* อาน ผ้ารอง กระเป๋าของ สายบังเหียน */
      B(bp(0,1.6,-.42),bp(0,1.605,.34),.74,.06,side,C.cloth); for(const s of [-1,1]) B(bp(s*.36,1.6,-.04),bp(s*.41,1.12,-.04),.05,.62,side,C.cloth); B(bp(0,1.665,-.26),bp(0,1.665,.2),.4,.1,side,C.saddle); B(bp(0,1.65,-.29),bp(0,1.84,-.36),.38,.08,side,C.saddle); B(bp(0,1.65,.2),bp(0,1.86,.27),.16,.09,side,C.saddle);
      const jig=S.y.v*-.02; for(const s of [-1,1]) B(bp(s*(.43+Math.abs(jig)*.4),1.46+jig,-.62),bp(s*(.47+Math.abs(jig)),1.06+jig,-.62),.2,.42,side,C.bag); B(bp(-.36,1.66+jig*.5,-.6),bp(.36,1.66+jig*.5,-.6),.2,.2,fw,C.cloth);
      /* ที่นั่งคนขี่ */
      const hx=hs*.62, hu=unit(up.clone().multiplyScalar(Math.cos(hs*1.05)).addScaledVector(side,Math.sin(hs*1.05))), rd=this.rider(); seatV.pos.copy(bp(hx,HT.saddle-Math.abs(hs)*.42,-.04)); seatV.up.copy(rear>.05?unit(add(hu,UP,rear*.7)):hu); seatV.fwd.copy(unit(reject(fw,seatV.up),F)); { const o=add(seatV.pos,seatV.up,-1), sx=V().crossVectors(seatV.up,seatV.fwd); for(const i of [0,1]){ seatV.hands[i].copy(o).addScaledVector(sx,rd.hands[i].x).addScaledVector(seatV.up,rd.hands[i].y).addScaledVector(seatV.fwd,rd.hands[i].z); seatV.feet[i].copy(o).addScaledVector(sx,rd.feet[i].x).addScaledVector(seatV.up,rd.feet[i].y).addScaledVector(seatV.fwd,rd.feet[i].z); } }
      for(const s of [0,1]){ const a=add(add(n2,hd,.44),hs2,s?.1:-.1), b=this.mounted?seatV.hands[s]:bp(s?.1:-.1,1.72,.4); B(a,b,.022,.022,side,C.saddle); }
      for(;iL<NL;iL++) imL.setMatrixAt(iL,mx.makeScale(0,0,0)); for(;iB<NB;iB++) imB.setMatrixAt(iB,mx.makeScale(0,0,0)); for(const o of [imL,imB]){ o.instanceMatrix.needsUpdate=true; if(!o.painted){ o.painted=true; o.instanceColor.needsUpdate=true; } } },
    hoof(a,F,side,p){ const d=unit(UP.clone().multiplyScalar(-Math.cos(p)).addScaledVector(F,.35-Math.sin(p)*1)); B(add(a,d,-.02),add(a,d,.1),.13,.16,side,C.hoof); },
    clop(l,v){ const d=this.pos.distanceTo(P.pos); if(v>7) FX.burst(l.p,1,L_().ground,1.8,.15,.4,.45); if(d>30||time-this.tapT<.05) return; this.tapT=time; SND.noise(l.f?900:650,180,.07,.16*(1-d/32)); },
  };
  const WIDE=[0,.3,-.3,.6,-.6,1,-1,1.5,-1.5,2.2,-2.2], NARROW=[0,.2,-.2,.4,-.4];
  return H; })();
