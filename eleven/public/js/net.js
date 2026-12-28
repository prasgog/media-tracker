const base=()=>(location.protocol==='https:'?'wss://':'ws://')+location.host,call=(h,k,...a)=>h[k]&&h[k](...a);
// ล็อบบี้ (ต่อใหม่เองเมื่อหลุด) · เรียก free() เมื่อกลับจากแข่ง
export class Lobby{
 constructor(name,h={}){this.name=name;this.h=h;this.id=null;this.n=0;this.open()}
 open(){let w;try{w=this.w=new WebSocket(base()+'/ws?name='+encodeURIComponent(this.name))}catch{this.w={readyState:3,close(){}};return}let seen=Date.now();
  w.onopen=()=>{this.n=0;call(this.h,'onState',true);this.p=setInterval(()=>{if(Date.now()-seen>35000)return w.close();w.send('ping')},12000)};
  w.onmessage=e=>{seen=Date.now();if(e.data==='pong')return;const d=JSON.parse(e.data),h=this.h;if(d.t==='me')this.id=d.id;else if(d.t==='list')call(h,'onList',d.u.filter(x=>x.id!==this.id));else if(d.t==='invite')call(h,'onInvite',{id:d.id,name:d.name});else if(d.t==='declined')call(h,'onDeclined');else if(d.t==='match')call(h,'onMatch',{room:d.room,role:d.role,foe:d.foe})};
  w.onclose=()=>{clearInterval(this.p);if(this.dead)return;call(this.h,'onState',false);this.r=setTimeout(()=>this.open(),Math.min(8000,500*2**this.n++))}}
 tx(o){if(this.w.readyState===1)this.w.send(JSON.stringify(o))}
 rename(n){this.name=n;this.tx({t:'rename',name:n})}
 invite(id){this.tx({t:'invite',id})}
 accept(id){this.tx({t:'accept',id})}
 decline(id){this.tx({t:'decline',id})}
 free(){this.tx({t:'free'})}
 close(){this.dead=true;clearTimeout(this.r);clearInterval(this.p);this.w.close()}
}
// ห้องแข่ง: role 0 = คนเชิญ (คุมเกม), 1 = คนรับ
export class Room{
 constructor(id,role,h={}){this.role=role;this.h=h;const w=this.w=new WebSocket(base()+`/room/${id}?r=${role}`);w.binaryType='arraybuffer';let seen=Date.now();
  this.p=setInterval(()=>{if(Date.now()-seen>15000)return this.bye();if(w.readyState===1)w.send('{"_":"hb"}')},3000);
  w.onmessage=e=>{seen=Date.now();if(typeof e.data!=='string')return call(h,'onBin',e.data);const d=JSON.parse(e.data);if(!d._)return call(h,'onMsg',d);if(d._==='open'&&!this.on){this.on=true;call(h,'onOpen')}else if(d._==='bye')this.bye()};
  w.onclose=()=>this.bye()}
 bye(){if(this.dead)return;this.close();call(this.h,'onBye')}
 send(o){if(this.w.readyState===1)this.w.send(JSON.stringify(o))}
 bin(b){if(this.w.readyState===1&&this.w.bufferedAmount<65536)this.w.send(b)}
 close(){this.dead=true;clearInterval(this.p);this.w.close()}
}
