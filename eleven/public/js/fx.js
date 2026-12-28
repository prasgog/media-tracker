import * as T from '../lib/three.module.min.js';
// อนุภาคชุดเดียวใช้ร่วมกันทั้งเกม
export function createFx(scene,N=900){
 const p=new Float32Array(N*3),c=new Float32Array(N*4),s=new Float32Array(N),v=new Float32Array(N*3),l=new Float32Array(N),m=new Float32Array(N),g0=new Float32Array(N),z0=new Float32Array(N);let n=0;
 const g=new T.BufferGeometry(),A=(k,a,q)=>{const b=new T.BufferAttribute(a,q);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b},ap=A('position',p,3),ac=A('col',c,4),as=A('sz',s,1);
 const mat=new T.ShaderMaterial({uniforms:{H:{value:400}},transparent:true,depthWrite:false,vertexShader:'attribute vec4 col;attribute float sz;uniform float H;varying vec4 c;void main(){c=col;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(H*.16,sz*projectionMatrix[1][1]*H*.5/max(.1,-q.z));}',fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.3,.05,d)*.6),c.a);\n#include <colorspace_fragment>\n}'});
 const pts=new T.Points(g,mat);pts.frustumCulled=false;const vs=new T.Vector2();pts.onBeforeRender=r=>{mat.uniforms.H.value=r.getDrawingBufferSize(vs).y};pts.renderOrder=5;scene.add(pts);
 const C=new T.Color(),R=()=>Math.random()*2-1;
 const add=(x,y,z,vx,vy,vz,col,sz,life,gr)=>{const i=n;n=(n+1)%N;C.set(col);p.set([x,y,z],i*3);v.set([vx,vy,vz],i*3);c.set([C.r,C.g,C.b,1],i*4);z0[i]=s[i]=sz;l[i]=m[i]=life;g0[i]=gr};
 const rings=[];for(let i=0;i<6;i++){const r=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));r.rotation.x=-Math.PI/2;r.visible=false;r.t=1;scene.add(r);rings.push(r)}let ri=0;
 return{add,
  burst(x,y,z,col,k=16,sp=4){for(let i=0;i<k;i++)add(x,y,z,R()*sp,(R()*.7+.6)*sp,R()*sp,col,.12+Math.random()*.16,.35+Math.random()*.45,-9)},
  trail(x,y,z,col,sz=.3){add(x+R()*.05,y+R()*.05,z+R()*.05,R()*.3,R()*.3+.2,R()*.3,col,sz,.4,0)},
  ring(x,z,col,y=.06){const r=rings[ri=(ri+1)%6];r.position.set(x,y,z);r.material.color.set(col);r.t=0;r.visible=true},
  confetti(x,y,z){for(let i=0;i<5;i++)add(x+R()*5,y,z+R()*5,R()*1.2,-1-Math.random(),R()*1.2,['#ff3b2f','#ffd400','#1aa7ff','#ffffff','#35c56a'][Math.random()*5|0],.13,3.2,-.4)},
  clear(){l.fill(0);s.fill(0);as.needsUpdate=true;rings.forEach(r=>{r.t=1;r.visible=false})},
  update(dt){for(let i=0;i<N;i++){if(l[i]<=0)continue;l[i]-=dt;const j=i*3;v[j+1]+=g0[i]*dt;for(let k=0;k<3;k++)p[j+k]+=v[j+k]*dt;if(p[j+1]<.03&&g0[i]<0){p[j+1]=.03;v[j+1]*=-.3;v[j]*=.6;v[j+2]*=.6}const u=Math.max(0,l[i]/m[i]);c[i*4+3]=Math.min(1,u*2);s[i]=u<=0?0:z0[i]*(.4+.6*u)}
   ap.needsUpdate=ac.needsUpdate=as.needsUpdate=true;for(const r of rings)if(r.visible){r.t+=dt*2.2;r.scale.setScalar(.4+r.t*3.2);r.material.opacity=1-r.t;if(r.t>=1)r.visible=false}}}}
