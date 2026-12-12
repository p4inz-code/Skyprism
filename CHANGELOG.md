# Changelog

Skyprism is in Sprint 1. A build runs on `127.0.0.1`. There is no public URL yet (D-30), so there
is nothing to install.

## Unreleased

### Added

- Sprint 1 plan with 12 acceptance tests (`docs/ROADMAP.md`).
- Plan audit with 12 findings and their fixes (`docs/AUDIT.md`).
- 18 planning documents: design, movement, generation, architecture, multiplayer, performance,
  security, money, analytics, naming, decisions, status and design rules.
- Title: **Skyprism** (`docs/DECISIONS.md` D-15). The registry check is still due.
- Repository files: rules, support, privacy, security policy, issue templates and editor config.
- Licence: GPL-3.0 with additional terms (`LICENSE`, `ADDITIONAL_TERMS.md`).
- Repository layout matched to `kanvaz`, `kinoz` and `beamdrop`: code of conduct, third-party
  notices, known issues, skill list, funding file, README in the same house layout.
- `docs/REPO_STANDARD.md` records what the three repos share and what waits for the first build.

## Sprint 1, day 3

### Added

- Dash in `packages/sim/src/move.ts`: 18 m/s for 0.18 s, 1.2 s cooldown, allowed on the ground
  and in the air (D-33).
- Long jump: a jump during a slide keeps the 1.15x speed for the air time, for a 5.75 m reach
  (D-34).
- `packages/sim/src/generator.ts`: `EndlessCourse`, a seeded generator with gaps of 2.0–5.6 m.
  Gaps over 5.0 m appear only after segment 8 (D-35).
- Client: streaming course, dash meter, best distance, title, pause, settings, quit and results
  panels, reduced motion, frame stats and reset best (D-36).
- Web app manifest and a relative Vite base, so `apps/client/dist` runs from any static host,
  including an itch.io zip.
- `assets/promo/skyprism.gif`: a 960×750, 9.5 s capture of the title and a run.

### Changed

- The client plays the endless course instead of the fixed day 2 course.
- The debug hook is always available; the frame stats stay behind `?debug` or the setting.

### Fixed

- The pause menu did not show: the panel was named `pause` and the screen is `paused`.
- A literal type error in `move.ts`: `forward` was inferred as `7.5` and could not take `18`.

### Verified

- `npm run typecheck`, `npm test` (22 tests) and `npm run build` pass locally.
- In Chrome: a bot crossed 150 m through 11 streamed segments with a dash and a jump at each edge.
- Dash: 0.13 s left and 1.15 s cooldown after the press. Slide: 0.45 s left after 0.1 s. Long
  jump: boost 0.58 and airborne after a slide and a jump.
- Pause, settings, quit and results panels opened and closed; reduced motion toggled and saved.
- The promo GIF is a real capture. It has no audio.

## Sprint 1, day 2

### Added

- Movement in `packages/sim/src/move.ts`: forward run, strafe, fixed-height jump with coyote time
  and buffer, slide with recovery, step-up and the kill plane.
- Flat box collision for the body, with a 0.35 m radius and 0.25 m step height. Rapier stays due
  (D-31).
- `packages/sim/src/course.ts`: the day 2 test course, with gaps of 2.0, 3.0, 4.0 and 4.5 m.
- 12 movement tests, 19 in total. The reach is 5.00 m ± 0.05 m, coyote 0.10 s, buffer 0.12 s,
  slide 0.55 s and recovery 0.15 s.
- Client: keyboard input (A/D, arrows, Space, Ctrl/S, R), third-person follow camera, slide pose,
  fall screen and retry. Brightness raised so the platform tops read against the fog.
- Client visual pass: gradient sky with stars, moon and a distant prism, glowing course rims and
  lane marks, a gate at the first gap, lamp posts, shadows, dust, a jetpack on the figure and the
  camera moved over the right shoulder. Gameplay is unchanged.

### Changed

- Jump is fixed height. The cut made a normal press fall short of the 3 m and 4 m gaps (D-32).
- Client rebuilt for the owner's play test: start and retry screens, distance and best HUD, a
  humanoid runner, floating rock bases and islands, a cloud sea and a warm walkway. The walkway
  top no longer shares a plane with the slab, which removes the flicker.

### Fixed

- A falling body could step up onto a platform top above its feet and cross a gap without a jump.
  Step-up now applies only while grounded.
- A `COURSE` reference before its declaration stopped the client with a `ReferenceError` on load.

### Verified

- `npm run typecheck`, `npm test` (19 tests) and `npm run build` pass locally.
- In Chrome at 1280×800: 60 steps/s. A bot that pressed jump at each of the five live platform
  edges crossed the whole day 2 course to 100 m with 5 jumps and no death.
- Strafe moved the body, the slide state started and ended on time, a tap jump peaked at 0.59 m
  against 1.33 m held, the kill plane showed the fall notice, and the restart and R both worked.
- The slide pose is confirmed in a still frame; the browser paused the page during the check.

## Sprint 1, day 1

### Added

- npm workspace: `apps/client` and `packages/sim`.
- Vite, TypeScript and Three.js client. One flat platform, one player stand-in, ruins for depth and
  a distance fog.
- The fixed 60 Hz step in `packages/sim/src/step.ts`, with the stall clamp and the render alpha, and
  7 unit tests.
- `demo/`: a static preview of the menu, the run HUD and the results screen, for owner approval
  before any UI code is written.
- `D-30`: no public URL until the local build is proved stable.

### Verified

- `npm run typecheck`, `npm test` (7 tests) and `npm run build` pass locally.
- The build is 536 kB of JavaScript, 133 kB gzip, before any compression tuning.

### Notes

- No movement, input, score or sound yet. The scene is empty on purpose.
- Nothing here was seen in a real browser by the author of this entry, apart from the local servers
  started on day 1.
