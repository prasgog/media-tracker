import * as T from '../lib/three.module.min.js';
import {R,KITS,LV} from './chars.js';import {CELS,TR,GEST,CLIP} from './moves.js';import {Rig,ballMesh} from './model.js';
import {Sim,MATCH,L} from './sim.js';import {world} from './world.js';import {createFx} from './fx.js';import {createCuts} from './cuts.js';
import {initInput,view} from './input.js';import {sfx as snd,crowd,unlock} from './audio.js';import {Lobby,Room} from './net.js';
const $=i=>document.getElementById(i),root=$('root'),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),PI=Math.PI,wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
const ALI={boom:'impact',slash:'whoosh',cheer:'save'},sfx=n=>snd(ALI[n]||n);
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('eleven_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('eleven_'+k,JSON.stringify(v))}catch{}}};
// ---------- ฉาก ----------
const gl=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});let dpr=Math.min(1.75,devicePixelRatio||1);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,2,.05,600);scene.add(new T.HemisphereLight(0xe8f4ff,0x7aa86a,1.7));const sun=new T.DirectionalLight(0xfff3d6,2.2);sun.position.set(-30,60,-20);scene.add(sun);
function size(){const v=view();root.style.width=v.w+'px';root.style.height=v.h+'px';root.style.transform=v.rot?`translateX(${v.h}px) rotate(90deg)`:'';gl.setPixelRatio(dpr);gl.setSize(v.w,v.h,false);cam.aspect=v.w/v.h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
const wd=world();scene.add(wd.g);let kits=LS.get('kits',[0,1]);const kit=t=>KITS[kits[t]];
const rigs=[];for(let i=0;i<22;i++){const r=new Rig(i%11,kit(i<11?0:1));scene.add(r.root);rigs.push(r)}
const ball=ballMesh();scene.add(ball);const fx=createFx(scene);
const shG=new T.CircleGeometry(.42,14);shG.rotateX(-PI/2);const shM=new T.InstancedMesh(shG,new T.MeshBasicMaterial({color:0x06230a,transparent:true,opacity:.42,depthWrite:false}),24);shM.frustumCulled=false;scene.add(shM);const O=new T.Object3D();
const mark=(c,a,b)=>{const g=new T.RingGeometry(a,b,28);g.rotateX(-PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false}));m.position.y=.03;m.renderOrder=1;scene.add(m);return m};
const ring=mark(0xffffff,.55,.72),tgt=mark(0xffd400,.35,.6);const arrow=new T.Mesh(new T.ConeGeometry(.2,.36,4),new T.MeshBasicMaterial({color:0xffd400}));arrow.rotation.x=PI;scene.add(arrow);
// ---------- สถานะ ----------
let mode='menu',G=null,role=0,me=0,online=false,room=null,lobby=null,foe='',xp=LS.get('xp',Array(11).fill(0)),lvs=[null,null],snaps=[],V=null,queue=[],after=null,acc=0,now=0,hy=.15;
const title=(t,c)=>{const e=$('ti');e.classList.toggle('on',!!t);if(t){e.textContent=t;e.style.color=c||'#fff'}};
const C={yaw:0,rel:0,uo:0,ut:9,pit:0,mode:0,k:'3',dw:0,sp:0,q:{b:6.4,u:2.9,lf:4,lu:1.1,f:62,fo:0},p:new T.Vector3,l:new T.Vector3,fov:62};
const cuts=createCuts({scene,camera:cam,world:wd,rigs,ball,fx,sfx,title,kits:()=>[kit(0),kit(1)],gameCam:()=>({p:C.p.clone(),l:C.l.clone(),fov:C.fov})});
const show=(...ids)=>{for(const i of['menu','kit','hud','end'])$(i).classList.toggle('on',ids.includes(i))};
let toT;const toast=t=>{const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toT);toT=setTimeout(()=>e.style.display='none',2200)};
let poT;const pop=(t,c)=>{const e=$('pop');e.textContent=t;e.style.color=c||'';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')};
// ---------- เมนู / เพื่อน ----------
addEventListener('pointerdown',()=>{unlock()},true);
const full=()=>{try{const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen&&matchMedia('(pointer:coarse)').matches)d.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})}catch{}};
const names=['เสือ','แมว','ช้าง','หมี','ลิง','ปลา','นก','งู'];let nick=LS.get('nick','')||names[Math.random()*8|0]+(10+Math.random()*90|0);LS.set('nick',nick);$('nick').value=nick;
let us=[],sent=null,inv=null;
function list(){const e=$('list');e.textContent='';if(!us.length){const p=document.createElement('p');p.textContent=lobby?.ok===false?'กำลังต่อ…':'ยังไม่มีเพื่อน ส่งลิงก์นี้ให้เพื่อนเปิด';e.append(p)}for(const u of us){const b=document.createElement('button'),s=document.createElement('span'),i=document.createElement('i');s.textContent=u.name;b.append(s,i);b.className=u.busy?'busy':sent===u.id?'sent':'';b.disabled=!!u.busy;b.onclick=()=>{sent=u.id;lobby.invite(u.id);sfx('ui');list()};e.append(b)}}
function hideInv(){inv=null;$('inv').classList.remove('on')}
lobby=new Lobby(nick,{onList(l){us=l;list()},onInvite(u){if(mode!=='menu')return lobby.decline(u.id);inv=u;$('inv').firstChild.textContent=u.name;$('inv').classList.add('on');sfx('ui')},onDeclined(){sent=null;list();toast('ไม่ว่าง')},onMatch(m){hideInv();sent=null;$('friend').classList.remove('on');foe=m.foe?.name||m.foe||'';join(m.room,m.role)},onState(s){lobby&&(lobby.ok=s);list()}});
const[, yes,no]=$('inv').children;yes.onclick=()=>{full();if(inv)lobby.accept(inv.id);hideInv()};no.onclick=()=>{if(inv)lobby.decline(inv.id);hideInv()};
$('bBot').onclick=()=>{full();sfx('ui');role=0;me=0;online=false;lobby.busy?.();kitStage()};$('bFr').onclick=()=>{full();sfx('ui');$('friend').classList.add('on');list()};$('xL').onclick=()=>$('friend').classList.remove('on');
$('nick').onchange=e=>{nick=e.target.value.trim().slice(0,12)||nick;e.target.value=nick;LS.set('nick',nick);lobby.rename(nick)};
function join(id,r){role=r;me=r;online=true;room?.close();const rm=room=new Room(id,r,{onOpen(){if(mode==='menu')kitStage()},onMsg:m=>rm===room&&msg(m),onBin:b=>rm===room&&bin(b),onBye(){if(rm===room)bye()}})}
const tx=o=>online&&room?.send(o);
function bye(){if(!online)return;online=false;room?.close();room=null;toast('เพื่อนออก');if(mode==='kit')return home();if(mode==='play'){if(role===1){const s=V||snaps.at(-1);const g=new Sim(lvs,[false,true]);if(s){g.score=[...s.score];g.clock=s.clock;s.p.forEach((q,i)=>Object.assign(g.p[i],{x:q.x,z:q.z,yaw:q.yaw,tube:q.tube,pips:q.pips}));Object.assign(g.b,{x:s.b.x,z:s.b.z});if(s.own>=0)g.own(g.p[s.own]);else g.free(0,0,0)}G=g;role=0;if(cutOn){const o=after;after=()=>{o?.();G.kick(0)}}}else G.human[1]=false}}
function home(){online=false;room?.close();room=null;G=null;V=null;snaps=[];queue=[];after=null;cutOn=0;if(cuts.active)cuts.skip();rigs.forEach(r=>{r.hh=false;r.headHide(false);r.body.visible=true});mode='menu';lobby.free?.();show('menu');$('kit').classList.remove('zoom');title(null);crowd(.12);hy=.15}
// ---------- เลือกชุด + พิพิธภัณฑ์ ----------
const K={ok:[0,0],t:0,ph:0,z:-1,rot:0,play:[0,0],demo:null,dr:null};
const wax=new T.Group();wax.visible=false;scene.add(wax);{const f=new T.Mesh(new T.PlaneGeometry(70,50),new T.MeshBasicMaterial({color:0x0b1230}));f.rotation.x=-PI/2;f.position.y=.045;wax.add(f);for(let i=0;i<2;i++){const h=new T.Mesh(new T.PlaneGeometry(50,35),new T.MeshBasicMaterial({color:0xffffff}));h.rotation.x=-PI/2;h.position.set(0,.05,(i?1:-1)*17.5);wax.add(h);K['f'+i]=h}
 const p=new T.InstancedMesh(new T.CylinderGeometry(.55,.62,.3,24),new T.MeshToonMaterial({color:0xffffff}),22);for(let i=0;i<22;i++){const[x,z]=spot(i);O.position.set(x,.2,z);O.scale.setScalar(1);O.rotation.set(0,0,0);O.updateMatrix();p.setMatrixAt(i,O.matrix)}wax.add(p)}
