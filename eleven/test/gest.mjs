import {classify} from '../public/js/input.js';import {GEST} from '../public/js/moves.js';
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,N=()=>R()+R()+R()-1.5,V={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]};
function mk(poly,ms,H){const d=[0];for(let i=1;i<poly.length;i++)d.push(d[i-1]+Math.hypot(poly[i][0]-poly[i-1][0],poly[i][1]-poly[i-1][1]));const n=Math.max(6,ms/12|0),o=[];for(let i=0;i<=n;i++){const u=i/n*d.at(-1);let k=1;while(k<d.length-1&&d[k]<u)k++;const f=(u-d[k-1])/(d[k]-d[k-1]||1);o.push({x:600+poly[k-1][0]+(poly[k][0]-poly[k-1][0])*f+N()*H*.004,y:300+poly[k-1][1]+(poly[k][1]-poly[k-1][1])*f+N()*H*.004,t:i/n*ms})}return o}
function key(k,H){const S=H*(.17+R()*.25),tilt=N()*.17;let q=[[0,0]];
 if(k[0]==='O'){const m=k.startsWith('OO')?2:1,s=k.endsWith('+')?1:-1,tot=m*(330+R()*70)*Math.PI/180,a0=R()*6.28,ax=.8+R()*.4;q=[];for(let i=0;i<=60;i++){const a=a0+s*tot*i/60;q.push([Math.cos(a)*S*.5*ax,Math.sin(a)*S*.5])}return q}
 const n=k===k.toLowerCase()?1:0,sc=n?H*(.07+R()*.1):k.length===1?H*(.24+R()*.25):S;for(const c of k.toUpperCase()){const[x,y]=V[c],l=sc*(k.length>1?.8+R()*.4:1),t=tilt+(k.length>1?N()*.14:0),b=q.at(-1);const X=x*Math.cos(t)-y*Math.sin(t),Y=x*Math.sin(t)+y*Math.cos(t);q.push([b[0]+X*l,b[1]+Y*l])}
 // ลบเหลี่ยมมุม
 if(q.length>2){const o=[q[0]];for(let i=1;i<q.length-1;i++){const a=q[i-1],b=q[i],c=q[i+1],f=.12;const A=[b[0]+(a[0]-b[0])*f,b[1]+(a[1]-b[1])*f],C=[b[0]+(c[0]-b[0])*f,b[1]+(c[1]-b[1])*f];for(let j=0;j<=4;j++){const u=j/4;o.push([(1-u)**2*A[0]+2*u*(1-u)*b[0]+u*u*C[0],(1-u)**2*A[1]+2*u*(1-u)*b[1]+u*u*C[1]])}}o.push(q.at(-1));q=o}return q}
let ok=0,all=0;const bad={};const chk=(n,g,w)=>{all++;if(g)ok++;else{(bad[n]??={})[w]=(bad[n][w]||0)+1}};
for(const H of[320,390,430,800])for(let i=0;i<120;i++){
 for(const k in GEST){const r=classify(mk(key(k,H),(130+R()*220)*Math.max(1,k.length),H),H);chk(k,r.k===k,r.k||r.g)}
 const l=H*(.2+R()*.35),a=N()*.45,c=(R()*2-1)*.24,q=[];for(let j=0;j<=20;j++){const u=j/20,b=-c*l*4*u*(1-u);q.push([Math.sin(a)*l*u+Math.cos(a)*b,-Math.cos(a)*l*u+Math.sin(a)*b])}
 const s=classify(mk(q,100+R()*250,H),H);chk('shoot',s.g==='shoot'&&(Math.abs(c)<.09||Math.sign(s.c)===Math.sign(c)),s.k||s.g+s.c);
 const th=classify(mk([[0,0],[N()*.02*H,-H*(.06+R()*.07)]],90,H),H);chk('through',th.g==='through',th.k||th.g);chk('tap',classify(mk([[0,0],[2,1]],70,H),H).g==='tap','x')}
console.log((ok/all*100).toFixed(2)+'%',ok,'/',all);console.log(bad);if(ok/all<.97)process.exit(1);
await import('../public/js/audio.js').then(m=>{m.sfx('kick');m.crowd(.5);m.unlock()});
