/* ───────── 11 ลูปหลัก ───────── */
let lastT=0, frames=0;
function hud(dt){ $('hp').firstChild.style.transform=`scaleX(${G.final?0:G.hp/G.maxHp})`; const u=100/TUNE.stacks; [...$('flow').children].forEach((b,i)=>b.firstChild.style.transform=`scaleX(${clamp((P.flow-i*u)/u,0,1)})`); $('flow').className=P.stacks>=TUNE.stacks?'full':''; [...$('traps').children].forEach((e,i)=>e.className=i<P.trapN?'':'off'); $('hurt').style.opacity=state==='title'||state==='cut'?0:clamp((100-P.hp)/85,0,1); const w=+$('white').style.opacity; if(w>0) $('white').style.opacity=Math.max(0,w-3.6*dt); }
/* เลื่อนกล้องเงาทีละช่องพิกเซลพอดี ขอบเงาจะได้ไม่คลานตอนวิ่ง */
const shC=V(), shX=V().crossVectors(UP,SUN).normalize(), shY=V().crossVectors(SUN,shX);
function shSnap(c,R){ const sc=sun.shadow.camera, w=2*(Math.abs(sc.right-R)>4?R:sc.right)/sun.shadow.mapSize.x, x=c.dot(shX), y=c.dot(shY); c.addScaledVector(shX,Math.round(x/w)*w-x).addScaledVector(shY,Math.round(y/w)*w-y); }
function sim(rdt){ rt+=rdt; input.tick(); if(slowT>0) slowT-=rdt; const total=rdt*timeScaleNow(), n=Math.max(1,Math.ceil(total*90)), dt=total/n;
  for(let i=0;i<n;i++){ time+=dt; if(state==='play'||state==='lost') P.update(dt); G.update(dt,state==='play'); if(P.mode==='body') P.pos.copy(P.surf.world(P.l)); updTraps(dt); World.update(dt,state==='play'); Tools.update(dt); Horse.update(dt); if(state==='play'&&level===4&&P.charging&&P.mode!=='ground') P.gain(-16*dt); if(state!=='play'&&state!=='lost'&&state!=='cut') P.speed=0; P.animate(dt); }
  if(state==='play'||state==='lost') cam3.follow(rdt); else if(state==='cut'||state==='wait') cutscene(total,rdt); else if(state==='title'){ const a=rt*.12+2.6, s=G.s; cam3.shot(add(G.pos,V(Math.sin(a)*11*s,1.4*s,Math.cos(a)*11*s)),add(G.pos,UP,5.1*s),50,rdt); } else if(state==='intro'){ ct+=rdt; const k=sm(0,3.4,ct), s=G.s; cam3.shot(add(add(P.pos,G.side,lerp(2.6,1,k)),V(0,lerp(.7,.9,k),lerp(-3.2,-5.5,k))),add(G.pos,UP,lerp(1.5,4.4,sm(.1,.8,k))*s),lerp(66,70,k),rdt); cam3.from={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov,t:0}; if(ct>4.6) play(); }
  FX.update(total,rdt); wind(rdt); updHelp(rdt); hud(rdt); const c=shC.copy(P.pos).setY(0).lerp(G.pos,.5), R=clamp(L_().H*1.25+P.pos.distanceTo(G.pos)*.5,28,95), sc=sun.shadow.camera; shSnap(c,R); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(SUN,140); if(Math.abs(sc.right-R)>4){ sc.left=sc.bottom=-R; sc.right=sc.top=R; sc.near=10; sc.far=320; sc.updateProjectionMatrix(); } sky.position.copy(cam.position).setY(0); }
function loop(t){ requestAnimationFrame(loop); const raw=(t-lastT)/1000; lastT=t; if(document.hidden||paused||lost){ q.reset(); return; }
  quality(raw); sim(clamp(raw,.001,.05)); if(half) ren.shadowMap.needsUpdate=!(frames&1); ren.render(scene,cam); frames++; }
/* ปรับความคมภาพเอง: ดูเฉลี่ยทีละวินาที ช้าสองวินาทีติด=ลด ลื่นนาน=ลองเพิ่มกลับ
   ถ้าลดจนสุดแล้วไม่เร็วขึ้น (เช่น โหมดประหยัดแบต iPhone ล็อก 30 ภาพ) คืนความคมเดิมแล้วเลิกปรับ */
const q={ t:0,n:0,bad:0,good:0,wait:15,top:0,topMs:0,raised:false,off:false, reset(){ this.t=this.n=this.bad=0; } }; let half=false;
function setCap(v){ cap=v; q.reset(); q.good=0; half=cap<=1&&cap<q.top; ren.shadowMap.autoUpdate=!half; resize(); }
function quality(raw){ if(q.off) return; if(raw>.25){ q.reset(); return; } q.t+=raw; q.n++; if(q.t<1) return; const ms=q.t/q.n*1000; q.t=q.n=0;
  if(!q.top) q.top=cap=Math.min(devicePixelRatio||1,cap);
  if(ms>19.5){ q.good=0; if(++q.bad<2) return; if(cap>=q.top) q.topMs=ms; if(q.raised){ q.wait*=3; q.raised=false; } // เพิ่มแล้วไม่ไหว รอนานขึ้นก่อนลองใหม่
    if(cap>.75) setCap(Math.max(.75,cap-(ms>36?.5:.25))); else if(ms>q.topMs*.92){ setCap(q.top); q.off=true; } }
  else { q.bad=0; if(++q.good>=q.wait&&cap<q.top){ setCap(Math.min(q.top,cap+.25)); q.raised=true; } else if(q.good>=3) q.raised=false; } }
/* การ์ดจอหลุด (iPhone ชอบเป็นตอนสลับแอป): หยุดเกมรอ three สร้างใหม่ ถ้าไม่กลับมาใน 4 วิ เปิดหน้าใหม่ที่ด่านเดิม */
let lost=false, lostT=0; const lostWait=()=>{ clearTimeout(lostT); if(lost&&!document.hidden) lostT=setTimeout(()=>{ if(lost&&!document.hidden) location.reload(); },4000); };
$('c').addEventListener('webglcontextlost',e=>{ e.preventDefault(); lost=true; input.clear(); lostWait(); }); $('c').addEventListener('webglcontextrestored',()=>{ lost=false; clearTimeout(lostT); ren.shadowMap.needsUpdate=true; });
document.addEventListener('visibilitychange',lostWait);
let paused=false; document.addEventListener('visibilitychange',()=>input.drop()); addEventListener('blur',()=>input.drop());
function boot(d){ let n=d&&d.level; if(n===undefined) try{ n=+localStorage.getItem('giant-level')||0; }catch{} resize(); setup(clamp(n|0,0,LEVELS.length-1)); toTitle(); $('load').remove(); requestAnimationFrame(loop); }
window.GAME={ cam, get P(){return P;}, get G(){return G;}, get state(){return state;}, get level(){return level;}, get cut(){return cutN;}, get todo(){return todo;}, cam3, input, setup, play, win, sim, traps:()=>traps, pause(v){paused=v;}, render(){ ren.render(scene,cam); } }; // ไว้ทดสอบ
const hot=window.claude?.hot; hot?.snapshot?.(()=>({level})); if(hot?.ready) hot.ready(boot); else boot(hot?.data);
