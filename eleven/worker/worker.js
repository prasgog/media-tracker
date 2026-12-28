import {DurableObject} from 'cloudflare:workers';
const J=JSON.stringify,send=(w,m)=>{try{w.send(typeof m==='string'?m:J(m))}catch{}},PING=()=>new WebSocketRequestResponsePair('ping','pong');
const clean=n=>[...String(n||'').normalize('NFC').replace(/[\p{C}\p{Z}<>&"'`]+/gu,' ').trim()].slice(0,12).join('')||'ผู้เล่น';
const up=(ctx,tags)=>{const[a,b]=Object.values(new WebSocketPair());ctx.acceptWebSocket(b,tags);return[new Response(null,{status:101,webSocket:a}),b]};

// ล็อบบี้: ใครออนไลน์ + คำเชิญ
export class Hub extends DurableObject{
 constructor(c,e){super(c,e);c.setWebSocketAutoResponse(PING())}
 fetch(r){if(this.ctx.getWebSockets().length>=200)return new Response('full',{status:503});
  const id=crypto.randomUUID().slice(0,8),[res,w]=up(this.ctx,[id]);w.serializeAttachment({id,name:clean(new URL(r.url).searchParams.get('name')),busy:false,at:Date.now(),inv:null,last:0});send(w,{t:'me',id});this.list();return res}
 live(skip){const now=Date.now();return this.ctx.getWebSockets().filter(w=>{if(w===skip||w.readyState!==1)return false;const a=w.deserializeAttachment(),seen=Math.max(a.at,+this.ctx.getWebSocketAutoResponseTimestamp(w)||0);if(now-seen<60000)return true;try{w.close(4000,'idle')}catch{}return false})}
 list(skip){const l=this.live(skip),u=l.map(w=>{const{id,name,busy}=w.deserializeAttachment();return{id,name,busy}});for(const w of l)send(w,{t:'list',u})}
 webSocketMessage(w,m){if(typeof m!=='string'||m.length>4096)return w.close(1009,'size');let d;try{d=JSON.parse(m)}catch{return}if(!d||typeof d!=='object')return;
  const a=w.deserializeAttachment(),now=Date.now(),o=typeof d.id==='string'&&d.id!==a.id&&this.ctx.getWebSockets(d.id)[0],b=o&&o.deserializeAttachment();
  if(d.t==='rename'){if(now-a.last<500)return;a.name=clean(d.name);a.last=now;w.serializeAttachment(a);this.list()}
  else if(d.t==='free'){if(!a.busy)return;a.busy=false;w.serializeAttachment(a);this.list()}
  else if(d.t==='invite'){if(now-a.last<1500||a.busy)return;a.last=now;a.inv=null;if(!b||b.busy){w.serializeAttachment(a);return send(w,{t:'declined'})}a.inv={id:b.id,at:now};w.serializeAttachment(a);send(o,{t:'invite',id:a.id,name:a.name})}
  else if(d.t==='decline'){if(b?.inv?.id===a.id){b.inv=null;o.serializeAttachment(b);send(o,{t:'declined'})}}
  else if(d.t==='accept'){if(!b||b.inv?.id!==a.id||now-b.inv.at>60000||a.busy||b.busy)return send(w,{t:'declined'});
   a.busy=b.busy=true;a.inv=b.inv=null;w.serializeAttachment(a);o.serializeAttachment(b);const room=crypto.randomUUID();send(o,{t:'match',room,role:0,foe:a.name});send(w,{t:'match',room,role:1,foe:b.name});this.list()}}
 webSocketClose(w){try{w.close()}catch{}this.list(w)}
 webSocketError(w){this.list(w)}
}

// ห้องแข่ง: ส่งต่อข้อมูลระหว่างสองคน
export class Room extends DurableObject{
 constructor(c,e){super(c,e);this.n=new Map}
 fetch(r){const role=new URL(r.url).searchParams.get('r')==='1'?'1':'0';for(const o of this.ctx.getWebSockets(role))try{o.serializeAttachment(1);o.close(4001,'replaced')}catch{}
  const[res,w]=up(this.ctx,[role]),o=this.foe(w);if(o){send(w,{_:'open'});send(o,{_:'open'})}return res}
 foe(w){const r=this.ctx.getTags(w)[0]==='1'?'0':'1';return this.ctx.getWebSockets(r).find(x=>x.readyState===1)}
 webSocketMessage(w,m){if((m.byteLength??m.length)>4096)return w.close(1009,'size');const s=Date.now()/1000|0,q=this.n.get(w);if(q?.s===s){if(++q.c>120)return}else this.n.set(w,{s,c:1});const o=this.foe(w);if(o)try{o.send(m)}catch{}}
 webSocketClose(w){this.n.delete(w);if(!w.deserializeAttachment()){const o=this.foe(w);o&&send(o,{_:'bye'})}try{w.close()}catch{}}
 webSocketError(w){this.webSocketClose(w)}
}

const TYPE={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',css:'text/css;charset=utf-8',json:'application/json',png:'image/png',svg:'image/svg+xml',ico:'image/x-icon',webmanifest:'application/manifest+json'};
export default{async fetch(r,env){const u=new URL(r.url),p=u.pathname,m=p.match(/^\/room\/([0-9a-f-]{36})$/);
 if(p==='/ws'||m){if(r.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('websocket only',{status:426});const o=r.headers.get('Origin');if(o&&o!==u.origin)return new Response('origin',{status:403});
  const ns=m?env.ROOM:env.HUB;return ns.get(ns.idFromName(m?m[1]:'hub'),{locationHint:'apac'}).fetch(r)}
 if(r.method!=='GET'&&r.method!=='HEAD')return new Response(null,{status:405});
 if(env.ASSETS)return env.ASSETS.fetch(r);
 const f=p==='/'?'index.html':p.slice(1),x=f.match(/^(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)*\.(\w+)$/);if(!x||!TYPE[x[1]])return new Response('404',{status:404});
 const g=await fetch(`https://raw.githubusercontent.com/prasgog/media-tracker/${env.REF}/eleven/public/${f}`,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':86400,'400-599':0}}});
 if(!g.ok)return new Response('not found',{status:g.status===404?404:502});
 return new Response(g.body,{headers:{'content-type':TYPE[x[1]],'cache-control':f.startsWith('lib/')?'public,max-age=86400':'public,max-age=60','x-content-type-options':'nosniff'}})}};
