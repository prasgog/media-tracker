// อัตราโดนต่อท่า: ยืนเฉย / วิ่งตรง / ทำคำตอบที่ถูกหลังวาบ .2 วิ
(async()=>{const {b,p,errs}=await require('./t.js')();await require('./base.js')(p);
const N=+process.argv[2]||12;await p.evaluate(()=>{window.MO={boar_:['dashrush','toss'],monkey_:['leapperch','snatch'],ox_:['clubslam','clubsweep'],elephant_:['vacuum','lash','blast','gust','quake'],buffalo_fire:['breath'],rhino_lava:['fissure'],boar_bomb:['sacs','swell']};window.DD={dashrush:9,toss:2.2,leapperch:9,snatch:3.5,clubslam:5,clubsweep:4.5,vacuum:6,lash:4.5,blast:6,gust:6,quake:5,breath:5,fissure:5,sacs:7,swell:4}});
for(const L of [0,1,2,3,4,6,10]){const r=await p.evaluate(({L,N})=>{const out={};
 const moves=MO[LEVELS[L].beast+"_"+(LEVELS[L].el||"")]||[];
 for(const k of moves)for(const how of ['still','run','ans']){let h=0,dmg=0;for(let n=0;n<N;n++){X.start(L);const G=GAME.G,P=GAME.P,s=G.s;World.houses.forEach(h=>h.alive=false);
   const d=DD[k]*s+3,a=n/N*6.283;P.pos.set(Math.sin(a)*d,0,Math.cos(a)*d);G.yaw=a+(n%3-1)*.5;cam3.snap();
   G.ai={...G.ai,cd:99,str:[],p2:[]};G.update=(o=>function(dt,pl){ if(this.act.k==='idle'&&this.t0){this.cd=99;this.st=99} return o.call(this,dt,pl)})(Giant.prototype.update);
   G.seq={m:[[k,{n:k==='volley'?2:L>=2&&k==='ray'?2:1}]],i:0};if(/club/.test(k)){G.makeClub();G.club.n=9;} if(k==='leapperch'){const a2=n*1.3;const q=pillars[n%pillars.length];G.pos.copy(flat(q.a)).multiplyScalar(.6);P.pos.set(-G.pos.z*.3,0,G.pos.x*.3);} G.begin(k,{n:1});G.t0=1;const A=G.act;let rj=0,react=-1,done=0;const hp=P.hp;const ang=n*1.7;
   for(let i=0;i<360;i++){ if(how==='run'){input.stick.x=Math.sin(ang);input.stick.y=Math.cos(ang);} else input.stick.x=input.stick.y=0;
     if(how==='ans'){ const A1=G.act===A, t=A1?A.t-A.w:9, away=u=>{const y=cam3.yaw;const f=V(Math.sin(y),0,Math.cos(y)),r=V(-Math.cos(y),0,Math.sin(y));input.stick.x=u.dot(r);input.stick.y=u.dot(f);}, rel=unit(flat(P.pos).sub(flat(G.pos)));
 if(/vacuum|gust/.test(k)){ if(t>-.1&&!P.swHold&&A1)P.swipe(0,-1); }
 else if(k==='quake'||k==='clubsweep'){ const w=Beasts.waves.find(w=>w.t>0); if(k==='quake'?(w&&flat(P.pos).distanceTo(w.p)-w.r<w.v*.17&&flat(P.pos).distanceTo(w.p)>w.r):t>=-.08){ if(!done){done=1;P.swipe(0,1);rj=i;} } if(done&&i>rj+18)P.release(); }
 else if(k==='swell'||k==='sacs'){ if(k==='swell'||(Beasts.sacs.some(q=>q.t>0)))away(k==='swell'?rel:(()=>{const u=V();for(const q of Beasts.sacs)if(q.t>0)u.add(unit(flat(P.pos).sub(flat(q.pos))).multiplyScalar(1/Math.max(1,flat(P.pos).distanceTo(flat(q.pos)))));return unit(u,rel)})()); }
 else if(k==='breath'){ away(V(rel.z,0,-rel.x).multiplyScalar(A.sg?1:1)); if(t>-.2){ const an=A.c+A.sg*lerp(.75,-.75,clamp(t/1.5,0,1)), me=Math.atan2(rel.x,rel.z); away(V(rel.z,0,-rel.x).multiplyScalar(A.sg)); if(!done&&Math.abs(wrap(me-an))<.33&&t>0){done=1;P.swipe(1,0);} } }
 else if(k==='fissure'){ if(t>-.2){const a=A.c!==undefined&&A.dr?A.dr[0]+.37:0; const tg=add(flat(G.pos),V(Math.sin(a),0,Math.cos(a)),flat(P.pos).distanceTo(flat(G.pos))).sub(flat(P.pos)); if(tg.length()>.6)away(unit(tg));} }
 else { const T=k==='leapperch'?(A.T2||9)+.5:-.05; if(!done&&t>=T&&A1){done=1;P.swipe(n%2?1:-1,0);} } }
GAME.sim(1/60); if(P.hp<hp)break; if(G.act!==A&&!(G.rocks||[]).length&&G.act.k!=='hold'&&!Beasts.sacs.some(q=>q.t>0)&&!Beasts.waves.some(q=>q.t>0))break; }
   P.release();if(P.hp<hp){h++;dmg+=hp-P.hp;}}
   (out[k]??={})[how]=Math.round(h/N*100)+(h?'/'+Math.round(dmg/h):'');}
 return out},{L,N});console.log(L,Object.entries(r).map(([k,v])=>`${k} ${v.still}|${v.run}|${v.ans}`).join('  '));}
console.log(errs.slice(0,5));await b.close()})()