function spot(i){const t=i<11?0:1,[x,z]=R[i%11].base,s=t?-1:1;return[(x*.27)*s+.4,(-2-(14-z)/54*8.4)*s]}
function kitStage(){mode='kit';show('kit');Object.assign(K,{ok:[0,0],play:[0,0],ph:0,t:15,z:-1,demo:null});kits=LS.get('kits',[0,1]);if(online){kits=[0,1];tx({k:'lv',v:xp.map(LV)})}lvs=[null,null];lvs[me]=xp.map(LV);if(!online)lvs[1]=lvs[0].map(()=>Math.max(1,Math.round(lvs[0].reduce((a,b)=>a+b)/11)));paint();ui()}
function paint(){for(let i=0;i<22;i++)rigs[i].kit(kit(i<11?0:1));for(let t=0;t<2;t++)K['f'+t].material.color.set(kit(t)[0]).lerp(new T.Color(0x0b1230),.35)}
function ui(){for(let t=0;t<2;t++){const e=$(t?'kB':'kA');e.textContent='';e.classList.toggle('off',K.ph>0);KITS.forEach((k,i)=>{const b=document.createElement('button');b.style.background=`linear-gradient(135deg,${k[0]} 62%,${k[1]} 63%)`;b.ariaLabel='ชุด '+(i+1);const mine=!online||t===me;b.className=(kits[t]===i?'on ':'')+(!mine||kits[1-t]===i?'no':'');b.onclick=()=>{if(!mine||kits[1-t]===i||K.ok[me])return;kits[t]=i;sfx('ui');tx({k:'kit',t,i});if(!online)LS.set('kits',kits);paint();ui()};e.append(b)})}goUi()}
function goUi(){const b=$('go');if(K.ph===0){b.textContent=K.ok[me]?'…':'✓';b.disabled=!!K.ok[me]}else if(K.t>0){b.textContent=Math.ceil(K.t);b.disabled=true}else{b.textContent=K.play[me]?'…':'▶';b.disabled=!!K.play[me]}b.classList.toggle('w',K.ph>0&&K.t<=0)}
$('go').onclick=()=>{sfx('ui');if(K.ph===0){K.ok[me]=1;tx({k:'ok'});if(!online)K.ok=[1,1]}else if(K.t<=0){K.play[me]=1;tx({k:'play'});if(!online)K.play=[1,1]}goUi()};
function zoom(i){K.z=i;K.rot=0;K.pt=0;K.demo=null;$('kit').classList.toggle('zoom',i>=0);$('card').classList.toggle('on',i>=0);if(i<0)return;sfx('ui');const c=R[i%11],lv=lvs[i<11?0:1]?.[i%11]||1;$('cn').textContent=`${c.n} ${c.name}`;$('cu').textContent=c.ult.name;const a=$('cs');a.textContent='';['เร็ว','ยิง','เลี้ยง','รับ'].forEach((n,j)=>{const s=document.createElement('span'),v=document.createElement('i');s.textContent=n;v.style.setProperty('--v',Math.min(100,c.st[j]*82+lv)+'%');a.append(s,v)});const N={run:'วิ่ง',pass:'ส่ง',trick:'หลอก',shoot:'ยิง',tackle:'แย่ง',save:'เซฟ',time:'เวลา'},l=document.createElement('span'),r=document.createElement('span');l.textContent='Lv '+lv;const f=o=>Object.keys(o).map(k=>N[k]).join(' ');r.textContent=`หลอด ${f(c.tube)} · จุด ${f(c.pip)}`;a.append(l,r)}
$('xZ').onclick=()=>zoom(-1);
const GP={R:'M8 24H40',r:'M16 24H32',D:'M24 8V40',RL:'M8 17H40V29H12',DU:'M17 8V40H30V8',UD:'M17 40V8H30V40',DR:'M12 8V38H40',UL:'M38 40V10H8','O+':'M24 8a16 16 0 1 1-13 7','OO+':'M24 5a19 19 0 1 1-17 10M24 14a10 10 0 1 1-9 6',RD:'M8 12H36V40',RU:'M8 36H36V8',RLR:'M8 12H40V24H8V36H40',UDU:'M10 40V8H24V40H38V8',RDL:'M8 10H38V38H10',RUL:'M8 38H38V10H10'};
for(const k in GP){const[id]=GEST[k],b=document.createElement('button');const n=GP[k].match(/[\d.]+/g);b.innerHTML=`<svg viewBox="0 0 48 48"><path d="${GP[k]}"/><circle cx="${k[0]==='O'?24:n[0]}" cy="${n[1]}" r="3" fill="#fff" stroke="none"/></svg>`;const s=document.createElement('span');s.textContent=TR[id].name;b.append(s);b.onclick=()=>{K.demo={id,t:0};sfx('trick')};$('tr').append(b)}
{let q=null;const pos=e=>{const v=view();return v.rot?[e.clientY,v.h-e.clientX]:[e.clientX,e.clientY]};root.addEventListener('pointerdown',e=>{if(mode!=='kit'||e.target.closest('.ui'))return;const p=pos(e);q={p,l:p,m:0}});addEventListener('pointermove',e=>{if(!q)return;const p=pos(e);q.m+=Math.abs(p[0]-q.l[0])+Math.abs(p[1]-q.l[1]);if(K.z>=0){K.rot+=(p[0]-q.l[0])*.012;K.pt=cl(K.pt+(p[1]-q.l[1])*.006,-.5,1.1)}q.l=p});addEventListener('pointerup',()=>{if(!q)return;const s=q;q=null;if(mode!=='kit'||s.m>14||K.z>=0)return;const v=view();let b=-1,bd=70,w=new T.Vector3;for(let i=0;i<22;i++){const[x,z]=spot(i);w.set(x,1.2,z).project(cam);const d=Math.hypot((w.x+1)/2*v.w-s.p[0],(1-w.y)/2*v.h-s.p[1]);if(d<bd){bd=d;b=i}}if(b>=0)zoom(b)})}
function kitFrame(dt){if(K.ph===0&&K.ok[0]&&K.ok[1]){K.ph=1;K.t=15;ui()}if(K.ph===1){const o=Math.ceil(K.t);K.t-=dt;if(Math.ceil(K.t)!==o){goUi();if(K.t<3.01&&K.t>-.9)sfx('ui')}if(K.play[0]&&K.play[1])return begin()}
 wax.visible=true;ball.visible=false;const poses=['fold','hips','stand'];rigs.forEach((r,i)=>{const[x,z]=spot(i),zz=i===K.z;let y=-PI/2+(zz?K.rot:0);r.root.visible=K.z<0||zz;r.at(x,z,y);r.root.position.y=.35;r.t+=dt;if(zz&&K.demo){const d=TR[K.demo.id];K.demo.t+=dt;if(K.demo.t>d.d+.5)K.demo.t=0;const u=Math.min(1,K.demo.t/d.d);r.play(d.clip,u*d.d,0,.4);ball.visible=true;const kk=d.b;let j=0;while(j<kk.length-2&&u>kk[j+1][0])j++;const a=kk[j],b=kk[j+1],f=cl((u-a[0])/(b[0]-a[0]),0,1),g=n=>a[n]+(b[n]-a[n])*f,s=Math.sin(y),c=Math.cos(y);ball.position.set(x+s*g(3)-c*g(1),.35+.145+g(2),z+c*g(3)+s*g(1));ball.rotation.x+=dt*8}else r.play(poses[i%11%3],r.t,0,.12);r.tick(dt)});
 const v=K.z>=0?(([x,z])=>{const a=K.pt||0;return[x-3.6*Math.cos(a),1.35+3.6*Math.sin(a),z-1.0,x,1.22,z-1.0,40]})(spot(K.z)):[-13.5,15.5,0,.2,0,0,42];const k=1-Math.exp(-dt*7);C.p.lerp(O.position.set(v[0],v[1],v[2]),k);C.l.lerp(O.position.set(v[3],v[4],v[5]),k);C.fov+=(v[6]-C.fov)*k;put()}
