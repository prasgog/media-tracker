/* ยักษ์หลายตัวพร้อมกัน: พี่น้อง แฝด แยกร่าง หมอก ภาพลวงตา
   หลักคิด: โค้ดเดิมทั้งเกมรู้จักยักษ์ตัวเดียวคือ G  ไฟล์นี้สลับ G ให้ทีละตัวตอนอัปเดต แล้วคืน G = ตัวที่ผู้เล่นกำลังสู้
   ยักษ์เดี่ยวไม่มีโหมด = วิ่งทางเดิมทุกอย่าง
   ใช้ผ่านข้อมูลด่าน  LEVELS[i].pack = 'brothers'|'twins'|'split'|'mirage'|'fog'  หรือ { mode, hp:ตัวคูณเลือดต่อตัว, name:ชื่อตัวแรก, with:{ค่าที่ต่างของตัวที่สอง} } ค่าเริ่มต้นอยู่ใน Pack.defs */
const PACK={ clash:1.25, reviveT:12, twinFloor:.1, reviveHp:.3, splitAt:[.66,.33], splitSize:.8, splitDmg:.78,
  ghostN:4, ghostGap:.8, ghostLife:24, recast:8, fogIn:4, fogClear:15, fogNear:3, fogFar:26, sinkT:2.6 };
