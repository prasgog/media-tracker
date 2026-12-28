(async()=>{const {b,p,errs}=await require('./t.js')();
const r=await p.evaluate(()=>{const g=GAME,out={};g.pause(true);const tg0=World.targets;
const acts={fists:{tap:[9,()=>g.P.strike(0)],hold:[66,()=>g.P.strike(1)]},axe:{hold:[66,()=>g.P.strike(1)],tap:[14,()=>g.P.strike(0)],arc:[34,()=>Weapons.gesture('arc',{turn:3,c:.4})]},web:{hold:[66,()=>g.P.strike(1)],tap:[21,()=>g.P.strike(0)]},blades:{tap:[10,()=>g.P.strike(0)],hold:[66,()=>g.P.strike(1)],circle:[48,()=>Weapons.gesture('circle',{turn:6})]},wings:{tap:[27,()=>g.P.strike(0)]}};
for(const w in acts)for(const spot of ['ankle','elbow','nape','finger','far 40m','nape5'])for(const a in acts[w]){g.setup(1);g.play();g.sim(1/60);const G=g.G;Weapons.owned.add(w);Weapons.set(w);
 G.update=function(){};G.open=()=>true;G.stun=()=>{};let sum=0;const F={pos:new THREE.Vector3(),broken:false,kind:'finger',hit(d){sum+=d;G.hits=1}};G.damage=d=>{sum+=d};G.hitWeak=(w,d)=>{sum+=d};G.act={k:/nape/.test(spot)?'kneel':'idle',t:0,w:0};
 Horse.update=()=>{};const kind=spot.split(' ')[0]==='far'?'elbow':spot==='nape5'?'nape':spot;let W=G.weak.find(x=>x.kind===kind);if(spot==='finger'){F.pos.copy(G.B.ha0.b);F.b=G.B.ha0;W=F;World.targets=()=>[F]}else World.targets=()=>[];G.weak.forEach(x=>{if(x!==W)x.broken=true});
 const T=8*60,out1=W.b?W.pos.clone().sub(W.b.a.clone().lerp(W.b.b,.5)).setY(0).normalize():new THREE.Vector3(0,0,-1);for(let i=0;i<T;i++){g.P.hp=100;g.P.flow=spot==='nape5'?100:60;Weapons.S.fuel=1;
  if(i%acts[w][a][0]===0){const far=spot[0]==='f'&&spot[1]==='a',d=far?40:3.2;if(far||g.P.pos.distanceTo(W.pos)>5||g.P.mode==='ground'&&W.pos.y>4){g.P.pos.copy(W.pos).addScaledVector(out1,d);g.P.pos.y=far?1:W.pos.y-.8;g.P.mode='air';g.P.vel.set(0,1,0);g.P.noAtt=.2;g.P.lunge=null}const q=W.pos.clone().sub(g.P.pos);g.cam3.yaw=Math.atan2(q.x,q.z);g.cam3.pitch=.1;acts[w][a][1]()}
  g.sim(1/60)}
 const o=out[w]=out[w]||{};o[spot]=(o[spot]||[]);o[spot].push(a+' '+Math.round(sum/8))}
World.targets=tg0;return out});
console.table(Object.fromEntries(Object.entries(r).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([a,b])=>[a,b.join(' / ')]))])));console.log(errs.slice(0,3));await b.close()})()