const put=()=>{cam.up.set(0,1,0);cam.position.copy(C.p);cam.lookAt(C.l);if(Math.abs(cam.fov-C.fov)>.01){cam.fov=C.fov;cam.updateProjectionMatrix()}};
// ---------- แข่ง ----------
function begin(){wax.visible=false;$('kit').classList.remove('zoom');$('card').classList.remove('on');rigs.forEach(r=>{r.root.position.y=0;r.root.visible=true});ball.visible=true;mode='play';snaps=[];V=null;for(const t of[0,1])$(t?'cB':'cA').style.background=kit(t)[0];
 C.rel=C.uo=C.pit=0;C.k='3';if(role===0){G=new Sim(lvs,[true,online]);const kk=Math.random()<.5?0:1;G.kick(kk);G.on=false;V=G;cut([['intro',{kick:kk}]],()=>{G.on=true;sfx('whistle');quad()})}else{G=null}}
let qShown=LS.get('q',0);function quad(){if(qShown>=2)return;LS.set('q',++qShown);$('q').classList.add('on');setTimeout(()=>$('q').classList.remove('on'),6000)}
function cut(l,done){queue=l.slice();after=done;if(role===0)tx({k:'cut',l});nextCut()}
let cutOn=0;function nextCut(){const q=queue.shift();if(!q){cutOn=0;const f=after;after=null;camSnap();f?.();return}cutOn=1;show();$('skip').style.display=!online&&(q[0]==='intro'||q[0]==='end')?'block':'none';rigs.forEach(r=>{r.hh=false;r.headHide(false);r.body.visible=true});shM.visible=ring.visible=tgt.visible=arrow.visible=false;hy=q[0]==='goal'||q[0]==='end'?1:.35;if(q[0]==='goal'){sfx('net');const s=V?.b.z>0?1:-1;gS=[s,0]}cuts.play(...q)}
$('skip').onclick=()=>{cuts.skip()};
let gS=null;const camSnap=()=>{C.first=1;$('skip').style.display='none';title(null);shM.visible=true;hy=.2};
function events(){for(const e of G.ev){fxEv(e);if(e.k!=='goal'&&e.k!=='ult'&&e.k!=='end')tx({k:'e',e});
  if(e.k==='goal'){xpAdd(e.i,20);const cel=Math.random()<.45?R[e.i%11].cel:CELS[Math.random()*CELS.length|0];score();cut([['goal',{i:e.i,cel}]],()=>{if(G.clock>=MATCH)fin();else{G.kick(1-e.t);sfx('whistle')}})}
  if(e.k==='ult'){const l=[['ult',{i:e.i,victim:e.v}]];if(e.save)l.push(['save',{i:e.v,ok:e.save===1}]);cut(l,()=>{G.ultDone()})}
  if(e.k==='end')fin()}G.ev=[]}
