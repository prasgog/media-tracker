import * as T from '../lib/three.module.min.js';
import {R} from './chars.js';import {sample,P} from './moves.js';
const REST=[[0,.95,0,-1],[0,1.06,0,0],[0,1.5,0,1],[.185,1.41,0,1],[.185,1.14,0,3],[-.185,1.41,0,1],[-.185,1.14,0,5],[.09,.92,0,0],[.09,.5,0,7],[.09,.08,0,8],[-.09,.92,0,0],[-.09,.5,0,10],[-.09,.08,0,11]];
const HC=1.685,D=Math.PI/180;
const headRing=f=>{const y=Math.cos(f),s=Math.sin(f),t=Math.max(0,-y);return{y:HC+y*.165,rx:.138*s*(1-.34*t*t-.1*t),rz:.145*s*(1-.2*t),z:.012+.018*t}};
class G{constructor(){this.p=[];this.s=[];this.si=[];this.sw=[];this.i=[]}
 v(x,y,z,slot,w){this.p.push(x,y,z);this.s.push(slot);const a=[0,0,0,0],b=[0,0,0,0];w.forEach(([k,q],i)=>{a[i]=k;b[i]=q});this.si.push(...a);this.sw.push(...b);return this.s.length-1}
 tube(rs,seg=10,q,o){const st=this.s.length,tmp=new T.Vector3();for(const r of rs)for(let j=0;j<seg;j++){const a=j/seg*6.28318;tmp.set((r.x||0)+Math.cos(a)*r.rx,r.y,(r.z||0)+Math.sin(a)*r.rz);if(q)tmp.applyQuaternion(q);if(o)tmp.add(o);this.v(tmp.x,tmp.y,tmp.z,r.s,r.w)}
  for(let i=0;i<rs.length-1;i++)for(let j=0;j<seg;j++){const a=st+i*seg+j,b=st+i*seg+(j+1)%seg,c=a+seg,d=b+seg;this.i.push(a,b,c,b,d,c)}
  for(const[e,dir]of[[0,1],[rs.length-1,-1]]){const b=st+e*seg;for(let j=1;j<seg-1;j++)dir>0?this.i.push(b,b+j+1,b+j):this.i.push(b,b+j,b+j+1)}}
 ball(x,y,z,rx,ry,rz,s,b,n=7,seg=10,q){const o=new T.Vector3(x,y,z),rs=[];for(let i=0;i<=n;i++){const f=.12+(Math.PI-.24)*i/n;rs.push({y:Math.cos(f)*ry,rx:Math.sin(f)*rx,rz:Math.sin(f)*rz,s,w:[[b,1]]})}this.tube(rs,seg,q,o)}
 cone(o,dir,len,r,s,b,bend,seg=6){const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),rs=[];for(let i=0;i<=4;i++){const u=1-i/4;rs.push({y:u*len,rx:Math.max(.002,r*Math.pow(1-u,.8)),rz:Math.max(.002,r*Math.pow(1-u,.8)*.8),s,w:[[b,1]]})}const st=this.s.length;this.tube(rs,seg,q,o);if(bend)for(let i=st;i<this.s.length;i++){const u=1-Math.floor((i-st)/seg)/4;this.p[i*3]+=bend.x*u*u*len;this.p[i*3+1]+=bend.y*u*u*len;this.p[i*3+2]+=bend.z*u*u*len}}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4));g.setIndex(this.i);g.computeVertexNormals();return g}}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const TORSO=[[1.545,.05,.052,'skin',2],[1.475,.062,.062,'skin',1],[1.475,.078,.074,'trim',1],[1.455,.1,.082,'trim',1],[1.455,.1,.082,'shirt',1],[1.425,.172,.1,'shirt',1],[1.3,.188,.118,'shirt',1],[1.16,.158,.105,'shirt',1],[1.04,.152,.104,'shirt',0],[.955,.166,.116,'shirt',0],[.935,.166,.116,'trim',0],[.915,.162,.112,'trim',0]];
