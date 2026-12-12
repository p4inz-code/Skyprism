# Game Design Document (v2.1, refined)

Source: master design document v2.0, audited and refined here.
Status: **approved for planning, pending owner sign-off on the open questions in §9.**
Every change from v2.0 is listed in §2 and tracked in `DECISIONS.md`.

---

## 1. Concept in one paragraph

A low-poly, third-person endless obstacle run in the browser. The player jumps, slides and
dashes across floating platforms that a seed-based generator assembles ahead of them. Falls end
the run. Score comes from distance, clean sections and pickups. Runs last 45 seconds to three
minutes, so a player fits 8–12 runs into a 15–25 minute session. Solo is complete on its own.
Multiplayer means "same seed, everyone at once, own score", not a shared physics simulation.
No download, no login, one click to play.

---

## 2. Critical audit of v2.0

### 2.1 What works

| Strength | Why it matters |
|---|---|
| Small, readable core loop | One verb set (move, jump, slide) and one fail state (fall). A player understands it in 10 seconds. |
| Modular course segments | Content scales by adding segments, not by new code. This is the cheapest way to get variety. |
| Solo-first framing | Most players will be alone. If solo is not good, multiplayer cannot save the game. |
| Low-poly art target | Realistic on a mobile browser. Keeps draw calls and download size low. |
| Advertising outside gameplay | Protects the one thing that must never break: the run itself. |

### 2.2 What is weak

| Weakness | Detail | Fix in this document |
|---|---|---|
| Contradiction: endless + checkpoints + leaderboard | Checkpoints in an endless score run let a player retry a hard section until it pays out. That makes the leaderboard a grinding contest, not a skill contest. | §5.4 Checkpoints are respawn markers in Practice only. Ranked runs get one optional revive at a cost. |
| "15–25 minute session" read as one run | v2.0 §2.2 sits next to "run duration must be variable". One 20-minute endless run is bad: one mistake deletes 20 minutes. | §6 Runs target 45 s–3 min. The session, not the run, is 15–25 min. |
| 20 segments as a launch target | 20 segments × 3 tiers is roughly 60 hand-built layouts. That is weeks of level design before anyone knows if the core is fun. | §7.5 Build 9 segments in 4 families for the test sprint. Judge variety with a bot, not by eye. |
| 8-player shared world with full server authority | Server-simulating 8 characters at 30 Hz per room costs CPU and adds prediction bugs. It buys nothing for scoring if the score is validated from the input log. | §8 Session model is "shared seed, isolated bodies". Server validates scores by replay, not by live simulation. |
| Random environmental events as a core feature | Wind, low gravity and ice change movement constants. If they arrive without warning they feel like unfair deaths. | §7.4 Events are announced one segment ahead with a visual and audio cue, and never stack two modifiers in tier 1–2. |
| Accounts, XP, cosmetics, ads all in MVP scope (v2.0 §23 Phase E) | Phase E is large and does not make the game better. | §10 XP and unlocks are Phase C-lite (local pass, server-ready schema). Cosmetics shop is post-launch. |
| "Mobile support required at release" with no device baseline | Mobile WebGL 3D is the single largest technical risk in this project. | §9.2 Sets a named device baseline and a quality-tier system. Test devices are listed in `PERFORMANCE.md`. |

### 2.3 What is missing

1. **A fairness definition.** "No unavoidable obstacles" needs a number: max jump gap, max
   reaction time, minimum platform width. Defined in `GENERATION.md` §4.
2. **A death reason.** Players must know why they died (gap too far, hit by beam, fell off
   edge). Without it they blame the game. §6.3 adds a death summary line.
3. **A first-session tutorial.** 10 seconds to understand does not happen by itself. §6.2.
4. **A reason to keep the run going at 400 m.** Difficulty must visibly change, not just scale.
   §7.3 tier gates with new hazards.
5. **A score the player can explain.** A number with hidden multipliers feels unfair. §5.2.
6. **Anti-cheat boundaries.** What is trusted and what is not. `SECURITY.md` §3.
7. **A kill switch for each system.** Ads, analytics, multiplayer and leaderboards each need a
   server-side off switch. `DECISIONS.md` D-20.

### 2.4 Technically risky