function fin(){sfx('whistle3');cut([['end',{score:[...G.score]}]],ended)}
function ended(){mode='end';lobby.free?.();show('end');LS.set('xp',xp);const s=(G||V||snaps.at(-1))?.score||last;$('fs').textContent=`${s[0]} - ${s[1]}`;$('again').style.display=online||role===0&&!room?'':'none';hy=.7}
$('again').onclick=()=>{G=null;kitStage();tx({k:'again'})};$('home').onclick=home;$('out').onclick=()=>{LS.set('xp',xp);home()};
const xpAdd=(i,n)=>{if((i<11?0:1)===me)xp[i%11]+=n};
function fxEv(e){const p=V?.p[e.i],b=V?.b;if(e.k==='sfx')sfx(e.n);if(e.k==='nopip'&&(e.i<11?0:1)===me){const q=$('pip');q.classList.remove('no');void q.offsetWidth;q.classList.add('no')}if(!p)return;const col=R[e.i%11].ult.a;
 if(e.k==='trick'){sfx('trick');pop(e.n,(e.i<11?0:1)===me?'#ffd400':'#ffffff');fx.ring(p.x,p.z,col)}
 if(e.k==='shot'){sfx(e.big?'bigkick':'kick');fx.burst(b.x,.3,b.z,e.big?col:0xffffff,e.big?26:10,e.big?6:3);hy=.6;setTimeout(()=>{if(hy===.6)hy=.2},1500)}
 if(e.k==='save'){sfx('save');fx.burst(b.x,b.y,b.z,0xffffff,18,4)}}
