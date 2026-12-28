(async()=>{const {b,p,errs}=await require('./t.js')();
const r=await p.evaluate(()=>{const g=GAME,o=[];g.pause(true);for(let k=0;k<8;k++){g.setup(0);g.play();for(let i=0;i<30+k*40;i++)g.sim(1/60);g.P.flow=100;g.P.pos.copy(g.G.pos).setY(0);g.P.pos.z-=8;g.P.hurtT=0;
let U=null,prev=null;Object.defineProperty(g.P,'ult',{configurable:true,get(){return U},set(v){if(!v&&U)o.push(new Error().stack.split('\n').slice(2,5).join('|')+U.ph+U.i+U.t+g.state);U=v}});
g.P.swipe(1,0);const h=g.G.hp;let n=0;while(g.P.ult&&n<600){g.sim(1/60);n++}o.push([n/60,(h-g.G.hp)/g.G.maxHp,g.G.act.k,g.G.stag])}return o});
console.log(r.map(String).join('\n'),errs.slice(0,3));await b.close()})()