function hair(g,c){const s=c.hair,H='hair',cap=(from,to,k=1.07,low=0)=>{const rs=[];for(let i=0;i<=6;i++){const f=.05+(to-.05)*i/6,r=headRing(f);rs.push({...r,y:HC+(r.y-HC)*k+.004,rx:r.rx*k,rz:r.rz*k,z:r.z-.02-low*i/6,s:H,w:[[2,1]]})}g.tube(rs,12)};
 const sp=(az,el,len,r,b)=>{const d=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));g.cone(V(d.x*.105,HC+.01+d.y*.125,d.z*.11-.01),d,len,r,H,2,b)};
 if(s!=='buzz')cap(0,1.72,1.1,.045);else cap(0,1.45,1.03,.03);
 const bangs=(n,l,b)=>{for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*1.9;const d=V(Math.sin(a)*.55,-.62,Math.cos(a)*.6);g.cone(V(Math.sin(a)*.115,HC+.105,Math.cos(a)*.118),d,l*(1+.25*Math.sin(i*2.3)),.036,H,2,b)}};
 if(s==='spiky'){for(let i=0;i<9;i++)sp(i*.698,.45,.19,.06,V(0,.35,-.15));for(let i=0;i<6;i++)sp(i*1.05+.4,1.0,.23,.065,V(0,.1,-.3));sp(0,1.5,.22,.06,V(0,0,-.3));bangs(6,.1,V(0,.2,.3))}
 if(s==='swept'){for(let i=0;i<10;i++)sp(i*.628,.35+(i%2)*.4,.17,.055,V(-.8,.1,-.2));bangs(6,.12,V(-.5,.2,.1))}
 if(s==='mohawk')for(let i=0;i<8;i++){const a=-.5+i*.36;g.cone(V(0,HC+Math.cos(a)*.14,-Math.sin(a)*.12+.02),V(0,Math.cos(a)+.3,-Math.sin(a)),.17-.008*i,.05,H,2,V(0,.1,-.3))}
 if(s==='dread')for(let i=0;i<20;i++){const a=.95+(i%10)/9*4.4,q=i>9?1:0;const d=V(Math.sin(a)*.42,-1,Math.cos(a)*.42);g.cone(V(Math.sin(a)*(.1-.03*q),HC+.07+q*.05,Math.cos(a)*(.11-.03*q)-.01),d,.3-q*.02,.026,H,2,V(Math.sin(a)*.12,0,Math.cos(a)*.12))}
 if(s==='bowl'){bangs(9,.13,V(0,0,0));for(let i=0;i<9;i++){const a=1.2+i/8*3.9;g.cone(V(Math.sin(a)*.125,HC+.06,Math.cos(a)*.13-.01),V(Math.sin(a)*.12,-1,Math.cos(a)*.12),.2,.052,H,2)}}
 if(s==='long'){bangs(5,.17,V(.2,0,0));for(let i=0;i<9;i++){const a=1.35+i/8*3.6;g.cone(V(Math.sin(a)*.115,HC+.05,Math.cos(a)*.12-.01),V(Math.sin(a)*.2,-1,Math.cos(a)*.3),.38,.055,H,2,V(0,.1,-.12))}}
 if(s==='pony'){bangs(7,.14,V(.25,.1,.05));g.ball(0,HC+.1,-.16,.035,.035,.035,'trim',2,4,8);for(let i=-1;i<2;i++)g.cone(V(i*.02,HC+.1,-.17),V(i*.12,-.25,-1),.46,.06,H,2,V(0,-.7,0));for(const x of[-1,1])g.cone(V(x*.12,HC+.05,.05),V(x*.1,-1,.05),.26,.028,H,2)}
 if(s==='bun'){bangs(4,.08,V(.6,.3,0));g.ball(0,HC+.2,-.05,.07,.065,.07,H,2,6,8);g.ball(0,HC+.155,-.045,.045,.02,.045,'trim',2,4,8);for(const x of[-1,1])g.cone(V(x*.12,HC+.06,.06),V(x*.15,-1,.1),.2,.022,H,2)}
 if(s==='afro'){g.ball(0,HC+.075,-.045,.215,.19,.2,H,2,9,12);for(let i=0;i<14;i++){const a=i*2.4,e=i/14*1.4;g.ball(Math.sin(a)*Math.cos(e)*.17,HC+.08+Math.sin(e)*.15,Math.cos(a)*Math.cos(e)*.15-.05,.07,.07,.07,H,2,4,7)}}
 if(s==='band'){for(let i=0;i<8;i++)sp(i*.785+.3,.75,.14,.06,V(.3,.1,-.5));bangs(5,.07,V(.3,.6,.3));const rs=[];for(const[f,k]of[[.98,1.1],[1.0,1.14],[1.2,1.14],[1.22,1.1]]){const r=headRing(f);rs.push({...r,rx:r.rx*k,rz:r.rz*k,z:r.z-.005,s:'red',w:[[2,1]]})}g.tube(rs,14);for(const x of[-.3,.2])g.cone(V(0,HC+.06,-.15),V(x,-.5,-1),.24,.022,'red',2)}
}
function build(c,ref){const g=new G,w=(a,b,t)=>b===undefined?[[a,1]]:[[a,1-t],[b,t]];
 g.tube(TORSO.map(([y,rx,rz,s,b])=>({y,rx,rz,s,w:y>1.5?w(2,1,.4):y<1?w(0):y<1.1?w(0,1,.5):w(1)})),14);
 g.tube([{y:1.0,rx:.14,rz:.1,s:'shorts',w:w(0)},{y:.9,rx:.168,rz:.118,s:'shorts',w:w(0)},{y:.85,rx:.15,rz:.11,s:'shorts',w:w(0)}],14);
 for(const S of[1,-1]){const t=S>0?7:10,x=.09*S,a=S>0?3:5,X=.185*S;
  g.tube([{x,y:.94,rx:.085,rz:.1,s:'shorts',w:w(t,0,.6)},{x,y:.84,rx:.092,rz:.105,s:'shorts',w:w(t,0,.2)},{x:x*1.05,y:.66,rx:.1,rz:.112,s:'shorts',w:w(t)},{x:x*1.05,y:.64,rx:.101,rz:.113,s:'trim2',w:w(t)},{x:x*1.05,y:.62,rx:.1,rz:.112,s:'trim2',w:w(t)}],10);
  g.tube([{x,y:.72,rx:.072,rz:.08,s:'skin',w:w(t)},{x,y:.58,rx:.063,rz:.07,s:'skin',w:w(t,t+1,.15)},{x,y:.5,rx:.055,rz:.06,z:.008,s:'skin',w:w(t,t+1,.5)},{x,y:.435,rx:.056,rz:.062,s:'skin',w:w(t+1)},{x,y:.435,rx:.064,rz:.07,s:'trim',w:w(t+1)},{x,y:.405,rx:.064,rz:.07,s:'trim',w:w(t+1)},{x,y:.405,rx:.062,rz:.069,z:-.004,s:'sock',w:w(t+1)},{x,y:.32,rx:.062,rz:.07,z:-.012,s:'sock',w:w(t+1)},{x,y:.17,rx:.042,rz:.045,s:'sock',w:w(t+1)},{x,y:.08,rx:.04,rz:.045,s:'sock',w:w(t+1,t+2,.5)}],10);
  g.ball(x,.055,.045,.05,.05,.135,'boot',t+2,6,10);g.ball(x,.075,-.03,.044,.06,.058,'boot',t+2,5,8);g.tube([{x,y:.03,z:.04,rx:.05,rz:.135,s:'sole',w:w(t+2)},{x,y:.004,z:.04,rx:.046,rz:.128,s:'sole',w:w(t+2)}],10);
  g.tube([{x:X*.82,y:1.455,rx:.05,rz:.06,s:'shirt',w:w(1,a,.4)},{x:X,y:1.42,rx:.068,rz:.072,s:'shirt',w:w(a,1,.3)},{x:X*1.02,y:1.3,rx:.066,rz:.07,s:'shirt',w:w(a)},{x:X*1.02,y:1.235,rx:.07,rz:.074,s:'shirt',w:w(a)},{x:X*1.02,y:1.235,rx:.071,rz:.075,s:'trim',w:w(a)},{x:X*1.02,y:1.21,rx:.07,rz:.074,s:'trim',w:w(a)}],10);
  const sl=c.n===1||ref?'shirt':'skin';g.tube([{x:X,y:1.3,rx:.05,rz:.052,s:sl,w:w(a)},{x:X,y:1.2,rx:.046,rz:.048,s:sl,w:w(a)},{x:X,y:1.14,rx:.04,rz:.043,s:sl,w:w(a,a+1,.5)},{x:X,y:1.06,rx:.042,rz:.043,s:sl,w:w(a+1)},{x:X,y:.9,rx:.029,rz:.032,s:sl,w:w(a+1)}],8);
  const gl=c.n===1&&!ref?1.5:1,hs=gl>1?'glove':'skin';g.ball(X,.85,.004,.026*gl,.052*gl,.04*gl,hs,a+1,5,8);g.cone(V(X-S*.012,.87,.03),V(-S*.25,-.6,.8),.055*gl,.016*gl,hs,a+1);
  g.ball(S*.138,HC-.02,-.005,.018,.032,.026,'skin',2,4,6);
 }
 if(c.n===10)g.tube([{x:.188,y:1.235,rx:.075,rz:.079,s:'gold',w:w(3)},{x:.188,y:1.19,rx:.074,rz:.078,s:'gold',w:w(3)}],10);
 const hr=[];for(let i=0;i<=11;i++)hr.push({...headRing(.06+(Math.PI-.12)*i/11),s:'skin',w:w(2)});g.tube(hr,16);
 g.cone(V(0,HC-.045,.147),V(0,.35,1),.024,.016,'skin',2);hair(g,c);return g}