| Risk | Level | Note |
|---|---|---|
| Mobile browser 3D at a stable frame rate | High | Requires fixed low-poly budget from day one, no post-processing. |
| Deterministic replay of float physics across browsers | High | Not guaranteed. Validated with tolerance, not bit-exact match. See `MULTIPLAYER.md` §5. |
| Procedural fairness at high difficulty | Medium | Solved by static constraints plus a bot pass on every seed at build time. |
| WebGPU divergence | Medium | Render on WebGL2 by default. WebGPU is opt-in, never required. |
| Ad network approval for a game-only site | Medium | AdSense reviews prose sites, not game pages. Portal SDKs avoid this. `MONETIZATION.md` §3. |
| GPL-3.0 for a browser game | Low | Allowed and common. Only needs source availability. Not a blocker. |

### 2.5 What to change (applied in this document)

1. Runs are short. Sessions are long. (§6)
2. One revive per ranked run, at a score cost. Practice mode has free checkpoints. (§5.4)
3. Multiplayer is seed-shared and body-isolated. Score is validated by replay. (§8)
4. Environmental events are announced, limited and never stacked early. (§7.4)
5. Content target cut for the test sprint: 9 segments, 4 families, 3 tiers. (§7.5)
6. XP, unlocks and local profile are in MVP. Shops, seasons, friends and accounts are not. (§10)
7. Ads ship behind a provider interface with a `none` provider for development. (§11)
8. Device baseline named, quality tiers defined, no post-processing. (§9.2, `PERFORMANCE.md`)

### 2.6 What to postpone

Seasons, cosmetics shop, friend lists, cross-device accounts, 12–16 player rooms, custom
characters, emotes, tournaments, mobile app wrappers, localisation, spectator mode.

---

## 3. Product objectives, restated with numbers

| Objective | Measure | Target at M3 (solo MVP) |
|---|---|---|
| Core is fun | Playtesters start another run without being asked | 60% of testers |
| Understandable | Time from page load to first movement | under 10 s |
| Session length | Median session | 12–20 min |
| Replay value | Median runs per session | 6 or more |
| Fairness | Deaths rated "my fault" by testers | 70% or more |
| Technical | Desktop 60 FPS, mobile 30 FPS on baseline | 95% of frames |
| Retention (later) | D1 with a stored local profile | measure, no target yet |

---

## 4. Core loop

```
Menu → Play → run starts (seeded)
  → move, jump, slide through segments
  → score rises with distance and clean sections
  → difficulty tier rises at 150 m / 350 m / 600 m
  → fall or quit → results → Rematch (one click) → run starts
```

Three loops, in the words of the v2.0 doc, now with timings:

- **Second loop (0–3 s):** jump. Land. Sound and squash confirm it. This must feel good with
  no music, no UI and no scoring. It is the whole product.
- **Run loop (45 s–3 min):** distance, pickups, tier change, one revive decision.
- **Session loop (15–25 min):** results, best score, next run, daily challenge.

---

## 5. Scoring

### 5.1 Principles

1. The player can compute the score in their head from what they see.
2. Distance always pays. Skill pays more. Farming pays less than moving.
3. No hidden multiplier larger than 1.5. Every term is shown on the results screen.

### 5.2 Formula (v1, to be tuned in M2 playtests)

```
score = distance_points + section_points + pickup_points + clean_bonus

distance_points = floor(metres * 6)
section_points  = sum over cleared segments of (15 * tier)      tier 1..3
pickup_points   = 25 per shard, max 1 shard per 40 m
clean_bonus     = floor(distance_points * clean_streak_factor)
                  clean_streak_factor = 0.00, 0.05, 0.10, 0.15
                  rises one step per 120 m without a hit, resets on a hit
revive_penalty  = -25% of the score at the moment of revive (applied once)
```

Worked example: 500 m, 12 segments across tiers 1–3, 8 shards, streak at 0.10 with no hit
since 200 m.

```
distance  = 500 * 6            = 3000
sections  = 4*15 + 4*30 + 4*45 =  420   (tier 1, 2, 3 mix, illustrative)
pickups   = 8 * 25             =  200
clean     = floor(3000 * 0.10) =  300
total                          = 3920
```

### 5.3 Anti-farm rules

- A run under 40 m scores zero. A run under 80 m gets half score. This kills restart spam.
- Idle time does not pay: distance is measured along the course, not by the clock.
- Pickups respawn per seed, not per attempt. Re-running the same seed gives the same shards.
- Seeds marked "daily" only score once per player per day.
- Leaderboard submission requires the input log. Rejected replays never publish (`SECURITY.md`).

