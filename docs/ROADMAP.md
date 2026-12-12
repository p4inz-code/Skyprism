# Sprint 1: one sprint to a test build

Status: **Sprint 1 in progress. Day 2 done.** This document replaces the five-milestone roadmap.
The game is ready for outside testing at the end of **one sprint of 10 working days**, by one
developer.

The earlier plan took 9–11 weeks across M1–M5. That plan is still correct for a public,
monetised, multiplayer launch, but it is too slow for a first test. This sprint builds the
smallest game that a stranger can play and judge: solo, one course, score, retry.

## 1. Sprint goal

> A stranger opens a public URL on a phone or a laptop, learns the controls in the first run,
> plays a fair endless course, sees a score they can explain, and presses Play again.

Done means 10 testers did that without help, and the feedback says the movement is good.

## 2. What "ready for testing" means

All of these pass on the last day, on the built files served locally first, then on the URL after it
ships (D-30):

| # | Test | Target |
|---|---|---|
| 1 | Page loads and Play is visible | ≤ 1.5 s on 4G, ≤ 6 s on slow 3G |
| 2 | First load size | ≤ 1.2 MB gzip |
| 3 | Desktop frame time | 60 FPS p95 at 1080p on the desktop baseline |
| 4 | Mobile frame time | 30 FPS p95 on the mobile baseline (`GDD.md` §9.2) |
| 5 | Movement | Jump reaches 5.00 m ± 0.05 m; coyote and buffer tests pass |
| 6 | Fairness | 1,000 seeds pass the greedy bot to 1,000 m; no fairness rule fires |
| 7 | The loop | Score, results, best score and Play again work in one press |
| 8 | Understandable | 9 of 10 first-time testers move, jump and slide without help |
| 9 | Feel | 7 of 10 testers say the jump feels right or close, and all predict their landing |
| 10 | Stability | No crash or console error in 30 test runs, desktop and phone |
| 11 | Seed share | The same seed code gives the same course on two devices |
| 12 | Feedback | A feedback form and a known-issues list ship with the build |

Test 8 and 9 use the questions in `GAMEPLAY.md` §3.5.

## 3. Scope

### In

- npm workspace: `apps/client`, `packages/sim`, `packages/gen`, `packages/content`.
  **No `apps/server` in this sprint.** The build is static.
- Three.js scene, fixed 60 Hz step, interpolation, third-person camera.
- Run, strafe, jump with coyote time and buffer, slide, kill plane, respawn.
- 9 hand-built segments in 4 families, 3 difficulty tiers by parameter scaling.
- Seeded generator with the fairness rules F-01 to F-15 and a repair pass.
- Score and clean bonus per `GDD.md` §5.2. Shards. Death cause line.
- A design preview in `demo/` for the menu, HUD and results, approved by the owner before UI code
  starts (`P4INZ_RULES.md` rule 3, `DESIGN_RULES.md`).
- HUD, pause, results with the full score breakdown, local best, Play again.
- First-run tutorial inside the normal course (`GDD.md` §6.2).
- Keyboard, gamepad and touch controls. Portrait and landscape.
- Two quality levels (low and high) picked at load. No settings maze.
- 4 sounds: jump, land, shard, death. Mute switch. No music.
- Seed code on the pause and results screens.
- Local build on `127.0.0.1` from day 1. A static deploy to Cloudflare Pages only after the local
  stability pass and the owner's word (D-30).
- Feedback link, tester guide, known-issues list.

### Out: later sprints

Multiplayer, rooms, input log upload, replay validation, server score, leaderboard, accounts,
XP, levels, achievements, daily challenge, practice mode, checkpoints and revive, ads, consent,
analytics endpoint, 18–30 segments, cosmetics, localisation.

Practice mode and revive are out because both need the checkpoint system and a second score
path. The sprint has one mode: a run. If testers ask for practice, that is a Sprint 2 item.

### Fixed for the sprint

| Item | Value |
|---|---|
| Segments | 9, in 4 families |
| Tiers | 3, by parameter scaling on the same 9 segments |
| Bot corpus | 1,000 seeds (10,000 moves to CI in Sprint 2) |
| Run length | 45 s – 3 min, unchanged |
| Score terms | unchanged |
| Mode | one solo mode; every run is a test run |

## 4. Day plan

Ten working days. Each day ends with a build that runs on the owner's machine. No public URL until
the last day, and only after the local pass is clean (D-30).

