# ศึกเจ้าพระยา — ความจำและแบบแปลน

## สิ่งที่เจ้าของสั่ง (ห้ามหลุด)
- เจ้าของเขียนโค้ดไม่เป็น: ตอบไทย สั้น คำง่าย ทำเองทั้งหมด
- เกมนำทัพไทยโบราณสมมุติ แนวพระนเรศวร เล่นบนเว็บมือถือ แนวนอน สลับบุคคลที่ 1/3 เดินเท้า/ม้า/ช้าง
- เล่นทีละหน่วย แพ้หรือชนะก็ไปต่อ ผลกระทบหน่วยอื่น จบด้วยรวมทัพ
- สู้หนักสมจริง: ห้ามกดรัวแล้วชนะ ห้ามมีเลขดาเมจ ต้องปัด หลอก หาช่องเกราะแล้วแทง ยากหน่อย
- แขนขาหลุด หัวหลุด หยิบหัวไปหยามศัตรูได้
- เดินไกล หาน้ำ ล่าสัตว์ ตั้งค่าย โดนลอบตี หักหลัง เมืองโดนเผา คนหนีตาย ช่วยสนม เลือกกบฏหรือภักดี
- เควสต์ย่อยระหว่างทาง มีคนขอให้ช่วย มีทางเลือกปั่นๆ แบบ GTA
- ตัววรรณคดี: ขวานฟ้าหน้าดำ สังข์ทอง/เจ้าเงาะ ผีเสื้อสมุทร ทศกัณฐ์ (ต่อไป: หนุมาน ขุนแผน ชาละวัน พระอภัยมณี)
- เกมเต็มต้องเล่นได้นาน **วิธีทำ: ชิ้นเล็กที่มีครบทุกระบบอย่างละนิด → เจ้าของเทสผ่าน → ค่อยขยาย**
- ใช้ผู้ช่วย (subagent) เท่าที่คุ้ม ตรวจงานตัวเองทุกครั้ง

## เทคนิค
Plain ES modules, no build step, no minifying, no external requests, no image/audio files (procedural only).
three r180 in `vendor/`, import map in index.html: `three`, `three/utils` (= BufferGeometryUtils).
Units metres, Y up. Heading h: forward = (sin h, 0, cos h); model at rotation.y=0 faces +Z; its RIGHT hand is at -X.
Target: mid-range phone, 30+ fps, ~30 humans on screen, <500 draw calls. No shadow maps (blob shadows). Look: stylised low-poly, flat shaded, rich Thai colours, readable silhouettes. Period: Ayutthaya.