### 5.4 Death, checkpoints and revive

- Falling below the course's kill plane ends the run. So does a fatal hazard hit (crusher,
  hammer at full contact). Beam hits knock back but do not kill.
- **Ranked run:** one revive allowed per run, offered at the last checkpoint passed, costs 25%
  of current score. The player chooses. Decline ends the run.
- **Practice run:** unlimited checkpoints, no score submission, progress saved locally.
- This removes the v2.0 contradiction. Checkpoints exist, but they are a cost, not a free retry.

---

## 6. Run structure

| Phase | Distance | Duration | Intent |
|---|---|---|---|
| Start pad | 0 m | 3 s | Safe, wide. Teaches jump with one obvious gap. |
| On-ramp | 20–150 m | 15–30 s | Tier 1. One hazard type per segment. |
| Build | 150–350 m | 30–60 s | Tier 2. Two hazard types combine. Tier gate 1 shows a new hazard once, safely. |
| Pressure | 350–600 m | 45–90 s | Tier 3. Timing and precision. Environmental event may start, announced. |
| Deep | 600 m+ | open | Tier 3 with tighter parameters and stacked events. Score multiplies, mistakes cost more. |

### 6.1 Elimination and results

Never force a wait. Results screen arrives in under 1 s after the fall and holds a single
primary button: **Play again**. Spectating other players is optional and never a gate.

Results show: final score, distance, time, best score, position (if ranked), the death cause in
one short line ("fell at 312 m: gap after the swinging hammer"), XP earned, challenge progress.

### 6.2 First run (no separate tutorial)

The first run is the tutorial, inside the normal course:

1. Forced forward view, wide platform. Text prompt: `WASD or left stick`. Moves.
2. One 2 m gap. Prompt: `Space / Jump`. Cannot fail: the gap has a catch net below.
3. One 1.2 m low ceiling bar. Prompt: `Ctrl / Slide`.
4. Then normal tier 1 generation with prompts retired.

Skippable with one key. Never repeated for a returning profile.

### 6.3 Death summary

One line, one cause, always shown: `fell`, `crushed`, `beam`, `out of bounds`, `quit`.
Aggregated per segment in analytics, so a segment that kills 60% of players is visible.

---

## 7. Difficulty, obstacles and generation

### 7.1 Movement first

Movement is the product. It is tuned to the values in `GAMEPLAY.md` §3 before any obstacle
work starts. Acceptance: a tester crosses 100 m of flat course and says it feels good.

### 7.2 Obstacle families for MVP (4, not 5+)

| Family | MVP members | Behaviour |
|---|---|---|
| Static platforming | gap, narrow beam, step-up, moving platform | Tests jump timing and precision |
| Rotating | spinning beam on a pillar, rotating disc | Tests timing and reading rotation |
| Crushing | vertical press with a safe beat, sliding wall | Tests rhythm and patience |
| Vanishing | platform that falls 0.6 s after contact, collapsing bridge | Tests commitment and speed |

Each obstacle declares: size, difficulty tier, required action, hazard shape, timing window,
kill-on-touch (yes/no), recovery space, and the segment slots it fits.

### 7.3 Difficulty model

Difficulty is a **tier**, not a number that grows forever. Each tier changes parameters, not
just values:

| Tier | Gap width | Reaction time available | Simultaneous hazards | Speed |
|---|---|---|---|---|
| 1 | 2.0–3.0 m | ≥ 900 ms | 1 | base |
| 2 | 2.5–3.8 m | ≥ 650 ms | 2 | base |
| 3 | 3.0–4.5 m | ≥ 450 ms | 2–3 | base +8% |

A tier 3 gap of 4.5 m is inside the 5.0 m maximum jump (`GAMEPLAY.md` §3.4), so a perfect jump
is always possible. Reaction time is the real difficulty knob.

### 7.4 Environmental events

Events are global modifiers with a fixed duration and a visible cue:

| Event | Effect | Allowed from |
|---|---|---|
| Gust | constant sideways push, shown by particle streaks | 350 m |
| Slick | friction × 0.3, surfaces turn glossy | 350 m |
| Low gravity | gravity × 0.65, jump arc reads longer | 600 m |
| Surge | forward speed × 1.15 for 20 s, edges glow | 600 m |

