# Decision Records

One row per decision. Status is `accepted`, `proposed` (needs owner sign-off) or `open`.
A change to an accepted decision is a new row, not an edit of the old one. That is how a plan
stays honest.

Date of all rows below: 12 December 2026, unless stated.

## 1. Index

| ID | Decision | Status |
|---|---|---|
| D-01 | Renderer: Three.js 0.187 | accepted |
| D-02 | Physics: Rapier 0.21, kinematic controller | accepted |
| D-03 | Frontend: Vite 8 + TypeScript 7 + plain DOM | accepted |
| D-04 | Multiplayer framework: Colyseus 0.18 | accepted |
| D-05 | Session model: shared seed, isolated bodies | accepted |
| D-06 | Hosting: Cloudflare Pages + Fly.io | accepted |
| D-07 | Database: Neon Postgres | accepted |
| D-08 | Analytics: own endpoint, no third-party script | accepted |
| D-09 | Run length 45 s–3 min; session 15–25 min | accepted |
| D-10 | Three difficulty tiers, max gap 4.5 m | accepted |
| D-11 | Checkpoints in practice; one score-priced revive in ranked | accepted |
| D-12 | MVP content: 9 segments at M2, 18 at M3 | accepted |
| D-13 | Events announced, never stacked early | accepted |
| D-14 | Score validation by replay with tolerance | accepted |
| D-15 | Game title: Skyprism | accepted |
| D-16 | Code licence: GPL-3.0 with additional terms | accepted |
| D-17 | Ads behind `AdProvider`, ship `none` | accepted; provider **open** |
| D-18 | Age positioning and privacy stance | **open** |
| D-19 | Launch region: India-first or global | **open** |
| D-20 | A kill switch for every system | accepted |
| D-21 | Quality tiers, no post-processing | accepted |
| D-22 | Replay cost fallback if p95 > 2 s | accepted, measured at M4 |
| D-23 | No accounts in MVP | accepted |
| D-24 | Content version is part of seed derivation | accepted |
| D-25 | Pin TypeScript 6.x if TS 7 tooling lags | accepted |
| D-26 | Pause policy: free in practice, ranked loses top-100 | accepted |
| D-27 | No name or domain purchase before the registry check | accepted |
| D-28 | One 10-day sprint to a public test build | accepted |
| D-29 | Revive returns to the last checkpoint passed | accepted |
| D-30 | No public URL until the local build is proved stable | accepted |
| D-31 | Day 2 collision: flat box tops in the sim, Rapier still due | accepted |
| D-32 | Jump is fixed height, no jump cut | accepted |
| D-33 | Dash: 18 m/s for 0.18 s, 1.2 s cooldown, air allowed | accepted |
| D-34 | Long jump: jump from a slide, 1.15x for the air time | accepted |
| D-35 | Endless course: seeded segments, gaps 2.0–5.6 m, streamed | accepted |
| D-36 | Screens as DOM panels; itch.io build with relative paths | accepted |

## 2. Details

### D-01 Renderer: Three.js 0.187

Comparison and sources: `RESEARCH.md` §2. Three.js has the smallest API that covers the need and
leaves the frame loop to us. Babylon's extras (inspector, built-in physics, GUI) are replaced by
Rapier and DOM, so they do not pay for their size. PlayCanvas is editor-centric. Revisit only if
the render budget in `PERFORMANCE.md` cannot be met.

### D-02 Physics: Rapier 0.21

`RESEARCH.md` §3. The same WASM module runs in the browser and in Node, so `packages/sim` is one
implementation for play and validation. `cannon-es` has had no release since August 2022 and has
no character controller. Risk: WASM float divergence across browsers, handled by D-14.

### D-03 Frontend: Vite + TypeScript + DOM

`RESEARCH.md` §4. Menus are text and boxes; a UI framework adds bytes and a second state system
for no benefit. TypeScript 7.0.2 is the current line but is new; see D-25.

### D-04 Multiplayer: Colyseus 0.18

