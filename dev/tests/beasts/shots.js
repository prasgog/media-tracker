const {execSync}=require('child_process'),fs=require('fs');
(async()=>{const {b,p,errs}=await require('./t.js')({viewport:{width:360,height:340}});await require('../t-moves/base.js')(p);
await p.addStyleTag({content:'#stage>*:not(canvas),#title,#load{display:none!important}'});
const LV=(process.argv[2]||'0,1,2,3,4,6').split(',').map(Number),f=[];
for(const L of LV)for(const v of [0,1]){await p.evaluate(({L,v})=>{X.start(L);const G=GAME.G,P=GAME.P,s=G.s;P.pos.set(0,0,-60);G.pos.set(0,0,0);for(let i=0;i<40;i++){G.cd=9;G.st=9;G.pickGoal=()=>({k:'player',pos:V(0,0,-20)});P.inv=99;P.pos.set(0,0,-15*s-1);G.clubT=99;G.mudT=99;GAME.sim(1/60);}
const c=GAME.cam,m=G.pos.clone().setY(3.9*s),a=G.yaw+(v?1.35:.25);c.position.set(m.x+Math.sin(a)*14*s,4.6*s,m.z+Math.cos(a)*14*s);c.fov=46;c.aspect=360/340;c.up.set(0,1,0);c.lookAt(m);c.updateProjectionMatrix();for(const q in G.meshes)G.setFade(G.meshes[q],false);GAME.render()},{L,v});const n=`s${f.length}.png`;await p.screenshot({path:n});f.push(n)}
fs.writeFileSync('mk.py',`from PIL import Image\nfs=${JSON.stringify(f)}\nc=6\nw,h=300,283\no=Image.new('RGB',(w*c,h*((len(fs)+c-1)//c)))\nfor i,x in enumerate(fs): o.paste(Image.open(x).convert('RGB').resize((w,h)),(i%c*w,i//c*h))\no.save('beasts.jpg',quality=82)`);execSync('python3 mk.py');console.log(errs.slice(0,4));await b.close()})()
