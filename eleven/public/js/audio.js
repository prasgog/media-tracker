let A,out,nb,cg,cf,lv=0;const safe=f=>{try{f()}catch{}};
export function unlock(){safe(()=>{if(A){if(A.state!=='running')A.resume();return}const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;A=new C;A.resume();const k=A.createDynamicsCompressor();out=A.createGain();out.gain.value=.7;out.connect(k).connect(A.destination);
 nb=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 cg=A.createGain();cg.gain.value=0;cf=A.createBiquadFilter();cf.type='bandpass';cf.frequency.value=500;cf.Q.value=.6;cg.connect(out);cf.connect(cg);for(const r of[.61,.83]){const s=A.createBufferSource();s.buffer=nb;s.loop=true;s.playbackRate.value=r;s.connect(cf);s.start()}
 const l=A.createOscillator(),lg=A.createGain();l.frequency.value=.23;lg.gain.value=110;l.connect(lg).connect(cf.frequency);l.start();crowd(lv)})}
export function crowd(l){lv=Math.max(0,Math.min(1,l));if(!A)return;safe(()=>{const t=A.currentTime;cg.gain.setTargetAtTime(lv?.03+lv*.34:0,t,.35);cf.frequency.setTargetAtTime(430+lv*650,t,.4)})}
const env=(t,d,v,at=.004)=>{const g=A.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(out);return g};
const tone=(f,f2,d,v,type='sine',w=0,at)=>{const t=A.currentTime+w,o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(env(t,d,v,at));o.start(t);o.stop(t+d+.02)};
const noise=(f,f2,d,v,type='bandpass',q=1,w=0,at)=>{const t=A.currentTime+w,s=A.createBufferSource(),b=A.createBiquadFilter();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+d);s.connect(b).connect(env(t,d,v,at));s.start(t,Math.random());s.stop(t+d+.02)};
const wh=(w,d)=>{const t=A.currentTime+w,g=env(t,d,.13,.015);for(const f of[2350,2480]){const o=A.createOscillator(),m=A.createOscillator(),mg=A.createGain();o.type='square';o.frequency.value=f;m.frequency.value=38;mg.gain.value=130;m.connect(mg).connect(o.frequency);const q=A.createGain();q.gain.value=.35;o.connect(q).connect(g);o.start(t);m.start(t);o.stop(t+d);m.stop(t+d)}};
const S={
 kick(){tone(190,55,.14,.7);noise(1800,500,.05,.35)},
 bigkick(){tone(240,34,.38,1);noise(3200,250,.2,.7,'lowpass');tone(900,90,.12,.3,'triangle')},
 pass(){tone(230,90,.09,.42);noise(1500,700,.03,.18)},
 whistle(){wh(0,.5)},whistle3(){wh(0,.28);wh(.4,.28);wh(.8,1)},
 net(){noise(4200,1400,.38,.42,'bandpass',.8);noise(2600,900,.25,.2,'bandpass',1,.09)},
 wall(){tone(130,70,.16,.5,'triangle');noise(700,300,.1,.3)},
 tackle(){noise(900,240,.2,.5,'lowpass');tone(150,60,.12,.45)},
 trick(){noise(1200,4200,.13,.22,'bandpass',2);tone(720,1250,.1,.12,'triangle')},
 whoosh(){noise(300,2800,.42,.5,'bandpass',1.4,0,.2)},
 impact(){tone(120,26,.8,1);noise(5000,120,.6,.8,'lowpass');tone(60,30,1,.6,'sawtooth')},
 charge(){tone(70,520,.95,.26,'sawtooth',0,.7);noise(300,5000,.95,.24,'bandpass',3,0,.8)},
 coin(){tone(2900,2850,.7,.16);tone(4350,4300,.5,.1);tone(6100,6050,.3,.06)},
 step(){noise(420,200,.05,.14,'lowpass')},
 ui(){tone(620,930,.08,.2,'triangle')},
 save(){noise(1100,300,.13,.6);tone(210,70,.18,.6);tone(880,1320,.25,.1,'triangle',.04)},
};
export function sfx(n){if(A&&A.state==='running'&&S[n])safe(S[n])}
