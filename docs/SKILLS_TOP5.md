# Top 5 skills for each kind of work

Written 2026-12-12 for this repo. The same idea lives in the other p4inz-code repos: a short
working list, not a catalogue.

A skill is a packaged set of instructions that an agent loads for one kind of task. The 80 game
skills in `.agents/skills/` are installed here and were read, not all used. Two notes that matter:

- A skill is advice, not proof. `P4INZ_RULES.md` wins over any skill that disagrees with it.
- The project's own documents (`GDD.md`, `GAMEPLAY.md`, `GENERATION.md`, `DESIGN_RULES.md`) win over
  a general skill. The numbers in this plan are measured for this game.

## Building the browser client

1. `threejs-scene-setup`: renderer, camera, resize, the frame loop.
2. `threejs-materials-lighting`: the low-poly look without post-processing.
3. `threejs-gltf-loading`: only when a real model lands. The sprint uses boxes and cylinders.
4. `performance-optimization`: draw calls, instancing, the phone budget.
5. `input-systems`: keyboard, gamepad and touch on one action map.

## Movement and game feel

1. `game-feel`: coyote time, jump buffer, landing weight. Read it before tuning day 2.
2. `camera-systems`: follow, dead zone, no motion sickness.
3. `platformer`: the genre rules for jump arcs and gaps.
4. `physics-tuning`: fixed step, collision order, the Rapier controller.
5. `game-ai`: the greedy bot that checks fairness, not a game enemy.

## Content and generation

1. `level-design`: segment families, readability, one idea per segment.
2. `procedural-gen`: seeded generation and the repair pass.
3. `survival-crafting`: only for the resource loop later. Not in Sprint 1.
4. `roguelike`: the run structure and how a bad run stays short.
5. `game-jam`: the cut list when a day slips.

## Interface and documents

1. `game-ui-ux`: HUD, menus, results, the touch layout.
2. `game-docs`: what a plan, a GDD and a status page hold.
3. `create-game-assets`: a brief for art, and what a licence record needs.
4. `prototype-fast`: the smallest build that answers a question.
5. `game-feel` again, for the HUD response: a number that moves must feel like it moved.

## Sound and release

1. `audio-design`: four sounds, no music, no licence trap.
2. `itch-publish`: the page, the build, the controls note.
3. `steam-publish`: only if this ever becomes a desktop build. Not in the plan.
4. `code-review` and `security-review` from the general set: before the public test build.
5. `humanizer`: before any text that a tester reads.

## Where to look for more

- The installed pack: `.agents/skills/` in this repo, with its own licence and notice files.
- [anthropics/skills](https://github.com/anthropics/skills): Anthropic's own skills.
- [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills): the
  largest list.

Before adding a skill: read its `SKILL.md`, check what it can run, and try it on a throwaway branch.
A skill is code that tells an agent what to do, so it gets the same care as a dependency.