const geoCache={};
function face(c){const k=document.createElement('canvas');k.width=1024;k.height=512;const x=k.getContext('2d'),I='#1b1220';const hc='#'+new T.Color(c.hc).lerp(new T.Color(0x1b1220),c.hc>0xc0c0c0?.45:.25).getHexString(),fierce=[1,3,4,9,5].includes(c.n);
 for(let e=0;e<4;e++){x.save();x.translate(e*256+128,0);x.lineCap=x.lineJoin='round';for(const s of[-1,1]){x.save();x.scale(s,1);x.translate(47,136);
  if(e===1||e===3){x.strokeStyle=I;x.lineWidth=8;x.beginPath();e===3?x.arc(0,14,22,Math.PI*1.12,Math.PI*1.9):x.arc(0,-8,24,.15*Math.PI,.85*Math.PI);x.stroke()}
  else{const h=e===2?23:20;x.beginPath();x.moveTo(-25,-2);x.quadraticCurveTo(-6,-h-8,26,-h+4);x.quadraticCurveTo(30,h-6,6,h);x.quadraticCurveTo(-18,h-2,-25,-2);x.fillStyle='#fff';x.fill();x.save();x.clip();x.fillStyle=c.eye;x.beginPath();x.ellipse(1,0,16,22,0,0,7);x.fill();x.fillStyle='rgba(20,8,30,.45)';x.fillRect(-30,-30,60,22);x.fillStyle=I;x.beginPath();x.ellipse(1,1,e===2?5:8,e===2?7:12,0,0,7);x.fill();x.restore();x.fillStyle='#fff';x.beginPath();x.arc(s*6,-8,6,0,7);x.arc(-s*6,9,3,0,7);x.fill();x.strokeStyle=I;x.lineWidth=8;x.beginPath();x.moveTo(-26,-1);x.quadraticCurveTo(-6,-h-9,29,-h+3);x.stroke();x.lineWidth=3;x.beginPath();x.moveTo(-8,h+1);x.lineTo(14,h);x.stroke()}
  x.strokeStyle=hc;x.lineWidth=fierce?12:8;x.beginPath();const b=e===2?10:fierce?6:0;x.moveTo(-26,-34+b);x.quadraticCurveTo(0,-50,30,-46-b/2);x.stroke();x.restore()}
  x.strokeStyle=I;x.fillStyle='#8a1f2b';x.lineWidth=5;x.beginPath();if(e===2){x.moveTo(-26,192);x.quadraticCurveTo(0,182,26,192);x.quadraticCurveTo(20,228,0,228);x.quadraticCurveTo(-20,228,-26,192);x.fill();x.stroke();x.fillStyle='#fff';x.fillRect(-18,191,36,8)}else if(e===3){x.moveTo(-28,194);x.quadraticCurveTo(0,204,28,194);x.quadraticCurveTo(0,232,-28,194);x.fill();x.stroke()}else{x.moveTo(-14,205);x.quadraticCurveTo(4,fierce?198:211,16,202);x.stroke()}
  if(c.n===4){x.strokeStyle='rgba(120,40,30,.8)';x.lineWidth=5;x.beginPath();x.moveTo(-74,150);x.lineTo(-40,186);x.stroke()}
  if(c.n===11){x.fillStyle=c.eye;x.beginPath();x.moveTo(60,166);x.lineTo(80,166);x.lineTo(70,178);x.lineTo(82,178);x.lineTo(58,200);x.lineTo(66,184);x.lineTo(54,184);x.fill()}
  if(c.n===3){x.fillStyle='rgba(255,255,255,.85)';x.fillRect(-84,170,30,7);x.fillRect(54,170,30,7)}
  x.restore()}
 x.font='900 220px Kanit,Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=22;x.strokeStyle='#12131c';x.fillStyle='#fff';x.strokeText(c.n||'',128,392);x.fillText(c.n||'',128,392);
 const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function decal(){const p=[],u=[],si=[],ix=[];const N=8;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const r=headRing(1.0+1.75*i/N),a=(j/N-.5)*2.3,x=Math.sin(a)*r.rx*1.012,y=r.y,z=r.z+Math.cos(a)*r.rz*1.012;p.push(x,y,z);u.push(.5+x/.27,(y-(HC-.17))/.30);si.push(2)}
 const at=y=>{let i=0;while(i<TORSO.length-2&&TORSO[i+1][0]>y)i++;const a=TORSO[i],b=TORSO[i+1],f=(a[0]-y)/(a[0]-b[0]||1);return[a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]};
 for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const y=1.41-.29*i/N,[rx,rz]=at(y),a=(j/N-.5)*2.0;p.push(Math.sin(a)*rx*1.02,y,-Math.cos(a)*rz*1.03-.002);u.push(.5-Math.sin(a)*rx*1.02/.3,1-i/N);si.push(1)}
 const M=(N+1)*(N+1);for(let q=0;q<2;q++)for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=q*M+i*(N+1)+j,b=a+1,c=a+N+1,d=c+1;q?ix.push(a,b,c,b,d,c).valueOf():ix.push(a,c,b,b,c,d)}
 return{p,u,si,ix,M}}
