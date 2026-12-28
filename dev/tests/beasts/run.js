// เล่นจำลอง: ไม่มี error ไม่มี NaN ท่าออกครบ
(async()=>{const {b,p,errs}=await require('./t.js')();await require('../t-moves/base.js')(p);
for(let L=0;L<12;L++){const r=await p.evaluate(L=>{X.start(L);const g=GAME,G=g.G,P=g.P;const c={};let nan=0,pk='',gap=9,mk=0;const t0=performance.now();for(let i=0;i<60*70;i++){P.hp=100;for(const h of World.houses)h.hp=h.max;if(i%200===0){const a=rnd(6.28);g.input.stick.x=Math.sin(a);g.input.stick.y=Math.cos(a)}if(i%90===0&&P.mode==='ground')P.swipe(Math.random()<.5?1:-1,0),P.release();if(i===2400)G.goMad();if(i%50===0&&i>600)G.damage(G.maxHp*.004,G.B.sh0.b);g.sim(1/60);if(G.act.k!==pk){pk=G.act.k;c[pk]=(c[pk]||0)+1}
 for(const k in G.B)if(!isFinite(G.B[k].a.x+G.B[k].b.y))nan++;for(const q of G.chains)for(const x of q.x)if(!isFinite(x.x.x))nan++;mk=Math.max(mk,G.k)}
 return[g.state,nan,+(G.hp/G.maxHp).toFixed(2),+G.rage.toFixed(2),mk.toFixed(2),Math.round((performance.now()-t0)/42)/100+'ms/f',JSON.stringify(c).replace(/"/g,'')]},L);console.log(L,r.join(' '));}
console.log([...new Set(errs)].slice(0,5));await b.close()})()
