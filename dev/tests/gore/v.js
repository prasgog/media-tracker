(async()=>{const {b,p,errs}=await require('./t.js')();await require('../t-moves/base.js')(p);
console.log(JSON.stringify(await p.evaluate(()=>{const o={};
 // บ้านโดนทับ
 X.start(2);const h=World.houses[0];let h0=h.hp;Gore.sever(G,'arm1');const q=Gore.props[0];q.c.copy(h.pos).setY(9).x-=8;q.v.set(12,-2,0);for(let i=0;i<120;i++){P.inv=9;GAME.sim(1/60)}o.house=[h0,h.hp];
 // ปีนชิ้นที่ขาด
 X.start(2);P.pos.set(0,0,-60);Gore.sever(G,'arm1');const r=Gore.props[0];r.c.set(20,3,-62);r.v.set(0,0,0);for(let i=0;i<400&&!r.rest;i++){P.inv=9;GAME.sim(1/60)}const s=r.surf;P.pos.copy(flat(r.c)).addScaledVector(unit(flat(s.y).applyAxisAngle(UP,1.57)),4).setY(3);P.mode='air';P.vel.copy(flat(r.c).sub(flat(P.pos))).multiplyScalar(2);let m='';for(let i=0;i<60;i++){P.inv=9;G.cd=9;GAME.sim(1/60);if(P.surf?.prop){m='climbed';break}}o.climb=[m,surfs.includes(s)];r.t=r.T-1;for(let i=0;i<90;i++){P.inv=9;GAME.sim(1/60)}o.gone=[surfs.includes(s),P.mode,P.surf?.prop||false];
 // ชนะตอนแขนขาขาด
 o.win=[];for(let L=0;L<5;L++){X.start(L);Gore.sever(G,'arm0');Gore.sever(G,'foot1');X.step(30);G.wound(5);for(let i=0;i<60&&!G.final;i++){G.wound(5);Gore.q={c:1};G.damage(G.maxHp*.05,G.B.torso.b.clone());Gore.q=null}X.step(20);const f=G.final;P.connect(G.weak[4],{c:1,full:false,spd:5,st:0});for(let i=0;i<900&&GAME.cut!=='end';i++)GAME.sim(1/60);o.win.push([f,state,GAME.cut])}
 // ความเร็ว
 X.start(4);const T0=()=>{const t=performance.now();for(let i=0;i<300;i++){P.inv=9;P.hp=100;GAME.sim(1/60)}return ((performance.now()-t)/300).toFixed(2)};o.ms=[T0()];GAME.render();o.calls=[ren.info.render.calls];Gore.sever(G,'arm0');Gore.sever(G,'foot1');o.ms.push(T0());Gore.spurt(P.pos,UP,1);GAME.render();o.calls.push(ren.info.render.calls);
 return o})));
await p.evaluate(()=>{X.start(1);document.querySelector('#title').style.display='none';P.pos.set(0,0,-24);X.step(20);G.wound(4);Gore.q={c:1};for(let i=0;i<5;i++)G.damage(G.maxHp*.05,G.B.torso.b.clone());Gore.q=null;X.step(5);G.catch(1);X.step(60);});
const cd=await p.context().newCDPSession(p);await p.evaluate(()=>GAME.pause(false));const f0=await p.evaluate(()=>[P.mode,Gore.count(G,1),P.kit.stake]);
for(let i=0;i<4;i++){const t=(k,x)=>cd.send('Input.dispatchTouchEvent',{type:k,touchPoints:k==='touchEnd'?[]:[{x,y:200}]});await t('touchStart',600);await p.waitForTimeout(30);await t('touchMove',660);await p.waitForTimeout(20);await t('touchMove',720);await t('touchEnd');await p.waitForTimeout(700);if(i==1)await p.screenshot({path:'hud.png'})}
console.log('touch',JSON.stringify([f0,await p.evaluate(()=>[P.mode,Gore.count(G,1),P.kit.stake,P.hp])]));
await p.waitForTimeout(500);console.log(errs.slice(0,4));await b.close()})()
