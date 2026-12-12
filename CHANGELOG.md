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

## Sprint 1, day 2

### Added

- Movement in `packages/sim/src/move.ts`: forward run, strafe, jump with coyote time and buffer,
  jump cut, slide with recovery, step-up and the kill plane.
- Flat box collision for the body, with a 0.35 m radius and 0.25 m step height. Rapier stays due
  (D-31).
- `packages/sim/src/course.ts`: the day 2 test course, with gaps of 2.0, 3.0, 4.0 and 4.5 m.
- 10 movement tests, 17 in total. The reach is 5.00 m ± 0.05 m, coyote 0.10 s, buffer 0.12 s,
  slide 0.55 s and recovery 0.15 s.
- Client: keyboard input (A/D, arrows, Space, Ctrl/S, R), third-person follow camera, slide pose,
  fall notice and automatic restart. Brightness raised so the platform tops read against the fog.

### Fixed

- A falling body could step up onto a platform top above its feet and cross a gap without a jump.
  Step-up now applies only while grounded.
- A `COURSE` reference before its declaration stopped the client with a `ReferenceError` on load.

### Verified

- `npm run typecheck`, `npm test` (17 tests) and `npm run build` pass locally.
- In Chrome at 1280×800: 60 steps/s, a held jump crossed each of the four gaps and landed on the
  next platform, strafe moved the body, and the slide state started and ended on time.
- The slide pose was not seen in a screenshot; the browser paused the page while the check ran.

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
