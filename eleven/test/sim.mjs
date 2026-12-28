// บอตเจอบอต: ดูว่าเกมไหลจริง ไม่ค้าง
import {Sim} from '../public/js/sim.js';let G=[0,0],S={},stuck=0;const N=+process.argv[2]||20;
for(let m=0;m<N;m++){const s=new Sim(null,[false,false]);let end=0,ls=0,lx=0,lz=0;for(let i=0;i<60*400&&!end;i++){s.step(1/60);for(const e of s.ev){const k=e.k==='sfx'?'':e.k+(e.u?':'+e.u+(e.save||''):'');if(k)S[k]=(S[k]||0)+1;if(e.k==='goal')s.kick(1-e.t);if(e.k==='ult')s.ultDone();if(e.k==='end')end=1}s.ev=[];const b=s.b;for(const p of s.p)if(!isFinite(p.x+p.z+p.yaw)||!isFinite(b.x+b.y+b.z))throw Error('NaN');if(Math.hypot(b.x-lx,b.z-lz)>.5){lx=b.x;lz=b.z;ls=0}else if(++ls===300){stuck++;console.log('stuck',b.own,b.x,b.z,s.p[b.own]?.act)}
 if(i%60===0){const o=Sim.unpack(s.pack(i));if(Math.abs(o.b.x-b.x)>.02)throw Error('pack')}}if(!end)console.log('no end',s.clock);G[0]+=s.score[0];G[1]+=s.score[1]}
console.log('ประตูเฉลี่ย',G.map(x=>x/N),'ค้าง',stuck);for(const k in S)console.log(k,(S[k]/N).toFixed(1))
