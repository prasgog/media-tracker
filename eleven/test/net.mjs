// node test/net.mjs [host]
import assert from 'node:assert/strict';
const host=process.argv[2]||'127.0.0.1:8787';globalThis.location={protocol:'http:',host};
const{Lobby,Room}=await import('../public/js/net.js');
const box=()=>{const q=[],w=[];return{put:x=>w.length?w.shift()(x):q.push(x),get:()=>q.length?Promise.resolve(q.shift()):new Promise((r,j)=>{const t=setTimeout(()=>j(new Error('timeout')),5000);w.push(x=>{clearTimeout(t);r(x)})})}};
const until=async(b,f)=>{for(;;){const x=await b.get();if(f(x))return x}};
const cl=n=>{const b={list:box(),inv:box(),dec:box(),match:box()};b.l=new Lobby(n,{onList:b.list.put,onInvite:b.inv.put,onDeclined:()=>b.dec.put(1),onMatch:b.match.put});return b};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const A=cl('  <b>เอ'),B=cl('ชื่อยาวมากเกินสิบสองตัว');
const la=await until(A.list,l=>l.length===1),lb=await until(B.list,l=>l.length===1);assert.equal([...la[0].name].length,12);assert(!lb[0].name.includes('<'));console.log('ok presence',la[0].name,'|',lb[0].name);
B.l.accept(lb[0].id);await B.dec.get();console.log('ok accept without invite refused');
A.l.invite(la[0].id);A.l.invite(la[0].id);const i=await B.inv.get();B.l.decline(i.id);await A.dec.get();console.log('ok invite/decline');
await wait(1600);A.l.invite(la[0].id);const j=await B.inv.get();B.l.accept(j.id);const ma=await A.match.get(),mb=await B.match.get();assert.deepEqual([ma.role,mb.role,ma.room],[0,1,mb.room]);await until(A.list,l=>l[0]?.busy);console.log('ok match+busy');
const rm=(m)=>{const b={open:box(),msg:box(),bin:box(),bye:box()};b.r=new Room(m.room,m.role,{onOpen:()=>b.open.put(1),onMsg:b.msg.put,onBin:b.bin.put,onBye:()=>b.bye.put(1)});return b};
const a=rm(ma),b=rm(mb);await Promise.all([a.open.get(),b.open.get()]);a.r.send({k:'hi',n:1});assert.deepEqual(await b.msg.get(),{k:'hi',n:1});b.r.bin(new Int16Array([1,-2,3]).buffer);assert.deepEqual([...new Int16Array(await a.bin.get())],[1,-2,3]);console.log('ok relay text+binary');
b.r.close();await a.bye.get();console.log('ok bye');
A.l.free();await until(B.list,l=>l[0]&&!l[0].busy);B.l.close();await until(A.list,l=>l.length===0);A.l.close();console.log('ok free+leave');
const h=await fetch(`http://${host}/js/net.js`);assert.equal(h.status,200);console.log('ok static',h.headers.get('content-type'));process.exit(0);
