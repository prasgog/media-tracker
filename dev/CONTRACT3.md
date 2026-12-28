# เฟส 3 (read with BRIEF.md + CONTRACT.md; all their rules still apply)
What the user asked for (dictated Thai, paraphrased completely):
- Limbs come off, both ours and the giant's, with spurting blood (stylised blockout gore; no gore on villagers).
- Plain hitting must NOT kill: giant hp keeps regenerating; you must follow the fight's mechanics.
- Full stacks, then flick sideways = ULTIMATE: hero blurs across the whole giant body slashing.
- Every giant is a different half-human beast demon with different abilities: boar, monkey, elephant, ox, rhino, buffalo. Also: two brothers at once, twins, one that splits, a fog one, an illusion one, fire breather, lava, exploder.
- We cannot stay on the body hitting for long; must leap off, dodge, return.
- Hero starts bare-handed like an angry god-of-war type and ends god-like, but weapons are NOT upgrades: each is good at different jobs, chosen per task, and each has DIFFERENT FINGER MOVEMENTS. Giants drop an item to use against the next. Weapons are swapped at the horse.
- Bare hands: fastest moves and hits, must climb/pounce, very strong at full stacks.
- Grabbed by a giant: must cut its fingers to escape, costing supplies (restock at horse or pick up on the way); fingers grow back.
- Hitting the wrong spot feeds it: it grows bigger and stronger. Forbidden spots. Some are quick to anger and get stronger when angry.
- Flying like a winged/armoured hero, firing missiles. Allies who fight alongside.
- Open blocky world, monster contracts for hire, random quests/encounters that keep appearing in front of you.
- One giant as big as a world: a world tree, climbed to behead it from outside the planet; people live in hollows inside it and give quests on the way up.
Still: phone web page, NO buttons, drags only, simple Thai, blockout looks, non-stiff procedural motion. Original names and designs: never use names/logos from existing games, films or comics.

## Wave A (now)
| owner | file | job |
|---|---|---|
| weapons | weapons.js | 5 weapons + gestures + ultimate + swap at horse + drops |
| gore | gore.js | blood, severing/regrowing giant parts and fingers, hero arm loss, hp regeneration rule, grab escape |
| beasts | beasts.js | 6 beast bodies/abilities as LEVELS data, forbidden spots, anger/growth |
| pack | pack.js | several giants at once: brothers, twins, splitter, illusions, fog |
| open | open.js | open blocky world, contracts, random encounters, travel on the horse |
## Wave B (after A is merged): world tree giant, allies, flight polish, people in the hollows.

## Shared API
Weapons: `P.weapon` id in fists|axe|web|blades|wings ; `Weapons.def[id]` {name,how,...} ; `Weapons.owned` Set ; `Weapons.set(id)` ; `Weapons.gesture(type,data)` is offered every right-hand gesture first: type tap|hold|release|flick|flickHold|circle|drag, returns true when consumed (hook in P.swipe/P.strike/input). Movement ability now depends on weapon, NOT on `level`: use `P.can(x)` x in sling|gear|god|run|fly instead of any `level>=n` test on the player.
Ultimate: `P.flow>=100` + sideways flick (not prone, near giant) = `P.ult`; i-frames throughout; otherwise sideways = roll.
Gore: `Gore.spurt(pos,dir,amount,follow?)` ; `Gore.sever(giant,part)` part in hand0|hand1|arm0|arm1|foot0|foot1|horn|trunk|tail|head|finger ; `Gore.regrow(giant,part)` ; `giant.lost` Set ; `P.lost` Set ('arm'); bones that are gone must not be climbable, hit, or used by attacks.
Regeneration: `giant.regen` hp/s (balance: chip damage alone never wins) ; `giant.wound` = "true damage" opened by mechanics (severed part, pinned, tripped, kneeling, own missed attack): only while `giant.open>0` seconds does damage lower `giant.cap` (max hp it can regenerate to). Win = cap reaches the floor, then nape/head finish as now.
Grab: `giant.grab(P)` → P.mode 'held'; Gore handles escape: cut 3 fingers with gestures, costs 1 stake or 1 web or 25 hp each; else squeezed and thrown. Fingers regrow in ~12 s.
Body time limit: `P.gripT` 0..1 heat, rises while on a giant, ~6 s, drops off the giant; at 1 you slip. (owner gore)
Beasts: `LEVELS[i].beast` id; `Beasts.dress(giant)` adds meshes on bones; `Beasts.moves[id]` patterns merged into moves.js patterns; `giant.forbid[]` weak-like spots {pos,b,l} which feed it: `giant.feed(x)` grows (`giant.s` change must be smooth and bounded 1.35x) ; `giant.rage` 0..1.
Pack: `Pack.list[]` all living giants; global `G` = the giant in focus (nearest/targeted). `Pack.each(fn)` runs fn with G set to each. Everything that updates or can hurt/hit runs for each. Win when all real giants are dead; one cutscene for the last one, a short one-shot fall for others. Performance: max 3 full giants.
Open: `Open.on` ; roaming state 'roam' in which there is no giant (G may be a far dummy); arrival at a contract sets the local origin at the site, then the existing fight code (origin-centred, ground y=0) runs unchanged. Boot goes title → roam; swiping on the title still picks a fight directly for testing.
Ground stays y=0 everywhere; hills/blocks/trees are obstacles or `Surf`-like climbables.

## Naming corrections (real code wins)
`G.open()` is already a FUNCTION in moves.js ("punishable now"). Use `giant.woundT` (seconds) for the wound window; `giant.wound(sec)` opens it. See the header of moves.js for MV (moves), AI (pattern rows), `G.ai`, `G.boom`, `G.hitP`, `G.H`, `G.F`, FREE states. `KIT` in tools.js. HUD, hints, tell/done, lose are in ui.js. sim/loop in main.js.
Hooks for your setup()/update(dt) are already wired. Stubs exist in every new file. World/Tools/Horse/ui are finished; edit them only surgically.
One giant exists as global `G`; other owners will meet pack's G swapping, so read `G` at call time and never cache it across frames.
