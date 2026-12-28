(async()=>{const {b,p,errs}=await require('./t.js')();await require('../t-moves/base.js')(p);
const r=await p.evaluate(()=>{const o={};const st=n=>X.step(n);
 X.start(2);let g=G;P.inv=99;const m0=g.meshes.ha0;
 // chip
 for(let i=0;i<200;i++){g.damage(30,g.B.torso.b.clone());}o.chip=[g.hp/g.maxHp,g.cap/g.maxHp,g.final];P.pos.set(0,0,-70);st(120);o.regen=g.hp/g.maxHp;
 for(const k of ['hand0','arm0','foot1','leg0','hand1']){P.hp=100;P.inv=99;const a=surfs.length;const okk=Gore.sever(g,k);const s1=surfs.length;let nan=0;const acts={};for(let i=0;i<300;i++){P.hp=100;P.inv=9;GAME.sim(1/60);acts[g.act.k]=1;if(!isFinite(P.pos.x+g.pos.x+(Gore.props[0]?.c.x||0)))nan++}o[k]=[okk,a,s1,surfs.length,[...g.lost],Gore.surfs.length,Gore.props.filter(p=>p.rest).length,nan,g.act.k,g.woundT.toFixed(1),(g.cap/g.maxHp).toFixed(2),Object.keys(acts)];}
 for(const k of [...g.lost])Gore.regrow(g,k);for(let i=0;i<240;i++){P.hp=100;P.inv=9;GAME.sim(1/60)}o.grown=[[...g.lost],g.list.length,surfs.filter(s=>s.giant).length,g.weak.map(w=>w.broken)];
 // begin variants
 for(const L of [['hand1'],['hand0','hand1'],['foot0'],['hand0','hand1','foot0']]){X.start(2);g=G;L.forEach(k=>Gore.sever(g,k));g.stag=0;g.cancel();const q={};for(const k of Object.keys(MV)){for(let n=0;n<3;n++){try{g.start('idle');g.begin(k,{o:n%2});(q[k]??=[]).push(g.act.k+(g.act.i??''))}catch(e){q[k]=e.message}}}o['b'+L]=JSON.stringify(q)}
 // grab
 const grab=(L,cut,kit)=>{X.start(L);g=G;P.pos.set(0,0,-20);st(5);Object.assign(P.kit,kit||{});g.catch(1);const h0=P.hp;let t=0,arm=0;for(;t<9&&(P.mode==='held'||t<.1);t+=1/60){if(cut&&t>.7&&Math.round(t*60)%20===0)P.swipe(1,0);GAME.sim(1/60)}const r=[t.toFixed(1),h0,P.hp,{...P.kit},P.mode,[...P.lost],Gore.count(g,1),g.act.k,g.stag.toFixed(1),state];return r};
 o.g1=grab(2,1);o.g2=grab(2,1,{stake:0,web:0});o.g3=grab(2,1,{stake:0,web:1});o.g4=grab(2,0);st(200);o.g4b=[P.hp,[...P.lost]];P.pos.set(0,0,-60);P.mode='ground';P.kit.flask--;st(60);o.fix=[...P.lost];
 // heat
 X.start(3);g=G;P.mode='body';P.surf=g.B.torso;P.l=P.surf.local(g.B.torso.point(.5,add(g.pos,g.f,-20)));P.lift=V();let t=0;for(;t<12&&P.mode==='body';t+=1/60){P.inv=9;g.cd=9;GAME.sim(1/60)}o.heat=[t.toFixed(1),P.mode,P.gripT];
 // arm by hit, death
 X.start(0);P.hp=90;P.inv=0;P.hurt(48,V(5,6,0));o.arm=[P.hp,[...P.lost],P.calc({c:0,spd:0,st:0})/11];st(100);P.inv=0;P.hp=20;P.hurt(60,V(5,8,0));st(60);o.dead=[state,P.g.visible,Gore.props.length];GAME.setup(0);GAME.play();o.re=[P.g.visible,Gore.props.length,[...P.lost]];
 return o});
for(const k in r)console.log(k,JSON.stringify(r[k]));console.log(errs.slice(0,5));await b.close()})()
