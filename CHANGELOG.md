# Changelog

Skyprism is in the plan phase. No game build exists yet, so there is nothing to play and nothing
to install.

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