let last=[0,0];const score=()=>{if(!V)return;last=V.score;$('sA').textContent=V.score[0];$('sB').textContent=V.score[1]};
// ---------- ออนไลน์ ----------
function msg(m){if(m.k==='kit'&&m.t===1-me&&KITS[m.i]){kits[m.t]=m.i;if(kits[0]===kits[1])kits[1]=(kits[1]+1)%KITS.length;paint();ui()}else if(m.k==='ok'){K.ok[1-me]=1}else if(m.k==='play'){K.play[1-me]=1}else if(m.k==='lv'&&Array.isArray(m.v))lvs[1-me]=m.v.slice(0,11).map(x=>cl(+x||1,1,20));
 else if(m.k==='again'&&mode==='end'){G=null;kitStage()}
 else if(role===0&&G){if(m.k==='m'){G.mv[1].x=cl(+m.x||0,-1,1);G.mv[1].z=cl(+m.z||0,-1,1)}else if(m.k==='g'&&m.e&&!cutOn)G.gest(1,m.e)}
 else if(role===1){if(m.k==='cut'){if(mode==='kit')begin();score();const n=m.l[0][0];cut(m.l,()=>{if(n==='end')ended();else if(n==='intro')quad()})}else if(m.k==='e')fxEv(m.e)}}
