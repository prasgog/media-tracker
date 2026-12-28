/* หน้าจอ: หลอดเลือด หมู่บ้าน ของในกระเป๋า ลูกศรขอบจอ คำใบ้ ตาย/ชนะ ภาพเปิดด่าน */
const icon=k=>`<svg viewBox="0 0 24 24"><use href="#i-${k}"/></svg>`;
let todo=[], helpT=0, helpNow=null, helpWait=1, tellT=0;
/* คำใบ้: ข้อความ, ฝั่งนิ้ว, ท่านิ้ว */
const HELP={
  run:['ลากนิ้วฝั่งซ้ายเพื่อวิ่ง','L','up'], hit:['กดค้างฝั่งขวา เข้าใกล้ข้อเท้ามัน แล้วปล่อย','R','hold'], roll:['ปัดไปข้างๆ ฝั่งขวาเพื่อกลิ้งหลบ','R','side'],
  look:['ลากนิ้วฝั่งขวาช้าๆ เพื่อหันกล้อง','R','side'],
  trap:['ปัดลงเร็วๆ ฝั่งขวาเพื่อวางหนามดัก','R','down'], climb:['วิ่งชนขายักษ์เพื่อปีนขึ้นไป','L','up'], jump:['ปัดขึ้นฝั่งขวาเพื่อกระโดด','R','up'],
  stake:['ขึ้นบนตัวมัน แล้วปัดลงเพื่อตอกหมุด','R','down'], pillar:['วิ่งขึ้นเสาหิน ไปยืนบนยอดได้','L','up'], web:['ขึ้นยอดเสา แล้วปัดลงเพื่อขึงใยดักยักษ์','R','down'],
  sling:['ปัดขึ้นฝั่งขวาแล้วค้างไว้ ปล่อยนิ้วเพื่อพุ่งต่อ','R','upHold'], god:['ลอยอยู่ กดค้างฝั่งขวา เวลาจะช้าลง','R','hold'],
  prone:['หมอบเดี๋ยวนี้ ปัดลงแล้วค้างนิ้วไว้','R','downHold'], flask:['เลือดน้อย ยืนบนพื้น ปัดลงแล้วค้างเพื่อดื่มยา','R','downHold'],
  horse:['วิ่งเข้าหาม้าเพื่อขี่และเติมของ','L','up'], hop:['ปัดขึ้นเพื่อกระโดดจากหลังม้า','R','up'],
  cave:['มันใกล้หนีไปนอนในถ้ำ ไปฟันไม้ค้ำปิดถ้ำก่อน','R','hold'], wake:['มันหลับเติมเลือดอยู่ รีบไปฟันให้ตื่น','R','hold'], protect:['มันกำลังพังบ้าน ฟันขามันให้หันมาหาเรา','R','hold'] };
/* วิธีใช้อาวุธแต่ละแบบ (คำใบ้ขึ้นตามอาวุธที่ถือ) */
Object.assign(HELP,{
  f_tap:['แตะรัวๆ ฝั่งขวา ต่อยเป็นชุด','R','tap'], f_up:['ปัดขึ้นเข้าหายักษ์ กระโจนเกาะตัวมัน','R','up'], f_hold:['กดค้างแล้วปล่อย ทุบพื้นสะเทือน','R','hold'],
  a_hold:['กดค้างแล้วปล่อย จามหนักๆ ใส่แขนขา','R','hold'], a_tap:['แตะเพื่อขว้างขวาน แตะอีกทีเรียกกลับ','R','tap'], a_arc:['ลากครึ่งวงกลม ฟันกวาดรอบตัว','R','arc'],
  w_tap:['แตะเพื่อยิงใยใส่แขน ขา หรือหน้ามัน','R','tap'], w_back:['กดค้าง ลากลงมา แล้วปล่อย ดีดตัวเองพุ่งไป','R','back'],
  b_fl:['ปัดไปทางไหน สลิงพาพุ่งไปทางนั้น','R','upHold'], b_tap:['แตะรัวๆ เฉือนเร็วสองดาบ','R','tap'], b_cir:['วาดวงกลม หมุนฟันรอบตัว','R','circle'],
  g_hold:['กดค้างเพื่อบิน ลากนิ้วเพื่อเลี้ยว ปล่อยเพื่อร่อน','R','hold'], g_tap:['แตะเพื่อยิงจรวดตามเป้า','R','tap'], g_fl:['ปัดเพื่อพุ่งกลางอากาศ','R','side'],
  swap:['อยู่กับม้า กดค้างฝั่งขวา ลากช้าๆ ไปข้างๆ เพื่อเปลี่ยนอาวุธ','R','side'], ult:['พลังเต็มแล้ว ปัดไปข้างๆ เพื่อรัวทั้งตัวมัน','R','side'] });
