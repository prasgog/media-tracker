// ภาพต่อเนื่องของท่าใหม่ ต่อเป็นแผ่นเดียว: node st.js ชื่อ,ชื่อ
(async()=>{const {b,p,errs}=await require('./t.js')();const want=(process.argv[2]||'').split(',');
const L={
 punch:['fists',0,{d:2.6},.99,[-30,-1,5,10,13,17,24,34]],tackle:['fists',0,{d:5,push:1},.8,[-20,4,8,11,14,18,24,34]],flurry:['fists',0,{d:1.7,tap:7},0,[30,45,60,75,90,100,125,130]],
 drag:['axe',1,{d:5,push:1},.8,[-12,5,10,14,18,21,26,36]],split:['axe',1,{d:9,flow:75},1,[4,10,14,17,20,28,38,50]],
 zip:['web',2,{d:5,push:1},.8,[3,6,9,12,15,18,24,32]],net:['web',2,{d:4,flow:75},1,[4,9,12,15,20,30,50,90]],
 drill:['blades',3,{d:5,push:1},.8,[3,7,10,14,18,22,30,40]],threads:['blades',3,{d:3,flow:75},1,[4,8,14,22,30,34,40,50]],
 ram:['wings',4,{d:7,push:1,wing:50},.8,[-30,-5,3,7,11,15,20,30]],bomb:['wings',4,{d:3,y:30,flow:75,flick:1},1,[6,12,18,22,26,30,36,50]],
 bounce:['fists',1,{d:2.2,chain:1},.8,[14,24,34,40,46,56,66,76]],bouncea:['axe',1,{d:2.2,chain:1},.8,[14,24,34,40,46,56,66,76]]};
const show=[];for(const n in L){if(want[0]&&!want.includes(n))continue;const [w,lv,o,c,fr]=L[n];
 await p.evaluate(([w,lv,o])=>{const g=GAME;g.pause(true);document.querySelector('#title').style.display='none';g.setup(lv);g.play();document.querySelector('#hint').style.display='none';Weapons.owned.add(w);Weapons.set(w);const G=g.G,P=g.P;G.update=()=>{};g.sim(1/60);P.pos.copy(G.pos).add(new THREE.Vector3(1,0,-o.d*G.s)).setY(o.y||0);P.fwd.set(0,0,1);if(o.y){P.mode='air';P.noAtt=1}g.cam3.yaw=.9;g.cam3.pitch=-.12;g.cam3.snap2=1;P.flow=o.flow||30;g.input.L={id:-1};g.input.stick.x=0;g.input.stick.y=0;g.cam3.follow=function(dt){const c=P.pos.clone();c.y+=1.4;cam.up.set(0,1,0);cam.position.copy(c).add(new THREE.Vector3(o.chain?-9:-4.6,1,o.chain?-6:-2.2));cam.lookAt(c.add(new THREE.Vector3(0,0,.8)));this.fov=48;this.finish(dt)};
  // เดินด้วยแกนกล้องคงที่: หันกล้องไปทาง +z
  g.cam3.yaw=0;for(let i=0;i<8;i++)g.sim(1/60);if(o.push)g.input.stick.y=1;window.F=0;window.CH=0},[w,lv,o]);
 const pre=o.y||o.tap?0:(o.wing||45);let t=-pre;const imgs=[];
 for(const f of fr){await p.evaluate(([t,f,o,c,pre])=>{const g=GAME,P=g.P;for(let i=t;i<f;i++){if(i===-pre&&!o.tap&&!o.y){if(o.wing){g.input.R={k:'charge',id:9,path:[[0,0,rt]],t:0,x:0,y:0,sx:0,sy:0};Weapons.gesture('hold',{})}else{g.input.R={k:'charge',id:9,path:[[0,0,rt]],t:rt,x:0,y:0,sx:0,sy:0};P.charging=true}}
   if(i<0&&(o.push)){P.pos.z=g.G.pos.z-o.d*g.G.s}
   if(i===0&&!o.tap){g.input.R=null;if(o.flick)P.swipe(0,-1);else P.strike(o.wing?0:c)}if(o.tap&&i%o.tap===0&&i<100)P.strike(0);if(o.chain&&Weapons.S.ch&&Weapons.S.ch.a>.3)P.strike(.3);g.sim(1/60)}g.render()},[t,f,o,c,pre]);t=f;imgs.push((await p.screenshot({type:'jpeg',quality:80,clip:{x:252,y:25,width:340,height:340}})).toString('base64'))}
 show.push([n,imgs])}
await p.setContent('<body style="margin:0;background:#222;color:#fff;font:14px sans-serif">'+show.map(([n,i])=>`<div>${n}</div><div style="display:flex">${i.map(x=>`<img width=210 src="data:image/jpeg;base64,${x}">`).join('')}</div>`).join(''));await p.setViewportSize({width:1690,height:232*show.length});await p.screenshot({path:process.argv[3]||__dirname+'/out/pose.png'});console.log(errs.slice(0,3));await b.close()})()