function bin(b){if(role!==1)return;const s=Sim.unpack(b);if(!s)return;s.at=performance.now();if(mode==='kit')begin();snaps.push(s);if(snaps.length>12)snaps.shift()}
function interp(){const t=performance.now()-90;while(snaps.length>2&&snaps[1].at<=t)snaps.shift();const a=snaps[0],b=snaps[1]||a;if(!a)return null;const f=b===a?0:cl((t-a.at)/(b.at-a.at||1),0,1.2),m=(x,y)=>x+(y-x)*f,far=Math.hypot(a.b.x-b.b.x,a.b.z-b.b.z)>7;const n=f>.5?b:a;return{...n,b:far?b.b:{x:m(a.b.x,b.b.x),y:m(a.b.y,b.b.y),z:m(a.b.z,b.b.z)},p:a.p.map((p,i)=>{const q=b.p[i];if(Math.hypot(p.x-q.x,p.z-q.z)>4)return q;const w=f>.5?q:p;return{...w,x:m(p.x,q.x),z:m(p.z,q.z),yaw:p.yaw+wrap(q.yaw-p.yaw)*f,act:p.act&&q.act&&p.act.n===q.act.n?{...q.act,t:m(p.act.t,q.act.t)}:w.act}})}}
// ---------- ควบคุม ----------
const povs=['ออโต้','1','3','บน'];const I=initInput({root,canvas:$('ov'),enabled:()=>mode==='play'&&!cutOn,onPov(){C.mode=(C.mode+1)%4;C.dw=0;sfx('ui');$('pov').textContent=povs[C.mode]},onGest(e){const y=C.yaw-(e.ang||0);e.dx=Math.sin(y);e.dz=Math.cos(y);if(role===0)G?.gest(0,e);else tx({k:'g',e})}});$('pov').textContent=povs[0];
function ctlMove(){const s=Math.sin(C.yaw),c=Math.cos(C.yaw),{x,y}=I.move;let mx=s*y-c*x,mz=c*y+s*x;const l=Math.hypot(mx,mz);if(l<.15)mx=mz=0;return{x:mx,z:mz}}
function ownOf(v){return v===G?G.b.own:v.own}
const MD={1:{b:-.24,u:1.6,lf:4,lu:-.4,f:80,fo:0},3:{b:6.2,u:2.9,lf:4,lu:1,f:62,fo:.12},t:{b:13,u:19,lf:4,lu:0,f:50,fo:.5}};
function gameCam(dt){const v=V,p=v.p[v.ctl[me]],b=v.b,A=me?PI:0,s=me?-1:1;const mine=ownOf(v)===p.i||ownOf(v)===v.ctl[me];
 // มุมหมุนเองตามทางที่วิ่ง
 C.ut+=dt;if(I.cam.x||I.cam.y){C.uo=wrap(C.uo-I.cam.x);C.pit=cl(C.pit+I.cam.y,-.35,.6);I.cam.x=I.cam.y=0;C.ut=0}else if(C.ut>2.5&&p.v>2){C.uo*=Math.exp(-dt*1.2);C.pit*=Math.exp(-dt*1.2)}
 const hd=wrap(p.yaw-A),t=p.v>2&&Math.abs(hd)<1.9&&!p.act?cl(hd*.55,-.8,.8):C.rel;C.rel+=(t-C.rel)*Math.min(1,dt*1.3);C.yaw=wrap(A+C.rel+C.uo);
 // เลือกมุมมองเอง
 let k;const bd=Math.hypot(b.x-p.x,b.z-p.z);if(C.mode)k=['','1','3','t'][C.mode];else{let nd=99;for(let i=0;i<11;i++){const q=v.p[(1-me)*11+i];if(i&&(q.z-p.z)*s>-1)nd=Math.min(nd,Math.hypot(q.x-p.x,q.z-p.z))}C.sp=mine&&p.v>5.6&&!p.act&&nd>4.5?C.sp+dt:0;const gd=Math.hypot(p.x,s*L-p.z);k=mine?(C.sp>.9||C.k==='1'&&nd>2.6&&!p.act&&p.v>3&&gd>9?'1':'3'):bd>13?'t':C.k==='t'&&bd>9?'t':'3';C.dw-=dt;if(k!==C.k&&C.dw>0&&!(C.k==='1'&&p.act))k=C.k}
 if(k!==C.k){C.k=k;C.dw=1.4}const m=MD[k],q=C.q,e=C.first?1:1-Math.exp(-dt*4.2);for(const j in m)q[j]+=(m[j]-q[j])*e;
 const f=[Math.sin(C.yaw),Math.cos(C.yaw)],e2=C.first?1:1-Math.exp(-dt*(q.b<1?30:11));C.fx=(C.fx??p.x)+(p.x-(C.fx??p.x))*e2;C.fz=(C.fz??p.z)+(p.z-(C.fz??p.z))*e2;C.first=0;
 const X=C.fx+(b.x-C.fx)*q.fo,Z=C.fz+(b.z-C.fz)*q.fo,up=q.u+C.pit*q.b*.8;C.p.set(X-f[0]*q.b,Math.max(.5,up),Z-f[1]*q.b);C.l.set(X+f[0]*q.lf,q.lu-(q.b<1?C.pit*3:0),Z+f[1]*q.lf);C.fov=q.f}
