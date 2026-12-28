(async()=>{const {b,p,errs}=await require('./t.js')();await p.addScriptTag({content:require('fs').readFileSync(__dirname+'/bot.js','utf8')});
await p.evaluate(async()=>{GAME.pause(true);localStorage.setItem('giant-open',JSON.stringify({seed:4242,x:0,z:0,coins:0,tier:1,done:{},jobs:0,contract:null,day:.12}));Open.begin();await new Promise(r=>setTimeout(r,500));document.querySelector('#title').style.display='none';});
const ks=process.argv[2]?process.argv[2].split(','):await p.evaluate(()=>Object.keys(KIND));let i=0;
for(const k of ks){const r=await p.evaluate(k=>{const O=Open;let e=null,try_=0;while(!e&&try_++<60){const a=try_*2.4,d=40+try_*25;const x=350+Math.cos(a)*d,z=250+Math.sin(a)*d;if(!oFree(x,z,3))continue;O.enter(x,z);cam3.yaw=a;e=O.spawnEv(k)}if(!e)return 'nospawn';const c0=O.save.coins;P.hp=100;let i=0,says=new Set(),shot=0,tmin=100;
 for(;i<60*150;i++){if(O.ev!==e||e.over||state!=='play')break;let tx=e.x,tz=e.z,run=1;const ts=O.targets();
  if(k==='tracks'&&e.st[e.step])[tx,tz]=e.st[Math.min(5,e.step)];
  if(e.on){if(k==='cart'||k==='cage'||k==='chase'||k==='duel'){const t=ts.sort((a,b)=>P.pos.distanceTo(a.pos)-P.pos.distanceTo(b.pos))[0];if(t){tx=t.x;tz=t.z}}if(k==='escort'||k==='horse')[tx,tz]=e.goal||[tx,tz];if(k==='horse'){run=O.dist(e.h.x,e.h.z)>18?0:.8}if(k==='escort'){run=O.dist(e.men[0].x,e.men[0].z)>12?0:.8;const f=e.foes.find(f=>!f.dead);if(f){tx=f.x;tz=f.z;run=1}}}
  if(k==='horse'&&!e.on&&O.dist(e.x,e.z)<22)run=.55;
  if(k==='cache'){const g=e.b.find(t=>t.gold);tx=g.x;tz=g.z}
  if(k==='ambush'&&O.foe){if(O.foe.dead||i>60*40){if(!O.foe.dead)O.foeDie()}else{const w=G.weak[0].pos;tx=w.x+O.org.x;tz=w.z+O.org.z;if(BOT.cd--<=0&&!P.lunge&&w.distanceTo(P.pos)<12){const d=w.clone().sub(P.pos);cam3.yaw=Math.atan2(d.x,d.z);P.strike(.9);BOT.cd=50}if(P.hp<50)P.hp=100}}
  const d=BOT.go(tx,tz,run);if(d<1.5)input.stick.y=0;if(k!=='ambush'&&k!=='horse')BOT.hit();BOT.dodge();tmin=Math.min(tmin,P.hp);GAME.sim(1/60);if(O.say_)says.add(O.say_.txt);if(!shot&&(e.on&&i>60&&O.dist(e.x,e.z)<14||k==='ambush'&&O.foe&&O.foeT>2)){shot=1;GAME.render();window.SHOT=document.querySelector('#c').toDataURL('image/jpeg',.7)}}
 return{k,secs:(i/60).toFixed(1),won:!!e.won,lost:!!e.lost,over:!!e.over,on:e.on,state,hp:P.hp|0,tmin:tmin|0,coins:O.save.coins-c0,kit:{...P.kit},says:[...says],d:O.dist(e.x,e.z)|0,foeSum:O.foe?.sum|0,m:P.mode,sp:P.speed,st:[e.h?.v,e.sc]}},k);console.log(JSON.stringify(r));
 const s=await p.evaluate(()=>{const s=window.SHOT;window.SHOT=null;return s});if(s)require('fs').writeFileSync(__dirname+`/e_${k}.jpg`,Buffer.from(s.split(',')[1],'base64'));
 await p.evaluate(()=>{if(state!=='play'){Open.ev=null}})}
console.log(errs.slice(0,4));await b.close()})()
