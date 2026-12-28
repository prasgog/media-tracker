// กติกาและการเล่นทั้งหมด (ไม่มีภาพ) ทีม 0 บุก +z
import {R} from './chars.js';import {TR,CLIP,ACTS,GEST} from './moves.js';
export const L=42,W=27,GW=3.4,GH=2.5,MATCH=240;
const G=12.7,D=Math.PI/180,rnd=Math.random,cl=(x,a,b)=>x<a?a:x>b?b:x,hyp=Math.hypot;
const wrap=a=>{while(a>Math.PI)a-=6.28318;while(a<-Math.PI)a+=6.28318;return a};
const TB={time:.17,run:.5,pass:3.2,trick:5.5,shoot:7,tackle:8.5,save:26,goal:14},PB={time:.05,run:.07,pass:.4,trick:0,shoot:.5,tackle:1.1,save:1.5,goal:1};
export const lerpK=(k,u)=>{let i=0;while(i<k.length-2&&u>k[i+1][0])i++;const a=k[i],b=k[i+1]||a,f=b===a?0:cl((u-a[0])/(b[0]-a[0]),0,1);return a.map((v,j)=>v+(b[j]-v)*f)};
const stepK=(k,u)=>{let r=k[0];for(const q of k)if(u>=q[0])r=q;return r};
export class Sim{
 constructor(lv,human=[true,false]){this.human=human;this.score=[0,0];this.clock=0;this.ev=[];this.skill=.62;this.mv=[{x:0,z:0},{x:0,z:0}];this.ctl=[8,8+11];this.lockT=[0,0];this.on=false;
  this.p=[];for(let t=0;t<2;t++)for(let c=0;c<11;c++){const lvl=lv?.[t]?.[c]||1,b=1+(lvl-1)*.012;const[a,k,d,f]=R[c].st;this.p.push({i:t*11+c,t,c,s:t?-1:1,x:0,z:0,vx:0,vz:0,yaw:0,v:0,act:null,stun:0,kc:0,tube:20+rnd()*25,pips:2,lvl,spd:(5.5+2.3*a)*(1+(lvl-1)*.006),pow:k*b,drb:d*b,def:f*b,th:0,want:null,buf:null,inv:0,wx:0,wz:0,tx:0,tz:0,gk:c===0})}
  this.b={x:0,y:.145,z:0,vx:0,vy:0,vz:0,ax:0,own:-1,last:-1,to:-1,shot:null,ult:0,hits:new Set};this.kick(0)}
 emit(k,o={}){this.ev.push({k,...o})}
 kick(t){this.on=true;this.wait=.7;const b=this.b;for(const p of this.p){let[x,z]=R[p.c].base;z=Math.min(z*.9,-1.2);if(p.t!==t&&hyp(x,z)<8)z=-8.5;p.x=x*p.s;p.z=z*p.s;p.vx=p.vz=p.v=0;p.yaw=p.t?Math.PI:0;p.act=p.want=p.buf=null;p.stun=p.kc=p.inv=0}
  const s=this.p[t*11+8];s.x=0;s.z=-.7*s.s;const m=this.p[t*11+9];m.x=3*m.s;m.z=-1.5*m.s;Object.assign(b,{x:0,y:.145,z:0,vx:0,vy:0,vz:0,ax:0,shot:null,ult:0,to:-1});this.own(s);this.pend=null}
 own(p){const b=this.b;b.own=p.i;b.last=p.i;b.shot=null;b.ax=0;b.to=-1;b.ult=0;b.vx=b.vy=b.vz=0;p.want=null;p.holdT=0;p.th=.15+rnd()*.2;if(!p.gk||!this.human[p.t])this.ctl[p.t]=p.i;if(p.gk)this.ctl[p.t]=p.i}
 free(vx,vy,vz,p){const b=this.b;b.own=-1;b.vx=vx;b.vy=vy;b.vz=vz;b.ax=0;b.shot=null;b.ult=0;b.to=-1;b.hits=new Set;if(p){b.last=p.i;p.kc=.4}}
 gain(p,e,q=1){const c=R[p.c];p.tube=Math.min(100,p.tube+TB[e]*(c.tube[e]||1)*q);p.pips=Math.min(5,p.pips+PB[e]*(c.pip[e]||1)*q)}
 near(t,x,z,f){let b=null,bd=1e9;for(const p of this.p)if(p.t===t&&(!f||f(p))){const d=hyp(p.x-x,p.z-z);if(d<bd){bd=d;b=p}}return[b,bd]}
 start(p,n,o={}){p.act={n,t:0,d:CLIP[n].d,m:0,...o};return p.act}
 lane(p,x,z){let m=9;const dx=x-p.x,dz=z-p.z,l=hyp(dx,dz)||1;for(const q of this.p)if(q.t!==p.t){const u=cl(((q.x-p.x)*dx+(q.z-p.z)*dz)/l/l,0,1);if(u<.08)continue;m=Math.min(m,hyp(p.x+dx*u-q.x,p.z+dz*u-q.z)-u*.6)}return m}
 // เลือกเพื่อนที่จะรับบอล ตามทิศที่ดันจอย
 mate(p,dx,dz,thr){let b=null,bs=-1e9;const has=hyp(dx,dz)>.25;if(!has){dx=Math.sin(p.yaw);dz=Math.cos(p.yaw)}for(const q of this.p){if(q.t!==p.t||q===p||q.gk)continue;const x=q.x-p.x,z=q.z-p.z,d=hyp(x,z);if(d<3||d>40)continue;const cs=(x*dx+z*dz)/d/(hyp(dx,dz)||1);const s=cs*(has?14:7)-Math.abs(d-13)*.16+Math.min(3,this.lane(p,q.x,q.z))*1.6+z*p.s*(thr?.22:.07);if(s>bs){bs=s;b=q}}return b}
 doPass(p,q,thr){const b=this.b;let lead=thr?1:.35,x=q.x+q.vx*lead,z=q.z+q.vz*lead+(thr?p.s*5:0);x=cl(x,-W+1,W-1);z=cl(z,-L+2,L-2);const dx=x-b.x,dz=z-b.z,d=hyp(dx,dz)||1;const loft=d>23||this.lane(p,x,z)<.9&&d>8;
  if(loft){const T=.55+d*.032;this.free(dx/T,G*T/2,dz/T,p)}else{const v=Math.sqrt(30+2*3.9*d)+1.2;this.free(dx/d*v,0,dz/d*v,p)}
  b.to=q.i;b.tx=x;b.tz=z;this.ctl[p.t]=q.i;this.lockT[p.t]=.6;this.gain(p,'pass');this.emit('sfx',{n:'pass'})}
 doShoot(p,e,ult){const b=this.b,z=p.s*L,dz=z-b.z,d=hyp(b.x,dz);const press=this.near(1-p.t,p.x,p.z)[1]<1.6?1:0;const err=ult?0:(.25+d*.045+press*.5)*(1.25-p.pow*.7)*(rnd()+rnd()-1);
  let x=-p.s*cl(e.a||0,-1,1)*(GW+.35)+err,y=ult?1.3:e.chip?1.7:.35+(e.p??.6)*1.75+Math.abs(err)*.35*rnd();if(d>46&&!ult){y=.3}
  const v=ult?38:e.chip?13:18+(e.p??.6)*8+p.pow*7,T=Math.max(.12,d/v);const ax=ult?0:-p.s*(e.c||0)*22;
  this.free((x-b.x-.5*ax*T*T)/T,(y-b.y+.5*G*T*T)/T,dz/T,p);b.ax=ax;b.shot={t:p.t,T,x,y,ult:!!ult,un:ult?rnd()<.82:0,miss:rnd()};b.ult=ult?p.i+1:0;this.gain(p,'shoot');this.emit('shot',{i:p.i,big:!!ult||(e.p>.75)})}
 gest(t,e){const p=this.p[this.ctl[t]];if(!p||!this.on||this.wait>0&&e.g==='hold')return;const b=this.b,mine=b.own===p.i;
  if(p.stun>0)return;
  if(p.act&&!(e.g==='shoot'&&p.act.tr&&mine)){p.buf={e,t:.4};return}
  if(mine){
   if(p.gk&&e.g!=='tap'&&e.g!=='through'&&e.g!=='shoot')return;
   if(e.g==='tap'||e.g==='through'){const q=this.mate(p,this.mv[t].x,this.mv[t].z,e.g==='through');if(q){p.yaw=Math.atan2(q.x-p.x,q.z-p.z);this.start(p,'pass',{fire:.4,go:{q:q.i,thr:e.g==='through'}})}}
   else if(e.g==='shoot'){const air=b.y>.75;p.yaw=Math.atan2(-b.x,p.s*L-b.z);this.start(p,air?(b.y>1.1?'bicycle':'volley'):'kick',{fire:air?.4:.5,go:{e}})}
   else if(e.g==='trick')this.trick(p,e.k);else if(e.g==='hold')this.ult(p);return}
  const ow=b.own>=0?this.p[b.own]:null;
  if(ow&&ow.t!==t){const dd=hyp(ow.x-p.x,ow.z-p.z);
   if(e.g==='hold')return this.ult(p);if(e.g==='trick'&&e.k==='D')return this.swap(t);
   if(e.g==='tap'){if(dd<4)p.yaw=Math.atan2(ow.x-p.x,ow.z-p.z);this.start(p,'tackle',{hit:0})}
   else{let dx=e.dx||0,dz=e.dz||0;if(dd<6){dx=ow.x+ow.vx*.25-p.x;dz=ow.z+ow.vz*.25-p.z}p.yaw=Math.atan2(dx,dz);this.start(p,'slide',{hit:0})}}
  else if(!ow){if(e.g==='trick'&&e.k==='D')return this.swap(t);if(e.g==='tap'||e.g==='through'||e.g==='shoot')p.want={e,t:1.1}}}
 swap(t){const b=this.b,c=this.ctl[t];const[q]=this.near(t,b.x,b.z,p=>p.i!==c&&!p.gk);if(q){this.ctl[t]=q.i;this.lockT[t]=1.6}}
 trick(p,k){const g=GEST[k];if(!g)return;const d=TR[g[0]];if(p.pips<d.cost){this.emit('nopip',{i:p.i});return}p.pips-=d.cost;const m=this.mv[p.t];if(this.human[p.t]&&hyp(m.x,m.z)>.3)p.yaw=Math.atan2(m.x,m.z);
  this.start(p,d.clip,{tr:g[0],m:g[1],y0:p.yaw,brk:0});this.gain(p,'trick',.4+d.cost*.35);this.emit('trick',{i:p.i,n:d.name})}
 ultOk(p){const u=R[p.c].ult.type,b=this.b;if(p.tube<100||p.act||p.stun>0||!this.on||this.pend)return false;if(u==='shoot')return b.own===p.i&&hyp(b.x,p.s*L-b.z)<48;if(u==='dribble')return b.own===p.i;if(u==='tackle'){if(b.own<0||b.own===p.i)return false;const o=this.p[b.own];return o.t!==p.t&&!o.gk&&hyp(o.x-p.x,o.z-p.z)<16}return false}
 ult(p){if(!this.ultOk(p))return;p.tube=0;const u=R[p.c].ult.type,o={i:p.i,u,v:-1,save:0};if(u==='tackle')o.v=this.b.own;if(u==='shoot'){const k=this.p[(1-p.t)*11];o.v=k.i;if(k.tube>=100){k.tube=0;o.save=rnd()<.5+(k.lvl-p.lvl)*.03?1:2}}this.pend=o;this.on=false;this.emit('ult',o)}
 ultDone(){const o=this.pend;if(!o)return;this.pend=null;this.on=true;const p=this.p[o.i],b=this.b;
  if(o.u==='shoot'){if(o.save===1){const k=this.p[o.v];k.x=0;k.z=k.s*-(L-1.5);this.gain(k,'save',.5);b.x=k.x;b.z=k.z;this.own(k);k.holdT=0}else{this.doShoot(p,{a:rnd()*1.4-.7},1);if(o.save===2)b.shot.un=1;this.start(p,'kick').t=.27}}
  if(o.u==='dribble'){const dx=-p.x*.5,dz=p.s*L-p.z,l=hyp(dx,dz),q=Math.min(14,Math.max(0,l-8));for(const e of this.p)if(e.t!==p.t&&!e.gk&&hyp(e.x-p.x,e.z-p.z)<17){this.start(e,'stumble');e.stun=1.5}p.x+=dx/l*q;p.z+=dz/l*q;p.yaw=Math.atan2(dx,dz);p.inv=1.2;b.x=p.x;b.z=p.z}
  if(o.u==='tackle'){const v=this.p[o.v];this.start(v,'fall');v.stun=1.7;p.x=v.x;p.z=v.z-p.s*.6;p.yaw=p.t?Math.PI:0;for(const e of this.p)if(e.t!==p.t&&e!==v&&!e.gk&&hyp(e.x-p.x,e.z-p.z)<7){this.start(e,'stumble');e.stun=1.1}p.inv=1;this.own(p);this.gain(p,'tackle',.4)}}
 steal(p,o,ch){const b=this.b;if(o.inv>0||o.gk)return 0;if(o.act?.tr&&o.act.t/o.act.d>.08){const c=o.act.tr==='dragback'?.55:.93;if(rnd()<c){this.start(p,'stumble');p.stun=.9;this.gain(o,'trick',.5);this.emit('sfx',{n:'trick'});return 0}}
  if(rnd()<ch+(p.def-o.drb)*.45){o.stun=.45;o.act=null;o.kc=.7;this.own(p);p.inv=.35;this.gain(p,'tackle');this.emit('sfx',{n:'tackle'});return 1}return 0}
 // ---------- บอตคุมคนเลี้ยงบอล ----------
 aiBall(p,dt){const b=this.b,gz=p.s*L,dx=-p.x,dz=gz-p.z,d=hyp(dx,dz);const f=(q)=>!q.stun&&(q.z-p.z)*p.s>-1.5;const[o,nd]=this.near(1-p.t,p.x,p.z,q=>f(q)&&!q.gk);
  p.th-=dt;let ax=dx/d,az=dz/d;if(Math.abs(p.x)>8&&d>22)ax*=.3;if(o&&nd<6){const ex=(p.x-o.x)/nd,k=(6-nd)/6*1.3;ax+=(Math.abs(ex)<.15?(p.i%2?.6:-.6):Math.sign(ex))*k*.8}if(Math.abs(p.x)>W-3)ax-=Math.sign(p.x)*.8;const l=hyp(ax,az);p.wx=ax/l;p.wz=az/l;p.sp=nd<8?1:.86;
  if(p.th>0||this.wait>0)return;p.th=.16+rnd()*.22;const sk=this.skill;
  if(this.ultOk(p)&&(R[p.c].ult.type==='shoot'?d<32:nd<6)&&rnd()<.5)return this.ult(p);
  if(d<21&&Math.abs(p.x)<15&&rnd()<(d<13?.75:.28)*sk*1.2){p.yaw=Math.atan2(dx,dz);return this.start(p,'kick',{fire:.5,go:{e:{a:(rnd()<.5?-1:1)*(.45+rnd()*.5),p:.35+rnd()*.5,c:rnd()*.8-.4}}})}
  if(nd<2.5&&p.pips>=1&&rnd()<.34*sk+.22*p.drb){const ks=Object.keys(GEST).filter(k=>TR[GEST[k][0]].cost<=p.pips&&GEST[k][0]!=='rabona'&&GEST[k][0]!=='dragback');return this.trick(p,ks[rnd()*ks.length|0])}
  if(nd<3.4&&rnd()<.5||rnd()<.09){const q=this.mate(p,p.s*0,p.s,rnd()<.3);if(q&&this.lane(p,q.x,q.z)>1){p.yaw=Math.atan2(q.x-p.x,q.z-p.z);this.start(p,'pass',{fire:.4,go:{q:q.i,thr:rnd()<.25&&(q.z-p.z)*p.s>0}})}}}
 plan(){const b=this.b,ow=b.own>=0?this.p[b.own]:null,ps=ow?ow.t:b.to>=0?this.p[b.to].t:-1;const fx=b.x+b.vx*.5,fz=b.z+b.vz*.5;
  for(let t=0;t<2;t++){const s=t?-1:1,at=ps===t,ds=this.p.filter(p=>p.t===t&&!p.gk);const by=ds.slice().sort((a,c)=>hyp(a.x-fx,a.z-fz)-hyp(c.x-fx,c.z-fz));const free=!ow;const pr=this.human[t]?1:2;let n=0;const bz=b.z*s;
   for(const p of by){const[hx,hz]=R[p.c].base;let x=hx*s*.95+b.x*.28,z=cl(hz*.8+bz*.62+(at?7:-3),-L+6,at?L-7:L-14);if(!at)z=Math.min(z,hz>10?18:bz-1.5+Math.max(0,hz)*.3);if(at&&hz>5)z=Math.max(z,Math.min(L-9,bz+9));z*=s;p.sp=.72;
    const isC=this.human[t]&&p.i===this.ctl[t];p.press=0;
    if(!at&&!isC&&n<pr&&!(ow&&ow.gk)){p.press=ow?1:2;n++}
    else if(free&&b.to===p.i)p.press=2;
    else if(!at){let m=null,md=9;for(const q of this.p)if(q.t!==t&&!q.gk){const d=hyp(q.x-x,q.z-z);if(d<md&&q.i!==b.own){md=d;m=q}}if(m&&p.c<6){x=m.x*.85;z=m.z-s*1.8}}
    p.tx=cl(x+Math.sin(this.clock*.7+p.i*2)*1.6,-W+1.5,W-1.5);p.tz=z}}}
 aiMove(p,dt){const b=this.b,ow=b.own>=0?this.p[b.own]:null;
  if(p.gk){const gz=-p.s*L,dx=b.x,dz=b.z-gz,d=hyp(dx,dz)||1;let k=cl(d*.13,.7,5);const[o]=ow?[ow]:[null];if(!ow&&!b.shot&&d<13&&b.y<1.6&&this.near(1-p.t,b.x,b.z)[1]>hyp(p.x-b.x,p.z-b.z)*.8)k=d;else if(ow&&ow.t!==p.t&&d<11)k=Math.max(k,d*.42);p.tx=cl(dx/d*k,-9,9);p.tz=gz+dz/d*k;p.sp=1;
   const sh=b.shot;if(sh&&sh.t!==p.t&&!p.act){const T=(gz-b.z)/(b.vz||1e-6)-Math.abs(p.z-gz)/Math.abs(b.vz||1);if(T>0&&T<.62&&(b.z-p.z)*p.s>0){const px=b.x+b.vx*T+.5*b.ax*T*T,py=b.y+b.vy*T-.5*G*T*T;if(Math.abs(px)<GW+1.2&&py<GH+.7){const ex=px-p.x;if(Math.abs(ex)>.7){const right=ex*-p.s>0?1:0;const v=cl(ex/Math.max(.18,T),-1,1)*Math.min(Math.abs(ex)/Math.max(.2,T),4.6+p.def*1.6*(this.human[1-p.t]?.92:1));this.start(p,'dive',{m:right?0:1,vx:v,py});p.yaw=p.t?Math.PI:0;return}p.tx=px;p.tz=p.z}}}
  }else if(p.press&&(ow?ow.t!==p.t:1)){if(ow){const d=hyp(ow.x-p.x,ow.z-p.z);const gx=0-ow.x,gz=-p.s*L-ow.z,l=hyp(gx,gz)||1,k=d>3?1.6:.5;p.tx=ow.x+ow.vx*.3+gx/l*k;p.tz=ow.z+ow.vz*.3+gz/l*k;p.sp=d>5?1:.88;p.th-=dt;if(d<1.75&&p.th<0&&!p.act&&!ow.gk){p.th=.5+rnd()*.9;p.yaw=Math.atan2(ow.x-p.x,ow.z-p.z);if(!this.human[p.t]&&this.ultOk(p)&&rnd()<.6)return this.ult(p);this.start(p,rnd()<.2?'slide':'tackle',{hit:0,ai:1})}}
   else{const T=cl(hyp(b.x-p.x,b.z-p.z)/9,0,1.4);if(b.to===p.i&&b.y>1.3){p.tx=b.tx;p.tz=b.tz}else{p.tx=cl(b.x+b.vx*T*.75,-W+.5,W-.5);p.tz=cl(b.z+b.vz*T*.75,-L+.5,L-.5)}p.sp=1}}
  const dx=p.tx-p.x,dz=p.tz-p.z,d=hyp(dx,dz);if(d<.35){p.wx=p.wz=0}else{const k=Math.min(1,d/1.5);p.wx=dx/d*k;p.wz=dz/d*k;if(d>9)p.sp=Math.max(p.sp,.93)}}
 step(dt){if(!this.on)return;const b=this.b;if(this.wait>0)this.wait-=dt;else this.clock+=dt;
  if((this.pt=(this.pt||0)-dt)<0){this.pt=.15;this.plan()}
  for(let t=0;t<2;t++){this.lockT[t]-=dt;const o=b.own>=0?this.p[b.own]:null;if(o&&o.t===t)this.ctl[t]=o.i;else if(this.lockT[t]<0&&!(b.to>=0&&this.p[b.to].t===t)){const c=this.p[this.ctl[t]],ds=p=>hyp(p.x-b.x-b.vx*.35,p.z-b.z-b.vz*.35);const[q]=this.near(t,b.x+b.vx*.35,b.z+b.vz*.35,p=>!p.gk&&!p.stun);if(q&&q!==c&&(c.gk||ds(c)>ds(q)+(c.stun>0?0:4.5))&&!(c.act)){this.ctl[t]=q.i;this.lockT[t]=.8}}}
  for(const p of this.p){p.kc-=dt;p.inv-=dt;p.stun=Math.max(0,p.stun-dt);const mine=b.own===p.i,hu=this.human[p.t]&&this.ctl[p.t]===p.i;
   if(this.wait<=0){this.gain(p,'time',dt*(this.ctl[p.t]===p.i?2.4:1));if(p.v>6&&(mine||hu))this.gain(p,'run',dt)}
   if(p.want&&(p.want.t-=dt)<0)p.want=null;if(p.buf&&(p.buf.t-=dt)<0)p.buf=null;
   if(hu){const m=this.mv[p.t];p.wx=m.x;p.wz=m.z;p.sp=1;if(b.to===p.i&&b.own<0&&hyp(m.x,m.z)<.3){this.aiMove(p,dt)}else if(p.gk&&b.shot)this.aiMove(p,dt)}else if(mine&&!p.gk)this.aiBall(p,dt);else this.aiMove(p,dt);
   if(mine&&p.gk){p.wx=p.wz=0;p.holdT+=dt;if(p.holdT>(hu?3:1.1)&&!p.act){const q=this.mate(p,0,p.s);if(q){p.yaw=Math.atan2(q.x-p.x,q.z-p.z);this.start(p,'pass',{fire:.4,go:{q:q.i}})}}}
   let a=p.act,top=p.spd*(p.sp||1)*(mine?.88+.08*p.drb:1)*(!this.human[p.t]?.9+.1*this.skill:1),tvx=p.wx*top,tvz=p.wz*top,acc=24;
   if(this.wait>0){tvx=tvz=0}if(p.stun>0)tvx=tvz=0;
   if(a){a.t+=dt;const u=a.t/a.d;acc=40;if(a.tr){const T=TR[a.tr],[,vf,vr]=stepK(T.v,u),r=a.m?-vr:vr,sn=Math.sin(a.y0),cs=Math.cos(a.y0),k=.85+p.spd*.03;tvx=(sn*vf-cs*r)*k;tvz=(cs*vf+sn*r)*k;if(u>.3&&!a.brk){a.brk=1;if(T.cost)for(const q of this.p)if(q.t!==p.t&&!q.gk&&!q.stun&&hyp(q.x-p.x,q.z-p.z)<2.4&&rnd()<.4+T.cost*.14+(p.drb-q.def)*.3){this.start(q,'stumble');q.stun=.55+T.cost*.15;this.gain(p,'trick',.6)}}if(T.pass&&u>.55&&mine){const q=this.mate(p,this.mv[p.t].x,this.mv[p.t].z,1);if(q)this.doPass(p,q,1)}}
    else if(a.n==='slide'){const v=u<.6?9.5*(1-u*.8):0;tvx=Math.sin(p.yaw)*v;tvz=Math.cos(p.yaw)*v;if(u<.65&&u>.08&&!a.hit&&b.own>=0){const o=this.p[b.own];if(o.t!==p.t&&hyp(b.x-p.x-Math.sin(p.yaw)*.6,b.z-p.z-Math.cos(p.yaw)*.6)<1.15){a.hit=1;if(!this.steal(p,o,a.ai?.4:.68)&&p.act===a)p.stun=.5;else if(b.own===p.i){this.start(o,'stumble');o.stun=.8}}}}
    else if(a.n==='tackle'){tvx=Math.sin(p.yaw)*5.5*(u<.6?1:.2);tvz=Math.cos(p.yaw)*5.5*(u<.6?1:.2);if(u>.25&&!a.hit&&b.own>=0){const o=this.p[b.own];if(o.t!==p.t&&hyp(b.x-p.x-Math.sin(p.yaw)*.5,b.z-p.z-Math.cos(p.yaw)*.5)<1.1){a.hit=1;this.steal(p,o,a.ai?.3:.56)}}}
    else if(a.n==='dive'){tvx=u<.7?a.vx:0;tvz=0;acc=90}
    else{const k=a.fire&&u<a.fire?.55:.35;tvx*=k;tvz*=k}
    if(a.fire&&u>=a.fire&&!a.done){a.done=1;if(mine||a.air){const g=a.go;if(g.e)this.doShoot(p,g.e);else this.doPass(p,this.p[g.q],g.thr)}}
    if(a.t>=a.d&&p.act===a){if(a.tr){p.yaw=wrap(a.y0-(a.m?-1:1)*TR[a.tr].turn*D);if(TR[a.tr].cost)p.inv=.25}p.act=null;if(p.buf&&p.stun<=0){const e=p.buf.e;p.buf=null;if(this.ctl[p.t]===p.i)this.gest(p.t,e)}}
    if(p.buf&&a.tr&&p.buf.e.g==='shoot'&&mine){const e=p.buf.e;p.buf=null;p.act=null;this.gest(p.t,e)}}
   const k=Math.min(1,acc*dt/(hyp(tvx-p.vx,tvz-p.vz)||1));p.vx+=(tvx-p.vx)*k;p.vz+=(tvz-p.vz)*k;p.x+=p.vx*dt;p.z+=p.vz*dt;p.v=hyp(p.vx,p.vz);
   if(!p.act&&p.stun<=0){let ty=p.yaw;if(p.v>.6)ty=Math.atan2(p.vx,p.vz);else if(!mine)ty=Math.atan2(b.x-p.x,b.z-p.z);else if(p.gk)ty=p.t?Math.PI:0;p.yaw=wrap(p.yaw+wrap(ty-p.yaw)*Math.min(1,dt*(mine?13:11)))}
   p.x=cl(p.x,-W+.4,W-.4);p.z=cl(p.z,-L+.3,L-.3)}
  for(let i=0;i<22;i++)for(let j=i+1;j<22;j++){const p=this.p[i],q=this.p[j],dx=q.x-p.x,dz=q.z-p.z,d=dx*dx+dz*dz;if(d<.5&&d>1e-6&&!p.act?.tr&&!q.act?.tr&&p.act?.n!=='slide'&&q.act?.n!=='slide'){const r=Math.sqrt(d),m=(.707-r)*.5;p.x-=dx/r*m;p.z-=dz/r*m;q.x+=dx/r*m;q.z+=dz/r*m}}
  this.ball(dt);if(this.clock>=MATCH&&this.on&&!b.shot){this.on=false;this.emit('end')}}
 ball(dt){const b=this.b;if(b.own>=0){const p=this.p[b.own];let f=.62+.16*Math.abs(Math.sin(this.clock*(4+p.v*.6)))*Math.min(1,p.v/4),r=-.08,y=.145;const a=p.act;let yw=p.yaw,k=.5;if(a?.tr){const q=lerpK(TR[a.tr].b,TR[a.tr].x2?(a.t/a.d*2)%1:a.t/a.d);r=a.m?-q[1]:q[1];y=q[2]+.145;f=q[3];yw=a.y0;k=.75}if(p.gk&&!a){f=.34;y=1.12;r=0}
   const x=p.x+Math.sin(yw)*f-Math.cos(yw)*r,z=p.z+Math.cos(yw)*f+Math.sin(yw)*r;b.x+=(x-b.x)*k;b.z+=(z-b.z)*k;b.y+=(y-b.y)*(k+.15);b.vx=p.vx;b.vz=p.vz;b.vy=0;b.x=cl(b.x,-W,W);b.z=cl(b.z,-L+.2,L-.2);return}
  const oz=b.z;b.vx+=b.ax*dt;b.x+=b.vx*dt;b.y+=b.vy*dt-.5*G*dt*dt;b.z+=b.vz*dt;b.vy-=G*dt;
  if(b.y<.145){b.y=.145;if(b.vy<-1.6){b.vy*=-.55;b.vx*=.82;b.vz*=.82;b.ax*=.3}else b.vy=0;if(b.vy===0&&!b.shot){const v=hyp(b.vx,b.vz),n=Math.max(0,v-3.9*dt);if(v>0){b.vx*=n/v;b.vz*=n/v}}}
  // กำแพงและประตู
  if(Math.abs(b.x)>W){b.x=Math.sign(b.x)*W;b.vx*=-.72;b.ax=0;b.shot=null;b.to=-1;this.emit('sfx',{n:'wall'})}
  if(Math.abs(b.z)>L){const s=Math.sign(b.z),u=(s*L-oz)/((b.z-oz)||1),x=b.x-b.vx*dt*(1-u);if(Math.abs(x)<GW&&b.y<GH){const t=s>0?0:1;this.score[t]++;this.on=false;let i=b.last;if(this.p[i].t!==t)i=t*11+8;this.gain(this.p[i],'goal');this.emit('goal',{i,t,side:s});return}
   b.z=s*L;b.vz*=-.62;b.shot=null;b.ax=0;b.ult=0;b.to=-1;this.emit('sfx',{n:Math.abs(x)<GW+.3&&b.y<GH+.3?'save':'wall'})}
  const sp=hyp(b.vx,b.vz,b.vy);if(b.shot&&sp<9)b.shot=null;
  let best=null,bd=9;for(const p of this.p){if(p.kc>0||p.stun>0)continue;const d=hyp(p.x-b.x,p.z-b.z);
   if(p.gk&&Math.abs(p.z)>L-14){const dv=p.act?.n==='dive',hy=dv?cl(p.act.py,.2,2.2):1.1,r=dv?hyp(d*.8,(b.y-hy)*.8):d;if(b.shot&&b.shot.t!==p.t){if(r<(dv?1.0:.95)&&b.y<2.7&&!b.hits.has(p.i)){b.hits.add(p.i);if(b.shot.un||b.shot.miss<.05+sp*.004){continue}this.gain(p,'save');this.emit('save',{i:p.i});if(sp<27&&rnd()<.55){p.act=null;this.start(p,'catch');return this.own(p)}const s=p.s;b.shot=null;b.ax=0;b.ult=0;b.last=p.i;b.vz=s*(4+rnd()*5);b.vx=(Math.sign(b.x-p.x)||1)*(5+rnd()*5);b.vy=2+rnd()*3;p.kc=.5}continue}if(!b.shot&&d<1.1&&b.y<2.2&&!(this.p[b.last].i===p.i&&p.kc>0))return this.own(p);continue}
   if(b.ult)continue;
   if(p.want&&d<1.7&&b.y<2.5&&(b.to<0||this.p[b.to].t===p.t)){const e=p.want.e;p.want=null;p.x+=(b.x-p.x)*.6;p.z+=(b.z-p.z)*.6;const h=b.y;b.last=p.i;if(e.g==='shoot'){const back=Math.cos(p.yaw)*p.s<-.1;p.yaw=Math.atan2(-b.x,p.s*L-b.z);const n=h>1.75?'header':h>.7?(back?'bicycle':'volley'):'kick';this.start(p,n,{done:1}).t=CLIP[n].d*.4;this.doShoot(p,{...e,p:Math.min(1,(e.p??.6)+(n==='bicycle'?.25:0))})}else{const q=this.mate(p,this.mv[p.t].x,this.mv[p.t].z,e.g==='through');if(q){this.start(p,h>1.75?'header':'pass',{done:1}).t=.14;this.doPass(p,q,e.g==='through')}}return}
   if(b.y>1.55||p.act?.n==='slide'&&d>1.3||p.act&&p.act.tr)continue;
   if(b.shot){if(d<.55&&!b.hits.has(p.i)){b.hits.add(p.i);if(p.t!==b.shot.t&&rnd()<.42){b.vx=b.vx*.2+(rnd()-.5)*9;b.vz*=-.22;b.vy=2+rnd()*3;b.shot=null;b.ax=0;b.last=p.i;this.gain(p,'tackle',.4);this.emit('sfx',{n:'tackle'});return}}continue}
   const reach=b.to===p.i?1.15:sp>13?.62:.9;if(d<reach&&d<bd){bd=d;best=p}}
  if(best){const wasT=this.p[b.last]?.t;if(best.t!==wasT)this.gain(best,'tackle',.4);this.own(best)}}
 // ---------- ส่งให้เพื่อน ----------
 pack(now){const a=new Int16Array(16+22*9),b=this.b;let k=0;a.set([1,now&32767,this.score[0],this.score[1],this.ctl[0],this.ctl[1],this.clock*100,b.own,b.x*100,b.y*100,b.z*100,b.ult,this.on?1:0,this.wait>0?1:0,b.shot?1:0,0]);k=16;for(const p of this.p){a.set([p.x*100,p.z*100,p.yaw*1000,p.v*100,p.act?ACTS.indexOf(p.act.n)+1:0,p.act?p.act.t*1000:0,p.act?.m?1:0,p.tube*100,p.pips*100],k);k+=9}return a.buffer}
 static unpack(buf){const a=new Int16Array(buf);if(a[0]!==1||a.length!==214)return null;const o={tm:a[1],score:[a[2],a[3]],ctl:[a[4],a[5]],clock:a[6]/100,own:a[7],b:{x:a[8]/100,y:a[9]/100,z:a[10]/100},ult:a[11],on:a[12],shot:a[14],p:[]};for(let i=0,k=16;i<22;i++,k+=9)o.p.push({x:a[k]/100,z:a[k+1]/100,yaw:a[k+2]/1000,v:a[k+3]/100,act:a[k+4]>0&&ACTS[a[k+4]-1]?{n:ACTS[a[k+4]-1],t:a[k+5]/1000,m:a[k+6]}:null,tube:a[k+7]/100,pips:a[k+8]/100});return o}
}
