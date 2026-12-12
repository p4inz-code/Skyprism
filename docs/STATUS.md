# Status: where this project stopped

Last update: 12 December 2026.

**State: Sprint 1, day 3 done. An endless course, dash, long jump and all five screens run locally. No score or obstacles yet.**
The repository is public at <https://github.com/p4inz-code/Skyprism>. No public game URL exists, by
D-30.

## Day log

| Day | Done | Check |
|---|---|---|
| 1 | npm workspace (`apps/client`, `packages/sim`), Vite + TS, Three.js scene, fixed 60 Hz step, design preview in `demo/` | `typecheck`, 7 tests and `build` pass. Preview waits for owner approval |
| 2 | Movement in `packages/sim`: run, strafe, fixed-height jump, coyote, buffer, slide, kill plane, box collision (D-31). Day 2 test course in `packages/sim/src/course.ts`. Keyboard input, third-person camera, start and retry screens, distance and best HUD | `typecheck`, 19 tests and `build` pass. Jump reach 5.00 m ± 0.05 m in tests. All five gaps crossed in Chrome at 60 steps/s by a bot that jumped at each live platform edge (100 m, 5 jumps, no death). Slide, kill plane, retry and R checked live. Slide pose confirmed |
| 3 | Dash and long jump in the sim (D-33, D-34). Seeded endless generator with streaming (D-35). Title, pause, settings, quit and results panels, dash meter, best distance, reduced motion and frame stats (D-36). Web manifest and relative build for itch.io. Promo GIF | `typecheck`, 22 tests and `build` pass. A live bot crossed 150 m through 11 streamed segments with a dash and a jump at each edge. Dash, slide, long jump, pause, settings, quit and results checked in Chrome. No phone, Firefox or Safari |

## Documents