const Pack={ list:[], down:[], made:new Set(), gi:[], fg:null,
  /* ค่าของแต่ละแบบเมื่อด่านใส่มาแค่ชื่อ (พี่น้อง: ตัวแรก=พี่จอมพุ่ง ตัวที่สอง=น้องจอมทุบ ใช้สัตว์ beast2) */
  defs:{ brothers:L=>({ name:'พี่หมู', with:{ name:'น้องโค', beast:L.beast2||L.beast, H:L.H*.82, skin:0xcfae86, plate:0x6a4630, forbid:['back'], hpk:.85 } }), twins:()=>({ name:'แฝดพี่', with:{ name:'แฝดน้อง', plate:0x8fb0b8 } }), split:()=>({}), mirage:()=>({}), fog:()=>({}) },
  conf(L){ let c=L.pack; if(!c) return null; if(typeof c==='string') c={mode:c}; const d=this.defs[c.mode]?.(L); if(!d) return null; return {...d,...c,with:{...d.with,...c.with}}; }, mode:null, cfg:null, wide:0, lead:null, leadN:0, leadT:0, force:null, ghosts:[], props:[], fogK:0, fogT:0, fogOff:0,
  /* ชุดทดสอบ เรียกจาก GAME.pack('twins') เท่านั้น ไม่ได้อยู่ในด่านจริง */
  tests:{
    brothers:{ n:1, pack:{ mode:'brothers', hp:.62, with:{ name:'น้องหินแดง', H:15, skin:0x8a4a3a, plate:0xe0b060, hpk:.8 } } },
    twins:{ n:1, pack:{ mode:'twins', hp:.8 } },
    split:{ n:2, pack:{ mode:'split' } },
    mirage:{ n:2, pack:{ mode:'mirage' } },
    fog:{ n:1, pack:{ mode:'fog' } } },
  test(k,n){ const t=this.tests[k]; this.force=t?{n:n??t.n,pack:t.pack}:null; setup(this.force?this.force.n:n??level); if(t) play(); return this; },

  own(b){ return b&&b.own&&!b.own.gone?b.own:G; },
  beam(){ return this.list.length<2?G.beam:(this.list.find(g=>g.beam)||{}).beam||null; },
  /* ทำ fn กับยักษ์ทุกตัวที่ยังสู้อยู่ โดย G ชี้ไปที่ตัวนั้น */
  each(fn){ if(this.list.length<2){ fn(G); return; } const g=G; for(const x of this.list.slice()) if(this.list.includes(x)){ G=x; fn(x); } G=this.list.includes(g)||!this.list.length?g:this.list[0]; },
  set(g){ if(g&&g!==G){ G=g; this.ft=0; } },
  surfs(){ surfs=[...this.list.flatMap(g=>(g.sf||g.list).filter(b=>!b.gone)),...this.down.filter(g=>g.lie).flatMap(g=>g.list),...pillars,...Gore.surfs]; },
  claim(g){ this.made.add(g); for(const w of [...g.weak,...g.forbid]) w.own=g; for(const k in g.parts) if(g.parts[k].t) g.parts[k].t.own=g; for(const b of g.list) b.own=g; },
  brainOf(g){ return g.ai||AI[Math.min(level,AI.length-1)]; },
  /* เร็วขึ้นถาวร: ร่างสัตว์คิดความเร็วจาก v0 ทุกเฟรม */
  haste(g,k){ g.v0=(g.v0??g.ai.v)*k; g.ai.v=g.v0; },
  /* เลิกโหมดฝูง (เช่นออกไปโลกเปิด): เก็บทุกตัวที่ไม่ใช่ G */
  off(){ for(const g of this.made) if(g!==G) g.dispose(); this.made.clear(); this.clear(); this.list=[G]; this.down=[]; this.mode=this.cfg=this.lead=null; this.wide=0; this.bars(); },
  make(L,pos,yaw){ const keep=G, g=new Giant(L); G=g; g.pos.copy(pos); for(const h of g.hands) h.x.add(pos); for(const f of g.feet) f.p.add(pos); g.yaw=yaw; g.pose(0); this.claim(g); this.list.push(g); G=keep; return g; },
  scale(g,k){ g.hp=g.maxHp*=k; for(const w of g.weak) w.hp=w.max*=k; },
  /* ย้ายและหมุนยักษ์ทั้งตัวรอบจุดหนึ่ง */
  turn(g,piv,a){ const q=new T.Quaternion().setFromAxisAngle(UP,a), t=v=>v.sub(piv).applyQuaternion(q).add(piv); t(g.pos); g.yaw+=a; for(const h of g.hands){ t(h.x); h.v.applyQuaternion(q); } for(const h of g.feet){ t(h.p); t(h.from); t(h.to); } for(const v of g.handT) t(v); for(const v of [g.look.x,g.look.v,g.off.x,g.off.v,g.move,...(g.el||[])]) v.applyQuaternion(q); for(const b of g.list) b.z.applyQuaternion(q); g.pose(0); },

  setup(){ for(const g of this.made) if(g!==G) g.dispose(); this.made.clear(); this.clear(); this.fg=null; this.list=[G]; this.down=[]; this.claim(G); this.wide=0; this.lead=null; this.leadT=this.leadN=0; this.rev=0; this.ft=9; this.gen=0;
    const f=this.force; if(f&&f.n!==level) this.force=null; const c=this.cfg=f&&f.n===level?this.conf({...L_(),pack:f.pack}):this.conf(L_()), m=this.mode=c?c.mode:null; if(!m){ this.bars(); return; } const s=G.s, L=L_(); if(c.name) G.L={...G.L,name:c.name};
    if(c.hp) this.scale(G,c.hp);
    if(m==='brothers'||m==='twins'){ const w=c.with||{}, L2={...L,...w,hp:L.hp*(c.hp||1)*(w.hpk||1)}, x=2.6*(s+L2.H/10); this.turnTo(G,V(-x*.5,0,0)); const g=this.make(L2,V(x*.5,0,0),Math.PI); g.cd=4; this.surfs(); }
    if(m==='split'){ this.pool=G.maxHp; this.kidN=1; } if(m==='mirage') this.gT=5; if(m==='fog') this.fogSetup(); this.bars(); },
  turnTo(g,p){ const d=add(p,g.pos,-1); g.pos.copy(p); for(const h of g.hands) h.x.add(d); for(const f of g.feet) f.p.add(d); g.pose(0); },
  clear(){ for(const h of this.ghosts) scene.remove(h.o); this.ghosts=[]; this.unghost(); if(this.ar) this.ar.visible=false; for(const p of this.props) p.free(); this.props=[]; if(this.fogOn){ this.fogOn=false; if(!Open.on){ scene.fog.near=70; scene.fog.far=300; } this.dome.visible=false; sky.visible=sunDisc.visible=true; for(const r of this.steps) r.visible=false; if(this.eyes) for(const e of this.eyes) e.visible=false; } this.fogK=0; },

  /* ── แทน G.update ในลูปหลัก ── */
  run(dt,play){ if(this.mode&&G.dummy) this.off(); if(!this.mode){ G.update(dt,play); return; } const g=G;
    for(const x of this.list.slice()) if(this.list.includes(x)){ G=x; x.update(dt,play); }
    if(this.down.length) for(const x of this.down.slice()){ G=x; this.fallen(x,dt,play); }
    G=this.list.includes(g)?g:this.list[0]||g; if(play){ this.apart(dt); this.pick(dt); } },
  /* เลือกตัวที่กำลังสู้: ที่ยืนอยู่ > ที่พุ่งใส่ > ใกล้หรือกำลังง้างใส่ (ตัวเดิมได้แต้มต่อ จะได้ไม่สลับไปมา) */
  pick(dt){ this.ft+=dt; const l=this.list; if(l.length<2){ if(l[0]) this.set(l[0]); return; } const t=l.find(g=>g.held)||P.mode==='body'&&P.surf?.own||P.lunge?.w.own; if(t&&l.includes(t)){ this.set(t); return; } if(this.ft<1.1) return;
    let b=null,bs=1e9; for(const g of l){ const A=g.act, d=Math.max(0,flat(g.pos).distanceTo(flat(P.pos))-2*g.s)-(g===G?9:0)-(g.final?6:0)-(A.w!==undefined&&!A.tg&&A.t<A.w+1?7:0); if(d<bs){ bs=d; b=g; } } this.set(b); },
  /* กล้อง: ถ้ามีอีกตัวอยู่ใกล้ หันไปกลางๆ และกว้างขึ้น */
  frame(v){ let w=0; if(this.list.length>1&&P.mode!=='body'&&!P.lunge){ const l=flat(v).length(); let o=null,d=1e9; for(const g of this.list) if(g!==G){ const q=flat(g.pos).distanceTo(P.pos); if(q<d){ d=q; o=g; } } const a=wrap(Math.atan2(o.pos.x-P.pos.x,o.pos.z-P.pos.z)-Math.atan2(v.x,v.z)), k=sm(2.4,1.1,d/Math.max(6,l))*sm(80,50,d)*(1-sm(1.5,2.1,Math.abs(a))); v.applyAxisAngle(UP,a*.5*k); w=16*k*sm(.25,1.2,Math.abs(a)); } this.wide+=(w-this.wide)*.05; if(this.wide<.01) this.wide=0; return v; },
  /* ยักษ์ไม่ทับกัน พุ่งชนกันเองมึนทั้งคู่ */
  apart(dt){ const l=this.list, still=g=>g.final||/kneel|pin|sleep|pound|hold|rise|stuck|tired|dizzy|wallow|fetch/.test(g.act.k); for(let i=0;i<l.length;i++) for(let j=i+1;j<l.length;j++){ const a=l[i], b=l[j], d=flat(b.pos).sub(flat(a.pos)), m=PACK.clash*(a.s+b.s)*1.25, r=d.length(); if(r>=m) continue; const n=unit(d,a.side), q=(m-r)*damp(8,dt), sa=still(a), sb=still(b);
      for(const [x,o,sg] of [[a,b,1],[b,a,-1]]){ const A=x.act; if(this.rushing(A)&&A.dir.dot(n)*sg>.5&&state==='play') this.crash(x,o); }
      if(!sa) this.nudge(a,n,-q*(sb?1:.5)); if(!sb) this.nudge(b,n,q*(sa?1:.5)); } },
  rushing(A){ return A.t>A.w&&(A.k==='dash'?A.t<A.w+A.D:A.k==='dashrush'&&A.fin===undefined&&!(A.sk>0)); },
  /* พุ่งชนพวกเดียวกัน: ตัวโดนชนเจ็บหนักและแผลเปิด เกราะแรดแตกทั้งคู่ */
  crash(x,o){ const at=add(x.B.torso.b,o.B.torso.b,1).multiplyScalar(.5); cam3.shake(1); SND.thud(1.6); FX.burst(at,26,0xffe0a0,9,.3*x.s); slow(.3,.25); const g=G; for(const q of [x,o]){ if(q.dead||q.final) continue; G=q; q.stun(q===o?3:1.8); if(q.armor>0) Beasts.crack(q); q.wound(q===o?5:2.5,q===o?.2:.08); q.damage(q.maxHp*(q===o?.09:.03),q.B.torso.b,'ชนกันเอง'); } G=g; tell(this.mode==='brothers'?`${x.L.name}ชน${o.L.name}! รีบฟัน${o.L.name}`:'มันชนกันเอง! รีบฟัน',2.4); },
  nudge(g,n,q){ g.pos.addScaledVector(n,q); const l=flat(g.pos).length(); if(l>95){ g.pos.x*=95/l; g.pos.z*=95/l; } },

  /* ── ผลัดกันบุก: มีสิทธิ์ตีหนักใส่ผู้เล่นได้ทีละตัว ที่เหลือวนดู ปาหิน หรือไปพังบ้าน ── */
  able(g){ return !g.final&&!g.dead&&!(g.stag>0)&&!g.held&&!/kneel|pin|sleep|pound|rise|stuck|tired|dizzy|wallow|fetch/.test(g.act.k)&&!g.fled; },
  turns(dt){ const l=this.list, on=P.mode==='body'&&P.surf?.own; let L=this.lead; this.leadT+=dt; const hd=l.find(g=>g.held); if(hd){ this.lead=hd; this.leadT=0; return; } if(on&&l.includes(on)&&this.able(on)){ if(L!==on) this.give(on,0); return; } if(L&&l.includes(L)&&this.able(L)&&!(this.leadT>12||L.act.k==='idle'&&L.strN!==this.leadN)) return; if(L&&L.act.w!==undefined&&l.includes(L)&&this.able(L)) return; const i=l.indexOf(L); for(let k=1;k<=l.length;k++){ const g=l[(i+k+l.length)%l.length]; if(this.able(g)){ this.give(g,g===L?0:.55); return; } } },
  give(g,cd){ this.lead=g; for(const x of this.list) if(x!==g){ const A=x.act; if(A.w!==undefined&&!A.tg&&A.k!=='volley'){ if(x.seq) x.seq=null; if(A.t<A.w-CUE) x.end(.6); } } this.leadN=g.strN; this.leadT=0; g.sup=null; g.cd=Math.max(g.cd,cd); if(g.focus<3) g.focus=3; },
  quiet(){ const L=this.lead, A=L&&L.act; return !L||A.k==='idle'&&L.cd>.35||A.w!==undefined&&A.pw===1; },

  /* ── ล้มหนึ่งตัว: คืน true ถ้ายังเหลือตัวอื่นให้สู้ต่อ (win() ถามก่อนเข้าคัตซีน) ── */
  fall(g){ if(!this.mode||state!=='play') return false; const left=this.list.filter(x=>x!==g); if(g.dead) return left.length>0; this.dropGhosts(); if(!left.length){ for(const x of [...this.down]) if(this.mode!=='twins') this.bury(x); this.fogOff=99; this.bars(true); return false; }
    for(const k in g.meshes) g.setFade(g.meshes[k],false); g.tidy(); Object.assign(g,{dead:true,dt:0,stag:0,knee:false,fell:false,act:{k:'dead',t:0},woundT:0,clutch:null,lean:undefined,topV:0,sinkT:0}); for(const w of g.weak){ w.wasB=w.broken; w.broken=true; w.o.visible=w.mk.visible=false; } for(const t of traps) if(t.bone&&t.bone.own===g) t.used=true;
    this.list=left; this.down.push(g); if(P.line&&P.line.s.own===g) P.cut(); if(P.lunge&&P.lunge.w.own===g) P.lunge=null; if(P.mode==='body'&&P.surf?.own===g) P.leave(9); P.vel.y=Math.max(P.vel.y,8); P.noAtt=Math.max(P.noAtt,.5); P.inv=Math.max(P.inv,.8);
    slow(.2,.7); $('white').style.opacity=.6; cam3.shake(.9); SND.hit(1.3); SND.roar(1.1); FX.burst(g.weak[4].pos,40,0xfff0c0,12,.3,.4,1.4); P.gain(30); if(this.lead===g) this.lead=null; this.set(left.reduce((a,b)=>a.pos.distanceTo(P.pos)<b.pos.distanceTo(P.pos)?a:b)); this.surfs();
    if(this.mode==='twins'){ this.rev=PACK.reviveT; tell(`ล้มอีกตัวให้ทันใน ${PACK.reviveT} วินาที ไม่งั้นมันฟื้น!`,4); left[0].stun(2); }
    else if(this.mode==='brothers') this.rageUp(left[0],g); else tell(`ล้มไปหนึ่ง เหลืออีก ${left.length} ตัว`,3);
    return true; },
  /* พี่หรือน้องที่เหลือคลั่ง ได้ท่าของตัวที่ตายมาใช้ */
  rageUp(g,d){ const a=this.brainOf(g), b=this.brainOf(d), A0=g.ai0||a.str, A1=g.p20||a.p2, have=new Set(A0.map(q=>q.n)), got=(d.ai0||b.str).filter(q=>!have.has(q.n)), str=[...got.slice(0,2),...A0], p2=[...(d.p20||b.p2),...A1]; g.dm=(g.dm||1)*1.12; if(g.madOn){ g.ai0=str; g.p20=p2; g.ai.cd*=.85; } else g.ai={...a,cd:a.cd*.85,str,p2}; this.haste(g,1.12); g.cy=0; g.plate.emissive.setHex(0x5a1000); tell(`${g.L.name}คลั่งแค้นแทน${d.L.name}! ได้ท่าใหม่มาด้วย`,3.5); if(this.able(g)){ g.cancel(); g.phase2=true; g.begin('roar'); } },
  fallen(g,dt,play){ if(!g.fell||g.top<1.76||g.topV) g.update(dt,false); else { g.sinkT+=dt; if(this.mode==='twins'){ if(!g.lie){ g.lie=1; for(const b of g.list) b.vel.set(0,0,0); this.surfs(); } } else { if(g.sinkT>1.2) g.group.position.y=-(g.sinkT-1.2)*g.s*1.3; if(g.sinkT>1.25&&!g.puff){ g.puff=1; for(let i=0;i<5;i++) Boom.smokeAt(flat(g.B.torso.a.clone().lerp(g.B.head.b,i/4)).setY(.6*g.s),1.2*g.s,2,1,.8); } if(g.sinkT>PACK.sinkT) this.bury(g); } }
    if(this.mode==='twins'&&play){ const was=this.rev; this.rev-=dt; if(this.rev<5&&Math.ceil(this.rev)!==Math.ceil(was)&&this.rev>0) SND.tone(500,480,.12,.16,'square'); if(this.rev<=0) this.revive(g); } },
  bury(g){ this.down=this.down.filter(x=>x!==g); g.dispose(); },
  revive(g){ this.down=this.down.filter(x=>x!==g); this.list.push(g); if(P.mode==='body'&&P.surf?.own===g) P.leave(10); Object.assign(g,{dead:false,lie:0,final:false,fell:false,knee:false,dt:0,lean:undefined,topV:0,sk:null,seq:null,goal:null,trips:0,woundT:0,bud:0,clutch:null}); g.pitch.x=.4; g.pitch.v=0; g.group.position.y=0; g.start('rise'); tell('ฝาแฝดของมันปลุกขึ้นมาแล้ว!',3); SND.roar(1.3); FX.ring(g.pos,1,6*g.s,1,0x7dff9a);
    for(const x of this.list){ const k=x.maxHp*PACK.reviveHp; x.cap=Math.max(x.cap,k); x.hp=Math.max(x.hp,k); x.h0=x.hp; x.c0=x.cap; for(const w of x.weak) if(!w.gone){ w.broken=false; w.hp=w.max*.6; } if(x!==g&&x.final){ x.final=false; x.trips=0; x.begin('roar'); } } this.surfs(); },

  /* แฝดใช้ชีวิตร่วมกัน: เลือด (hp) และเลือดถาวร (cap) ที่อีกตัวเสียไปก้าวนี้ ตัวนี้เสียด้วยและโกรธแทน แต่ไม่ต่ำกว่า twinFloor ต้องลงมือล้มเอง */
  share(){ const [a,b]=this.list; for(const g of [a,b]) if(g){ g.dh=g.hp-(g.h0??g.hp); g.dc=g.cap-(g.c0??g.cap); } if(a&&b) for(const [g,o] of [[a,b],[b,a]]){ if(g.sleeping){ g.zz=(g.zz||0)-Math.min(0,o.dc); if(g.zz>g.maxHp*.05||g.act.t>16){ g.sleeping=false; tell(`${g.L.name}ตื่นมาช่วยแล้ว!`,2); g.begin('roar'); } } else g.zz=0; if(g.final||o.final) continue; const fl=g.maxHp*PACK.twinFloor; if(o.dc<0) g.cap=Math.max(Math.min(g.cap,fl),g.cap+o.dc); else if(o.dc>0) g.cap=Math.min(g.maxHp,g.cap+o.dc); if(o.dh<0){ g.hp=Math.max(Math.min(g.hp,fl),g.hp+o.dh); g.anger(-o.dh/o.maxHp*.35); } g.hp=Math.min(g.hp,g.cap); } for(const g of [a,b]) if(g){ g.h0=g.hp; g.c0=g.cap; } },
  /* ── แยกร่าง ── */
  splits(){ const l=this.list; if(l.length>=3||this.gen>=2) return; let sum=0, g=null; for(const x of l) if(!x.final){ sum+=x.cap; if(x.act.k!=='hold'&&!x.held&&x.pos.y<=.01&&(!g||x.cap>g.cap)) g=x; } if(g&&sum<=this.pool*PACK.splitAt[this.gen]) this.split(g); }, // นับเลือดถาวร ตีเฉยๆ ไม่แตกตัว
  split(g){ this.gen++; const H=g.L.H*PACK.splitSize, hp=Math.max(g.cap,this.pool*.16)/2, p=flat(g.pos), sd=g.side, on=P.mode==='body'&&P.surf?.own===g; if(on) P.leave(12); if(P.line&&P.line.s.own===g) P.cut(); if(P.lunge&&P.lunge.w.own===g) P.lunge=null; for(const t of traps) if(t.bone&&t.bone.own===g) t.used=true;
    for(let i=0;i<7;i++) Boom.smokeAt(add(p,UP,g.s*(1+i)).add(V(rnd(-1,1),0,rnd(-1,1)).multiplyScalar(g.s)),g.s*1.5,1.6,1,.8); FX.ring(p,1,8*g.s,.8,0xffb0ff); FX.burst(add(p,UP,4*g.s),40,g.L.skin,11,.35*g.s,.8,1.4); SND.roar(1.2); SND.noise(2000,100,.6,.5); cam3.shake(1); slow(.3,.5); this.list=this.list.filter(x=>x!==g); const num=+(/ตัวที่ (\d+)/.exec(g.L.name)||[0,1])[1], kids=[-1,1].map(k=>{ const c=this.make({...g.L,H,hp,name:`${g.L.name.replace(/ ตัวที่.*/,'')} ตัวที่ ${k<0?num:++this.kidN}`},add(p,sd,k*1.2*g.s),g.yaw); c.gen=this.gen; c.dm=(g.dm||1)*PACK.splitDmg; c.ai.cd*=.92; this.haste(c,Math.max(1,g.v0/c.v0)*1.12); c.phase2=g.phase2; c.noHeal=true; c.cd=1.2+(k>0?.8:0); c.li=g.li; c.start('hop',{d:sd.clone().multiplyScalar(k*2.6*c.s)}); return c; });
    g.dispose(); this.lead=null; this.surfs(); G=kids[0].pos.distanceTo(P.pos)<kids[1].pos.distanceTo(P.pos)?kids[0]:kids[1]; tell(this.list.length>2?'แตกเป็นสามตัวแล้ว!':'มันแยกร่าง! ตัวเล็กลงแต่ไวขึ้น',3); },

  /* ── ภาพลวงตา: ร่างปลอมใช้รูปทรงเดียวกับตัวจริง ไม่มีเงา ไม่มีฝุ่น ไม่มีเสียง ── */
  cast(g){ const c=flat(P.pos).clampLength(0,58), n=PACK.ghostN+1, st=PACK.ghostGap, r0=Math.random()*n|0; this.dropGhosts(true); { const d=flat(g.pos).sub(c), l=d.length(); if(l<6*g.s) this.turnTo(g,add(c,unit(d,g.f.negate()),6*g.s)); } for(let i=0;i<n;i++) this.puff(flat(g.pos).sub(c).applyAxisAngle(UP,(i-r0)*st).add(c),g.s); { const l=flat(g.pos).length(); if(l>90) this.turnTo(g,flat(g.pos).multiplyScalar(90/l)); }
    for(let i=0;i<n;i++){ if(i===r0) continue; const o=new T.Group(); scene.add(o); const h={g,o,a:(i-r0)*st,piv:c.clone(),m:new T.Matrix4(),inv:new T.Matrix4(),t:0,weak:[]}; h.weak=g.weak.map(w=>({src:w,pos:V(),b:{a:V(),b:V()},broken:false,kind:'ghost',own:null,hit:()=>this.pop(h,true)})); this.ghosts.push(h); }
    /* ร่างปลอมทุกตัววาดรวมกันทีละชิ้นส่วน กี่ตัวก็เปลืองเท่าตัวเดียว */
    const mats=new Map(), N=this.ghosts.length; g.group.traverse(m=>{ if(!m.isMesh||m.material.isShaderMaterial) return; /* เส้นขอบ toon.js ทำให้เอง */ let c=mats.get(m.material); if(!c){ c=m.material.clone(); mats.set(m.material,c); } const k=m.isInstancedMesh?m.count:1, q=new T.InstancedMesh(m.geometry,c,k*N); q.frustumCulled=false; q.matrixAutoUpdate=false; q.receiveShadow=true; scene.add(q); this.gi.push({m,q,k,c}); });
    this.gT=PACK.recast; SND.noise(1800,200,.7,.3); this.once('mir','ตัวจริงมีเงาและฝุ่นใต้เท้า ตัวปลอมไม่มี',4); this.pose(0); },
  puff(p,s){ for(let i=0;i<4;i++) Boom.smokeAt(add(p,UP,s*(1+i*2)),s*1.5,1.3,1,.7); },
  pose(dt){ const I=this.tm??=[new T.Matrix4(),new T.Matrix4(),new T.Matrix4()]; for(const h of this.ghosts){ h.t+=dt; const g=h.g; const d=flat(P.pos).sub(h.piv), v=(g.act.k==='idle'?.3:.05)*(g.ai?.v||8)*dt; if(d.length()>6) h.piv.add(d.clampLength(0,v)); h.m.makeTranslation(h.piv.x,0,h.piv.z).multiply(I[0].makeRotationY(h.a)).multiply(I[1].makeTranslation(-h.piv.x,0,-h.piv.z)); h.inv.copy(h.m).invert(); for(const w of h.weak){ w.broken=w.src.broken; w.pos.copy(w.src.pos).applyMatrix4(h.m); w.b.a.copy(w.src.b.a).applyMatrix4(h.m); w.b.b.copy(w.src.b.b).applyMatrix4(h.m); } }
    const N=this.ghosts.length; if(!N) return; const g=this.ghosts[0].g; g.group.updateMatrixWorld(true); for(const e of this.gi){ const {m,q,k}=e; let v=true; for(let o=m;o&&o!==scene;o=o.parent) if(!o.visible||!o.parent){ v=false; break; } q.visible=v; if(!v) continue; if(e.c.emissive&&m.material.emissive) e.c.emissive.copy(m.material.emissive); if(e.c.color) e.c.color.copy(m.material.color); q.count=k*N; let n=0; for(const h of this.ghosts){ I[0].multiplyMatrices(h.m,m.matrixWorld); if(k===1&&!m.isInstancedMesh) q.setMatrixAt(n++,I[0]); else for(let i=0;i<k;i++){ m.getMatrixAt(i,I[1]); q.setMatrixAt(n++,I[2].multiplyMatrices(I[0],I[1])); } } q.instanceMatrix.needsUpdate=true; } },
  unghost(){ for(const e of this.gi){ scene.remove(e.q); e.q.dispose(); e.c.dispose(); } this.gi.length=0; },
  pop(h,hit){ if(!this.ghosts.includes(h)) return; this.ghosts=this.ghosts.filter(x=>x!==h); scene.remove(h.o); if(!this.ghosts.length) this.unghost(); const g=h.g; this.puff(flat(g.pos).applyMatrix4(h.m),g.s); SND.noise(2400,300,.35,.3); if(P.lunge&&h.weak.includes(P.lunge.w)) P.lunge=null; if(!hit) return; tell('ตัวปลอม! ตัวจริงกำลังพุ่งมา',1.6); if(state==='play'&&this.able(g)&&!(g.act.w!==undefined&&g.act.t>g.act.w-CUE)&&g.act.k!=='cast'){ g.cancel(); g.focus=6; g.combo({n:'ลงโทษ',m:[[flat(g.pos).distanceTo(P.pos)>5*g.s?'dash':'slam',{q:1}]]}); } },
  dropGhosts(quiet){ for(const h of [...this.ghosts]){ this.ghosts=this.ghosts.filter(x=>x!==h); scene.remove(h.o); if(!quiet) this.puff(flat(h.g.pos).applyMatrix4(h.m),h.g.s); } this.unghost(); },
  mirage(dt,play){ const g=G; if(!this.ghosts.length){ if(play) this.gT-=dt; return; } this.pose(dt); for(const w of g.weak) w.mk.visible=false; for(const w of g.forbid) w.mk.visible=false; for(const k in g.parts) if(g.parts[k].mk) g.parts[k].mk.visible=false; /* ป้ายอยู่บนตัวจริงตัวเดียว ถ้าโชว์จะเฉลย */ if(!play) return; const on=P.mode==='body'&&P.surf?.own===g; if(on||g.stag>0||g.final||/kneel|pin|sleep|pound|hold|dizzy|tired/.test(g.act.k)||this.ghosts[0].t>PACK.ghostLife){ this.dropGhosts(); this.gT=PACK.recast; return; }
    for(const h of [...this.ghosts]){ const p=add(P.pos,UP,.7).applyMatrix4(h.inv); if(p.distanceTo(g.pos)>13*g.s) continue; for(const b of g.list) if(b.dist(p)<.3){ this.pop(h,true); break; } } },

  /* ── หมอก: เห็นแค่ตากับรอยเท้า ตีระฆังหรือจุดไฟไล่หมอก ── */
  fogSetup(){ this.fogOn=true; this.fogK=0; this.fogT=0; this.fogOff=0; this.amb=6; this.fog0=null; this.fogC0=scene.fog.color.clone(); this.fogC1=this.fogC0.clone().lerp(new T.Color(0xb4b0c0),.65);
    if(!this.dome){ this.dome=mesh(new T.SphereGeometry(390,12,8),new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide,fog:false,transparent:true,opacity:0,depthWrite:false}),scene,false); this.dome.frustumCulled=false; this.dome.renderOrder=-1; const rg=new T.RingGeometry(.55,1,20).rotateX(-Math.PI/2); this.steps=Array.from({length:8},()=>{ const o=mesh(rg,glow(0xfff0d8,{transparent:true,opacity:0,fog:false,depthWrite:false}),scene,false); o.visible=false; o.l=0; return o; }); this.sk=0; }
    this.dome.visible=true; G.eye.fog=false; G.eye.needsUpdate=true; this.props.push(this.prop('bell',flat(World.bellAt)));
    for(const k of [-1,1]){ let p=V(k*36,0,8); for(let i=0;i<8&&!pillars.every(q=>flat(q.a).distanceTo(p)>6);i++) p.z+=4; this.props.push(this.prop('fire',p)); } },
  prop(kind,p){ const o=new T.Group(), wood=mat(0x5a4030), own=[wood], bx=(m,x,y,z,a,b,c)=>{ const q=mesh(BOX,m,o); q.position.set(x,y,z); q.scale.set(a,b,c); return q; }; o.position.copy(p); let fl=null; const y=kind==='bell'?4.6:1.7;
    if(kind==='fire'){ bx(wood,0,.6,0,.35,1.2,.35); bx(wood,0,1.25,0,1.3,.25,1.3); const m=glow(0xff8a2a,{fog:false}), g=new T.ConeGeometry(.55,1.7,6); own.push(m,g); fl=mesh(g,m,o,false); fl.position.y=2.1; fl.visible=false; }
    const mk=new T.Sprite(new T.SpriteMaterial({map:markTex,color:0x9fe8ff,depthTest:false,transparent:true,fog:false})); own.push(mk.material); scene.add(o,mk); const pos=add(p,UP,y); mk.position.copy(pos);
    const me={kind,o,mk,fl,lit:0,target:{kind:'cave',id:kind,pos,broken:false,b:{a:p.clone(),b:add(p,UP,4)},hit:()=>{ this.fogOff=Math.max(this.fogOff,kind==='bell'?PACK.fogClear:PACK.fogClear*.8); FX.ring(p,1,26,1.1,0xfff0d0); if(kind==='bell'){ World.ring(); for(const f of [440,663,884]) SND.tone(f,f*.99,2.4,.16); tell('เสียงระฆังไล่หมอกไปแล้ว รีบสู้!',2); } else { me.lit=PACK.fogClear*.8; SND.noise(300,1800,.6,.3); tell('ไฟไล่หมอกไปแล้ว รีบสู้!',2); } }},
      free(){ scene.remove(o,mk); own.forEach(x=>x.dispose()); }}; return me; },
  fog(dt,play){ this.fogT+=dt; if(this.fogOff>0) this.fogOff-=dt; const want=(play||state==='lost')&&this.fogT>PACK.fogIn&&this.fogOff<=0?1:0, was=this.fogK; this.fogK+=clamp(want-was,-dt/1.1,dt/4.5); const k=sm(0,1,this.fogK), s=G.s; if(was<.5&&this.fogK>=.5){ this.once('fog','หมอกมาแล้ว! ดูตามัน ฟังเสียงเท้า ตีระฆังไล่หมอกได้',4); SND.noise(200,90,2,.2); }
    const f=scene.fog, F=this.fog0??={n:f.near,f:f.far}; f.near=lerp(F.n,PACK.fogNear,k); f.far=lerp(F.f,PACK.fogFar+2.5*s,Math.sqrt(k)); f.color.copy(this.fogC0).lerp(this.fogC1,k); const d=this.dome; d.position.copy(cam.position); d.material.color.copy(f.color); d.material.opacity=k; d.visible=k>.01; sky.visible=sunDisc.visible=k<.995;
    if(k>.4){ for(const w of G.weak) if(w.pos.distanceTo(P.pos)>14+s) w.mk.visible=false; for(const w of G.forbid) if(w.pos.distanceTo(P.pos)>14+s) w.mk.visible=false; }
    /* ตาแดงเรืองทะลุหมอก เห็นเฉพาะตอนมันหันหน้ามา */
    if(!this.eyes){ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'), g=x.createRadialGradient(32,32,2,32,32,31); g.addColorStop(0,'#fff'); g.addColorStop(.28,'#ff5038'); g.addColorStop(.5,'rgba(255,24,10,.55)'); g.addColorStop(1,'rgba(255,20,10,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); const t=new T.CanvasTexture(c); this.eyes=[-1,1].map(k=>{ const o=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,depthWrite:false,transparent:true,fog:false})); o.k=k; scene.add(o); return o; }); }
    const hd=G.B.head, fc=sm(-.1,.35,unit(cam.position.clone().sub(hd.a)).dot(hd.z)), eo=G.dead||G.sleeping?0:k*fc*(G.act.k==='stalk'?.75:1); for(const e of this.eyes){ e.visible=eo>.02; if(!e.visible) continue; e.position.copy(hd.world(V(e.k*.42*s,.62*s,.75*s))); e.material.opacity=eo; e.scale.setScalar(Math.max(.75*s,cam.position.distanceTo(e.position)*.035)*(1+.1*Math.sin(time*7))); }
    for(const r of this.steps){ if(r.l<=0) continue; r.l-=dt/1.5; r.visible=r.l>0; r.scale.setScalar(s*lerp(1.5,.7,r.l)); r.material.opacity=r.l*.85*k; }
    for(const p of this.props){ const q=cam.position.distanceTo(p.mk.position); p.mk.visible=play&&k>.3&&this.fogOff<=0; p.mk.scale.setScalar(q*.075*Math.tan(cam.fov*Math.PI/360)*2); if(p.fl){ p.lit-=dt; p.fl.visible=p.lit>0; p.fl.scale.set(1,1+.25*Math.sin(time*23),1); } } if(play) this.amb-=dt; },
  mark(g,p){ if(!this.fogOn||this.fogK<.2) return; const r=this.steps[this.sk=(this.sk+1)%this.steps.length]; r.position.set(p.x,.14,p.z); r.l=1; },

  told:{}, once(k,t,d){ if(this.told[k]===G) return; this.told[k]=G; tell(t,d); },
  /* ── หลังทุกคนขยับแล้ว ── */
  update(dt){ if(!this.mode) return; const play=state==='play', m=this.mode; if(play&&this.list.length>1) this.turns(dt);
    if(m==='split'&&play) this.splits(); if(m==='twins'&&play) this.share();
    if(m==='mirage') this.mirage(dt,play); if(m==='fog') this.fog(dt,play); this.bars(); this.focus(play); },
  /* ให้รู้ว่ากำลังสู้ตัวไหน: ลูกศรเหนือหัว ชื่อเด้ง จุดฟันของตัวอื่นจาง */
  focus(play){ const multi=this.list.length>1; if(this.fg!==G){ const was=this.fg; this.fg=G; $('gname').textContent=G.L.name; if(was&&play) $('gname').animate?.([{transform:'scale(1.4)',color:'#ffe14d'},{transform:'none'}],{duration:500,easing:'ease-out'}); this.arT=1; } if(!multi&&!this.ar) return;
    if(!this.ar){ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.beginPath(); x.moveTo(8,14); x.lineTo(56,14); x.lineTo(32,54); x.closePath(); x.lineJoin='round'; x.lineWidth=8; x.strokeStyle='#2a1420'; x.stroke(); x.fillStyle='#fff'; x.fill(); this.ar=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color:0xffd24a,depthTest:false,transparent:true,fog:false})); scene.add(this.ar); }
    const a=this.ar; a.visible=multi&&play&&P.mode!=='held'; if(!a.visible) return; this.arT=Math.max(0,this.arT-.02); a.position.copy(G.B.head.b).y+=(1.9+.12*Math.sin(time*5))*G.s; const q=a.position, dep=cam.position.distanceTo(q); q.project(cam); if(q.z<1&&Math.abs(q.x)<1&&q.y>.42){ q.y=.42; q.unproject(cam).sub(cam.position).setLength(dep).add(cam.position); } else q.unproject(cam); /* หัวพ้นขอบบน ให้ลูกศรค้างไว้ในจอ */ a.scale.setScalar(cam.position.distanceTo(a.position)*(.055+.07*this.arT)*Math.tan(cam.fov*Math.PI/360)*2);
    for(const g of this.list) if(g!==G){ for(const w of g.weak) w.mk.material.opacity*=.4; for(const w of g.forbid) w.mk.material.opacity*=.4; } },
  /* หลอดเลือดของตัวอื่น เล็กกว่า อยู่ใต้หลอดของตัวที่กำลังสู้ */
  bars(off){ let e=this.el; if(!e){ if(!this.mode) return; e=this.el=document.createElement('div'); e.style.cssText='display:flex;gap:8px;justify-content:center;margin-top:3px'; for(let i=0;i<2;i++){ const b=document.createElement('div'); b.style.cssText='flex:0 1 48%;font-size:11px;line-height:1.35;text-align:center;opacity:.9'; b.innerHTML='<i style="display:block;height:4px;transform-origin:0 0;background:#e8604a;box-shadow:0 0 0 1px #0008"></i><span></span>'; e.append(b); } $('hp').after(e); }
    const o=off||!this.mode?[]:[...this.list.filter(g=>g!==G),...(this.mode==='twins'?this.down:[])].slice(0,2), key=o.map(g=>g.dead?'r'+(clamp(this.rev/PACK.reviveT,0,1)*200|0):(g.final?0:clamp(g.hp/g.maxHp,0,1)*200|0)+g.L.name).join(); if(key===this.bk) return; this.bk=key; e.style.display=o.length?'flex':'none'; [...e.children].forEach((b,i)=>{ const g=o[i]; b.style.display=g?'':'none'; if(!g) return; const c=b.firstChild; b.lastChild.textContent=g.dead?'กำลังจะฟื้น':g.L.name; c.style.background=g.dead?'#7dff9a':'#e8604a'; c.style.transform=`scaleX(${g.dead?1-clamp(this.rev/PACK.reviveT,0,1):g.final?0:clamp(g.hp/g.maxHp,0,1)})`; }); },
};
/* กระดูกของยักษ์ตัวอื่นที่ไม่ใช่ G นับเป็นแค่ที่เกาะ ท่าของตัวนี้จะได้ไม่คิดว่าเรายืนอยู่บนมัน */
Object.defineProperty(Surf.prototype,'giant',{ configurable:true, get(){ return !!this._g&&(Pack.list.length<2||!this.own||this.own===G); }, set(v){ this._g=v; } });
Object.defineProperty(Tools,'pinT',{ configurable:true, get(){ return G&&G.pinT||0; }, set(v){ if(G) G.pinT=v; } });
{ const g=Giant.prototype, wrapG=(k,f)=>{ const o=g[k]; g[k]=function(...a){ return f.call(this,o,a); }; }, multi=()=>Pack.list.length>1, HARD=/slam|sweep|dash|leap|stomp|ray|grab|toss|quake|vacuum|lash|blast|gust|snatch|breath|fissure|sacs|swell/;
  wrapG('dispose',function(o){ if(this.gone) return; this.gone=true; o.call(this); });
  wrapG('solid',function(o){ const b=surfs; o.call(this); if(!Pack.mode||surfs===b) return; this.sf=surfs.filter(s=>s.own===this); if(multi()||Pack.down.length) Pack.surfs(); });
  wrapG('seeThrough',function(o,a){ if(!multi()) return o.apply(this,a); for(const x of Pack.list) o.apply(x,a); });
  wrapG('hitP',function(o,[d,k,raw]){ const on=multi()&&P.mode==='body'&&P.surf?.own, r=o.call(this,d*(this.dm||1),k,raw); if(on&&on!==this&&r&&Pack.list.includes(on)) on.damage(on.maxHp*.04,on.B.torso.b,'โดนพวกเดียวกัน'); return r; });
  wrapG('step',function(o,a){ o.apply(this,a); Pack.mark(this,a[0].p); });
  /* ไม่ใช่ตัวนำ ห้ามเริ่มท่าหนักใส่ผู้เล่นซ้อนกับตัวนำ */
  wrapG('begin',function(o,[k,p={}]){ if(multi()&&Pack.lead&&this!==Pack.lead&&!p.tg&&HARD.test(k)&&!Pack.quiet()){ this.seq=null; this.end(.6); return; } return o.call(this,k,p); });
  wrapG('dress',function(o){ o.call(this); if(Pack.fogOn&&Pack.fogK>.2&&!this.sleeping&&!(this.gl>.05)){ this.eye.color.lerp(redC,Math.min(1,Pack.fogK*1.6)); if(this.act.k==='stalk') this.eye.color.multiplyScalar(.7); } });
  wrapG('pickGoal',function(o,a){ const nh=this.noHeal; if(Pack.mode==='twins'&&Pack.down.length){ this.noHeal=true; const r=o.apply(this,a); this.noHeal=nh; return r; } if(!multi()) return o.apply(this,a); if(Pack.list.some(x=>x!==this&&(x.goal?.k==='cave'||x.sleeping||x.act.k==='sleep'||x.act.k==='pound'))) this.noHeal=true; const r=o.apply(this,a); this.noHeal=nh; const S=this!==Pack.lead&&this.sup; if(!S||r.k==='cave') return r; if(S.k==='village'){ let b=null,bd=1e9; for(const h of World.houses) if(h.alive){ const d=flat(h.pos).distanceTo(this.pos)+(Pack.lead?.goal?.tg===h?30:0); if(d<bd){ bd=d; b=h; } } if(b) return {k:'village',pos:b.pos,tg:b}; } return {k:'stalk',pos:P.pos}; });
  wrapG('brain',function(o,[sp,q,on,play]){ if(!play||this.final) return o.call(this,sp,q,on,play); const m=Pack.mode;
    if(m==='mirage'&&!on&&Pack.gT<=0&&!Pack.ghosts.length&&this.goal?.k!=='cave'){ this.start('cast'); return; }
    if(m==='fog'&&!on&&Pack.fogK>.85&&Pack.amb<=0&&this.goal?.k!=='cave'){ Pack.amb=rnd(9,13); this.start('stalk',{sg:Math.random()<.5?1:-1}); SND.tone(70,48,1.6,.16,'sawtooth'); return; }
    if(!multi()||!Pack.lead||Pack.lead===this||on) return o.call(this,sp,q,on,play);
    if(this.irk>.045&&Pack.quiet()){ Pack.give(this,0); return o.call(this,sp,q,on,play); } // โดนฟันขารัวๆ ขอสิทธิ์สวน
    let S=this.sup; if(!S||(S.t-=sp)<=0) S=this.sup={k:S?.k==='stalk'&&World.alive()>0?'village':'stalk',t:rnd(5,7)}; if(S.k==='stalk') this.cd=Math.max(this.cd,.4);
    if((this.thr=(this.thr??3)-sp)<=0&&Pack.quiet()&&flat(this.pos).distanceTo(P.pos)>5*this.s&&Math.abs(wrap(Math.atan2(P.pos.x-this.pos.x,P.pos.z-this.pos.z)-this.yaw))<.9){ this.thr=rnd(4.5,7); this.combo({n:'ปาช่วย',m:[['volley',{n:1}]]}); return; }
    o.call(this,sp,q,on,play); });
  /* ลุกจากที่ล้ม */
  FREE.rise=(G,A,o)=>{ const q=sm(0,1.3,A.t); G.top=1.77*(1-q); o.kneel=1; o.hip=2.5*G.s; o.pitch=.5; o.noTurn=1; if(q>=1){ G.top=0; o.pitch=.4; G.begin('roar'); } };
  /* ร่ายภาพลวง: ประกบมือ ควันบัง แล้วสลับที่ */
  FREE.cast=(G,A,o)=>{ const q=sm(0,.7,A.t); o.pitch=.5*q; o.hip=lerp(4.7,3.4,q)*G.s; for(const i of [0,1]) G.H(i,1.7,(i?1:-1)*lerp(2.4,.3,q),lerp(4.5,6.6,q),12); if(A.t>.85&&!A.did){ A.did=1; Pack.cast(G); } if(A.t>1.25) G.end(rnd(.5,.9)); };
  /* ย่องในหมอก: วนไปโผล่ด้านหลัง แล้วพุ่ง ยังมีวาบเตือนเหมือนเดิม */
  FREE.stalk=(G,A,o)=>{ const R=7*G.s+8, c=Math.atan2(-Math.sin(cam3.yaw),-Math.cos(cam3.yaw)), rel=flat(G.pos).sub(flat(P.pos)), a=Math.atan2(rel.x,rel.z), e=wrap(c-a), st=a+clamp(e,-.5,.5), to=add(flat(P.pos),V(Math.sin(st),0,Math.cos(st)),R).clampLength(0,92).sub(flat(G.pos)); o.hip=4*G.s; o.pitch=.55; o.turn=1.6; o.want=to.length()>3?Math.atan2(to.x,to.z):Math.atan2(-rel.x,-rel.z); o.vel=to.clampLength(0,1).multiplyScalar(G.ai.v*1.75); if(state!=='play'||Pack.fogK<.4||P.mode==='body'&&P.surf?.giant){ G.end(.4); return; } if(A.t>1.4&&Math.abs(e)<.45||A.t>5){ G.focus=5; G.combo({n:'ซุ่มโจมตี',m:[[(G.amb=!G.amb)?'dash':'leap',{hold:.15}]]}); } };
}
{ const p=Player.prototype, con=p.connect, st=p.strike;
  p.connect=function(w,q){ if(w.own&&w.own!==G){ if(!Pack.list.includes(w.own)) return; Pack.set(w.own); } return con.call(this,w,q); };
  p.strike=function(c){ if(Pack.list.length>1&&this.mode!=='body'){ const q=nearest(this.pos,s=>s.own); if(q.s&&q.d<2.6) Pack.set(q.s.own); } const r=st.call(this,c); if(this.lunge?.w.own) Pack.set(this.lunge.w.own); return r; }; }