| Day | Work | Exit check |
|---|---|---|
| 1 | Workspace, Vite + TS, Three.js scene, fixed step, camera, flat platform; menu, HUD and results preview in `demo/` | Build runs on `127.0.0.1`; 60 steps per second; owner approves the preview |
| 2 | Movement: run, strafe, jump, coyote, buffer, jump cut, slide, kill plane; `sim` unit tests | Jump test 5.00 m ± 0.05 m; three gaps crossed by hand |
| 3 | Segment geometry builders, pooling, 3 segments, streaming window | 3 segments play in order; draw calls under 30 |
| 4 | RNG, generator, tier plan, fairness rules, repair, greedy bot | Same seed gives the same JSON; 1,000 seeds pass |
| 5 | 6 more segments, shards, checkpoint-free course to 1,000 m, tier 3 scaling | 400 m course, then 1,000 m, no unfair gap |
| 6 | Score, HUD, results, death cause, local best, Play again | Hand-checked score matches the screen; retry in one press |
| 7 | Tutorial, touch controls, portrait layout, mobile pass | Phone: first run without help; 30 FPS p95 |
| 8 | 4 sounds, pause, seed code, quality pick, mute, reduced motion | Full loop with sound; pause freezes the run |
| 9 | Test matrix, bench run, bug fixes, 3-person dry run | No P0 or P1 bug; budgets measured |
| 10 | Freeze, local stability pass, then deploy, tester guide, feedback form, known issues | 10 testers can start; the owner has seen the local pass and the link is public |

Days 1–2 are the go/no-go point. Do not build content on a movement system that testers cannot
predict.

### Order of work

1. Run the empty shell on day 1. Deploy only after the local pass is clean (D-30).
2. Sim and rules before renderer details.
3. Data before UI.
4. UI last, because it changes fastest.
5. Measure on day 9, not on day 10.

## 5. Cut order when the sprint runs late

Cut from the top. Stop cutting at the line.

1. Sounds, except the jump sound.
2. Seed code and the quality switch; auto-pick only.
3. Shards and the clean bonus; keep distance and section points.
4. Tier 3 scaling; ship tiers 1–2 and cap the course at 350 m.
5. Segment count 9 → 7; keep all 4 families.
6. Tutorial prompts; keep one static hint card on the first run.

**Never cut:** jump feel, fairness rules, touch controls, score and results, Play again,
the public URL (after the local pass), the feedback form.

If the cut list is not enough, the sprint failed on day 2, not on day 10. Say so, and spend the
remaining days on movement, not on content.

## 6. Kill criteria

| Point | Condition | Action |
|---|---|---|
| End of day 2 | 2 of 3 testers cannot predict their landing | Stop. Change camera or jump arc. No content. |
| End of day 4 | Greedy bot passes under 95% of seeds | Cut tier 3 parameters; widen landings; re-run |
| End of day 7 | Phone holds under 25 FPS after the low tier | Cut particles, draw distance, then shards |
| End of day 9 | A P0 bug is open | Ship to 3 testers only, not 10; fix first |

## 7. Test pack

Give every tester the same four things:

1. The URL, with one line: "Play three runs, then answer five questions."
2. A tester guide: controls, the goal, and "this is a test build, not a launch".
3. A feedback form: five questions, no account, no email required.
4. A known-issues list with a date.

Feedback questions:

1. Did the jump feel too floaty, too heavy, or right?
2. Could you predict where you would land?
3. When you died, was it your fault?
4. Would you play another run now?
5. What broke, in one sentence?

Record the answers in `docs/PLAYTEST-1.md` after the sprint. Do not change fixed numbers without
a `DECISIONS.md` row.

## 8. Risks

| Risk | Day | Response |
|---|---|---|
| Movement does not feel good | 2 | Kill criterion. Fix camera or arc before content. |
| Mobile frame rate too low | 3, 7 | Low tier first, cap DPR at 1, no shadows, 70 m draw distance |
| TypeScript 7 tooling breaks the setup | 1 | Pin the last 6.x, record in D-25, move on |
| 9 segments feel repetitive | 5 | Parameter scaling per tier; add one segment, not a new system |
| Generator produces an unfair gap | 4 | Rules first, bot second, content third |
| Sprint overrun | 5–9 | Cut in the order above. Never cut the URL or the loop. |

## 9. After this sprint

The old milestones become later sprints. Nothing is thrown away.

| Sprint | Goal | Old plan |
|---|---|---|
| 2 | Server, guest token, input log, replay validation, weekly leaderboard | M4 |
| 3 | XP, levels, 12 achievements, daily challenge, checkpoints and revive | M3 remainder |
| 4 | 18 segments, practice mode, full settings, analytics aggregates | M3 content |
| 5 | Ads behind `AdProvider`, consent, privacy page, public launch | M5 |

30 segments remain post-launch. Licence still needs the owner (`STATUS.md`).

## 10. Definition of done

- All 12 tests in §2 pass, or the gap is written in the known-issues list.
- `npm test`, `npm run build` and `npm run content:check` pass.
- No console error on the happy path in Chrome, Firefox and Safari.
- The build is at a public URL, from a tagged commit.
- `STATUS.md` says what shipped, what was cut and what is next.
- Every changed fixed number has a `DECISIONS.md` row.
- A tester who has never seen the game can start without a call or a message.
