# เฟส 2: soulslike "ปกป้องหมู่บ้าน"  (read together with BRIEF.md; its rules still apply)
The user asked (Thai, dictated): giants will wreck the village and we must protect it; a horse below that waits to catch us and where we go down to restock; stand on pillar tops; string webs as traps; drive stakes that pin the giant; MUCH harder, soulslike; faster giant that never stands still; heavy attacks have a slow visible wind-up and then a burst; learnable patterns; a ray attack during which we must lie flat; pillars can be destroyed and must be protected; brutal attacks on us, big explosions, many villagers dying (no gore); the giant heals like we do by going to sleep in a cave, and we must seal the cave.
Still: NO buttons, drags only, non-stiff procedural motion, blockout looks, simple Thai text.

Classic scripts sharing one global lexical scope, loaded in order: game.js (core) → world.js → tools.js → horse.js → moves.js → main.js (sim/loop/boot). Each new file has ONE owner. In shared files (game.js, main.js) make only small surgical edits; prefer patching from your own file (e.g. `Giant.prototype.x = ...`). Never declare a global name that already exists.

## Shared API (stubs exist; owners fill in, others may call)
World (world.js, owner "world")
 - `World.setup(L)`, `World.update(dt,play)`
 - `World.houses[]` {pos,hp,max,alive}, `World.center` (V), `World.alive()` / `World.total`, `World.folk` living villagers, `World.folkTotal`
 - `pillars[]` gain `.hp .max .alive .top` ; dead ones are removed from `pillars` and `surfs`; `World.hitPillar(p,dmg,dir)`
 - `World.blast(pos,r,power,dir)` big explosion: fireball FX+shake+sound, damages houses/villagers/pillars inside r. Does NOT hurt the player.
 - `World.line(a,b,r,power)` same for a beam segment, no FX spam
 - `World.cave` {pos (mouth, y=0), out (unit dir pointing out), closed, support (a V, the thing to strike), hitSupport(dmg)}; support is offered to P.strike through `World.targets()` → [{pos,broken,kind:'cave',hit(dmg)}]
 - all houses gone → `lose('หมู่บ้านพังหมดแล้ว')`
Tools (tools.js, owner "tools")
 - `P.kit` {trap,stake,web,flask}, `P.kitMax`; no passive refill; `P.refill(dtOr1)` called by the horse
 - `P.prone` boolean; `P.swHold` {x,y,t}|null = flick whose finger is still held (set in swipe, cleared in release)
 - `Tools.setup()`, `Tools.update(dt)`, `Tools.footDown(p,r)` called on every giant footfall/leg sweep; springs traps and webs and calls G methods
 - `G.addStake(bone)`; stakes slow the giant; 3 → `G.pin(sec)`
Horse (horse.js, owner "horse")
 - `Horse.setup()`, `Horse.update(dt)`, `Horse.pos`, `Horse.mounted`; `P.mode==='horse'`; `Horse.dismount(vy)`; giant quakes scare it, it cannot die
Giant brain (moves.js, owner "moves")
 - replaces `Giant.prototype.update`; `G.act.k` names, `G.pin(sec)`, `G.stun(t)`, `G.sleeping`, `G.phase2`, `G.slowMul` (1 = normal), `G.goal` {k:'village'|'player'|'pillar'|'cave',pos}
 - `G.beam` null | {a,b,r,on}
 - act 'kneel' remains the opening for the nape; 'dead' and die()/win() stay as they are

## Gestures (final)
Left drag run/ride. Right: tap light hit; hold+release charge; flick up jump/sling; flick sideways roll/dash.
Flick down quick: ground = spike trap; on giant = stake; on a pillar top = string a web to the nearest pillar (or to the ground in front if none); in air = slam (lands in the saddle if the horse is near).
Flick down AND HOLD on the ground = lie flat (prone, i.e. safe under the ray) while held; still held ~1 s with a flask and hp < 80 = drink.
Run/fall into the horse = mount; flick up = leap off; the horse follows below you and comes on its own.

## Player numbers
hp 100, no passive healing, 3 flasks (+45). Heavy hits 45-60, light 20-30, beam 70, roll i-frames .30 s. Three mistakes kill.
Difficulty target: a clumsy bot loses nearly always; a bot that reads tells wins about 30-60 %.
