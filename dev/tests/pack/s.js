(async()=>{const {b,p,errs}=await require('./t.js')();const shot=async n=>{await p.screenshot({path:n+'.jpg',type:'jpeg',quality:70})};
await p.evaluate(()=>{GAME.pause(true);const st=document.createElement('style');st.textContent='#title,#load{display:none!important}';document.head.append(st);window.go=(k,t,f)=>{GAME.pack(k);todo=[];GAME.input.L={id:-1};for(let i=0;i<t*60;i++){P.hp=100;f&&f(i);GAME.sim(1/60)}};window.sim=(t,f)=>{for(let i=0;i<t*60;i++){P.hp=100;f&&f(i);GAME.sim(1/60)}}});
const info=()=>p.evaluate(()=>{ren.info.autoReset=true;GAME.render();return {calls:ren.info.render.calls,tris:ren.info.render.triangles,acts:Pack.list.map(g=>g.act.k+' '+g.pos.x.toFixed(0)+','+g.pos.z.toFixed(0)),n:Pack.list.length,focus:Pack.list.indexOf(G),geo:ren.info.memory.geometries,tex:ren.info.memory.textures,ch:scene.children.length,surfs:surfs.length,state}});
await p.evaluate(()=>{GAME.setup(1);GAME.play();sim(3)});console.log('single',JSON.stringify(await info()));
await p.evaluate(()=>go('brothers',2.5));console.log('bro',JSON.stringify(await info()));await shot('p1');
await p.evaluate(()=>{sim(4)});await info();await shot('p2');
// พี่ล้ม
console.log(await p.evaluate(()=>{const g=G;g.damage(1e9,g.pos.clone());sim(1);const r=[g.final,g.act.k];win();r.push(state,Pack.list.length,Pack.down.length,G===g);sim(1.6);return r}));await info();await shot('p3');
console.log(await p.evaluate(()=>{sim(4);return [state,Pack.down.length,G.phase2,G.rage,G.ai.str.map(q=>q.n).join(),surfs.length]}));
console.log(await p.evaluate(()=>{G.damage(1e9,G.pos.clone());sim(1);win();for(let i=0;i<1500&&GAME.cut!=='end';i++)GAME.sim(1/60);sim(2);return [state,cutN]}));await info();await shot('p4');
// แฝด ไม่ทัน
console.log('twins',await p.evaluate(()=>{go('twins',3);const g=G;G.damage(G.maxHp*.5,G.pos.clone());const r=[Pack.list.map(x=>(x.hp/x.maxHp).toFixed(2))+''];g.damage(1e9,g.pos.clone());r.push(Pack.list.map(x=>(x.hp/x.maxHp).toFixed(2))+'');sim(.5);win();sim(7);r.push(Pack.list.length,Pack.down.length,Pack.rev.toFixed(1));return r}));await info();await shot('p5');
console.log(await p.evaluate(()=>{sim(5.6);return [Pack.list.length,Pack.list.map(x=>x.act.k+x.top.toFixed(2)+' '+(x.hp/x.maxHp).toFixed(2))]}));await info();await shot('p6');
console.log(await p.evaluate(()=>{sim(3);const r=[Pack.list.map(x=>x.act.k+x.top.toFixed(2)+' '+x.B.head.b.y.toFixed(1))+''];for(const g of [...Pack.list]){Pack.set(g);g.damage(1e9,g.pos.clone());sim(.3);Pack.set(g);win();r.push(state)}for(let i=0;i<1500&&GAME.cut!=='end';i++)GAME.sim(1/60);r.push(cutN);return r}));await info();await shot('p7');
// แยกร่าง
await p.evaluate(()=>{go('split',3);G.damage(G.maxHp*.36,G.pos.clone());sim(1.3)});console.log('split',JSON.stringify(await info()));await shot('p8');
await p.evaluate(()=>{for(const g of Pack.list)g.damage(g.maxHp*.55,g.pos.clone());sim(4)});console.log('split3',JSON.stringify(await info()));await shot('p9');
console.log('ms/step3',await p.evaluate(()=>{const t=performance.now();for(let i=0;i<300;i++){P.hp=100;GAME.sim(1/60)}return (performance.now()-t)/300}));
await p.evaluate(()=>{go('mirage',9)});console.log('mirage',JSON.stringify(await info()),await p.evaluate(()=>Pack.ghosts.length));await shot('p10');
console.log(await p.evaluate(()=>{const h=Pack.ghosts[0];if(!h)return 'none';h.weak[0].hit(5);const r=[Pack.ghosts.length,G.act.k,G.seq&&G.seq.n];sim(.4);return r}));await info();await shot('p11');
await p.evaluate(()=>{go('fog',11.5)});console.log('fog',JSON.stringify(await info()),await p.evaluate(()=>[Pack.fogK,scene.fog.far,Pack.props.map(q=>q.o.position.toArray().map(Math.round))]));await shot('p12');
await p.evaluate(()=>{const q=Pack.props[0].target;P.pos.copy(q.pos).add(V(3,0,9)).setY(0);P.mode='ground';P.charging=false;cam3.yaw=Math.atan2(-3,-9);cam3.pitch=.3;P.strike(1);sim(1)});console.log('bell',await p.evaluate(()=>Pack.fogOff));await info();await shot('p13');
await p.evaluate(()=>{go('fog',10.5);for(let i=0;i<600&&G.act.k!=='dash'&&G.act.k!=='leap';i++)sim(1/60);sim(.9)});console.log('amb',JSON.stringify(await info()));await shot('p14');
console.log('ms/step1',await p.evaluate(()=>{GAME.setup(1);GAME.play();const t=performance.now();for(let i=0;i<300;i++){P.hp=100;GAME.sim(1/60)}return (performance.now()-t)/300}));
// รั่วไหม
for(let k=0;k<3;k++){console.log('leak',await p.evaluate(()=>{for(const m of ['brothers','twins','split','mirage','fog']){go(m,1);if(m==='split'){G.damage(G.maxHp*.4,G.pos.clone());sim(.5)}if(m==='mirage')Pack.cast(G);GAME.render()}Pack.test(null,1);GAME.render();return [scene.children.length,ren.info.memory.geometries,ren.info.memory.textures,Pack.list.length,scene.fog.far,sky.visible]}))}
console.log(errs.slice(0,4));await b.close()})()
