(async()=>{const {b,p,errs}=await require('./t.js')();await require('./base.js')(p);
console.log(JSON.stringify(await p.evaluate(()=>{const o={},st=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);GAME.P.hp=100;GAME.sim(1/60)}},calm=()=>{const G=GAME.G;G.brain=()=>{};return G};
 // โต: ผิว กระดูก ภาพ ต้องโตเท่ากัน และไม่กระตุก
 X.start(0);let G=calm(),P=GAME.P;P.pos.set(0,0,-40);st(60);const L0=G.B.ua0.len,r0=G.B.ua0.ra,h0=G.B.head.b.y;const w=G.forbid[0],y0=w.pos.distanceTo(G.B.torso.a);for(let i=0;i<4;i++){G.damage(50,w.pos.clone());let last=G.B.head.b.clone(),mx=0;st(40,()=>{mx=Math.max(mx,G.B.head.b.distanceTo(last));last=G.B.head.b.clone()});o['jump'+i]=+mx.toFixed(3)}st(200);const e=G.meshes.ua0.matrix.elements;o.grow={k:+G.k.toFixed(3),len:+(G.B.ua0.len/L0).toFixed(3),rad:+(G.B.ua0.ra/r0).toFixed(3),mesh:+Math.hypot(e[0],e[1],e[2]).toFixed(3),head:+(G.B.head.b.y/h0).toFixed(2),spot:+(w.pos.distanceTo(G.B.torso.a)/y0).toFixed(3),might:G.might,rage:+G.rage.toFixed(2)};
 // ยืนบนตัวระหว่างโต
 X.start(3);G=calm();P=GAME.P;st(30);P.pos.copy(G.B.torso.point(.9,add(G.B.torso.b,G.f,-20)));P.attach(G.B.torso,P.pos);st(20);const m1=P.mode;let gap=0;G.feed(1);st(120,()=>{P.gripT=0;if(P.mode==='body')gap=Math.max(gap,Math.abs(nearest(P.pos).d))});o.ride=[m1,P.mode,+gap.toFixed(2)];
 // โกรธ -> เหนื่อย
 X.start(4);G=GAME.G;P=GAME.P;P.pos.set(0,0,-30);st(30);let n=0;while(G.mad<=0&&n<60){n++;G.damage(G.maxHp*.012,G.B.sh0.a.clone());st(12)}let t=0,v=0;while(G.act.k!=='tired'&&t<2000){t++;v=Math.max(v,G.ai.v);st(1)}o.rage={hits:n,madSec:+(t/60).toFixed(1),v0:+G.v0.toFixed(1),v:+v.toFixed(1),open:G.open(),after:G.act.k};
 // แรด: เกราะ
 X.start(6);G=calm();st(20);let hp=G.hp;G.damage(100,G.B.sh0.a.clone());o.armor=[+(hp-G.hp).toFixed(1)];for(let i=0;i<2;i++){G.pos.set(0,0,0);const q=G.nearPillar(200);G.pos.copy(flat(q.a)).multiplyScalar(.7);P.pos.copy(flat(q.a)).multiplyScalar(1.05);P.inv=99;G.act={k:'idle',t:0};G.stag=0;G.yaw=Math.atan2(q.a.x,q.a.z);G.begin('dashrush',{n:1});st(130,()=>P.inv=99);o.armor.push(G.armor,G.act.k)}hp=G.hp;G.damage(100,G.B.sh0.a.clone());o.armor.push(+(hp-G.hp).toFixed(1));
 // ตัดนอ
 X.start(9);G=calm();st(10);G.lost.add('horn');st(3);o.horn=[G.armor,G.parts.horn.o.map(x=>x.visible)];
 // หมูติดเสา
 X.start(0);G=calm();const q=pillars[3];G.pos.copy(flat(q.a)).multiplyScalar(.6);G.yaw=Math.atan2(q.a.x,q.a.z);P.pos.copy(flat(q.a)).multiplyScalar(1.08);G.begin('dashrush',{n:2});st(110,()=>P.inv=99);o.boar=G.act.k;
 // ลิงขโมย
 X.start(1);G=calm();st(10);P.pos.copy(G.at(3.4,0,0)).setY(0);const k0={...P.kit};G.begin('snatch',{});st(80);const k1={...P.kit},l=!!G.loot;G.damage(G.maxHp*.03,G.B.sh0.a.clone());st(3);o.steal=[k0,k1,l,{...P.kit}];
 // ถุงระเบิด: ฟันแตก
 X.start(10);G=calm();P.pos.set(0,0,-60);st(10);G.begin('swell',{});st(110);o.sac=[!!G.sac,World.targets().filter(t=>t.kind==='sac').length];World.targets().find(t=>t.kind==='sac')?.hit(400);st(3);o.sac.push(+G.stag.toFixed(1),G.act.k);
 // ฟันจริงใส่จุดม่วง
 X.start(0);G=calm();st(10);P.pos.copy(G.at(2.2,0,0)).setY(G.forbid[0].pos.y-1);P.mode='air';P.strike(.5);st(30);o.strike=+G.fed.toFixed(2);
 // คัตซีนจบ
 o.cut=[];for(const L of [0,3,11]){X.start(L);st(20);GAME.win();for(let i=0;i<1200&&GAME.cut!=='end';i++)GAME.sim(1/60);const G=GAME.G;o.cut.push(GAME.cut,+Math.min(...G.list.map(b=>Math.min(b.a.y-b.ra,b.b.y-b.rb)/G.s)).toFixed(2))}
 return o})).replace(/,"/g,',\n"'));console.log(errs.slice(0,4));await b.close()})()
