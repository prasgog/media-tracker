(async()=>{const {b,p,errs}=await require('./t.js')();console.log(await p.evaluate(()=>{GAME.pause(true);const o=[];const sim=(t,f)=>{for(let i=0;i<t*60;i++){P.hp=100;f&&f();GAME.sim(1/60)}};
GAME.pack('brothers');todo=[];input.L={id:-1};sim(1);let a=G,c=Pack.list.find(g=>g!==G);
// ตัดแขนตัวที่ไม่ได้โฟกัส
Gore.sever(c,'arm1');sim(.1);const at=()=>['fa1','ha1'].map(k=>+surfs.includes(c.B[k])).join('')+' a'+['fa1','ha1'].map(k=>+surfs.includes(a.B[k])).join('');
o.push(['sever other',at(),'wound',c.woundT.toFixed(1),a.woundT,'cap',(c.cap/c.maxHp).toFixed(2),(a.cap/a.maxHp).toFixed(2),'vis',c.meshes.ha1.visible,a.meshes.ha1.visible,surfs.length]);
c.hp=c.cap*.5;a.hp=a.cap*.5;c.woundT=0;const h=[c.hp,a.hp];sim(1);o.push(['regen/s',(c.hp-h[0])/c.maxHp,(a.hp-h[1])/a.maxHp].map(x=>x.toFixed?.(4)??x));
sim(27);o.push(['regrown',at(),[...c.lost],c.meshes.ha1.visible,surfs.length]);
// ตัดขาตัวหนึ่ง ตัดมืออีกตัว พร้อมกัน
Gore.sever(a,'foot0');Gore.sever(c,'hand0');sim(1);o.push(['both',a.act.k,[...a.lost],c.act.k,[...c.lost],a.woundT.toFixed(1),c.woundT.toFixed(1),Pack.list.every(g=>g.list.every(b=>!b.gone&&(surfs.includes(b)||g.sk!=='-1')))]);
// โดนตัวที่ไม่ได้โฟกัสจับ แล้วตัดนิ้ว
GAME.pack('brothers');input.L={id:-1};sim(1);c=Pack.list.find(g=>g!==G);{const k=G;G=c;c.catch(0);G=k}sim(.6);o.push(['held',P.mode,G===c,Pack.lead===c,Gore.count(c,0)]);const kit=P.kit.stake;for(let n=0;n<3;n++){P.swipe(1,0);sim(.3)}o.push(['escaped',P.mode,!!c.held,Gore.count(c,0),kit-P.kit.stake]);sim(14);o.push(['fingers back',Gore.count(c,0)]);
// แฝด: cap ใช้ร่วมกัน
GAME.pack('twins');input.L={id:-1};sim(1);a=G;c=Pack.list.find(g=>g!==G);const f=()=>[a,c].map(g=>(g.cap/g.maxHp).toFixed(2)+(g.final?'F':'')).join();a.wound(5,.2);a.damage(a.maxHp*.1,a.pos.clone(),'x');sim(.1);o.push(['twin cap',f()]);Gore.sever(c,'arm0');sim(.1);o.push(['twin sever',f()]);const kill=g=>{g.wound(9,9);g.damage(1e9,g.pos.clone(),'x');sim(.4)};kill(a);o.push(['twin final',f()]);kill(c);o.push(['second',f()]);Pack.set(a);win();sim(13.5);o.push(['revive',f(),Pack.list.length,[...c.lost],[...a.lost]]);sim(30);o.push(['later',f(),[...c.lost],Pack.list.map(g=>g.act.k)]);kill(a);Pack.set(a);win();kill(c);Pack.set(c);win();o.push([state]);
// แยกร่าง: hp ลดอย่างเดียวต้องไม่แยก cap ลดถึงแยก
GAME.pack('split');input.L={id:-1};sim(1);G.hp=G.maxHp*.35;sim(.1);o.push(['split hp only',Pack.list.length]);G.cap=G.maxHp*.65;sim(1);o.push(['split cap',Pack.list.length,Pack.list.map(g=>(g.maxHp/Pack.pool).toFixed(2))+'']);Gore.sever(Pack.list[1],'arm0');Pack.list[0].cap*=.4;Pack.list[1].cap*=.4;sim(1);o.push(['split3',Pack.list.length,surfs.length,surfs.filter(b=>b.own?.gone).length]);
return o.map(x=>JSON.stringify(x)).join('\n')}),errs.slice(0,3));await b.close()})()
