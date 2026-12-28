(async()=>{const {b,p,errs}=await require('./t.js')();await p.touchscreen.tap(400,200);await p.waitForTimeout(2500);console.log(await p.evaluate(()=>[GAME.state,Open.on,GAME.P.mode]));await p.screenshot({path:'o0.png'});
for(let k=1;k<4;k++){console.log(await p.evaluate(k=>{const g=GAME;g.pause(true);g.input.L={id:-1};g.input.stick.x=[0,0,.3,-.3][k];g.input.stick.y=1;for(let i=0;i<60*25;i++)g.sim(1/60);g.render();return[g.state,Open.on,g.P.mode,g.P.pos.toArray().map(Math.round),ren.info.render.calls]},k));await p.screenshot({path:`o${k}.png`})}
console.log(errs.slice(0,4));await b.close()})()