const DC=decal();
const grad=(()=>{const t=new T.DataTexture(new Uint8Array([120,120,120,255,205,205,205,255,255,255,255,255]),3,1);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t})();
export const toon=(o={})=>new T.MeshToonMaterial({gradientMap:grad,...o});
const bodyMat=toon({vertexColors:true});
bodyMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=vec3(.55,.62,.7)*smoothstep(.45,.55,rim)*.45;\n#include <opaque_fragment>')};
const outMat=new T.MeshBasicMaterial({color:0x140f1e,side:T.BackSide});outMat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*.0075;')};
const faces={};
export class Rig{
 constructor(ci,kit,mat){this.ci=ci;const ref=ci<0,c=this.c=ref?{n:0,h:1,skin:0xe3ab7d,hair:'swept',hc:0x30303a,eye:'#444'}:R[ci];
  const k=ci;if(!geoCache[k]){const g=build(c,ref);geoCache[k]={g:g.geo(),s:g.s}}const gc=geoCache[k];this.slots=gc.s;const g=this.geo=gc.g.clone();
  this.col=new T.Float32BufferAttribute(new Float32Array(gc.s.length*3),3);g.setAttribute('color',this.col);
  const bones=REST.map(([x,y,z,p])=>{const b=new T.Bone();const q=p<0?[0,0,0]:REST[p];b.position.set(x-q[0],y-q[1],z-q[2]);return b});REST.forEach(([,,,p],i)=>p>=0&&bones[p].add(bones[i]));this.b=bones;
  this.root=new T.Group();this.in=new T.Group();this.in.scale.setScalar(c.h);this.root.add(this.in);this.in.add(bones[0]);bones.forEach(b=>b.updateMatrixWorld(true));const sk=new T.Skeleton(bones);
  const add=(ge,m)=>{const s=new T.SkinnedMesh(ge,m);s.frustumCulled=false;s.bind(sk,new T.Matrix4());this.in.add(s);return s};
  this.body=add(g,mat||bodyMat);
  if(!mat){this.out=add(g,outMat);const d=new T.BufferGeometry();d.setAttribute('position',new T.Float32BufferAttribute(DC.p,3));d.setAttribute('uv',this.uv=new T.Float32BufferAttribute(new Float32Array(DC.u.length),2));d.setAttribute('skinIndex',new T.Uint16BufferAttribute(DC.si.flatMap(i=>[i,0,0,0]),4));d.setAttribute('skinWeight',new T.Float32BufferAttribute(DC.si.flatMap(()=>[1,0,0,0]),4));d.setIndex(DC.ix);d.computeVertexNormals();
   this.face=add(d,new T.MeshBasicMaterial({map:faces[k]||(faces[k]=face(c)),transparent:true,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));this.face.renderOrder=2;this.expr(0,1)}
  this.cur=P({});this.ph=Math.random()*6;this.t=Math.random()*9;this.blink=2+Math.random()*3;if(kit)this.kit(kit)}
 expr(e,force){if(!this.uv||(this.ex===e&&!force))return;this.ex=e;const u=DC.u,n=DC.M;for(let i=0;i<u.length/2;i++){const cl=Math.max(.01,Math.min(.99,u[i*2])),v=Math.max(.01,Math.min(.99,u[i*2+1]));i<n?this.uv.setXY(i,(e+cl)*.25,.5+v*.5):this.uv.setXY(i,cl*.25,v*.5)}this.uv.needsUpdate=true}
 kit(k){this.k=k;const gk=this.c.n===1,ref=this.ci<0,A=new T.Color(k[0]),B=new T.Color(k[1]);const sh=gk?A.clone().lerp(new T.Color(0x0c1a2a),.55):A;const m={skin:new T.Color(this.c.skin),hair:new T.Color(this.c.hc),shirt:sh,trim:B,shorts:gk?sh:B,trim2:A,sock:A,boot:new T.Color([0xff3b6b,0x24e0c0,0xffffff,0xffd000][Math.abs(this.ci)%4]),sole:new T.Color(0x1a1a22),glove:new T.Color(0xfff04a),gold:new T.Color(0xffd000),red:new T.Color(0xf02a2a)};if(ref)Object.assign(m,{shirt:new T.Color(0x20222c),trim:new T.Color(0xf4ff3a),shorts:new T.Color(0x20222c),trim2:new T.Color(0xf4ff3a),sock:new T.Color(0x20222c)});
  this.slots.forEach((s,i)=>{const c=m[s];this.col.setXYZ(i,c.r,c.g,c.b)});this.col.needsUpdate=true}
 // วิ่ง: v = ความเร็ว
 loco(v,dt,lean=0){this.ph+=dt*6.283*(v<.3?0:.55+.15*v);const s=Math.min(1,v/7),a=this.ph,S=Math.sin(a),C=Math.cos(a);if(v<.3){this.t+=dt;return sample('idle',this.t,0)}
  const w=.45+.55*s;return P({r:[0,.07*s*Math.abs(C),0],o:[4*s,lean,S*6*w],s:[13*s,0,-S*14*w],h:[-9*s,0,S*8*w],A:[-46*S*w,14,0,28+52*s],B:[46*S*w,14,0,28+52*s],L:[46*S*w+12*s,1,10+88*w*Math.max(0,C),18*Math.max(0,-S)*w],R:[-46*S*w+12*s,1,10+88*w*Math.max(0,-C),18*Math.max(0,S)*w]})}
 to(p,k=1){const c=this.cur;for(let i=0;i<28;i++){let d=p[i]-c[i];if(i===5||i===3){if(k<1&&Math.abs(d)>200){c[i]=p[i];continue}}c[i]+=d*k}this.apply()}
 play(name,t,m,k=.35){this.to(sample(name,t,m),k)}
 apply(){const p=this.cur,b=this.b,q=(i)=>p[i]*D;b[0].rotation.set(q(3),q(5),q(4),'YXZ');b[1].rotation.set(q(6),q(8),q(7));b[2].rotation.set(q(9),q(11),q(10));
  b[3].rotation.set(-q(12),q(14),q(13),'XZY');b[4].rotation.x=-q(15);b[5].rotation.set(-q(16),-q(18),-q(17),'XZY');b[6].rotation.x=-q(19);
  b[7].rotation.set(-q(20),0,q(21),'XZY');b[8].rotation.x=q(22);b[9].rotation.x=q(23);b[10].rotation.set(-q(24),0,-q(25),'XZY');b[11].rotation.x=q(26);b[12].rotation.x=q(27);
  const cr=Math.cos(q(4)),h=(f,o,k)=>{const a=(f-p[3])*D;return Math.cos(a)*Math.cos(o*D)*.42*cr+Math.cos(a-k*D)*.42*cr};
  const up=Math.cos(q(3)),y=Math.max(h(p[20],p[21],p[22]),h(p[24],p[25],p[26]),h(p[20],p[21],0)*.5,h(p[24],p[25],0)*.5,.05)+.08+.03*Math.abs(cr);b[0].position.set(p[0],Math.max(up<.3||cr<.4?.17:.2,y)+p[1],p[2])}
 tick(dt){this.blink-=dt;if(this.ex===0&&this.blink<0){this.expr(1);this.blink=.1}else if(this.ex===1&&this.blink<0){this.expr(0);this.blink=1.5+Math.random()*4}}
 headHide(h){this.b[2].scale.setScalar(h?.001:1);if(this.face)this.face.visible=!h;if(this.out)this.out.visible=!h}
 at(x,z,yaw){this.root.position.set(x,0,z);this.root.rotation.y=yaw;return this}
}
export const ballMesh=()=>{const k=document.createElement('canvas');k.width=512;k.height=256;const x=k.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,512,256);const pts=[[0,40],[128,90],[256,40],[384,90],[64,166],[192,216],[320,166],[448,216],[512,40]];x.lineWidth=5;for(const[a,b]of pts){x.fillStyle='#161a2c';x.beginPath();for(let i=0;i<5;i++)x.lineTo(a+Math.cos(i*1.2566)*30,b+Math.sin(i*1.2566)*26);x.fill();x.strokeStyle='#ff3b2f';x.beginPath();x.arc(a,b,44,0,7);x.stroke()}const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.SphereGeometry(.145,20,14),toon({map:t}));const o=new T.Mesh(new T.SphereGeometry(.155,14,10),new T.MeshBasicMaterial({color:0x140f1e,side:T.BackSide}));m.add(o);return m};
