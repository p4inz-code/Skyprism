# Skyprism

Endless 3D obstacle survival for the browser. Third-person, low-poly, one run 45 s to 3 min.
A P4inz Interactive Labs game.

**Status: plan complete and audited. One sprint to a test build. No game code yet.**
The sprint plan is `docs/ROADMAP.md`. The audit is `docs/AUDIT.md`. The repo is public and holds
documents only.

| Item | Value |
|---|---|
| Publisher | P4inz Interactive Labs |
| Platform | Web browser (desktop and mobile) |
| Model | Free to play, display advertising at launch |
| Engine | Three.js (see `docs/RESEARCH.md`) |
| Language | TypeScript |
| Code licence | GPL-3.0 with additional terms (`LICENSE`, `ADDITIONAL_TERMS.md`) |
| Game title | **Skyprism** (D-15). Name chosen; the registry check is still due |

## Repository

| Item | Value |
|---|---|
| Name | `p4inz-code/skyprism` |
| Description | `Endless 3D obstacle survival for the browser. Run, jump and slide across floating ruins. TypeScript, Three.js, Rapier.` |
| Topics | `browser-game`, `threejs`, `rapier`, `typescript`, `vite`, `webgl`, `low-poly`, `endless-runner` |
| Site | Cloudflare Pages URL, live from day 1 of the sprint |

## Documents

Read in this order:

1. `docs/STATUS.md`: where the project is, and what is next.
2. `docs/AUDIT.md`: what was wrong in the plan and how it was fixed.
3. `docs/ROADMAP.md`: the one-sprint plan and its acceptance tests.
4. `docs/GDD.md`: concept audit and the approved game design.
5. `docs/GAMEPLAY.md`: movement, scoring and rules.
6. `docs/GENERATION.md`: 3D course generation and fairness checks.
7. `docs/ARCHITECTURE.md`: client, server and data design.
8. `docs/MULTIPLAYER.md`: session model and score validation.
9. `docs/RESEARCH.md`: technology comparison and sources.
10. `docs/UI-UX.md`: interface and design system.
11. `docs/PERFORMANCE.md`: frame and memory budgets.
12. `docs/SECURITY.md`: threat model and anti-cheat.
13. `docs/MONETIZATION.md`: advertising plan and running costs.
14. `docs/ANALYTICS.md`: events and metrics.
15. `docs/PROGRESSION.md`: XP, rating and unlocks.
16. `docs/NAMING.md`: title shortlist and checks.
17. `docs/DECISIONS.md`: every decision and its reason.
18. `docs/DESIGN_RULES.md`: the game's own visual language.

Root files: `P4INZ_RULES.md` (standing rules, master copy from `p4inz-code/kanvaz`), `LICENSE`,
`ADDITIONAL_TERMS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SUPPORT.md`, `PRIVACY.md`, `SECURITY.md`.

## Planned repository layout

This is the target shape. The sprint builds the client, sim, gen and content packages. The
server, tools and tests for later sprints are listed so nothing lands in the wrong place.

```
/                  README.md, LICENSE, package.json (workspace root)
/apps
  /client          Vite + TypeScript browser game
  /server          Node + Colyseus game server (Sprint 2)
/packages
  /sim             Shared deterministic movement, scoring and collision code (no DOM, no network)
  /gen             Seed-based course generator
  /content         Segment definitions, obstacle definitions, balance data (JSON + types)
/docs              This plan
/tools             Headless bot runner, playtest harness, load tests
```

Rule: `packages/sim` and `packages/gen` must run in Node with no browser API. The server
reuses them for validation. The client only draws and sends input.

## Local development (later)

There is nothing to run yet. From day 1 of the sprint, the commands will be:

```bash
npm install
npm run dev        # client on 127.0.0.1
npm test           # unit tests for sim, gen and scoring
```

The sprint ships no server. `npm run dev:server` arrives in Sprint 2.

## Licence

Code: GPL-3.0, plus the additional terms in `ADDITIONAL_TERMS.md`. The game can be sold, changed
and shared, and every shared version stays open source with the credit kept. Art, audio and font
assets need their own licence records.
See `docs/DECISIONS.md` D-16 and `docs/MONETIZATION.md` §6.