// ---------- วาดนักเตะ ----------
function draw(dt){const v=V,own=ownOf(v);for(let i=0;i<22;i++){const p=v.p[i],r=rigs[i];if(r.la&&!p.act){r.cur[5]-=wrap(p.yaw-r.yw)*57.3;if(Math.abs(r.cur[5])>200)r.cur[5]-=Math.sign(r.cur[5])*360}r.la=p.act;r.yw=p.yaw;r.at(p.x,p.z,p.yaw);if(p.act)r.play(p.act.n,p.act.t,p.act.m,.5);else if(i%11===0&&own===i)r.play('hold',0,0,.25);else r.to(r.loco(p.v,dt),1-Math.exp(-dt*16));
  if(r.ex!==1||p.act){const a=p.act?.n;r.expr(a&&/kick|volley|bicycle|slide|dive|stumble|fall|header/.test(a)?2:r.ex===2||r.ex===3?0:r.ex)}r.tick(dt);O.position.set(p.x,.025,p.z);O.scale.setScalar(1);O.rotation.set(0,0,0);O.updateMatrix();shM.setMatrixAt(i,O.matrix)}
 const b=v.b,dx=b.x-ball.position.x,dz=b.z-ball.position.z,d=Math.hypot(dx,dz);if(d>1e-4)ball.rotateOnWorldAxis(O.position.set(dz/d,0,-dx/d),d/.145*.6);ball.position.set(b.x,b.y,b.z);O.position.set(b.x,.03,b.z);O.scale.setScalar(.5);O.updateMatrix();shM.setMatrixAt(22,O.matrix);O.position.y=-9;O.updateMatrix();shM.setMatrixAt(23,O.matrix);shM.instanceMatrix.needsUpdate=true;
 if(d/dt>15&&d<4){const u=v===G?b.ult:v.ult;fx.trail(b.x,b.y,b.z,u?R[(u-1)%11].ult.a:0xffffff,u?.55:.22)}
 const c=v.ctl[me],p=v.p[c],ch=R[c%11];ring.visible=arrow.visible=C.q.b>1;ring.position.set(p.x,.04,p.z);ring.material.color.set(ch.ult.a);arrow.position.set(p.x,2.35+Math.sin(now*5)*.08,p.z);const to=v===G&&b.own<0&&b.to>=0&&G.p[b.to].t===me&&b.y>1;tgt.visible=!!to;if(to)tgt.position.set(b.tx,.035,b.tz);
 if(p.tube>=100&&Math.random()<dt*14)fx.trail(p.x+(Math.random()-.5)*.8,.2+Math.random()*1.4,p.z+(Math.random()-.5)*.8,ch.ult.a,.3);if(I.holding>0&&Math.random()<dt*40)fx.burst(p.x,.2,p.z,ch.ult.a,2,2);
 rigs.forEach((r,i)=>{const h=i===c&&C.q.b<1.1;if(r.hh!==h){r.hh=h;r.headHide(h);r.body.visible=!h}})}