/* จุดฟันของยักษ์ตัวอื่น ร่างปลอม ระฆัง คบไฟ */
{ const o=World.targets; World.targets=function(){ const r=o.call(this); if(!Pack.mode) return r; for(const g of Pack.list) if(g!==G) for(const w of g.weak) if(!w.broken) r.push(w); for(const h of Pack.ghosts) r.push(...h.weak); for(const p of Pack.props) if(Pack.fogOff<=0) r.push(p.target); return r; }; }
/* หมุดนับแยกตัว ใยพันได้ทุกตัว */
{ const us=Tools.updStakes, lg=Tools.legs, up=Tools.update;
  Tools.updStakes=function(dt){ if(Pack.list.length+Pack.down.length<2) return us.call(this,dt); if(!this.ropes.length&&!Pack.list.some(g=>g.pinT>0)) return; const all=[...Pack.list,...Pack.down]; const g=G, rs=this.ropes, out=[]; for(const x of all){ G=x; this.ropes=rs.filter(t=>{ const o=t.bone.own; return all.includes(o)?o===x:x===g; }); us.call(this,dt); out.push(...this.ropes); } G=g; this.ropes=out; };
  Tools.legs=function(w){ if(Pack.list.length<2) return lg.call(this,w); Pack.each(x=>{ if(w.st==='on'){ lg.call(this,w); if(w.st==='tangle') w.who=x; } }); };
  Tools.update=function(dt){ up.call(this,dt); if(Pack.list.length>1) Pack.each(x=>{ let m=1-KIT.stakeSlow*this.stakes().filter(t=>t.sink<=0).length; for(const w of this.webs) if(w.st==='tangle'&&w.who===x) m*=KIT.webSlow; x.slowMul=Math.max(.3,m); }); }; }