const WPLAN={ fists:['f_tap','f_up','f_hold'], axe:['a_hold','a_tap','a_arc','jump'], web:['sling','w_tap','w_back'], blades:['b_fl','b_tap','b_cir'], wings:['g_hold','g_tap','g_fl'] };
const PLAN=[['run','look','roll','climb','trap'],['stake'],['pillar','web'],['web'],['god']];
function done(k){ if(state==='play') UI.learn(k); }
function tell(t,d=2){ if(state!=='play'||UI.urgent()) return; $('hint').textContent=t; $('hint').style.opacity=1; tellT=d; }

const UI=(()=>{
  const known=new Set(), num=x=>Array.isArray(x)?x.length:+x||0, kit=()=>P.kit||{}, KIT=['trap','stake','web','flask'];
  const css=(el,k,v)=>{ const c=el._c||(el._c={}); if(c[k]!==v){ c[k]=v; el.style[k]=v; } }, txt=(el,v)=>{ v=String(v); if(el._t!==v){ el._t=v; el.textContent=v; } }, cls=(el,v)=>{ if(el._k!==v){ el._k=v; el.className=v; } };
  let marks=[], prev={}, php=100, pg=100, pgW=0, gg=1, ggW=0, hit=0, raid=null, raidT=0, last=null, dead=null, ctx=null, ctxT=0, seen={}, proneT=0, rideT=0, sx=0;
  const village=()=>({ up:World.alive?.()||0, all:World.total||0, ppl:num(World.folk), pplAll:num(World.folkTotal) });
  const saved=v=>[v.all&&`บ้านเหลือ ${v.up} จาก ${v.all} หลัง`, v.pplAll&&`ชาวบ้านรอด ${v.ppl} จาก ${v.pplAll} คน`].filter(Boolean).join('\u2003');
  const onTop=()=>P.mode==='body'&&P.surf&&!P.surf.giant&&P.pos.y>P.surf.b.y-.5;
  const caveOpen=()=>World.cave&&!World.cave.closed, fleeing=()=>G.goal?.k==='cave'||G.sleeping;
  /* คำใบ้ตามสถานการณ์ เรียงตามความด่วน */
  const CTX=[
    ['prone',()=>!!Pack.beam()&&(P.mode==='ground')&&!P.prone,1],
    ['ult',()=>P.flow>=99.9&&!P.ult&&Weapons.ultNear()],
    ['swap',()=>Weapons.fanOn>.5&&Weapons.owned.size>1],
    ['wake',()=>G.sleeping],
    ['cave',()=>caveOpen()&&World.total>0&&!G.final&&G.cap<G.maxHp*.62],
    ['flask',()=>P.hp<45&&kit().flask>0&&P.mode==='ground'],
    ['protect',()=>raidT>0&&P.mode!=='body'],
    ['hop',()=>rideT>3],
    ['horse',()=>P.mode==='ground'&&!Horse.mounted&&P.kitMax&&(kit().trap===0||kit().stake===0||kit().web===0||kit().flask===0)&&Horse.pos.distanceTo(P.pos)<60],
    ['web',()=>onTop()&&kit().web>0] ];
  function learn(k){ known.add(k); const i=todo.indexOf(k); if(i>=0) todo.splice(i,1); if(helpNow===k){ ctx=helpNow=null; helpWait=.7; helpT=0; $('hint').style.opacity=0; } }
  /* รู้เองว่าผู้เล่นทำท่าไหนเป็นแล้ว ดูจากของที่ลดไป */
  function watch(dt){ const k=kit(); for(const n of KIT){ if(prev[n]>k[n]) learn(n); prev[n]=k[n]; }
    proneT=P.prone?proneT+dt:0; if(proneT>.35) learn('prone');
    if(P.mode==='horse'){ if(!rideT) learn('horse'); rideT+=dt; } else { if(rideT>0&&P.vel.y>2) learn('hop'); rideT=0; }
    if(onTop()) learn('pillar'); if(World.cave?.closed) learn('cave'); if(prev.sleep&&!G.sleeping) learn('wake'); prev.sleep=G.sleeping;
    raidT-=dt; for(const m of marks){ const h=m.h; if(h.hp<m.hp-.01){ raid=h.pos; raidT=3.5; m.shake=.5; } m.hp=h.hp; }
    if(raidT<=0&&G.goal?.k==='village'&&G.goal.pos&&flat(G.goal.pos).distanceTo(flat(G.pos))<14+4*G.s){ raid=G.goal.pos; raidT=.3; }
    last=village(); }
  function bars(dt){ const f=G.final?0:clamp(G.hp/G.maxHp,0,1); if(prev.G!==G){ if(prev.G) $('gname').textContent=G.L.name; prev.G=G; gg=prev.g=f; } if(f>gg) gg=f; if(f<prev.g-.0005) ggW=.6; prev.g=f; ggW-=dt; if(ggW<=0&&gg>f) gg=Math.max(f,gg-.35*dt); const [a,b]=$('hp').children; css(a,'transform',`scaleX(${gg.toFixed(3)})`); css(b,'transform',`scaleX(${f.toFixed(3)})`);
    const h=clamp(P.hp,0,100); if(h<php-.5){ pgW=.7; hit=Math.max(hit,clamp((php-h)/40,.35,1)); } php=h; if(pg<h) pg=h; pgW-=dt; if(pgW<=0&&pg>h) pg=Math.max(h,pg-55*dt); const [c,d]=$('php').children; css(c,'transform',`scaleX(${(pg/100).toFixed(3)})`); css(d,'transform',`scaleX(${(h/100).toFixed(3)})`);
    const u=100/TUNE.stacks; [...$('flow').children].forEach((b,i)=>css(b.firstChild,'transform',`scaleX(${clamp((P.flow-i*u)/u,0,1).toFixed(2)})`)); cls($('flow'),P.stacks>=TUNE.stacks?'full':'');
    hit=Math.max(0,hit-1.5*dt); const low=h<35?.42+.14*Math.sin(rt*5):0; css($('hurt'),'opacity',state==='play'?Math.max(hit,low).toFixed(2):'0'); const w=+$('white').style.opacity; if(w>0) $('white').style.opacity=Math.max(0,w-3.6*dt); }
  function town(dt){ const v=last||village();
    if(marks.length!==World.houses.length||marks[0]&&marks[0].h!==World.houses[0]){ $('homes').innerHTML=World.houses.map(()=>`<i>${icon('house')}</i>`).join(''); marks=World.houses.map((h,i)=>({h,e:$('homes').children[i],hp:h.hp,shake:0})); }
    for(const m of marks){ m.shake=Math.max(0,m.shake-dt); cls(m.e,!m.h.alive?'gone':m.shake>0?'hit':m.h.hp<m.h.max*.6?'hurt':''); }
    css($('folk'),'display',v.pplAll?'':'none'); txt($('folk').lastChild,v.ppl);
    const k=kit(); [...$('kit').children].forEach((e,i)=>{ const n=k[KIT[i]]; css(e,'display',n===undefined?'none':''); txt(e.lastChild,n||0); cls(e,n>0?'':'off'); }); }
  /* ลูกศรชี้ของสำคัญที่อยู่นอกจอ */
  const arrows=[], cv=V(), CALM=/^(idle|hop|fake|pound|hold|walk|run|turn|kneel|dead|sleep|heal|wake|recover|rest|stuck|tired|dizzy|wallow|fetch|flee|toCave|stun|pinned|pin|ropepin|roperise|search)$/;
  function off(p){ cv.copy(p).applyMatrix4(cam.matrixWorldInverse); const t=Math.tan(cam.fov*Math.PI/360), z=-cv.z, x=cv.x/(t*cam.aspect), y=cv.y/t; return z>.1&&Math.abs(x)<z*.96&&Math.abs(y)<z*.94?null:[x*view.w,y*view.h]; }
  function point(list){ const W=view.w,H=view.h, l=46+sx, r=W-46-sx, t=H*.36, b=H-92, cx=W/2, cy=(t+b)/2, used=[];
    while(arrows.length<list.length){ const e=document.createElement('div'); e.innerHTML='<b></b><span></span>'; $('edge').append(e); arrows.push(e); }
    arrows.forEach((e,i)=>{ const q=list[i]; if(!q){ css(e,'opacity',0); return; } let [dx,dy]=q.d; dy*=-.6; const k=Math.min((dx>0?r-cx:cx-l)/Math.max(1e-3,Math.abs(dx)),(b-t)/2/Math.max(1e-3,Math.abs(dy))); let x=cx+dx*k, y=cy+dy*k;
      for(let n=0;n<4;n++) for(const u of used) if(Math.hypot(u[0]-x,u[1]-y)<46){ if(x<l+2||x>r-2) y=u[1]+(u[1]>cy?-48:48); else x=u[0]+(u[0]>cx?-48:48); } used.push([x,y]);
      cls(e,q.k); if(e._i!==q.i){ e._i=q.i; e.lastChild.innerHTML=icon(q.i); } css(e,'opacity',q.o); e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.firstChild.style.transform=`rotate(${Math.atan2(dy,dx).toFixed(2)}rad) translateX(23px)`; }); }
  function edge(){ if(state!=='play'){ point([]); return; } const list=[], put=(p,k,i,o)=>{ const d=p&&off(p); if(d) list.push({d,k,i,o}); }, bl=.55+.45*Math.sin(rt*14);
    Pack.each(()=>{ const seen=!off(G.B.head.b)||!off(G.B.torso.b)||!off(G.B.pelvis.a), danger=!G.dead&&G.stag<=0&&!CALM.test(G.act.k);
    if(!seen&&(G.beam||danger)) put(G.B.torso.b,'bad',G.beam?'ray':'claw',G.beam?1:.6+.4*bl); });
    if(raidT>0&&raid) put(raid,'warn','house',.6+.4*bl);
    if(fleeing()&&caveOpen()) put(World.cave.support||World.cave.pos,'cave','cave',.95);
    const k=kit(), need=P.hp<50||KIT.some(n=>k[n]===0), far=Horse.pos?Horse.pos.distanceTo(P.pos):0; if(P.mode!=='horse'&&P.mode!=='body'&&(far>28||need&&far>9)) put(Horse.pos,'horse','horse',need?.95:.55);
    point(list.slice(0,4)); }
  function hide(){ $('ghost').style.opacity=0; $('hint').style.opacity=0; }
  function help(dt){ if(state!=='play'){ tellT=0; ctx=null; hide(); return; }
    ctxT-=dt; for(const k in seen) seen[k].cd-=dt; const ok=!todo.includes('run');
    const pick=CTX.find(c=>!known.has(c[0])&&(c[2]||ok&&tellT<=0)&&(!seen[c[0]]||seen[c[0]].cd<=0&&seen[c[0]].n<3)&&c[1]());
    if(ctx&&(ctxT<=0||!ctx[1]()&&ctxT<4.6)){ ctx=helpNow=null; helpWait=.5; helpT=0; }
    if(pick&&(!ctx||pick[2]&&!ctx[2])){ ctx=pick; ctxT=6; const s=seen[pick[0]]=seen[pick[0]]||{n:0}; s.n++; s.cd=pick[2]?3:25; tellT=0; helpWait=pick[2]?0:.35; helpT=0; }
    if(tellT>0){ tellT-=dt; $('ghost').style.opacity=0; if(tellT<=0){ $('hint').style.opacity=0; helpWait=.5; } return; }
    if(!ctx&&!todo.length||(helpWait-=dt)>0){ hide(); return; }
    helpT+=dt; if(!ctx&&helpT>8){ helpT=0; helpWait=todo.length>1?2:12; todo.push(todo.shift()); helpNow=null; return; } // ยังไม่ทำก็ไม่ค้างบังจอ สลับไปข้ออื่นก่อน
    helpNow=ctx?ctx[0]:todo[0]; const [t,side,k]=HELP[helpNow], q=rt%1.5/1.5, m=sm(.1,.6,q), D=view.h*.2; if($('hint').textContent!==t) $('hint').textContent=t; $('hint').style.opacity=1;
    let x=view.w*(side==='L'?.2:.8), y=view.h*.58, s=1, o=1-sm(.75,1,q); if(k==='up') y-=D*m; if(k==='down') y+=D*m; if(k==='side') x+=D*(m-.5)*(Math.floor(rt/1.5)%2?1:-1); if(k==='upHold'||k==='downHold'){ y+=(k==='upHold'?-D:D)*sm(.05,.3,q); s=1-sm(.3,.45,q)*.18; } if(k==='tap'){ const z=Math.abs(Math.sin(rt*9)); y-=z*16; s=1-.2*(1-z); o=.9; } if(k==='circle'||k==='arc'){ const a=(k==='arc'?-2.6+m*3.6:-1.57+m*6.283); x+=Math.cos(a)*D*.55; y+=Math.sin(a)*D*.55; } if(k==='back'){ y+=D*1.1*sm(.15,.6,q); s=.82; } if(k==='hold'){ y+=(1-sm(0,.15,q))*-14; s=1-sm(.08,.2,q)*.18; }
    const gh=$('ghost'); gh.style.opacity=o*.75; gh.style.transform=`translate(${x}px,${y}px) rotate(${side==='L'?18:-18}deg) scale(${s})`; }
  return { learn, saved, weapon(){ const g=PLAN[Math.min(level,PLAN.length-1)], w=WPLAN[P.weapon]||[]; todo=[...g.filter(k=>k==='run'),...w,...g.filter(k=>k!=='run'&&(k!=='god'||P.can('god')))].filter(k=>!known.has(k)); helpNow=null; }, village, urgent:()=>!!(ctx&&ctx[2]&&state==='play'), get last(){ return last||village(); }, get dead(){ return dead; }, get ctx(){ return ctx&&ctx[0]; },
    setup(){ this.weapon(); helpNow=ctx=dead=raid=null; helpWait=.8; helpT=tellT=raidT=hit=rideT=proneT=0; seen={}; prev={}; php=pg=100; gg=1; marks=[]; last=null; stage.classList.remove('dead'); $('gname').textContent=L_().name; $('flow').innerHTML='<b><i></i></b>'.repeat(TUNE.stacks); if(!$('kit').firstChild) $('kit').innerHTML=KIT.map(k=>`<i>${icon(k)}<u></u></i>`).join(''); sx=parseFloat(getComputedStyle($('safe')).paddingLeft)||0; },
    tick(dt){ if(state==='play') watch(dt); if(state!=='title'){ bars(dt); town(dt); } edge(); help(dt);
      if(state==='lost'&&dead){ dead.t+=dt; if(dead.t>5) UI.retry(); } },
    lose(why){ if(state!=='play') return; const v=village(); state='lost'; ct=0; slow(.2,1.5); input.clear(); tellT=0; ctx=null; hide(); show('hud',0); dead={t:0,why,town:/หมู่บ้าน/.test(why),go:false}; stage.classList.add('dead'); card(why,saved(v),`ยักษ์เหลือเลือด ${Math.ceil(clamp(G.cap/G.maxHp,0,1)*100)}%  แตะเพื่อสู้ใหม่`); SND.tone(150,38,2.2,.3); },
    /* กลับไปสู้ใหม่ เรียกซ้ำได้ ไม่ชนกับการกลับหน้าแรก */
    retry(){ const d=dead; if(state!=='lost'||!d||d.go) return; d.go=true; blink(()=>{ if(state==='lost'&&dead===d){ setup(level); play(); } }); },
    touch(){ if(dead&&dead.t>.8) this.retry(); },
    lostCam(dt){ const a=1.1+dead.t*.07, c=World.center; cam3.shot(add(c,V(Math.sin(a)*40,11,Math.cos(a)*40)),add(c,UP,7),50,dt); },
    /* เปิดด่าน: เห็นหมู่บ้านก่อน แล้วค่อยตัดไปที่ยักษ์ */
    introCam(dt){ const A=3, was=ct; ct+=dt; const s=G.s;
      if(ct<A&&World.total>0){ const k=ct/A, c=World.center, d=unit(flat(c).sub(G.pos),V(0,0,-1)), r=V(d.z,0,-d.x); cam3.shot(add(add(c,d,lerp(27,21,k)),r,lerp(13,8,k)).setY(lerp(5,9,sm(0,1,k))),add(c,UP,lerp(2,1+G.L.H*.12,k)).lerp(V(G.pos.x,G.L.H*.4,G.pos.z),.18*k),54,dt); return; }
      if(World.total>0?was<A:was===0){ const L=L_(); card(L.name,...[L.story].filter(Boolean),`อาวุธในมือ: ${Weapons.def[P.weapon].name}`,Weapons.def[P.weapon].how); SND.roar(.9); } if(!(World.total>0)&&ct<A) ct=A;
      const t=ct-A, k=sm(0,2.6,t); cam3.shot(add(add(P.pos,G.side,lerp(2.6,1,k)),V(0,lerp(.7,.9,k),lerp(-3.2,-5.5,k))),add(G.pos,UP,lerp(1.5,4.4,sm(.1,.8,k))*s),lerp(66,70,k),dt); cam3.from={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov,t:0}; if(t>3.6) play(); } };
})();
function updHelp(){} // รวมอยู่ใน UI.tick แล้ว
function hud(dt){ UI.tick(dt); }
function intro(){ state='intro'; ct=0; show('title',0); show('hud',0); stage.classList.add('cine'); card('ล้มยักษ์ก่อนหมู่บ้านพัง','ถ้าบ้านพังหมด หรือคุณตาย ต้องเริ่มใหม่'); }
function lose(why='คุณตายแล้ว'){ UI.lose(why); }