### js/models.js
`createHuman(opts) -> rig`
 opts `{role, armor:{head,torso,arms,legs}, weapon, shield, scale, seed, team}`; armor level 0 bare/cloth, 1 leather/quilted, 2 lacquer+metal plates (visibly different).
 roles: hero soldier officer villager woman oldman concubine king monk axe(ขวานฟ้าหน้าดำ: black-faced huge axe fighter) ngo(เจ้าเงาะ: dark, curly hair, red cloth, staff) sang(พระสังข์: golden skin) samut(ผีเสื้อสมุทร: giant sea ogress, wild hair, fangs) thotsakan(ทศกัณฐ์: green, stacked faces and tall crown).
 weapon: none sword twin spear ngao axe club bow. team: ally(red/gold) enemy(indigo/dark) neutral.
 rig = {
  root:Group (origin at feet), height, scale,
  parts:{pelvis,torso,head,armL,armR,foreL,foreR,thighL,thighR,shinL,shinR} pivot Groups in a real joint hierarchy; each has ONE merged vertex-coloured Mesh. All share one material; geometry cached by variant. Weapon mesh in foreR hand, shield in foreL (`rig.weapon`, `rig.shield`, `rig.weaponTip` Object3D).
  armorMeshes:{head,torso,arms:[..],legs:[..]} separate meshes so armour can come off; `rig.dropArmor(zone)` hides them and returns a detached world-space Group to throw (or null).
  gaps:{neck,neckBack,armpitL,armpitR,elbowL,elbowR,groin,kneeBackL,kneeBackR,eye} Object3D anchors on the right part at the surface.
  sever(part) part = head|armL|armR|foreL|foreR|thighL|thighR|shinL|shinR -> detached world-space Group whose ORIGIN IS THE LIMB'S CENTRE (weapon/shield comes with a hand arm), red stump cap on both sides, original hidden; null if already gone. `rig.severed` Set.
  setEye(bool) hide head for first person.
  pose(p,dt) smooth procedural animation. p={action,dir,t,speed(m/s),side(-1..1 strafe),mounted:false|'horse'|'elephant'}.
   action: idle guard windup strike thrustWindup thrust recover stagger down(on back, alive, kicking weakly) dead kneel(begging) cower run_panic aimBow holdHead(raises left hand holding something) work taunt
   dir: up left right down = side the weapon comes FROM, seen by its owner (windup up = weapon high over head; right = cocked at owner's right; down = low). MUST be readable at 4 m on a phone. t = 0..1 progress in the action; strike sweeps through to the opposite side. Walk/run blend from speed works under upper-body actions. Missing legs/arms must still look OK.
  dispose() }
`createHorse(o)`, `createElephant({team,armored,howdah})` -> {root, seat:Object3D, height, pose({speed,action,t},dt)} action: idle move rear push fall. ช้างศึก with tusks, cloth, bells. Feet on ground at root origin.
`createAnimal('deer'|'boar'|'chicken'|'buffalo'|'monkey')` -> {root,pose({speed,action:'idle|move|dead'},dt)}
`createBoat({team,length})` -> {root, deckY, halfW, halfL} war barge with carved prow, oars; `pose(dt,speed)`.
`createProp(name)`: tent campfire waterjar cart cage drum flag headpole meat arrow rock_pile -> Group

### js/world.js
`createWorld(name, {quality:0|1}) -> world` names forest hill river city plain
 {group, size(half extent), heightAt(x,z), obstacles:[{x,z,r}], inWater(x,z), points:{}, sky:{...}, update(dt,t,camPos), setNight(k 0..1), addFire(x,y,z,size)->{remove()}, lights added to group, dispose()}. Sets nothing on scene except via `world.apply(scene, renderer)` (fog, background).
 points {x,z}: forest: start stream deer oldman prank camp ambushA ambushB exit (a walking trail winds start→oldman→stream→deer→prank→camp→exit, about 260 m). hill: start hermit camp(enemy palisade on hilltop, 2 gates: gateA front, gateB hidden back) gateA gateB store. river: start dock sea lair(open water; player boat stays on water) wreck. city: start gate market palace concubine well refugeesA refugeesB exit (dense wooden Thai houses, palace spires; many `houses:[{x,z,w,h}]` to set on fire). plain: start enemy flankL flankR king (wide dry rice fields, distant instanced crowd of both armies, elephants' dust).
 Everything static merged/instanced; whole world <60 draw calls. Collision only through `obstacles` circles; keep trail clear.

### js/audio.js
WebAudio synthesised. `audio.init()` (call in gesture), `audio.sfx(name,{vol,pan})` clang parry deflect flesh sever swing thud step hoof elephant roar scream horn drum fire water splash arrow coin ui horse chicken cheer laugh wind; `audio.ambience('forest|night|river|city|battle|none')`, `audio.music('calm|tense|battle|sad|victory|none')` Thai-flavoured (ranat/pi/taphon, 7-tone equal scale), `audio.mute(bool)`.

### js/combat.js, player.js, story.js, main.js, ui.js — ส่วนแกน (ผู้ประกอบหลักเป็นคนเขียน)

## สถานะ (อัปเดตทุกครั้งที่ทำงาน)
- รุ่น 1 "ชิ้นเล็กครบระบบ": 5 สนาม (ป่า เขา เรือ เมือง รวมทัพ) 4 ตอนจบ รอเจ้าของเทส **ห้ามขยายก่อนเจ้าของบอกว่าผ่าน**
- คำสั่งเจ้าของล่าสุด: ทำเล็กให้ครบก่อน เทสผ่านค่อยขยายจนครบ, ประหยัดผู้ช่วย, ตรวจงานตัวเอง
- ขั้นต่อไปเมื่อผ่าน: สนามยาวขึ้น เควสต์ปั่นเพิ่ม ตัวละครหนุมาน ขุนแผน ชาละวัน พระอภัยมณี

## ตรวจงาน
- `node tests/bot.js สนาม ทางเลือก รอบ [โฟลเดอร์ภาพ] [god]` หุ่นเล่นเอง; `BOT=human|spam|pro`
- `tests/balance.sh โฟลเดอร์ "human spam" "0 1 2 3 4" 4` เป้า: คนทั่วไปชนะราวครึ่ง คนกดรัวต้องแพ้เป็นส่วนใหญ่
- `node tests/touch.js โฟลเดอร์ภาพ` นิ้วบนจอมือถือแนวตั้ง/นอน
- ยังไม่เคยวัดบนมือถือจริง และยังไม่มีใครฟังเสียง

## บทเรียน
- เควสต์ย่อยใช้ `g.side` ไม่ใช่ `g.goal` ไม่งั้นลบหมุดหลัก; สถานะบน Game ต้องล้างใน `clear()`
- บอสใช้ `duelist` (ทหารไม่ยุ่ง) + `lives`; ชนะแล้วเรียก `g.won()` กันตายพร้อมชนะ
- ตำแหน่งบอสชนช้างต้องอยู่ในระยะอาวุธ (`duelReach`)