let hs='';function hud(){const v=V,c=v.ctl[me],p=v.p[c],ch=R[c%11];$('ck').textContent=Math.min(90,Math.floor(v.clock/MATCH*90))+"'";const h=[c,p.tube|0,(p.pips*10)|0].join();if(h!==hs){hs=h;$('nm').textContent=`${ch.n} ${ch.name}`;const t=$('tube');t.style.setProperty('--c','#'+ch.ult.b.toString(16).padStart(6,'0'));t.firstChild.style.width=p.tube+'%';t.classList.toggle('full',p.tube>=99.9);[...$('pip').children].forEach((e,i)=>e.style.setProperty('--f',cl(p.pips-i,0,1)*100+'%'))}score()}
// ---------- วนรอบ ----------
let lt=performance.now(),ns=0,ft=16,fc=0;
function frame(t){requestAnimationFrame(frame);const raw=(t-lt)/1000;lt=t;const dt=cl(raw,.001,.05);now+=dt;step(dt,raw);gl.render(scene,cam);
 ft+=(raw*1000-ft)*.03;if(++fc>150&&raw<.2){fc=0;if(ft>27&&dpr>.8){dpr*=.82;size()}}}
function step(dt,raw=dt){I.update(dt);
 if(mode==='menu'){const a=now*.1;cam.position.set(Math.sin(a)*2+9,1.9,-7+Math.cos(a)*1.5);cam.up.set(0,1,0);cam.lookAt(-2.4,1.25,3);if(cam.fov!==46){cam.fov=46;cam.updateProjectionMatrix()}ball.visible=true;ball.position.set(1.4,.145,-1);rigs.forEach((r,i)=>{r.root.visible=i<11;r.root.position.y=0;if(i>10)return;r.at(5.4-i*1.15,(i%2)*1.1+.6,2.3-i*.03);r.t+=dt;r.play(['fold','hips','stand','fold'][i%4],r.t,0,.12);r.tick(dt)});ring.visible=arrow.visible=tgt.visible=shM.visible=false}
 else if(mode==='kit'){shM.visible=ring.visible=arrow.visible=tgt.visible=false;kitFrame(dt)}
 else if(mode==='play'){if(role===0&&G){if(!cutOn){const m=ctlMove();G.mv[0].x=m.x;G.mv[0].z=m.z;acc=Math.min(acc+Math.min(raw,.1),.1);while(acc>=1/60&&G.on){acc-=1/60;G.step(1/60)}V=G;if(G.on){hud();draw(dt);gameCam(dt);put();xpAdd(G.ctl[me],dt)}if(!$('hud').classList.contains('on'))show('hud');events()}
   if(online&&(ns-=raw)<0){ns=.05;if(!cutOn)room.bin(G.pack(now*1000))}}
  else if(role===1){if((ns-=raw)<0){ns=.05;const m=ctlMove();tx({k:'m',x:+m.x.toFixed(2),z:+m.z.toFixed(2)})}if(!cutOn){const v=interp();if(v){V=v;v.p.forEach((p,i)=>p.i=i);if(!$('hud').classList.contains('on'))show('hud');hud();draw(dt);gameCam(dt);put();xpAdd(v.ctl[me],dt)}}else snaps.length>2&&snaps.splice(0,snaps.length-2)}
  if(cutOn){if(V&&cuts.active)gameCam(1e-3);if(!cuts.active||!cuts.update(dt))nextCut()}}
 if(gS&&(gS[1]+=dt)<3)wd.shake(gS[0],gS[1]);
 fx.update(dt);wd.update(now,dt,hy);crowd(mode==='menu'||mode==='kit'?.12:hy)}
rigs.forEach(r=>r.headHide(false));show('menu');document.fonts?.ready.then(()=>{});requestAnimationFrame(t=>{lt=t;frame(t);setTimeout(()=>{$('ld').style.opacity=0;setTimeout(()=>$('ld').remove(),450)},300)});
if(location.hash==='#t')Object.assign(window,{E:{get G(){return G},get V(){return V},get mode(){return mode},C,K,I,cuts,step,scene,gl,cam}});
