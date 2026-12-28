/* ยักษ์หลายตัวพร้อมกัน: พี่น้อง แฝด แยกร่าง หมอก ภาพลวงตา */
const Pack={ list:[], setup(){ this.list=[G]; }, update(dt){}, each(fn){ const g=G; for(const x of this.list){ G=x; fn(x); } G=g; } };
