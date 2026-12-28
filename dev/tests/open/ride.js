(async()=>{const {b,p,errs}=await require('./t.js')();
const r=await p.evaluate(async()=>{const g=GAME;g.pause(true);localStorage.removeItem('giant-open');localStorage.setItem('giant-open',JSON.stringify({seed:4242,x:0,z:0,coins:0,tier:0,done:{},jobs:0,contract:null,day:.12}));
 Open.begin();await new Promise(r=>setTimeout(r,500));const O=Open;const out=[g.state,O.on,O.chunks.size,O.wx(),O.wz(),errs()];function errs(){return P.mode}
 return out});console.log(r,errs);
await p.evaluate(()=>{document.querySelector('#title').style.display='none';for(let i=0;i<30;i++)GAME.sim(1/60);GAME.render()});await p.screenshot({path:'o0.png'});
// ขี่ 5 กม.
const q=await p.evaluate(async()=>{const O=Open,g=GAME;Horse.pos.copy(P.pos);Horse.mount(false);O.nextEv=1e9;const kd=O.nextEv;input.L={id:-1};input.stick.y=1;let far=0,lastx=O.wx(),lastz=O.wz(),miss=0,low=0,maxSim=0,t0=performance.now(),n=0,slow=0,maxFrame=0,stuck=0,bio={},notBuilt=0,maxQ=0,calls=[],hist=[];const memo=performance.memory?.usedJSHeapSize;
 for(let i=0;i<60*400&&far<5000;i++){O.nextEv=1e9;const a=performance.now();g.sim(1/60);const d=performance.now()-a;maxFrame=Math.max(maxFrame,d);if(d>12)slow++;n++;hist.push(d);const x=O.wx(),z=O.wz(),s=Math.hypot(x-lastx,z-lastz);far+=s;lastx=x;lastz=z;if(P.pos.y<-.01)low++;if(s<.05)stuck++;if(i%30==0){bio[O.biome().n]=(bio[O.biome().n]||0)+1;for(const [dx,dz] of [[0,0],[90,0],[-90,0],[0,90],[0,-90]]){const c=O.chunkAt(x+dx,z+dz);if(!c||!c.ready)notBuilt++}for(const c of O.chunks.values())maxQ=Math.max(maxQ,c.q)}
  if(i%600==0){cam3.hold=0;}}
 hist.sort((a,b)=>a-b);g.render();return{far,n,secs:n/60,avg:(performance.now()-t0)/n,p50:hist[n/2|0],p99:hist[n*.99|0],maxFrame,slow,low,stuck,notBuilt,bio,maxQ,chunks:O.chunks.size,pool:O.pool.length,mem:[memo/1e6|0,performance.memory?.usedJSHeapSize/1e6|0],mode:P.mode,calls:ren.info.render.calls,tris:ren.info.render.triangles,geo:ren.info.memory.geometries,surfs:surfs.length}});
console.log(q,errs.slice(0,4));await p.screenshot({path:'o1.png'});await b.close()})()
