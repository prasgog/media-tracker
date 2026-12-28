// นิ้วจริงผ่าน CDP ทดสอบทุกท่า ที่จอปกติและจุดนิ้วห่าง (เครื่องช้า)
(async()=>{const {b,p,errs,c}=await require('./t.js')();const cdp=await c.newCDPSession(p);
const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(q=>({x:q[0],y:q[1],id:2}))});
await p.evaluate(()=>{const g=GAME;g.pause(true);window.LOG=[];for(const f of ['tryUlt','gesture']){const o=Weapons[f];Weapons[f]=function(...a){const r=o.apply(this,a);if(f==='tryUlt'?r:a[0]!=='drag')LOG.push(f==='tryUlt'?'ULT':a[0]+(a[1].x!==undefined?(Math.abs(a[1].x)>.8?'-side':a[1].y>0?'-up':'-down'):''));return r}};
 setInterval(()=>{if(g.state==='play'&&window.RUN)GAME.sim(1/60)},16)});
const path={tap:[[650,200]],up:[[650,260],[652,225],[655,180],[655,140]],down:[[650,140],[650,190],[650,250]],side:[[600,200],[650,202],[710,205],[750,206]],
 circle:Array.from({length:17},(_,i)=>[650+60*Math.sin(i/16*6.6),200-60*Math.cos(i/16*6.6)]), ccw:Array.from({length:17},(_,i)=>[650-45*Math.sin(i/16*6.2),200-45*Math.cos(i/16*6.2)]),
 arc:Array.from({length:11},(_,i)=>[650-70*Math.cos(i/10*3.14),220-70*Math.sin(i/10*3.14)]), thumb:Array.from({length:6},(_,i)=>[560+i*32,230-Math.sin(i/5*1.57)*22]), back:[[650,150],[650,170],[648,200],[646,240],[645,270]]};
async function go(w,name,ms,opt={}){ await p.evaluate(([w,o])=>{const g=GAME;g.setup(4);g.play();for(let i=0;i<5;i++)g.sim(1/60);Weapons.set(w);g.P.hp=100;g.P.pos.x+=22;if(o.flow)g.P.flow=100;if(o.near){g.P.pos.copy(g.G.pos).add(new THREE.Vector3(0,0,-14)).setY(0)}LOG.length=0;window.RUN=1},[w,opt]);
 let q=path[name];if(opt.few)q=q.filter((_,i)=>i%opt.few===0||i===q.length-1);const dt=ms/Math.max(1,q.length);await T('touchStart',[q[0]]);if(opt.hold)await p.waitForTimeout(opt.hold);for(const e of q.slice(1)){await p.waitForTimeout(dt);await T('touchMove',[e])}if(opt.end)await p.waitForTimeout(opt.end);if(q.length<2)await p.waitForTimeout(50);
 const mid=await p.evaluate(()=>{const P=GAME.P;return [Weapons.S.hover&&'hover',P.line&&'line',P.charging&&'charging',Weapons.S.pull&&'pull',Weapons.S.spin&&'spin'].filter(Boolean).join('+')});await T('touchEnd',[]);await p.waitForTimeout(70);
 const s=await p.evaluate(()=>{const P=GAME.P,S=Weapons.S;return [LOG.join(','),P.mode,P.lunge&&'lunge:'+P.lunge.kind,S.spin&&'spin:'+S.spin.k,S.axe&&'axe:'+S.axe.k,S.shots.length&&'webshot',S.missiles.length&&'missiles',S.pound&&'pound',S.ram&&'slingshot',P.ult&&'ult',P.roll>0&&'roll','v'+P.vel.length().toFixed(0)].filter(Boolean).join(' ')});
 console.log(w.padEnd(7),(name+(opt.few?' few'+opt.few:'')+(opt.hold?' hold':'')).padEnd(14),('['+mid+']').padEnd(16),s)}
const N={near:1};
await go('fists','tap',50,N);await go('fists','up',90,N);await go('fists','side',90,N);await go('fists','tap',0,{...N,hold:600});
await go('axe','tap',50,N);await go('axe','up',90);await go('axe','side',90);await go('axe','thumb',100);await go('axe','arc',260);await go('axe','arc',260,{few:3});await go('axe','arc',500,{hold:260});await go('axe','tap',0,{...N,hold:900});
await go('web','tap',50,N);await go('web','up',90,{...N,end:300});await go('web','back',200,{hold:260});await go('web','side',90);
await go('blades','up',90,{end:200});await go('blades','side',90,{end:200});await go('blades','thumb',100);await go('blades','tap',50,N);
for(const n of ['circle','ccw'])for(const [ms,few] of [[250,0],[450,0],[900,0],[450,3],[450,4]])await go('blades',n,ms,{few});await go('blades','circle',600,{hold:250});
await go('wings','tap',0,{hold:600});await go('wings','tap',50,N);await go('wings','up',90);
for(const w of Object.keys(await p.evaluate(()=>Weapons.def)))await go(w,'side',90,{...N,flow:1});
// เปลี่ยนอาวุธที่ม้า
for(const m of ['beside','riding']){await p.evaluate(m=>{const g=GAME;g.setup(4);g.play();Weapons.set('fists');RUN=0;g.sim(1/60);if(m=='riding'){Horse.mount(false);}else{g.P.pos.copy(Horse.pos).x+=2;}for(let i=0;i<60;i++)g.sim(1/60);LOG.length=0;RUN=1},m);
await p.evaluate(()=>console.log(1));console.log(await p.evaluate(()=>['before',GAME.P.speed,GAME.P.pos.distanceTo(Horse.pos),Weapons.fanOn]));await T('touchStart',[[600,200]]);for(let i=1;i<=13;i++){await p.waitForTimeout(45);await T('touchMove',[[600+i*10,200]])}const f=await p.evaluate(()=>[!!Weapons.S.swap,Weapons.fanOn.toFixed(2)]);console.log(await p.evaluate(()=>JSON.stringify([Weapons.S.swap,GAME.input.R&&[GAME.input.R.k,GAME.input.R.x],GAME.P.speed,GAME.P.pos.distanceTo(Horse.pos),GAME.state,Horse.state])));await T('touchEnd',[]);await p.waitForTimeout(60);console.log('swap',m,f,await p.evaluate(()=>[GAME.P.weapon,GAME.P.mode,LOG.join()]))}
console.log(errs.slice(0,4));await b.close()})()
