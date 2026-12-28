# Phase 4 (read with BRIEF.md, CONTRACT.md, CONTRACT3.md; paths and time box here win)
User feedback on the last draft (dictated Thai, meaning): camera cannot be turned by hand; auto camera must be easy to read; things block the view so nothing is visible. Controls are hard: make them easy, "as I intend". Cartoon outlines; hero and giant colours clearly different. While running, mash or hold on the screen = charge into different dash attacks. Hold-release-hold-release rhythm = bounce attacks, hero leaps back and forth. Long hold = run circles round the giant wrapping a rope until it falls and struggles. Climb faster. Fists need everything: wind-up giant punch, flurry raising dust; every other weapon also has a special power. Heal by hitting the giant. Hide behind the giant and sneak smoothly.
Unchanged: NO on-screen buttons, finger drags only, simple Thai text, procedural non-stiff motion, blockout looks, original names, mobile speed (keep draw calls and garbage low).

## Work rules
- Worktree: `$S/wt-<name>/giant-game`. Your tests: `$S/t-<name>/` (make it; `require('$S/t/t.js')`, run with env GAME_DIR=<your worktree>/giant-game/ including the trailing slash). $S = /tmp/claude-0/s/310207173575/scratchpad. Old tests to crib from: `$S/t/<area>/`; their `../t-moves/base.js` is now `$S/t/pack/base.js`.
- Only 4 cores for about 9 agents: simulate without rendering, take few screenshots (view them with Read), no long bot marathons, one browser at a time, close it.
- Classic scripts, shared global scope, long lines: edit only your area, do not reformat. New global names must be unique. Never push, publish, spawn agents or touch other trees. Commit in your worktree, message in Thai, ending with the two attribution lines:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01TZY5cYn3WRU5TqZMnwZKc5
- Get a working version committed early, then improve; stop after roughly 25 minutes. Report under 200 words: done, measured evidence, untested or still wrong, exact requests for other areas.

## Owners
| name | owns | job |
|---|---|---|
| cam | game.js `cam3`, `seeThrough`; `input` look mode | hand-turned camera, clear auto camera, nothing blocks |
| ctrl | game.js Player movement (`doGround doBody doAir legAssist attach steer shoot`), weapons.js `pick`, run/body speeds | easy controls, faster climb, stronger aim help |
| moves | weapons.js attacks, gestures, poses | dash attacks, bounce rhythm, big punch, flurry, weapon powers |
| rope | rope.js (new) | rope run, heal by hitting, sneaking behind |
| toon | toon.js (new), colours | outlines, colour separation |
| pack | pack.js, limbs with several giants | multi-giant fights really start |
| open | open.js | blank picture bug, whole open-world loop |
| tree | tree.js (new) | world-tree giant |
| ally | allies.js (new) | allies who fight |

## Right-hand finger map (final; everybody obeys)
- tap = light; fast repeated taps = flurry. Stick pushed while tapping = running light attack.
- finger rests still .17 s then = charge; release = heavy. Stick pushed while charging = dash attack on release, different per weapon (moves).
- charge-release again within about .5 s after landing a heavy = bounce chain (moves).
- finger still held 1.7 s or more in total, hero on the ground, giant legs within 3*G.s+8, weapon not wings = rope run (rope) until release. Rope sets `P.roping` truthy; moves/cam/ctrl must respect it, and release then never strikes.
- finger moves SLOWLY off its start before the charge begins (not a flick: farther than flickD()*.6 and slower than a flick) = look: `o.k==='look'`, turns the camera, no attack on release (cam). Slow sideways drag beside the horse stays weapon choice. Drag AFTER the charge began stays weapon-specific (web pull, wings steer), otherwise it turns the camera.
- Flicks, circle, arc, down-hold = as before.
- After a hand turn the auto camera leaves the view alone about 2.5 s and eases back only while the hero moves.

## Shared names
- `P.roping`; `P.hidden` 0..1 (rope: how unseen the hero is; giant attacks lose their target near 1); `Rope.setup() Rope.update(dt)`; `Rope.heal(dealt,giant,heavy)` called by rope's own wrapper of Giant damage.
- `Toon.setup()` after all other setups, `Toon.update(rdt)` once per rendered frame; `Toon.add(root,kind)` kind hero|giant|other for meshes made later.
- `Allies.setup() Allies.update(dt)`; `Tree.setup() Tree.update(dt)`.
- HUD help lines live in ui.js `HELP`/`WPLAN`; append with Object.assign(HELP,{...}) from your own file where possible.