| File | State |
|---|---|
| `docs/AUDIT.md` | Complete (12 findings, all fixed) |
| `README.md` | Complete |
| `docs/GDD.md` | Complete (audit, design, open questions) |
| `docs/GAMEPLAY.md` | Complete (movement values, scoring, controls) |
| `docs/GENERATION.md` | Complete (segment rules, fairness, bot validation) |
| `docs/RESEARCH.md` | Complete (stack comparison, prices, sources) |
| `docs/ARCHITECTURE.md` | Complete (client, server, data, trust, scaling) |
| `docs/MULTIPLAYER.md` | Complete (room lifecycle, log format, replay tolerance) |
| `docs/PROGRESSION.md` | Complete (XP, levels, unlocks, achievements) |
| `docs/UI-UX.md` | Complete (tokens, screens, mobile, accessibility) |
| `docs/PERFORMANCE.md` | Complete (budgets, quality tiers, device matrix) |
| `docs/SECURITY.md` | Complete (threat model, limits, privacy) |
| `docs/MONETIZATION.md` | Complete (providers, consent, running costs) |
| `docs/ANALYTICS.md` | Complete (event list, metrics, privacy) |
| `docs/NAMING.md` | Complete (shortlist, checks, next steps) |
| `docs/ROADMAP.md` | Complete (one 10-day sprint, 12 acceptance tests) |
| `docs/DECISIONS.md` | Complete (D-01 to D-36) |
| `docs/DESIGN_RULES.md` | Complete (the game's own visual language) |
| `docs/REPO_STANDARD.md` | Complete (how the repo matches kanvaz, kinoz and beamdrop) |
| `docs/KNOWN_ISSUES.md` | Complete (what is unbuilt or unmeasured) |
| `docs/SKILLS_TOP5.md` | Complete (the working skill list) |
| `docs/STATUS.md` | This file |
| `P4INZ_RULES.md` | Master copy from `p4inz-code/kanvaz`, unedited |
| `LICENSE`, `ADDITIONAL_TERMS.md` | Complete (GPL-3.0 plus credit, change-mark and name terms) |
| `CODE_OF_CONDUCT.md`, `THIRD_PARTY_NOTICES.md` | Complete |
| `assets/readme/divider.svg` | The only artwork, reused from `kanvaz` |
| `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SUPPORT.md`, `PRIVACY.md`, `SECURITY.md` | Complete |

## The sprint

`ROADMAP.md` replaces the old five-milestone plan. One developer, 10 working days, one public
test build:

- solo endless run, one mode;
- endless seeded course; 9 segment types and 4 families are the content target;
- seeded generator with fairness rules and a 1,000-seed bot check;
- score, HUD, results, local best, Play again;
- first-run tutorial, touch and keyboard controls;
- 4 sounds, pause, seed code;
- static deploy to Cloudflare Pages.

Out of the sprint, with a later sprint assigned: server, multiplayer, leaderboard, replay
validation, XP, achievements, daily challenge, checkpoints and revive, practice mode, ads,
consent, analytics, 18–30 segments.

Success: 10 testers play without help, 7 of 10 say the jump feels right, and all 12 acceptance
tests pass or are written into the known-issues list.

## Numbers already fixed

Use these, do not re-invent them:

- Run length: 45 s to 3 min. Session: 15–25 min. Tier gates at 150 m, 350 m, 600 m.
- Movement: speed 7.5 m/s, jump 8.0 m/s up, gravity 24 m/s², air time 0.667 s, reach 5.00 m,
  coyote 0.10 s, jump buffer 0.12 s, slide 0.55 s at 0.9 m height.
- Dash: 18 m/s for 0.18 s, 1.2 s cooldown, air allowed. Long jump: jump from a slide, 5.75 m.
- Tiers: 1 (gap 2.0–3.0 m), 2 (2.5–3.8 m), 3 (3.0–4.5 m). Max design gap 4.5 m for hand-built
  segments; the endless generator caps at 5.6 m.
- Content: 9 segments / 4 families in the sprint, 18 at the public build, 30 after launch.
- Multiplayer (later): 8 players, shared seed, isolated bodies, 10 Hz state, Colyseus.
- Input log: 3 bytes per frame at 60 Hz, about 32 KB per 3 min run, 64 KB cap.
- Score: distance ×6, section 15×tier, shard 25, clean bonus 0/0.05/0.10/0.15, revive −25%.
  Worked 500 m example: 3 920 points.
- XP: `floor(dist/2) + 5×segments + 5×shards + 10×tier + 25 daily`, 600 per run, 2,000 per day.
- Levels: `xp_to_next(L) = 120 + 60 × (L − 1)`.
- Stack: Three.js 0.187, Rapier 0.21, Vite 8, TypeScript 7, Colyseus 0.18, Neon Postgres,
  Cloudflare Pages + Fly.io. The sprint uses only Three.js, Rapier, Vite and TypeScript.
- Budgets: 60 FPS desktop / 30 FPS mobile p95, ≤ 60 draw calls, ≤ 60k triangles, ≤ 1.2 MB first load.
- Cost estimate at launch: about $5/mo at 100 DAU, $10–20 at 1k, $50–80 at 10k.

## Owner answers

Nothing blocks the test build. These block only the public repo or the public launch.

| # | Question | Blocks | Needed by |
|---|---|---|---|
| 1 | Licence (D-16) | **Answered: GPL-3.0 with additional terms.** `LICENSE` and `ADDITIONAL_TERMS.md` are in the repo. | Nothing |
| 2 | Title (D-15) | **Answered: Skyprism.** Registry check still due before paid art or a domain. | Before paid art or a domain |
| 3 | Ad route: own site or portal (D-17) | Launch plan | Sprint 5 |
| 4 | Age positioning: 13+ or family (D-18) | Ad SDK and privacy page | Sprint 5 |
| 5 | Region: India-first or global (D-19) | Hosting choice and cost | Sprint 2, before the server |

## Next step

1. Day 3 is done and runs on `127.0.0.1`. No public URL, by D-30.
2. Day 4: obstacles, shards, score and the results breakdown, then the tutorial.
3. The feel gate is still open: three people test the jump, dash and long jump before content
   work goes further (`ROADMAP.md` §6). That test has not run yet.

The owner approved the sprint, so the plan phase is over. The day log above is the source of
truth for what runs.

## Reading older documents

Documents written before this audit use milestone names. The mapping is:

| Old name | Now |
|---|---|
| M2 (generator, 9 segments) | Sprint 1 |
| M3 (solo MVP, progression) | Sprint 1 for the core loop; progression in Sprint 3 |
| M4 (multiplayer, scores) | Sprint 2 |
| M5 (ads, launch) | Sprint 5 |

## Naming

**Title chosen: Skyprism** (D-15, 12 December 2026). The GitHub repo, the browser title and the
test build use it. Fallback order if the registry check fails: Zephyrift, then Ledgebreak.
Do not use: Vaultfall and Riftstep, both already used by shipped games.

Still open: the registry check (USPTO, EUIPO, TMview, classes 9 and 41). Do it before paid art or
a domain. A web search cannot prove a name is legally free. Details: `NAMING.md` §4.
