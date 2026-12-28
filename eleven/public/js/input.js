import {GEST} from './moves.js';
const PI=Math.PI,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
const DIR=[['U',0,-1],['R',1,0],['D',0,1],['L',-1,0]];
function resample(p,step){const o=[p[0]];let q=p[0],acc=0;for(let i=1;i<p.length;i++){let b=p[i],d=Math.hypot(b.x-q.x,b.y-q.y);while(acc+d>=step&&d>0){const f=(step-acc)/d;q={x:q.x+(b.x-q.x)*f,y:q.y+(b.y-q.y)*f};o.push(q);d=Math.hypot(b.x-q.x,b.y-q.y);acc=0}acc+=d;q=b}if(acc>step*.5)o.push(q);return o}
const smooth=(p,n)=>{for(;n--;)p=p.map((v,i)=>i&&i<p.length-1?{x:(p[i-1].x+2*v.x+p[i+1].x)/4,y:(p[i-1].y+2*v.y+p[i+1].y)/4}:v);return p};
// เลือกลำดับทิศที่เข้ากับเส้นที่สุด (Viterbi, เปลี่ยนทิศมีค่าปรับ)
function dirs(st){const n=st.length,pen=.1*n,c=[0,0,0,0],bk=[];for(let i=0;i<n;i++){const m=Math.min(...c),mi=c.indexOf(m),b=[];for(let k=0;k<4;k++){if(m+pen<c[k]&&i){c[k]=m+pen;b[k]=mi}else b[k]=k;c[k]+=1-(st[i].x*DIR[k][1]+st[i].y*DIR[k][2])-(k?0:.04)}bk.push(b)}
 let k=c.indexOf(Math.min(...c));const sg=[];for(let i=n-1;i>=0;i--){if(sg[0]&&sg[0].k===k)sg[0].n++;else sg.unshift({k,n:1});k=bk[i][k]}return sg}
