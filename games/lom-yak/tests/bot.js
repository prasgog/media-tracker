// วัดความยาก: node bot.js รอบ ด่าน แบบบอต อาวุธ   เช่น node bot.js 4 3,6 clumsy,reader axe   (เป้า: clumsy ~0, reader 30-60%)
// สองบอท: clumsy = วิ่งเข้าหาแล้วฟันมั่ว  reader = อ่านท่า ตอบสนองช้า .2±.05 วิ พลาด 10%
const arg=process.argv, N=+arg[2]||4, LV=(arg[3]||'0').split(',').map(Number), KIND=(arg[4]||'clumsy,reader').split(',');
(async()=>{const {b,p,errs}=await require('./t.js')();await require('./base.js')(p);
await p.evaluate(()=>{ const dm=Giant.prototype.damage; window.st={}; Giant.prototype.damage=function(d,a,t){const c=this.cap,h=this.hp,w=this.woundT>0;dm.call(this,d,a,t);const k=(w?'W':'c')+(Gore.weakHit?'w':'b')+this.act.k.slice(0,3);if(!t){const o=st[k]??=[0,0,0];o[0]++;o[1]+=d/this.maxHp;o[2]+=(c-this.cap)/this.maxHp}}; window.runBot=(L,kind)=>{ X.start(L); if(window.WP){ Weapons.owned.add(WP); Weapons.set(WP); } if(window.UL===undefined) window.UL=0; const G=GAME.G,P=GAME.P,s=G.s,rd0=kind==='reader'; let rd=rd0,want0=.6,wob=0,wt=0,t=0,act=null,plan=null,cd=0,rollT=1.5,hold=0,dmgT={},seen=null; const log=G.log={},acts={}; let lastHp=100,maxT=+(window.MT||170),naps=0,kn=0,pk='',lost0=lose,why=''; const go=w=>{ const {f,r}=P.camDir(); const l=w.length(); if(l<.01){input.stick.x=input.stick.y=0;return;} input.stick.x=w.dot(r)/l; input.stick.y=w.dot(f)/l; };
  const spam=kind==='spam', god=spam||kind==='godr'; if(kind==='godr') rd=true; let hc=0,capT=[],sv={}; const sv0=Gore.sever; const reach0=()=>6+G.s; const strike=(c)=>{ P.charging=false; P.charge=0; P.strike(c); };
  for(;t<maxT&&GAME.state==='play';t+=1/60){ const A=G.act, on=P.mode==='body'&&P.surf?.giant, to=flat(G.pos).sub(flat(P.pos)), d=to.length(), inB=A.w!==undefined; cd-=1/60; rollT-=1/60; hc-=1/60; if(god) P.hp=100; for(const k of G.lost) sv[k]=sv[k]||Math.round(t); if(P.mode==='held'){ hc<=0&&(hc=rd?.35:.6,Math.random()<.8)&&P.swipe(1,0); GAME.sim(1/60); continue; } if(rd&&on&&P.gripT>.85&&A.k!=='kneel'){ P.swipe(0,1); P.release(); } if(A.k!==pk){ pk=A.k; acts[pk]=(acts[pk]||0)+1; }
   // ตอบโต้
   let busy=false;
   if(rd&&inB&&A!==seen){ seen=A; plan={A,miss:Math.random()<.1,j:rnd(-.05,.05),done:false}; }
   if(rd&&plan&&plan.A===A){ const u=A.t-A.w; if(!plan.miss){ const T=A.k==='leap'?(A.Ta||9)-.22:A.k==='sweep'?-.12:-.05; if(A.k==='ray'){ if(u>-.35&&P.mode==='ground'&&!P.swHold&&u<A.n*1.5-.5){ P.charging=false; P.charge=0; P.swipe(0,-1);} if(P.swHold&&u>A.n*1.5-.45) P.release(); if(u>-.35&&u<A.n*1.5-.45) busy=true; }
      else if(A.k==='volley'){ const q=(G.rocks||[]).filter(b=>b.v.y<0).map(b=>(b.p.y-.5*s)/-b.v.y).sort((a,b)=>a-b)[0]; if(q<.25&&P.roll<=0&&P.inv<=0&&P.mode==='ground') P.swipe(Math.random()<.5?1:-1,0); }
      else if(!plan.done&&u>=T+plan.j){ plan.done=true; if(on){ if(A.k==='shake'){ P.charging=true; } else if(A.k==='ram'){ P.swipe(0,1); P.release(); } else P.swipe(Math.random()<.5?1:-1,0); } else if(P.mode==='ground'){ P.charging=false; if(A.k==='sweep'){ P.swipe(0,1); setTimeout(()=>{},0); plan.rel=u+.35; } else P.swipe(Math.random()<.5?1:-1,0); } else if(P.mode==='horse') P.swipe(1,0); }
      if(plan.rel&&u>plan.rel){ P.release(); plan.rel=0; } } }
   if((G.rocks||[]).length&&rd){ const q=(G.rocks||[]).filter(b=>b.v.y<0).map(b=>(b.p.y-.5*s)/-b.v.y).sort((a,b)=>a-b)[0]; if(q<.25&&P.roll<=0&&P.inv<=0&&P.mode==='ground') P.swipe(1,0); }
   if(!rd&&rollT<=0){ rollT=rnd(1.2,3); if(P.mode==='ground') P.swipe(Math.random()<.5?1:-1,Math.random()<.3?1:0), P.release(); }
   // ดื่มยา
   const safe=!inB||A.t-A.w>.6&&A.k!=='ray'; if(rd&&P.hp<56&&P.kit.flask>0&&P.mode==='ground'&&!busy){ if(P.swHold&&P.swHold.drk){ busy=true; P.swHold.drk-=1/60; if(P.swHold.drk<=0||inB&&A.t>A.w-.35&&A.t<A.w){ P.release(); } } else if(safe&&d>5*s+4||A.k==='kneel'||A.k==='pin'||G.stag>.8){ P.charging=false; P.swipe(0,-1); if(P.swHold) P.swHold.drk=2.6; busy=true; } } else if(P.swHold?.drk){ P.release(); }
   if(busy){ input.stick.x=input.stick.y=0; GAME.sim(1/60); continue; }
   // เดินและตี
   const kneel=A.k==='kneel'; const aim=kneel?G.weak[4]:G.weak.filter(w=>!w.broken&&w.kind==='ankle').sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0]||G.weak[4]; let want=flat(aim.pos).sub(flat(P.pos)), dA=aim.pos.distanceTo(P.pos);
   if(rd&&!World.cave.closed&&G.cap/G.maxHp<.6&&!G.noHeal&&!kneel&&G.act.k!=='pin'&&A.k!=='sleep'&&(G.healN<1)){ want=flat(World.cave.support).sub(flat(P.pos)); dA=World.cave.support.distanceTo(P.pos); }
   if(rd&&!kneel&&inB&&A.t<A.w&&A.w-A.t<.5&&/slam|stomp|grab/.test(A.k)&&!on) want.negate();
   if(!rd){ wt-=1/60; if(wt<=0){ wt=rnd(.6,1.4); wob=rnd(-1,1)*(Math.random()<.25?2.4:.6);} want.applyAxisAngle(UP,wob); }
   go(want.length()<1.2?V():want);
   if(P.mode==='horse'&&d<4*s+8&&Math.random()<.05) { P.swipe(0,1); P.release(); }
   if(P.mode==='body'&&!on&&Math.random()<.05){ P.swipe(0,1); P.release(); }
   if(on&&rd&&!kneel&&P.kit.stake>0&&Math.random()<.03){ P.swipe(0,-1); P.release(); }
   { const w=P.weapon, ok2=!rd||!inB||A.t>A.w+.3||A.w-A.t>.45; if(rd&&P.flow>=100&&Weapons.ultNear()&&P.mode!=='horse'&&!P.lunge){ P.swipe(1,0); if(P.ult) UL++; }
    if(P.ult){ GAME.sim(1/60); continue; } const wd=rd?0:rnd(.1,.5); if(w==='fists'||w==='blades'||w==='wings'){ P.charging=false; if(cd<=0&&ok2&&!P.lunge&&P.hurtT<=0&&P.mode!=='horse'){ if(w==='wings'){ if(dA<50){ P.strike(0); cd=.45+wd; } } else if(dA<3.6+(w==='blades'?5:2.5)+.6*G.s){ P.strike(0); cd=.17+wd; } else if(w==='fists'?dA<7+4*G.s:dA<45){ P.swipe(0,1); setTimeout(()=>{},0); P.relAt=t+.35; cd=.8+wd; } } if(P.relAt&&t>P.relAt){ P.release(); P.relAt=0; } GAME.sim(1/60); continue; } }
   if(spam){ P.charging=false; if(cd<=0&&dA<reach0()){ P.strike(0); cd=.2; } GAME.sim(1/60); continue; } const reach=4+13*Math.max(P.charge,.0)+L*3.5*(P.charge>.3?1:.3);
   if(P.hurtT<=.3&&!P.lunge&&cd<=0){ if(!P.charging&&dA<reach+22){ P.charging=true; P.charge=0; } if(P.charging&&P.charge>=(rd?.99:want0)&&dA-.3*s<4+13*P.charge+L*3.5){ const okay=!rd||!inB||A.t>A.w+.3||A.w-A.t>.55; if(okay){ strike(P.charge); cd=rd?.35:rnd(.5,1.8); want0=rnd(.35,1); } } }
   if(rd&&P.mode==='ground'&&d<9*s&&d>4*s&&P.kit.trap>0&&!inB&&Math.random()<.01&&!P.charging){ P.swipe(0,-1); P.release(); }
   GAME.sim(1/60); if(!isFinite(P.pos.x+G.pos.x)) throw 'nan '+A.k; }
  return {res:GAME.state==='cut'?'WIN':GAME.state==='play'?'time':World.alive()?'dead':'village',t:Math.round(t),g:+(G.cap/G.maxHp).toFixed(2),sv:JSON.stringify(sv).replace(/"/g,''),arm:P.lost.size,h:World.alive(),pl:pillars.length,log,acts,heal:G.healN,shut:World.cave.closed,fl:P.kit.flask}; }; });
await p.evaluate(w=>{window.WP=w},arg[5]||null);for(const L of LV)for(const k of KIND){const o=[];for(let i=0;i<N;i++)o.push(await p.evaluate(([L,k])=>runBot(L,k),[L,k]));const lg={};o.forEach(x=>{for(const a in x.log)lg[a]=(lg[a]||0)+x.log[a]});const ac={};o.forEach(x=>{for(const a in x.acts)ac[a]=(ac[a]||0)+x.acts[a]});
 console.log(L,k,'win',o.filter(x=>x.res==='WIN').length+'/'+N,o.map(x=>`${x.res}${x.t}s g${x.g} h${x.h} p${x.pl}${x.heal?' H'+x.heal:''}${x.shut?'C':''} ${x.sv}${x.arm?'ARM':''}`).join(' | '),'\n   hits',JSON.stringify(lg),'\n   acts',JSON.stringify(ac));}
console.log('ult',await p.evaluate(()=>UL),JSON.stringify(await p.evaluate(()=>{const r={};for(const k in st)if(st[k][1]>.05)r[k]=st[k].map(x=>+x.toFixed(2));return r})));console.log(errs.slice(0,4));await b.close()})()
