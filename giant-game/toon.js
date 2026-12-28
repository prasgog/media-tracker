/* เส้นขอบแบบการ์ตูน และแยกสีเรากับยักษ์
   แสงเป็นชั้น: แก้สูตรแสงกลางของ three ที่เดียว ของทุกชิ้นได้แสงสามชั้นเอง ไม่ต้องเปลี่ยนวัสดุ แสงวาบตอนโดนตีจึงยังใช้ได้
   เส้นขอบ: เปลือกกลับด้านรวมทั้งตัวเป็นก้อนเดียว วาดครั้งเดียวต่อตัว ทุกจุดจำว่าอยู่ชิ้นไหน (aS) แล้วอ่านตำแหน่งชิ้นนั้นสดๆ ทุกภาพ
     ชิ้นที่ถูกตัด ซ่อน หรือจางอยู่ ถูกย่อเหลือศูนย์ เส้นขอบจึงหายตามเอง
   เรา: เส้นขาวหนารอบนอกอย่างเดียว (stencil กันเส้นทับตัว) ถ้ามีอะไรบังจะเห็นเงาฟ้าทะลุออกมา */
{ // แสงสามชั้น: มืด กลาง สว่าง (พื้นราบอยู่ชั้นกลางพอดี)
  const k='lights_lambert_pars_fragment', a='float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', s=T.ShaderChunk[k];
  if(s.includes(a)) T.ShaderChunk[k]=s.replace(a,a+' dotNL = .46*smoothstep( .02, .07, dotNL ) + .46*smoothstep( .52, .57, dotNL );'); }