export function classify(pts,H){
 const a=pts[0],z=pts[pts.length-1],dt=Math.max(1,z.t-a.t);let len=0,far=0;for(let i=1;i<pts.length;i++){len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);far=Math.max(far,Math.hypot(pts[i].x-a.x,pts[i].y-a.y))}
 if(far<.04*H)return{g:'tap'};
 const p=smooth(resample(pts,len/40),3),st=[],an=[];for(let i=1;i<p.length;i++){const x=p[i].x-p[i-1].x,y=p[i].y-p[i-1].y,l=Math.hypot(x,y)||1;st.push({x:x/l,y:y/l});an.push(Math.atan2(y,x))}
 const e=p[p.length-1],dx=e.x-p[0].x,dy=e.y-p[0].y,ang=Math.atan2(dx,-dy),ch=Math.hypot(dx,dy);
 let turn=0;const cum=[0];for(let i=1;i<an.length;i++)cum.push(turn+=wrap(an[i]-an[i-1]));
 const xs=p.map(q=>q.x),ys=p.map(q=>q.y),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys),asp=Math.min(w,h)/Math.max(w,h,1),T=Math.abs(turn)*180/PI,s=turn>0?'+':'-';
 const trick=k=>({g:'trick',k,ang});
 if(asp>.45){if(T>530)return trick('OO'+s);if(T>255&&ch<.62*Math.max(w,h))return trick('O'+s)}
 let sg=dirs(st);const mrg=()=>{sg=sg.reduce((o,v)=>{const l=o[o.length-1];l&&l.k===v.k?l.n+=v.n:o.push({...v});return o},[])};
 const drop=()=>{let m=0;sg.forEach((v,i)=>{if(v.n<sg[m].n)m=i});sg.splice(m,1);mrg()};
 while(sg.length>1&&Math.min(...sg.map(v=>v.n))<.1*st.length)drop();
 // โค้งนุ่ม ๆ ขึ้นบน = ยิงปั่น ไม่ใช่หักมุม
 let k=sg.map(v=>DIR[v.k][0]).join('');
 if(/^(U[LR]|[LR]U)$/.test(k)&&Math.abs(ang)<1){let c=0;for(let i=6;i<cum.length;i++)c=Math.max(c,Math.abs(cum[i]-cum[i-6]));if(c<.95&&T<100)k='U'}
 while(k!=='U'&&!GEST[k]&&sg.length>1){drop();k=sg.map(v=>DIR[v.k][0]).join('')}
 if(k==='R'||k==='L')return trick(ch<.2*H?k.toLowerCase():k);
 if(k!=='U')return trick(GEST[k]?k:'D');
 const aim=cl(Math.sin(ang)/.6,-1,1);
 if(ch<.15*H)return{g:'through',a:aim,ang};
 let dev=0;for(const q of p){const d=((q.x-p[0].x)*dy-(q.y-p[0].y)*dx)/ch;if(Math.abs(d)>Math.abs(dev))dev=d}// + = โป่งซ้าย แล้วโค้งกลับขวา
 const c=Math.abs(dev)/ch<.05?0:cl(dev/ch/.28,-1,1),v=ch/H/dt*1000;
 return{g:'shoot',a:aim,p:cl((ch/H-.1)/.4*.6+cl(v/3,0,1)*.4,0,1),c,chip:v<.55,ang}
}
export function view(){const W=innerWidth,H=innerHeight;return H>W?{w:H,h:W,rot:true}:{w:W,h:H,rot:false}}
export function initInput({root,canvas,enabled=()=>true,onGest,onPov}){
 const I={move:{x:0,y:0},cam:{x:0,y:0},holding:0,update},P=new Map(),keys=new Set(),trails=[],g=canvas&&canvas.getContext('2d');let dirty=false;
 const pos=e=>{const v=view();return v.rot?{x:e.clientY,y:v.h-e.clientX,t:e.timeStamp}:{x:e.clientX,y:e.clientY,t:e.timeStamp}};
 const has=k=>{for(const q of P.values())if(q.k===k)return q};
 root.addEventListener('pointerdown',e=>{if(!enabled()||e.target.closest?.('.ui,button,input,a'))return;e.preventDefault();const p=pos(e),v=view(),L=p.x<v.w/2,B=p.y>=v.h/2,k=B?(L?'joy':'gest'):(L?'pov':'cam');if(has(k))return;P.set(e.pointerId,{k,o:p,l:p,pts:[p],age:0,moved:false})});
 const mv=e=>{const q=P.get(e.pointerId);if(!q)return;const v=view();for(const c of(q.k==='gest'&&e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])){const p=pos(c);if(q.k==='joy'){const R=v.h*.13;let dx=p.x-q.o.x,dy=p.y-q.o.y,d=Math.hypot(dx,dy);if(d>R*1.35){const f=(d-R*1.35)/d;q.o={x:q.o.x+dx*f,y:q.o.y+dy*f};dx=p.x-q.o.x;dy=p.y-q.o.y;d=Math.hypot(dx,dy)}const m=Math.min(1,d/R);q.mx=m<.14?0:dx/d*m;q.my=m<.14?0:-dy/d*m}
  else if(q.k==='cam'){I.cam.x+=(p.x-q.l.x)/v.h*3.2;I.cam.y+=(p.y-q.l.y)/v.h*2}
  else if(q.k==='gest'){if(!q.held)q.pts.push(p);if(Math.hypot(p.x-q.o.x,p.y-q.o.y)>.035*v.h)q.moved=true}
  else if(Math.hypot(p.x-q.o.x,p.y-q.o.y)>.05*v.h)q.moved=true;q.l=p}};
 const up=e=>{const q=P.get(e.pointerId);if(!q)return;P.delete(e.pointerId);if(e.type==='pointercancel'||!enabled())return;if(q.k==='pov'&&!q.moved)onPov?.();if(q.k==='gest'&&!q.held){q.pts.push(pos(e));trails.push({pts:q.pts,a:1});onGest?.(classify(q.pts,view().h))}};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
 addEventListener('keydown',e=>{if(!e.target.closest?.('input'))keys.add(e.code)});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();P.clear()});
 function line(p,a){if(p.length<2)return;g.lineCap=g.lineJoin='round';for(const[w,c]of[[13,`rgba(20,15,30,${a*.5})`],[7,`rgba(255,212,0,${a})`]]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.stroke()}}
 function update(dt){const on=enabled();if(!on)P.clear();const j=has('joy'),h=has('gest');let x=j?.mx||0,y=j?.my||0;
  if(on&&!j){const f=(...c)=>c.some(k=>keys.has(k))?1:0;x=f('KeyD','ArrowRight')-f('KeyA','ArrowLeft');y=f('KeyW','ArrowUp')-f('KeyS','ArrowDown');const d=Math.hypot(x,y);if(d>1){x/=d;y/=d}}
  I.move.x=x;I.move.y=y;
  if(h&&!h.moved&&!h.held){h.age+=dt;I.holding=cl((h.age-.1)/.28,0,1);if(h.age>=.38){h.held=true;onGest?.({g:'hold'})}}else I.holding=h?.held?1:0;
  if(!g)return;const v=view();if(!trails.length&&!P.size&&!dirty)return;const r=Math.min(2,devicePixelRatio||1),cw=Math.round(v.w*r),chh=Math.round(v.h*r);if(canvas.width!==cw||canvas.height!==chh){canvas.width=cw;canvas.height=chh}g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,v.w,v.h);dirty=trails.length||P.size;
  if(j){const R=v.h*.13;g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(j.o.x,j.o.y,R,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.arc(j.o.x+x*R,j.o.y-y*R,R*.36,0,7);g.fill()}
  if(h){if(!h.held&&h.moved)line(h.pts,.95);if(I.holding){g.lineWidth=7;g.strokeStyle='#ffd400';g.beginPath();g.arc(h.o.x,h.o.y,v.h*.09,-PI/2,-PI/2+I.holding*2*PI);g.stroke()}}
  for(let i=trails.length;i--;){const q=trails[i];q.a-=dt*3.5;q.a<=0?trails.splice(i,1):line(q.pts,q.a)}}
 return I}
