// ภาพต่อเนื่องของแต่ละท่า
(async()=>{const {b,p,errs}=await require('./t.js')();const fs=require('fs');const want=(process.argv[2]||'').split(',');
const run=async(name,lv,w,pre,act,frames)=>{if(want[0]&&!want.includes(name))return;await p.evaluate(([lv,w,pre])=>{const g=GAME;g.pause(true);document.querySelector('#title').style.display='none';g.setup(lv);g.play();g.input.L={id:-1};Weapons.owned.add(w);Weapons.set(w);g.input.stick.y=0;for(let i=0;i<20;i++)g.sim(1/60);document.querySelector('#hint').style.display='none';eval(pre);for(let i=0;i<25;i++){g.sim(1/60)}},[lv,w,pre]);
 let k=0;for(const n of frames){await p.evaluate(([n,act,k])=>{const g=GAME;if(!k)eval(act);for(let i=0;i<n;i++){g.sim(1/60)}g.render()},[n,act,k]);await p.screenshot({path:`st_${name}_${k}.png`,...(name.startsWith('ult')||name=='fan'||name=='loot'?{}:{clip:{x:222,y:45,width:400,height:345}})});k++}console.log(name,k)};
const near='g.P.pos.copy(g.G.pos).add(new THREE.Vector3(0,0,-6*g.G.s)).setY(0);g.cam3.snap()', far='g.P.pos.copy(g.G.pos).add(new THREE.Vector3(3,0,-12*g.G.s)).setY(0);g.cam3.snap()', open='g.P.pos.set(40,0,-40);g.cam3.snap()';
await run('fists',0,'fists',open+';window.tp=()=>{}','window.N=0;const s=g.sim;g.P.strike(0)',[2,3,3,3]);
await run('combo',0,'fists',open,'const f=Weapons.update;let n=0;Weapons.update=function(dt){f(dt);n++;if(n%16==0&&n<90)g.P.strike(0)};g.P.strike(0)',[4,8,8,9,5,6,6,6]);
await run('pounce',1,'fists',far.replace('12','6'),'g.P.swipe(0,1)',[3,5,5,5,8,8]);
await run('pound',1,'fists',open,'g.P.strike(1)',[4,6,4,5,4,6]);
await run('throw',1,'axe',far.replace('12','7'),'g.P.strike(0)',[3,5,6,12]);
await run('chop',1,'axe',near,'g.P.charging=true;g.P.charge=1;g.sim(1/60);g.P.strike(1)',[3,4,4,5,5,6]);
await run('cleave',1,'axe',near,'Weapons.gesture("arc",{turn:3,c:.5})',[3,4,4,5,5,6]);
await run('web',2,'web',far,'g.P.strike(0)',[4,5,8,10]);
await run('sling',2,'web',far,'g.input.hold(g.input.R={path:[[0,0,0]],k:"wait",id:9,x:0,y:0,sx:0,sy:0,t:0});Weapons.gesture("drag",{dx:0,dy:140,o:g.input.R});setTimeout(()=>0);const u=Weapons.update;let n=0;Weapons.update=function(dt){u(dt);if(++n==40){Weapons.update=u;g.input.R=null;g.P.strike(.9)}}',[10,8,6,5,6,8]);
await run('cuts',3,'blades',open,'const f=Weapons.update;let n=0;Weapons.update=function(dt){f(dt);n++;if(n%14==0&&n<80)g.P.strike(0)};g.P.strike(0)',[4,4,6,5,5,5]);
await run('spin',3,'blades',near,'Weapons.gesture("circle",{turn:6})',[4,5,5,6,8,10]);
await run('fly',4,'wings',open,'g.input.R={k:"charge",id:9,path:[[0,0,rt]],t:0,x:0,y:0,sx:0,sy:0};Weapons.gesture("hold",{});g.input.stick.y=1;',[8,14,20,25,20]);
await run('missile',4,'wings',far,'g.P.pos.y=14;g.P.mode="air";g.P.vel.y=3;g.P.strike(0)',[3,8,10,14]);
for(const [w,l] of [['fists',0],['axe',1],['web',2],['blades',3],['wings',4]])await run('ult'+w,l,w,near,'g.P.flow=100;g.P.swipe(1,0)',w=='fists'||w=='blades'?[16,16,12,14,14,14,14,14,10,8,10,14]:[34,30,30,30]);
await run('fan',4,'fists','g.P.pos.copy(Horse.pos).x+=2','for(let i=0;i<40;i++)g.sim(1/60);Weapons.S.swap={x:0,i:0,n:2}',[20]);
await run('loot',0,'fists','','g.win();for(let i=0;i<1500&&g.cut!="end";i++)g.sim(1/60);for(let i=0;i<95;i++)g.sim(1/60)',[1,30,30]);
console.log(errs.slice(0,3));await b.close()})()
