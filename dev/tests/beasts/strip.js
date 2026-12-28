const {execSync}=require('child_process'),fs=require('fs');
(async()=>{const {b,p,errs}=await require('./t.js')({viewport:{width:420,height:300}});await require('./base.js')(p);
await p.addStyleTag({content:'#stage>*:not(canvas),#title,#load{display:none!important}'});
const J=[[0,'dashrush'],[0,'toss'],[0,'stuck'],[1,'leapperch'],[2,'fetch'],[2,'clubslam'],[2,'clubsweep'],[3,'vacuum'],[3,'lash'],[3,'gust'],[3,'quake'],[4,'breath'],[4,'wallow'],[6,'fissure'],[10,'swell'],[4,'mad']].filter(j=>!process.argv[2]||process.argv[2].split(',').includes(j[1]));let idx=0;
for(const [L,k] of J){const f=[];await p.evaluate(({L,k})=>{X.start(L);const G=GAME.G,P=GAME.P,s=G.s;P.inv=99;P.pos.set(0,0,-7*s);G.pos.set(0,0,0);G.yaw=Math.PI;for(let i=0;i<15;i++){G.cd=9;G.st=9;G.clubT=99;G.mudT=99;P.inv=99;GAME.sim(1/60)}G.pos.set(0,0,0);window.k0=k;
 if(/club/.test(k))G.makeClub();if(k==='leapperch'){const q=pillars[3];G.pos.copy(flat(q.a)).multiplyScalar(.65)}
 if(k==='stuck'){G.begin('dashrush',{n:1});G.start('stuck',{len:9,dir:G.f})}else if(k==='wallow')G.start('wallow',{hp:G.hp});else if(k==='mad'){G.fed=1;G.goMad();}else if(k==='fetch'){const q=pillars[4];G.pos.copy(flat(q.a)).addScaledVector(unit(flat(q.a)),-1.5*s-q.ra-1);G.start('fetch',{p:q})}else G.begin(k,{n:2});},{L,k});
 const W={stuck:.2,wallow:.2,mad:.3,fetch:.2}[k];for(const t of W?[.2,.5,.8,1.1,1.4]:[-.1,.07,.2,.33,k==='leapperch'||k==='breath'||k==='swell'||k==='vacuum'||k==='fissure'?1.3:.6]){await p.evaluate(({t,free})=>{const G=GAME.G,P=GAME.P,A=G.act;let n=0;while(G.act===A&&A.t<(free?t:A.w+t)&&n++<400){P.inv=99;P.hp=100;GAME.sim(1/60)}const s=G.s,c=GAME.cam,m=G.pos.clone();m.y+=3.6*s;const a=G.yaw+(k0==='swell'?-1:1.0);c.position.set(m.x+Math.sin(a)*19*s,m.y+1.5*s,m.z+Math.cos(a)*19*s);c.fov=48;c.aspect=1.4;c.up.set(0,1,0);c.lookAt(add(m,G.f,2*s));c.updateProjectionMatrix();for(const q in G.meshes)G.setFade(G.meshes[q],false);GAME.render()},{t,free:!!W});const n=`f${idx++}.png`;await p.screenshot({path:n});f.push(n)}
 fs.writeFileSync('mk.py',`from PIL import Image\nfs=${JSON.stringify(f)}\nw,h=300,214\no=Image.new('RGB',(w*5,h))\nfor i,x in enumerate(fs): o.paste(Image.open(x).convert('RGB').resize((w,h)),(i*w,0))\no.save('st_${k}.png')`);execSync('python3 mk.py');}
console.log(errs.slice(0,3));await b.close();execSync(`python3 -c "
from PIL import Image
k='${J.map(j=>j[1]).join(',')}'.split(',')
for n in range(0,len(k),8):
  q=k[n:n+8];o=Image.new('RGB',(1500,214*len(q)))
  for i,x in enumerate(q): o.paste(Image.open('st_'+x+'.png'),(0,214*i))
  o.save('S%d.jpg'%(n//8),quality=82)
"`)})()
