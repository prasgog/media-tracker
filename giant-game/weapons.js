/* อาวุธ 5 แบบ: ดีคนละงาน ขยับนิ้วไม่เหมือนกัน และท่าอัลติ */
const Weapons={ def:{}, owned:new Set(['axe']), setup(){}, update(dt){}, set(id){ P.weapon=id; }, gesture(type,data){ return false; } };
Player.prototype.weapon='axe'; Player.prototype.can=function(x){ return x==='sling'?level>=2:x==='gear'?level>=3:x==='god'?level>=4:x==='run'?level>=1:false; };