Rules: one event at a time until 600 m, then two. An event is announced one segment (≈8 s) before
it starts, with a banner and a sound. An event never starts inside a precision segment.

### 7.5 Content target for MVP

- 9 segments in the test sprint, 18 at the public build, 30 after launch.
- 4 families, 12 obstacle types at M3.
- 3 tiers with the parameter table above.
- 4 events.
- All segments are JSON data in `packages/content`, hand-built in code with a small helper,
  so a designer can add one without touching the generator.

Full rules: `GENERATION.md`.

---

## 8. Multiplayer (see `MULTIPLAYER.md` for the protocol)

**Model: shared seed, isolated bodies.** Everyone in a room starts the same seed at the same
moment. Players see each other when within 60 m, as cheap avatars with no collision between
players. Everyone has their own score. A fall ends your run; you see results and can requeue at
once, or watch for a few seconds.

Why not full authority: it costs 8× the server CPU, adds prediction and rollback bugs, and buys
nothing for the leaderboard as long as scores are validated from the input log.

What the server does own:

- the seed and the start time,
- the room lifecycle,
- the accepted score (after replay validation),
- the leaderboard write.

---

## 9. Platforms and accessibility

### 9.1 Browsers

Chrome, Edge, Firefox and Safari, current and previous major, on Windows, macOS, Android and
iOS. WebGL2 is the required baseline. WebGPU is optional and off by default.

### 9.2 Device baseline

Performance is claimed against named hardware, measured, not assumed:

- Mobile baseline: a 2022 mid-range Android phone (6 GB RAM, 60 Hz) in Chrome, and an iPhone 12
  in Safari. Target 30 FPS with quality tier **medium** at 1× device pixel ratio, capped at 1.5×.
- Desktop baseline: integrated graphics (Intel Iris Xe class) at 1080p, 60 FPS, quality **high**.

Any device below the baseline drops to quality **low** (no shadows, 512 px textures, 70 m draw
distance, 30 FPS cap) automatically, after a 2-second frame check at load.

### 9.3 Accessibility

Remappable keys, left/right hand layout for touch, shake and flash sliders, reduced motion,
colour-blind safe hazard palette (hazard always uses shape plus colour, never colour alone),
font scale 100–130%, and a pause on tab blur.

---

## 10. Progression and retention (MVP part)

| System | In MVP | Later |
|---|---|---|
| Local profile (name, best score, settings) | Yes | none |
| XP and level | Yes | none |
| Starter characters (3) + 6 colour variants | Yes | none |
| Achievements (12) | Yes | more |
| Daily challenge (one seed per day) | Yes | weekly |
| Leaderboard (global, weekly) | Yes | seasonal |
| Accounts, cross-device sync | No | after launch |
| Cosmetics shop, seasons, friends | No | after launch |

Full numbers: `PROGRESSION.md`.

---

## 11. Advertising (plan only, not built until M5)

Never inside the canvas. Allowed surfaces: main menu, results screen (below the Play again
button), leaderboard page. No ad on first load. No ad between a death and the results screen.
Rewarded ads are opt-in only, for a cosmetic currency, never for score or a revive.

Provider abstraction: `AdProvider` interface with `none`, `portal` (CrazyGames / Poki /
GameMonetize SDK), and `adsense-h5` implementations. See `MONETIZATION.md`.

---

## 12. Art and audio direction

Low-poly, flat-shaded, one directional light, no real-time shadows on mobile, blob shadow under
the player, palette of 12 colours, hazard red reserved for hazards only. Audio: 10 short
procedural or CC0 sounds, no music in M1, one ambience loop by M3, muted until first input
(browser autoplay rule).

---

## 13. Open questions for the owner

These need a decision before M3. They do not block M1 or M2.

1. **Title.** Chosen: **Skyprism** (D-15). The registry check is still due before paid art or a domain.
2. **Code licence.** GPL-3.0 limits nothing except source availability, but some portals ask
   for non-exclusive rights. Confirm GPL-3.0 or switch to MIT (`DECISIONS.md` D-16).
3. **Ad route.** Own site with AdSense H5, or a portal SDK. This changes the launch plan and
   the domain decision, not the game.
4. **Region.** India-first hosting (Mumbai) or global from day one. Cost differs (`MONETIZATION.md` §5).
5. **Age positioning.** 13+ or family. This changes ad demand and privacy work (`SECURITY.md` §6).
```
