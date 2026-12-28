# งานร่วม: เกม "ล้มยักษ์" (giant-game/index.html + game.js, three.js r160 UMD, no build)
Mobile web 3D game, landscape (portrait is CSS-rotated), third person, NO on-screen buttons, only finger drags.
The user wants: rough blockout looks are fine, but the systems must be GOOD and animation must NOT be stiff.
Fast movement on the giant's body is the heart. Start weak (axe) -> climb-run -> web swing -> twin cable gear -> god mode.
More running / more traps -> gauge+stacks -> stronger/faster hits; full charge spends stacks. Speed = weapon and armour.
Camera auto: idle narrow, running/launching wide. Cutscene when the giant falls ends the level.
Controls: left 45% drag = run. Right: tap light hit, hold = charge (drag to look), release = strike, flick up = jump/sling (hold = keep attached), flick down = trap / slam, flick sideways = roll.

Rules
- Work only in YOUR worktree `/tmp/claude-0/s/185982078118/scratchpad/wt-<name>/giant-game`, tests in `/tmp/claude-0/s/185982078118/scratchpad/t-<name>`. Never touch /home/user/media-tracker or others' trees. Don't push, don't publish, don't spawn agents.
- Five others edit game.js at the same time. Lines are long, so STAY INSIDE YOUR OWN functions (listed in your prompt) and don't reformat or move code. Need something elsewhere? Write it in your report as exact old->new text.
- Test helper: t.js (`const {b,p,errs}=await require('./t.js')()`), see a.js for how to drive deterministically: GAME.pause(true); GAME.setup(level); GAME.play(); set GAME.input.L={id:-1}, input.stick, P.swipe(x,y), P.charging=true, P.strike(c), P.release(); GAME.sim(1/60) in loop; GAME.render() then screenshot. Rendering is software and slow; simulate without rendering. Crop/resize screenshots small. Hide #title in screenshots.
- Prove bugs by running, fix root causes, re-run. Keep it simple. Player-facing text in simple Thai.
- Time box: about 10 minutes. Commit in your worktree (end the message with these lines:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01TZY5cb3vYSqgzrFsrzDD3n )
- Report under 200 words: what was broken (evidence), what you changed, measured results, what is still wrong or untested, requests for other areas.