const Toon=(()=>{
  const KIND={ hero:{px:3.2,col:HERO.line,pull:.5}, giant:{px:2.6,col:0x12070f,pull:0}, other:{px:1.5,col:0x1c0f18,pull:0} };
  const MAX=60; // ชิ้นต่อหนึ่งก้อน (3 ช่องต่อชิ้น มือถือให้อย่างน้อย 256 ช่อง)

  /* ── ปุ่มทิศดันออก: เฉลี่ยจุดที่ซ้อนกันให้เป็นจุดเดียว มุมกล่องจะได้ไม่แตก แล้วยืดให้ทุกด้านหนาเท่ากัน ── */
  const soft=new WeakMap(), a=V(),b=V(),c=V(),n=V();
  function smooth(g){ let r=soft.get(g); if(r) return r; const p=g.attributes.position, ix=g.index, N=ix?ix.count:p.count, id=new Uint32Array(p.count), map=new Map(), nn=[], fs=[];
    for(let i=0;i<p.count;i++){ const k=Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3); let j=map.get(k); if(j===undefined){ map.set(k,j=nn.length); nn.push([p.getX(i),p.getY(i),p.getZ(i)]); fs.push([]); } id[i]=j; }
    const idx=[]; for(let i=0;i<N;i+=3){ const t=[0,1,2].map(k=>id[ix?ix.getX(i+k):i+k]); if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2]) continue; a.fromArray(nn[t[0]]); b.fromArray(nn[t[1]]).sub(a); c.fromArray(nn[t[2]]).sub(a); n.crossVectors(b,c); if(n.lengthSq()<1e-16) continue; n.normalize(); idx.push(...t); for(const q of t) if(!fs[q].some(f=>f.dot(n)>.995)) fs[q].push(n.clone()); }
    const pos=new Float32Array(nn.length*3), nor=new Float32Array(nn.length*3); nn.forEach((v,i)=>{ pos.set(v,i*3); n.set(0,0,0); for(const f of fs[i]) n.add(f); if(n.lengthSq()<1e-6) n.copy(fs[i][0]||UP); n.normalize(); let m=1; for(const f of fs[i]) m=Math.min(m,n.dot(f)); n.multiplyScalar(1/Math.max(.5,m)).toArray(nor,i*3); });
    soft.set(g,r={pos,nor,idx}); return r; }

  /* ── วัสดุเส้น ── */
  const VS=(slots,inst)=>`#include <common>
#include <fog_pars_vertex>
uniform float uW,uPull; uniform vec2 uClamp; ${slots?`uniform vec4 uS[${slots*3}]; attribute float aS;`:''} uniform mat4 uRoot;
vec3 un(vec3 v){ return v/max(length(v),1e-6); }
void main(){ vec3 p,d;
${slots?'int i=int(aS+.5)*3; vec4 r0=uS[i],r1=uS[i+1],r2=uS[i+2]; mat3 m=mat3(r0.x,r1.x,r2.x,r0.y,r1.y,r2.y,r0.z,r1.z,r2.z); vec4 q=vec4(position,1.); p=vec3(dot(r0,q),dot(r1,q),dot(r2,q));':'mat4 M=modelMatrix'+(inst?'*instanceMatrix':'')+'; mat3 m=mat3(M); p=(M*vec4(position,1.)).xyz;'}
d=un(m[0])*normal.x+un(m[1])*normal.y+un(m[2])*normal.z; float on=step(1e-5,dot(m[0],m[0]));
vec4 w=uRoot*vec4(p,1.); d=mat3(uRoot)*d; vec4 mvPosition=viewMatrix*w; float z=max(-mvPosition.z,.1);
mvPosition.xyz+=mat3(viewMatrix)*d*clamp(uW*z,uClamp.x,uClamp.y)*on; gl_Position=projectionMatrix*mvPosition;
if(uPull>0.){ vec4 e=projectionMatrix*vec4(mvPosition.xy,min(mvPosition.z+uPull,-.12),1.); gl_Position.z=e.z/e.w*gl_Position.w; }
#include <fog_vertex>
}`;
  const FS=`#include <common>
#include <fog_pars_fragment>
uniform vec3 uC; uniform float uO;
void main(){ gl_FragColor=vec4(uC,uO);
#include <colorspace_fragment>
#include <fog_fragment>
}`;
  function lineMat(k,slots,inst,ray){ const K=KIND[k], hero=k==='hero'; const m=new T.ShaderMaterial({ vertexShader:VS(slots,inst), fragmentShader:hero?FS:FS.replace('void main(){',Cut.pars+'void main(){'+Cut.main), side:T.BackSide, fog:true, transparent:hero, depthWrite:!ray&&!hero, depthFunc:ray?T.GreaterDepth:T.LessEqualDepth,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog), ...(hero?{}:Cut.uni), uW:{value:0}, uPull:{value:ray?.12:K.pull}, uClamp:{value:new T.Vector2(0,ray?0:9)}, uRoot:{value:new T.Matrix4()}, uC:{value:new T.Color(ray?HERO.main:K.col)}, uO:{value:ray?.6:1}, ...(slots?{uS:{value:new Float32Array(slots*12)}}:{})} });
    if(hero){ m.stencilWrite=true; m.stencilRef=1; m.stencilFunc=T.NotEqualStencilFunc; m.stencilZPass=T.ReplaceStencilOp; } m.px=K.px; return m; }
  const begin=(m,cm)=>{ m.uniforms.uW.value=m.px*2*Math.tan(cm.fov*Math.PI/360)/(view.h||400); m.uniformsNeedUpdate=true; };

  const isLine=o=>!!o.material?.isShaderMaterial;
  const lit=o=>o.isMesh&&!o.isInstancedMesh&&!o.gore&&(o.solid||o.material).isMeshLambertMaterial;
  const shown=(o,root)=>{ for(let q=o;q&&q!==root;q=q.parent) if(!q.visible||q.gore) return false; return true; };

  /* ── เปลือกรวมก้อนเดียวของรายชื่อชิ้น ── */
  function hull(list,k,root){ const pos=[], nor=[], sl=[], idx=[]; list.forEach((o,s)=>{ const g=smooth(o.geometry), b0=pos.length/3; o.updateWorldMatrix(true,false); const flip=o.matrixWorld.determinant()<0; for(const x of g.pos) pos.push(x); for(const x of g.nor) nor.push(x); for(let i=0;i<g.pos.length/3;i++) sl.push(s); for(let i=0;i<g.idx.length;i+=3) idx.push(b0+g.idx[i],b0+g.idx[i+(flip?2:1)],b0+g.idx[i+(flip?1:2)]); });
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('aS',new T.Float32BufferAttribute(sl,1)); g.setIndex(idx);
    const h=new T.Mesh(g,lineMat(k,list.length)); line(h); const u=h.material.uniforms.uS.value; h.fill=()=>{ list.forEach((o,s)=>{ const j=s*12; if(!shown(o,root)||o.material.transparent){ u.fill(0,j,j+12); return; } const e=o.matrixWorld.elements; for(let r=0;r<3;r++) for(let q=0;q<4;q++) u[j+r*4+q]=e[q*4+r]; }); };
    h.onBeforeRender=(r,s,cm)=>{ h.fill(); h.material.uniforms.uRoot.value.identity(); begin(h.material,cm); }; return h; }
  const line=h=>{ h.frustumCulled=false; h.castShadow=h.receiveShadow=false; h.matrixAutoUpdate=false; h.renderOrder=1; return h; };

  /* ── ชิ้นซ้ำ: ใช้ตารางตำแหน่งร่วมกับของจริง ── */
  const instG=new WeakMap(), instM={};
  function inst(o,k,own){ let g=instG.get(o.geometry); if(!g){ const s=smooth(o.geometry); g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(s.pos,3)); g.setAttribute('normal',new T.BufferAttribute(s.nor,3)); g.setIndex(s.idx); instG.set(o.geometry,g); g.shared=true; }
    const m=instM[k]??=lineMat(k,0,true), h=new T.InstancedMesh(g,m,0); h.instanceMatrix=o.instanceMatrix; line(h); h.src=o; h.onBeforeRender=(r,s,cm)=>{ h.matrixWorld.copy(o.matrixWorld); begin(m,cm); }; h.count=o.count; (own||scene).add(h); return h; }
  const syncInst=h=>{ const o=h.src; h.count=o.count; h.visible=shown(o,null)&&!o.material.transparent; };

  /* ── ยักษ์ ── */
  function giant(g){ if(g.toon||g.gone) return; const t=g.toon={h:[],i:[],n:0}, ms=[], skip=new Set([...g.weak.map(w=>w.o),...(g.forbid||[]).map(w=>w.o)]); g.group.traverse(o=>{ if(lit(o)&&!skip.has(o)) ms.push(o); });
    for(let i=0;i<ms.length;i+=MAX){ const h=hull(ms.slice(i,i+MAX),'giant',g.group); g.group.add(h); t.h.push(h); } Object.assign(g.ghost,{stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc}); /* แขนขาที่จางไม่ทับตัวเรา */ for(const c of g.chains||[]) t.i.push(inst(c.o,'giant',g.group)); }
  function fing(g){ if(g.fing&&!g.toon.f){ g.toon.f=true; for(const f of g.fing) g.toon.i.push(inst(f.o,'giant',g.group)); } }
  const disp=Giant.prototype.dispose; Giant.prototype.dispose=function(){ const t=this.toon; if(t){ this.toon=null; for(const h of t.h) h.material.dispose(); for(const h of t.i){ h.removeFromParent(); h.dispose(); } this.group.traverse(o=>o.isInstancedMesh&&o.dispose()); for(const m of [this.skin,this.plate,this.ghost,this.hotM]) m?.dispose(); } disp.call(this); };
  /* ตัวปลอมของลิงร้อยเงา: ใช้เปลือกเดียวกับตัวจริง แค่ย้ายที่ เส้นขอบจะได้ไม่เฉลย */
  function ghost(h){ if(h.toon||!h.g.toon) return; h.toon=h.g.toon.h.map(s=>{ const o=line(new T.Mesh(s.geometry,s.material)); o.onBeforeRender=(r,q,cm)=>{ s.fill(); s.material.uniforms.uRoot.value.copy(h.m); begin(s.material,cm); }; h.o.add(o); return o; }); }

  /* ตัวเราต้องวาดหลังยักษ์และฉาก (ลำดับ 2) รอยกันเส้นจึงมีเฉพาะจุดที่เห็นตัวจริง */
  const mark=o=>{ o.renderOrder=2; for(const m of [].concat(o.material)){ m.stencilWrite=true; m.stencilRef=1; m.stencilZPass=T.ReplaceStencilOp; } };
  /* ── เรา: ก้อนหนึ่งต่อชุดอาวุธ เก็บไว้ใช้ซ้ำ ── */
  let sets=new Map(), cur=null, key='';
  function heroKey(){ let k='', i=0; for(const o of P.g.children){ if(isLine(o)) continue; if(o.isGroup&&o.visible) k+=i+','; i++; } return k+i; }
  function hero(){ const k=heroKey(); if(k!==key){ key=k; if(cur) cur.forEach(o=>o.visible=false); cur=sets.get(k); if(!cur){ const ms=[]; for(const c of P.g.children){ if(isLine(c)||c.isGroup&&!c.visible) continue; c.traverse(o=>{ if(lit(o)) ms.push(o); if(o.isMesh&&!isLine(o)) mark(o); }); } mark(P.scarfR.m);
        const h=hull(ms.slice(0,MAX),'hero',P.g), x=line(new T.Mesh(h.geometry,lineMat('hero',Math.min(MAX,ms.length),false,true))); h.renderOrder=6; x.renderOrder=5; /* ถมส่วนที่จมก่อน แล้วค่อยลงเส้นรอบนอก */ x.material.uniforms.uS.value=h.material.uniforms.uS.value; x.onBeforeRender=(r,s,cm)=>{ h.fill(); begin(x.material,cm); }; P.g.add(h,x); cur=[h,x]; sets.set(k,cur); } }
    cur[0].visible=true; cur[1].visible=state==='play'; }

  /* ── ของอื่น: บ้าน เสา ชาวบ้าน ม้า เส้นบางสีเข้ม ── */
  let world=null; const extra=[];
  function rest(){ world=[...World.ink,...Horse.ink].map(o=>inst(o,'other')); }
  function add_(root,kind='other'){ const out=[]; root.updateWorldMatrix(true,true); const ms=[]; if(root.isInstancedMesh) out.push(inst(root,kind,root.parent||scene)); else { root.traverse(o=>{ if(lit(o)) ms.push(o); else if(o.isInstancedMesh&&!isLine(o)) out.push(o); }); out.splice(0,out.length,...out.map(o=>inst(o,kind,root))); for(let i=0;i<ms.length;i+=MAX){ const h=hull(ms.slice(i,i+MAX),kind,root); if(kind==='hero') h.renderOrder=6; root.add(h); out.push(h); } if(kind==='hero') ms.forEach(mark); }
    extra.push({root,out}); return out; }
  const free=e=>{ for(const h of e.out){ h.removeFromParent(); if(h.src) h.dispose(); else { h.geometry.dispose(); h.material.dispose(); } } };

  return { KIND, add:add_, get hulls(){ return {hero:sets.size,extra:extra.length,world:world?.length||0}; },
    setup(){ if(!world) rest(); this.t=0; this.update(0); },
    update(rdt){ if(!P||!G) return; const l=Pack.list?.length?Pack.list:[G]; for(const g of l){ giant(g); fing(g); } for(const g of Pack.down||[]) if(g.toon) g.toon.i.forEach(syncInst); for(const g of l) g.toon?.i.forEach(syncInst); if(G&&!G.toon&&!G.gone) giant(G); for(const h of Pack.ghosts||[]) ghost(h); hero(); world.forEach(syncInst);
      for(const p of Gore.props) if(p.big&&!p.ink){ p.ink=true; add_(p.root,'giant'); }
      for(const e of extra) for(const h of e.out) if(h.src) syncInst(h);
      if((this.t=(this.t||0)-rdt)<=0){ this.t=1; for(let i=extra.length-1;i>=0;i--){ let q=extra[i].root; while(q.parent) q=q.parent; if(q!==scene) free(extra.splice(i,1)[0]); } } } };
})();
