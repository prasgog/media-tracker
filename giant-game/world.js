/* โลก: หมู่บ้าน ชาวบ้าน เสาพังได้ ถ้ำ ระเบิด */
const World={ houses:[], total:0, folk:0, folkTotal:0, center:V(0,0,-70), cave:{pos:V(0,0,95),out:V(0,0,-1),closed:false,support:V(0,8,95),hitSupport(){}},
  setup(L){}, update(dt,play){}, alive(){ return this.houses.filter(h=>h.alive).length; }, targets(){ return []; },
  hitPillar(p,dmg,dir){}, blast(pos,r,power,dir){ FX.ring(pos,.5,r*1.5,.5,0xfff0d0); }, line(a,b,r,power){} };
