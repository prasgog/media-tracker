// ตัวช่วยร่วม: ใส่ในหน้าเว็บ
module.exports=async p=>p.evaluate(()=>{ window.lose0=lose; window.X={ start(L,far){ GAME.pause(true); GAME.setup(L); GAME.play(); GAME.input.L={id:-1}; todo=[]; }, step(n=1,f){ for(let i=0;i<n;i++){ f&&f(i); GAME.sim(1/60); } } }; });
