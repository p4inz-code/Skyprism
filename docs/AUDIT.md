# Plan audit — 12 December 2026

Scope: all 16 plan documents, checked for internal contradictions, wrong arithmetic, missing
numbers and scope that does not fit one sprint. No game code was written.

Result: 2 blocking findings, 5 major, 5 minor. All are fixed in the documents listed. The sprint
plan is in `ROADMAP.md`.

## 1. Blocking

| ID | Finding | Where | Fix |
|---|---|---|---|
| A-01 | The plan is 5 milestones over 9–11 weeks, not one sprint. It ends with a launch, not a test build. | `ROADMAP.md` | Replaced by one 10-day sprint with 12 pass/fail tests for a test build. Old milestones become Sprint 2–5. |
| A-02 | No test-build definition: nothing says what makes the game testable, who tests it, or how feedback is collected. | whole plan | Added sprint acceptance tests, a test pack, 5 feedback questions and a kill criteria table. |

## 2. Major

| ID | Finding | Where | Fix |
|---|---|---|---|
| A-03 | The worked score example does not add up. It says 12 segments across tiers 1–3 give 540 section points. The maximum for 12 tier-3 segments is 540, so the stated mix gives 420. The total 4 040 is therefore wrong. | `GDD.md` §5.2, `UI-UX.md` §3.1 and §3.3 | Correct arithmetic: 4 tier-1, 4 tier-2, 4 tier-3 = 420 points, total 3 920. UI examples now match. |
| A-04 | Revive location contradicts itself: the GDD offers it at the *next* checkpoint, the gameplay doc restores the *last* checkpoint passed. | `GDD.md` §5.4, `GAMEPLAY.md` §8 | Revive returns to the last checkpoint passed. Recorded as D-29. |
| A-05 | Performance says "never change quality mid-run", but the degradation ladder changes pixel ratio and draw distance mid-run. Its own test 7 says quality changes only between runs. | `PERFORMANCE.md` §3, §8, §9 | The ladder now records a lower tier and applies it at the next run start. |
| A-06 | Content target says 30 segments "by public launch (post-MVP)". A public launch is not post-MVP. The roadmap says 30 after launch. | `GDD.md` §7.5, `GENERATION.md` §6 | 9 in the sprint, 18 at the public build, 30 after launch. |
| A-07 | Sprint scope was never separated from launch scope. Progression, multiplayer and ads were all "in MVP", so no build could be declared testable. | `GDD.md` §10, `ROADMAP.md` | Sprint 1 is solo, static and local. Every cut item has a later sprint. |

## 3. Minor

| ID | Finding | Where | Fix |
|---|---|---|---|
| A-08 | Boot target is ≤ 3 s in analytics and ≤ 1.5 s in the UI and performance docs. | `ANALYTICS.md` §5 | 1.5 s to Play on 4G, 3.0 s to first playable frame. |
| A-09 | "One paid revive" reads as a money purchase. The revive costs score, not money. | `DECISIONS.md` D-11 | D-29 states the cost is score only. Title kept, clarified in the row. |
| A-10 | Clock offset test is impossible: a 200 ms offset is below the 250 ms practice threshold, so the client is not marked practice. | `MULTIPLAYER.md` §9 | Test uses a 300 ms offset. |
| A-11 | README lists 15 documents and omits `STATUS.md`; the audit would be a 17th. | `README.md` | Index updated to 17, with `STATUS.md` first and `AUDIT.md` added. |
| A-12 | `STATUS.md` calls the plan complete while the owner has 5 open answers. A reader cannot tell what blocks a build from what blocks a launch. | `STATUS.md` | Split into "blocks the test build" (none) and "blocks public launch" (licence, title, region, ads, age). |

## 4. Checks that passed

- All 16 documents cross-reference sections that exist. The only missing files are the planned
  `CREDITS.md` and `assets/LICENSE.md`.
- Movement numbers are self-consistent: 8.0 / 24 gives 0.667 s air time and 5.00 m reach at
  7.5 m/s; the 4.5 m cap leaves 0.5 m, before the 0.35 m collider bonus.
- XP example: 500 m, 12 segments, 8 shards, tier 3 = 380 XP. Correct.
- Tier gates, score terms, run and session lengths, log size and rate limits agree across
  documents.
- No game code exists in the repository outside `.agents/skills`.

## 5. Why one sprint is enough for a test build

The product risk is not multiplayer, progression or ads. It is the second-to-second feel
(`GDD.md` §4). A test build needs movement, one fair course, a score and a retry. Everything
else is a reason to delay the only question that matters: is the jump good?

The cost is stated: the sprint has no server, no leaderboard and no save beyond `localStorage`.
A tester who wants to compete must wait for Sprint 2. That is a fair trade for a playable build
in 10 days.

## 6. Left open on purpose

- Title (D-15). Chosen after this audit: **Skyprism**. The registry check is still due before
  paid art or a domain. The internal code stays `PVL`.
- Licence (D-16). Needed before the repository is made public, not before the test URL works.
- Region (D-19), ad route (D-17) and age positioning (D-18). None affect the sprint.
