// นักเตะ 11 คน (ทั้งสองทีมใช้ชุดเดียวกัน)
// st: ความเร็ว แรงยิง เลี้ยง ป้องกัน (0-1) · tube/pip: ได้หลอด/จุดจากอะไรมากเป็นพิเศษ
const c=(n,name,h,skin,hair,hc,eye,st,tube,pip,ult,cel,base)=>({n,name,h,skin,hair,hc,eye,st,tube,pip,ult,cel,base});
export const R=[
 c(1,'ภูผา',1.09,0xd99a6c,'buzz',0x2a2433,'#c8862b',[.45,.6,.3,.95],{save:2,pass:1.2},{save:2,time:1.4},{name:'หัตถ์ยักษ์',type:'save',fx:'hand',a:0xffb300,b:0xff5a00},'coldarms',[0,-40]),
 c(2,'วายุ',.98,0xf0c29a,'swept',0x3fd0a8,'#12a07a',[.86,.5,.6,.72],{run:2.4},{tackle:1.8},{name:'มหาวาตะ',type:'tackle',fx:'tornado',a:0x5dffd0,b:0x009e7a},'plane',[-17,-24]),
 c(3,'ขุนเขา',1.08,0xa86a42,'dread',0x1d1512,'#7a4a1e',[.5,.62,.35,.95],{tackle:2.2},{time:2},{name:'กำแพงศิลา',type:'tackle',fx:'wall',a:0xffd08a,b:0x9a5a20},'robot',[-6,-28]),
 c(4,'คชา',1.1,0xc98a5a,'mohawk',0xf2f2f2,'#4d5a70',[.55,.8,.35,.92],{tackle:1.8,run:1.4},{tackle:1.6},{name:'คชสารสะท้านดิน',type:'tackle',fx:'elephant',a:0xe6edff,b:0x5c7cff},'baby',[6,-28]),
 c(5,'ศร',1.0,0xe3ab7d,'band',0x5a2d14,'#b3261e',[.8,.98,.5,.7],{shoot:2,run:1.4},{pass:1.8},{name:'ศรทะลุฟ้า',type:'shoot',fx:'arrow',a:0xfff27a,b:0xff2f2f},'camera',[17,-24]),
 c(6,'ธาร',1.02,0xf2c8a4,'bowl',0x2450c8,'#1f6fe0',[.65,.6,.6,.85],{tackle:1.6,pass:1.5},{pass:1.6,tackle:1.3},{name:'คลื่นสมุทร',type:'tackle',fx:'wave',a:0x7fe9ff,b:0x005bff},'heart',[0,-14]),
 c(7,'เงา',.96,0xefc6a8,'long',0x1a1626,'#8e3bff',[.92,.6,.95,.35],{trick:2.4},{run:2,trick:1.2},{name:'เงาเก้าร่าง',type:'dribble',fx:'clones',a:0xc27aff,b:0x4a00c8},'mask',[-17,8]),
 c(8,'นาคิน',1.01,0xd8a070,'bun',0x0f5a3a,'#1fae5a',[.68,.82,.78,.6],{pass:2.2},{pass:2},{name:'นาคราชคลุ้มคลั่ง',type:'shoot',fx:'naga',a:0x7dff9a,b:0x00864a},'meditate',[-7,-4]),
 c(9,'เพลิง',1.04,0xe8b083,'spiky',0xff4a1c,'#ff6a00',[.84,.97,.72,.3],{shoot:2.4,trick:1.2},{shoot:2,run:1.4},{name:'ครุฑเพลิง',type:'shoot',fx:'garuda',a:0xffd24a,b:0xff2a00},'siuu',[0,14]),
 c(10,'จันทร์',.97,0xf6d3b8,'pony',0xe8e2ff,'#5a6bff',[.76,.86,.96,.4],{pass:1.6,trick:1.6},{time:1.6,trick:1.4},{name:'จันทร์เสี้ยว',type:'shoot',fx:'moon',a:0xe6e9ff,b:0x5a6bff},'sky',[7,0]),
 c(11,'ฟ้า',.95,0xb97a4e,'afro',0x35203a,'#00a8e8',[1,.68,.88,.3],{run:2.4,trick:1.3},{trick:2.2},{name:'อสนีบาต',type:'dribble',fx:'bolt',a:0xfff9a0,b:0x00b7ff},'samba',[17,8]),
];
export const KITS=[['#e8202a','#ffffff'],['#1257e6','#ffffff'],['#ffd000','#1a8f3c'],['#ffffff','#15171f'],['#15171f','#ff5a1f'],['#7a1fd0','#ffd84a'],['#ff7a00','#1b2a6b'],['#6fd0ff','#ffffff'],['#0f8a4a','#ffffff'],['#ff5fa8','#1b1b28']];
export const LV=x=>Math.min(20,1+Math.floor(Math.sqrt((x||0)/25)));
