(async()=>{const {b,p}=await require('./t.js')({viewport:{width:640,height:300}});await require('./base.js')(p);
for(const L of [0,3,11]){console.log(L,await p.evaluate(L=>{X.start(L);for(let i=0;i<20;i++)GAME.sim(1/60);GAME.win();for(let i=0;i<1200&&GAME.cut!=='end';i++)GAME.sim(1/60);const G=GAME.G;return Object.entries(G.B).map(([k,b])=>[k,+(Math.min(b.a.y-b.ra,b.b.y-b.rb)/G.s).toFixed(2)]).filter(x=>x[1]<-.1).join(' ')},L));
await p.evaluate(()=>{for(let i=0;i<260;i++)GAME.sim(1/60);GAME.render()});await p.screenshot({path:`c${L}.png`})}await b.close()})()
