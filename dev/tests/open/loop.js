// วงจรงาน: หมู่บ้าน → รับงาน → เดินทาง → สู้ → แพ้/สู้ใหม่ → ชนะ → กลับมาเดินทาง
(async()=>{const {b,p,errs}=await require('./t.js')();await p.addScriptTag({content:require('fs').readFileSync(__dirname+'/bot.js','utf8')});const wait=()=>p.waitForTimeout(450);
console.log(await p.evaluate(()=>{GAME.pause(true);localStorage.removeItem('giant-open');localStorage.setItem('giant-open',JSON.stringify({seed:77,x:0,z:0,coins:0,tier:0,done:{},jobs:0,contract:null,day:.12}));menuTouch(0,0);return document.querySelector('#title .lv').textContent}));await wait();
for(let job=0;job<2;job++){
console.log(await p.evaluate(job=>{const O=Open;O.nextEv=1e9;if(!job){const r=oReg(0,0);O.enter(r.hx-30,r.hz+60)}let i=0;for(;i<60*200&&!O.save.contract;i++){O.nextEv=1e9;const r=O.reg||O.home(O.wx(),O.wz());BOT.go(r.hx+8.5,r.hz+3.4);GAME.sim(1/60)}return['accept',i/60,JSON.stringify(O.save.contract),state,O.say_?.txt]},job));
console.log(await p.evaluate(()=>{const O=Open,c=O.save.contract;let i=0;const q=oReg(c.rx,c.rz);for(;i<60*200&&!O.busy;i++){O.nextEv=1e9;BOT.go(q.sx,q.sz);GAME.sim(1/60)}return['travel',i/60,O.busy,O.dist(q.sx,q.sz)|0]}));await wait();
console.log(await p.evaluate(()=>{const o=[state,!!Open.fight,Open.on,level,G.dummy,surfs.length,TUNE.arena];for(let i=0;i<60*10&&state==='intro';i++)GAME.sim(1/60);for(let i=0;i<240;i++)GAME.sim(1/60);GAME.render();document.querySelector('#title').style.display='none';return[...o,state,G.act.k,P.pos.toArray().map(Math.round),ren.info.render.calls,ren.info.render.triangles]}));await p.screenshot({path:`l${job}a.png`});
if(!job){console.log(await p.evaluate(()=>{lose();for(let i=0;i<70;i++)GAME.sim(1/60);const t=document.querySelector('#card').textContent;menuTouch(0,0);return[state,t]}));await wait();console.log(await p.evaluate(()=>['retry',state,!!Open.fight,Open.on,P.hp]));}
await p.evaluate(()=>{for(let i=0;i<60;i++)GAME.sim(1/60);GAME.win();for(let i=0;i<1200&&GAME.cut!=='end';i++)GAME.sim(1/60);for(let i=0;i<90;i++)GAME.sim(1/60);menuTouch(0,0)});await wait();
console.log(await p.evaluate(()=>{for(let i=0;i<60;i++)GAME.sim(1/60);GAME.render();return['back',state,Open.on,Open.vil,Open.say_,JSON.stringify(Open.save),P.pos.toArray().map(Math.round),P.mode,G.dummy]}));await p.screenshot({path:`l${job}b.png`});}
// เลิกงาน
console.log(await p.evaluate(()=>{const O=Open;const c={rx:3,rz:3,i:0,pay:40};O.save.contract=c;O.start(c);play();for(let i=0;i<30;i++)GAME.sim(1/60);lose();for(let i=0;i<70;i++)GAME.sim(1/60);menuTouch(99,0);return state}));await wait();console.log(await p.evaluate(()=>['leave',state,Open.on,Open.fight,Open.save.contract,P.mode]));
// ตายกลางทาง
console.log(await p.evaluate(()=>{P.hurt(500,V());for(let i=0;i<70;i++)GAME.sim(1/60);const r=[state,document.querySelector('#card').textContent];menuTouch(0,0);return r}));await wait();console.log(await p.evaluate(()=>[state,Open.on,P.hp,Open.reg?.name]));
// หน้าแรก แล้วเลือกด่านเดี่ยว
console.log(await p.evaluate(()=>{toTitle();const a=document.querySelector('#title .lv').textContent;menuTouch(-99);const b=document.querySelector('#title .lv').textContent;menuTouch(0);const c=state;for(let i=0;i<500&&state==='intro';i++)GAME.sim(1/60);for(let i=0;i<120;i++)GAME.sim(1/60);return[a,b,c,state,Open.on,oGrp.visible,TUNE.arena,World.houses.length,surfs.length]}));
console.log(errs.slice(0,4));await b.close()})()