`RESEARCH.md` §5. Rooms, matchmaking, lifecycle and state diffing are the parts that take weeks
to write. TypeScript on both sides, MIT, self-hostable. Rejected: Nakama (Go core), Photon
(commercial, C#-first), custom `ws`.

### D-05 Shared seed, isolated bodies

`GDD.md` §8, `MULTIPLAYER.md`. Each client simulates only its own body from a server seed. The
server does not simulate 8 characters at 30 Hz. This removes prediction and rollback bugs and
keeps the room cheap. It gives up shared physics interaction (players cannot push each other),
which is not a feature this game needs.

Cost accepted: players can see a small disagreement in each other's position. At 10 Hz with
interpolation that is invisible in a non-contact game.

### D-06 Hosting: Cloudflare Pages + Fly.io

`RESEARCH.md` §7. Static client on a free CDN, one small Fly machine for rooms and API. Render
was rejected because WebSocket replies count as bandwidth at $0.15/GB. Durable Objects were
rejected because a game-loop room maps to a Node process with less work.

### D-07 Database: Neon Postgres

`ARCHITECTURE.md` §6. Relational data, a small best-score table, one indexed leaderboard query.
Free tier covers development. Add Redis only when a second server process exists.

### D-08 Analytics: own endpoint

`RESEARCH.md` §8, `ANALYTICS.md`. Aggregate counters, no cookies, no vendor script, no consent
surface beyond ads. Rejected: PostHog and Plausible (extra vendor and script for eight
questions), Cloudflare Web Analytics alone (page views only, no gameplay events).

### D-09 Short runs, long sessions

`GDD.md` §2.2 fixed the ambiguity in v2.0. A run is 45 s to 3 min. A session is 15–25 min and
holds 8–12 runs. This is why results and Rematch are one press.

### D-10 Three tiers, gap cap 4.5 m

`GDD.md` §7.3, `GAMEPLAY.md` §3.4, `GENERATION.md` §4. The 4.5 m cap sits inside the 5.00 m jump
reach. Reaction time is the real difficulty knob, not gap width. Changing the cap needs a
physics re-measure and a new record.

### D-11 Practice checkpoints, one score-priced revive in ranked

`GDD.md` §5.4. Fixes the v2.0 contradiction between endless scoring and free checkpoints. Ranked
revive costs 25% of the score, once. Practice has free checkpoints and never submits.

### D-12 Content cut for MVP

`GDD.md` §7.5. 9 segments and 4 families at M2; 18 segments, 12 obstacle types at M3. The 30
segment target is post-launch. Reason: level design is the expensive part and variety must be
judged by a bot and by players, not by counting files.

### D-13 Events announced and limited

`GDD.md` §7.4. One event at a time below 600 m, announced one segment (8 s) ahead, never in a
precision segment. An unannounced physics change reads as an unfair death.

### D-14 Replay validation with tolerance, not bit-exact

`MULTIPLAYER.md` §5. WASM float maths is not guaranteed identical across browsers, so the server
accepts distance within max(2 m, 0.5%) and score within max(50, 2%). A bit-exact claim would be
false. The server score is always the published score.

### D-15 Game title: Skyprism (accepted)

`NAMING.md` §2. The owner chose **Skyprism** on 12 December 2026. On that date no shipped game,
app or product with that name was found, `p4inz-code/skyprism` was a 404, and the unscoped npm name
was free. Vaultfall and Riftstep stay banned; both are shipped games.

Cost: the registry check is not done. Do not buy a domain, pay for a logo or order store art until
USPTO, EUIPO and TMview show no conflict in classes 9 and 41. If the check fails, `Zephyrift` is
the next name and `Ledgebreak` the one after it.

The internal code stays `PVL` in file names, storage keys (`pv.profile.v1`) and the input log
magic (`PVL1`). This keeps a later rename away from player data.

### D-16 Code licence: GPL-3.0 with additional terms (accepted)

`LICENSE`, `ADDITIONAL_TERMS.md`, `MONETIZATION.md` §6. The owner chose this on 12 December 2026,
the same terms as `kinoz`. GPL-3.0 requires that anyone who gets a shared copy can get the source,
which a public repo already gives. It does not block display ads or a paid copy.

The additional terms, allowed by GPLv3 section 7, keep three things: the credit on the about
screen, a mark on a changed version, and the name Skyprism for this project only.

Cost: some portals and publishers prefer permissive terms, and an ad SDK licence has to be read
against the GPL before Sprint 5. If a portal refuses the GPL, the owner can grant that portal a
separate permission, or this decision is replaced with MIT as a new row.

### D-17 Ads behind an interface, ship `none`

`GDD.md` §11, `MONETIZATION.md` §7. The game must be complete and shippable with no ads. The
provider is chosen at M5 by the decision path, not now, because approval for a games-only site is
uncertain. Rewarded ads never give score, revive or leaderboard access.

### D-18 Age positioning and privacy (open)

`SECURITY.md` §6, `GDD.md` §13.5. If the game targets a family audience, ads must be
contextual-only and the consent path needs a child route. This changes the ad SDK, the privacy
page and possibly the store rating. It does not change the game. Needs the owner's answer before
M5.

### D-19 Launch region (open)

`GDD.md` §13.4, `MONETIZATION.md` §5. India-first (Mumbai region) has 6× the egress price at
$0.12/GB versus $0.02/GB. Global from day one spreads latency and cost. Needs the owner's answer
before M4 load testing, because the region changes the numbers.

### D-20 A kill switch for every system

`ARCHITECTURE.md` §1.5. Ads, analytics, multiplayer and leaderboard submit each have a
server-side flag. Any one can be turned off without a deploy of the client. Solo play is never
behind a switch. Reason: a broken system must not take the game down.

### D-21 Quality tiers, no post-processing

`PERFORMANCE.md` §3. Three tiers picked by a 2-second frame check, changeable in settings.
Post-processing is banned in MVP because it is the fastest way to lose the mobile frame budget.
Shadows are desktop-only and player-only.

### D-22 Replay cost fallback

`MULTIPLAYER.md` §5.1. Target is p95 ≤ 1.5 s per replay. If the M4 load test shows p95 > 2 s, the
plan is: full validation for scores that would enter the top 100, random 10% of the rest
immediately, and the remainder in a nightly batch, hidden from the board until checked. This is
a measured fallback, not a guess to apply now.

### D-23 No accounts in MVP

`GDD.md` §10. Guest token only. Accounts, cross-device sync, friends and a shop are post-launch.
Reason: an account system adds auth, recovery, email, privacy duties and support, and buys
nothing for a 3-minute score run.

### D-24 Content version in the seed

`ARCHITECTURE.md` §5, `GENERATION.md` §2.1. A content edit changes every course. Old scores keep
their leaderboard entry but cannot be re-verified. Say this in the UI copy if a score under
review is ever shown; do not pretend old scores can be replayed forever.

### D-25 Pin TypeScript 6.x if TS 7 tooling lags

`RESEARCH.md` §4 notes this caution. TypeScript 7.0.2 is the native compiler line. If Vite or a
lint plugin does not work with it at M1 setup, pin the last 6.x release, write the version in
`package.json`, and record the reason here. Do not spend M1 debugging the toolchain.

### D-26 Pause policy

`GAMEPLAY.md` §9. Pausing freezes hazards, so in a ranked run a pause is removed from weekly
top-100 eligibility. Practice pauses freely. The pause button stays visible on mobile, because a
player who cannot pause will just leave the tab, which is worse for everyone.

### D-27 No name or domain purchase before the registry check

`NAMING.md` §4. A domain or a logo bought before a trademark knockout search is money spent on
a name that may have to change. The internal code `PVL` covers file names and storage keys, so a
rename does not touch them.

### D-28 One 10-day sprint to a public test build

`ROADMAP.md`. The five-milestone plan was correct for a launch but too slow for a first test.
Sprint 1 builds solo play only: 9 segments, generator, score, results, tutorial, touch controls
and a static deploy. Server, multiplayer, progression and ads move to Sprint 2–5.

Cost: no leaderboard and no server-side score in the test build. A tester who wants to compete
must wait. Reason for the trade: the product risk is the feel of the jump, and only a playable
build answers that question. Reverse this if the test needs online scores; that would add the
server and replay work of Sprint 2 to the first sprint, and the date would move.

### D-29 Revive returns to the last checkpoint passed

`GDD.md` §5.4 and `GAMEPLAY.md` §8. The GDD said "next checkpoint", the gameplay document said
"last checkpoint". The last checkpoint is the fair choice: a revive must not move a player
forward past a section they did not clear.

The revive costs 25% of the score at that moment. It never costs money, and it is not for sale.
This clarifies D-11. One revive per ranked run stays.

### D-30 No public URL until the local build is proved stable

Owner's word, 12 December 2026: "no live link until the final stable is proved locally".

A build goes to a public URL only after it passes the local pass on the owner's machine: no console
error, the full loop played, the frame budget measured in the local build. Until then every day ends
with a build that runs on `127.0.0.1`, not with a link.

Reason: a public link that breaks costs trust and testers. A local build can be thrown away.

Cost: outside testers cannot start before day 10, so the first real feedback comes late in the
sprint. The 3-person dry run on day 9 is local, and it carries the risk that the sprint used to
spread across ten days of a public URL.

Reversal: the owner says a preview URL may go up earlier. Then the URL is marked "preview, may
break" in the tester guide, and it is never called stable.

### D-31 Day 2 collision: flat box tops in the sim, Rapier still due

`GAMEPLAY.md` §2, `packages/sim/src/move.ts`. D-02 picks Rapier for the character controller. Day 2
needs run, strafe, jump, coyote, buffer, slide and the kill plane, and none of them needs a
physics world: the course is flat boxes.

The body tests a 0.35 m radius circle against box tops inside the sim. The same code runs in the
Node tests and in the browser with no WASM, so every timing in `GAMEPLAY.md` §3 is checked by the
same function that plays the game.

Cost: no side blocking against tall geometry, no walking a slope over 50°, no shape cast for a
ceiling. The day 2 course has none of these. Rapier arrives when a segment needs side blocking
(day 3) or a moving and rotating hazard (day 5), whichever comes first.

Reverse this if a segment needs slope walking or push-out. Then D-02 applies and this box layer
stays as the test collision only.

### D-32 Jump is fixed height, no jump cut

`GAMEPLAY.md` §3.2, `packages/sim/src/move.ts`. The owner played day 2 and reported that the body
did not land on the next platform. The cause was the jump cut: a normal press released before the
apex halved the rise, so the reach fell under the 3 m and 4 m gaps.

The jump now always uses 8.0 m/s up and 24 m/s² down. A tap and a hold give the same 1.33 m peak
and 5.00 m reach.

Cost: no short hop and no variable height. The jump is less expressive, but every gap in the
course is cleared by the same press. Reverse this if a later mechanic needs a short hop; then add
it as a separate verb, not as a hidden timing rule.

### D-33 Dash: 18 m/s for 0.18 s, 1.2 s cooldown, air allowed

`GAMEPLAY.md` §3.4, `packages/sim/src/move.ts`. The owner asked for a dash. It gives a recovery
move and a second way to cross a long gap. 18 m/s for 0.18 s adds 3.3 m; a 1.2 s cooldown stops it
from replacing the run. It works in the air, so a dash and a jump can be combined.

Cost: a second speed source and a HUD meter. The dash can cross a 5.6 m gap without a long jump,
so the long jump is not the only answer. Reverse this if the dash makes the gaps trivial in the
feel test.

### D-34 Long jump: jump from a slide, 1.15x for the air time

`GAMEPLAY.md` §3.2, `packages/sim/src/move.ts`. A jump during a slide keeps the slide's 1.15x
speed for the air time, so the reach is 5.75 m. This makes the slide a setup, not only a way under
a bar, and it is the clean way to cross a 5.2–5.6 m gap.

Cost: the slide no longer blocks the jump, so a player can cancel a slide early. The combo is not
obvious; the title screen and the tutorial must teach it. Reverse this if the long jump makes the
normal jump pointless; then lower the factor.

### D-35 Endless course: seeded segments, gaps 2.0–5.6 m, streamed

`GAMEPLAY.md` §3.5, `packages/sim/src/generator.ts`. The course is endless: a seeded generator
makes segments with gaps of 2.0–5.6 m, and gaps over 5.0 m appear only after segment 8. The client
keeps 110 m of course ahead and drops segments 30 m behind.

Cost: no hand-authored pacing and no obstacle variety yet; the visuals repeat every few segments.
The seed is fixed per run, so a run can be repeated. Reverse this if a hand-built course is needed
for the tutorial or a daily challenge.

### D-36 Screens as DOM panels; itch.io build with relative paths

`README.md`, `apps/client/index.html`, `apps/client/vite.config.ts`. The title, pause, settings,
quit and results screens are DOM panels over the canvas. Settings (reduced motion, frame stats) and
the best distance persist in `localStorage`. The build uses a relative base and a web manifest, so
the same `dist` folder runs from any static host, including an itch.io zip.

Cost: the panels are DOM, not in-engine, so the overlay must stay above the canvas (it does). No
touch or gamepad input yet. Reverse this if the UI needs to animate with the 3D scene.

## 3. How to add a decision

1. Pick the next free `D-nn`.
2. Write one row in §1 and one short section in §2: the choice, the reason, the cost, and what
   would make you reverse it.
3. Name the document and section it affects, and update that document in the same change.
4. If it changes a fixed number, update `STATUS.md` too.

A decision without a cost is a wish. Write the cost down.
