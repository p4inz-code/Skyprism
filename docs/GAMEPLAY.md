# Gameplay: movement, rules, scoring detail

Companion to `GDD.md`. The GDD says *what* the game is. This document says *how it behaves*,
with numbers a programmer can implement and a tester can check.

All values are starting values. They are tuned in M2 playtests. Any change is a new row in
`DECISIONS.md`, not a silent edit here.

## 1. Verbs

The player has three verbs and one failure state.

| Verb | Input (desktop) | Input (touch) | Input (gamepad) |
|---|---|---|---|
| Move left / right | `A` `D` or arrow keys | left thumb area, horizontal drag | left stick X |
| Jump | `Space` | tap right side | `A` / cross |
| Slide | `Ctrl` or `S` | swipe down on right side | `B` / circle |
| Dash | `Shift` or `E` | swipe right on the right side | `X` / square |
| Long jump | jump during a slide | jump during a slide | jump during a slide |
| Look (camera) | mouse drag, or `Q` `E` | drag anywhere on the right half | right stick |
| Pause | `Esc` | pause button | `Start` |
| Rematch | `Enter` on results | tap primary button | `A` |

Camera control is optional. The course turns gently, and the camera follows the course
direction on its own, so a player never needs to steer the view to survive. This keeps the
one-thumb mobile case possible.

Dash and long jump are the day 3 additions. Double jump, wall run, attack and crouch-walk stay
out. Each one adds a state and a tutorial beat for a small gain.

## 2. Player body

| Property | Value |
|---|---|
| Collider | capsule, radius 0.35 m, total height 1.8 m |
| Slide collider | capsule, radius 0.35 m, total height 0.9 m |
| Mass | 70 kg (only matters for push-out, not for jump) |
| Visual | low-poly figure, 1.8 m tall, feet on the origin |
| Ground check | short shape cast down, 0.08 m |
| Step height | 0.25 m, so small lips do not stop the player |
| Max slope | 50° |

The body is kinematic. It is moved by the character controller, never by forces. A kinematic
body does not get pushed by other players, and it does not jitter on moving platforms.

## 3. Movement values

### 3.1 Forward speed

The course moves the player forward. The player adds steering, not thrust.

| State | Speed |
|---|---|
| Base run speed | **7.5 m/s** |
| Tier 3 speed modifier | **+8%** (8.1 m/s) |
| Surge event | **×1.15** for 20 s |
| Air control, horizontal | 60% of ground acceleration |
| Ground acceleration | 40 m/s² (reaches full strafe in about 0.09 s) |
| Air acceleration | 24 m/s² |
| Turn rate of the course-following camera | 45°/s, eased |

Base speed is fixed by the course, not by input. Holding forward is not a mechanic. This makes
the run readable and makes the replay cheap to validate: one forward vector per frame.

Strafe (left/right) speed is 3.5 m/s. It is for lining up a jump, not for dodging.

### 3.2 Jump

| Property | Value |
|---|---|
| Upward velocity | **8.0 m/s** |
| Gravity | **24 m/s²** |
| Rise time | 0.333 s |
| Total air time | **0.667 s** |
| Peak height | **1.33 m** |
| Horizontal reach at 7.5 m/s | **5.00 m** |
| Long jump reach (jump during a slide) | **5.75 m** |
| Coyote time (jump after leaving a ledge) | **0.10 s** |
| Jump buffer (jump pressed early) | **0.12 s** |
| Jump height | fixed. A tap and a hold reach the same height |
| Cooldown | none |

The jump is fixed height. A cut made a normal press fall short of the 3 m and 4 m gaps, so it was
removed (D-32). Every gap in the course is cleared by the same press.

The long jump is a jump during a slide. It cancels the slide and keeps the slide's 1.15x forward
speed for the 0.667 s air time, so the reach is 5.75 m. It is the clean way to cross a gap wider
than 5.00 m.

The numbers are chosen so that the design maximum gap of 4.5 m (tier 3) sits inside the 5.00 m
reach with a 0.50 m margin. Because the collider has a 0.35 m radius, the player also gains up
to 0.35 m on take-off and 0.35 m on landing against a ledge edge. The true margin is therefore
closer to 1.0 m. The gap distance in data is edge to edge, on flat ground, at the same height.

The 5.00 m reach applies to a flat jump. A jump *up* to a higher platform is shorter: every
0.1 m of rise removes about 0.19 m of reach. `GENERATION.md` §4 uses this rule and never pairs
a maximum gap with a rise.

### 3.3 Slide

| Property | Value |
|---|---|
| Duration | 0.55 s |
| Height while sliding | 0.9 m |
| Speed | ×1.15 of current forward speed |
| Recovery | 0.15 s, no second slide. A jump during the slide is a long jump |
| Cooldown after recovery | none |
| Air slide | not allowed |

A slide that ends under a ceiling is held until the ceiling clears. It never pushes the player
into geometry. A jump during the slide is allowed and becomes a long jump (§3.2). The recovery
still blocks a jump after the slide ends.

### 3.4 Dash

| Property | Value |
|---|---|
| Speed | **18 m/s** |
| Duration | **0.18 s** |
| Extra distance | about **3.3 m** |
| Cooldown | **1.2 s** |
| Air use | allowed |
| Input | `Shift` or `E` |

The dash sets the forward speed to 18 m/s for 0.18 s, then returns to the run speed. It does not
change the jump. A dash and a jump in the same frame add their distance: about 8.3 m from a
standing start. The cooldown starts when the dash starts, so the next dash is ready 1.2 s later.
The HUD meter shows the cooldown.

### 3.5 What the numbers mean for level data

| Limit | Value | Where it is enforced |
|---|---|---|
| Max gap on flat ground | 5.6 m | `generator.ts` |
| Max gap with 0.5 m rise | 3.4 m | same |
| Max gap with 1.0 m rise | 2.3 m | same |
| Min platform width (landing side) | 2.4 m at tier 1, 1.6 m at tier 3 | same |
| Min clearance under a slide bar | 0.95 m | content schema |
| Max step-up | 0.25 m without a jump | collider |

The normal jump reaches 5.00 m. A long jump reaches 5.75 m, and a dash adds 3.3 m, so the endless
generator caps a gap at 5.6 m. Gaps over 5.0 m appear only after segment 8. The 4.5 m design cap
stays for hand-built segments.

### 3.6 Feel targets (acceptance for M2)

A tester crosses 100 m of flat course, then a 3 m gap, then a 1.2 m slide bar, then a 5.5 m gap
with a long jump, with no obstacles. Ask four questions:

1. "Did the jump feel too floaty, too heavy, or right?" Target: 2 of 3 say right or close.
2. "Could you predict where you would land?" Target: yes for all testers.
3. "Start another run without being asked?" Target: 60% of testers, per the GDD.
4. "Did the dash and the long jump feel like extra control, not a shortcut?" Target: 2 of 3
   say yes.

If air time feels wrong, change gravity and jump velocity together so that air time and reach
stay at the values above. Do not change reach to fix feel.

## 4. Camera

| Property | Value |
|---|---|
| Type | third person, over the right shoulder |
| Distance | 4.5 m behind the player |
| Height | 2.0 m above the feet, looking slightly down (-12°) |
| Look ahead | camera target 6 m in front of the player |
| Field of view | 70° desktop, 78° mobile portrait |
| Smoothing | position 8/s, rotation 6/s, exponential |
| Collision | none needed; the course is open air |
| Shake | 0 by default, slider 0–100% |

The camera never rotates faster than the course turns. On a sharp turn the player sees the
turn one beat early. That is the intended reading aid.

## 5. Scoring, in full

Formula and examples are in `GDD.md` §5.2. This section adds the parts a programmer needs.

### 5.1 Terms and rounding

```
distance_points = floor(distance_m * 6)
section_points  = 15 * tier for each cleared segment
pickup_points   = 25 * shards
clean_bonus     = floor(distance_points * clean_factor)
                  clean_factor in {0.00, 0.05, 0.10, 0.15}
revive_penalty  = -floor(score_at_revive * 0.25)
```

- `distance_m` is metres along the course centre line, floored to an integer.
- A segment is cleared when the player passes its end trigger, alive and on the course.
- `clean_factor` starts at 0.00, rises one step each 120 m without a hit, caps at 0.15, and
  resets to 0.00 on a hazard hit or a revive.
- A hit is any contact with a hazard that is not fatal, or a fatal contact that triggers a
  revive. Falling counts as a hit when the player revives.
- All terms are integers. The results screen shows each term on its own line.

### 5.2 Score floor rules

| Condition | Result |
|---|---|
| Run under 40 m | score 0, no submission |
| Run 40–80 m | score halved, submitted |
| Practice mode | no submission ever |
| Daily seed, second attempt in the same day | no submission |
| Revive used | 25% loss, once, shown on results |
| Quit before death | score counted at the quit distance, half value |

### 5.3 Results screen order

1. Final score, large.
2. Distance, time, death cause in one line.
3. Score breakdown: distance, sections, shards, clean bonus, revive penalty.
4. Best score and rank (if the leaderboard answers in time).
5. XP bar and achievements earned, if any.
6. **Play again** (primary), **Change mode** (secondary), ad slot below (never above).

### 5.4 Death causes

One string, chosen by the first condition that matches:

| Cause | Trigger |
|---|---|
| `fell` | y below the segment kill plane |
| `crushed` | fatal crusher contact |
| `beam` | fatal rotating beam contact at full speed |
| `burned` | fatal laser or fire contact (content may add these later) |
| `out of bounds` | left the course volume sideways for 0.5 s |
| `quit` | player left the run |

A non-fatal hit shows a short flash and a sound, plus a small "hit" marker on the HUD clean
meter. It does not show a message.

## 6. Difficulty

Tier table: `GDD.md` §7.3. Tier gates at 150 m, 350 m and 600 m. Tier is a property of the
segment, so the tier changes when the player enters a segment of the next tier, not at an
exact metre. The gate values are the earliest metre at which a higher-tier segment may appear.

| Tier | Gap | Reaction time | Simultaneous hazards | Speed | New hazard shown |
|---|---|---|---|---|---|
| 1 | 2.0–3.0 m | ≥ 900 ms | 1 | 7.5 m/s | one per gate, alone, on a wide platform |
| 2 | 2.5–3.8 m | ≥ 650 ms | 2 | 7.5 m/s | combined pairs |
| 3 | 3.0–4.5 m | ≥ 450 ms | 2–3 | 8.1 m/s | precision and rhythm |

Reaction time is measured as: the moment a hazard first becomes visible on screen at the
baseline camera, to the last moment the required action still works. Content validation
computes it from the geometry, not by eye.

## 7. Environmental events

Effects and gates: `GDD.md` §7.4. Rules a programmer needs:

- Event duration: 20 s for Gust, Slick and Surge; 15 s for Low gravity.
- Announcement: banner text, icon, one sound, 8 s before the start (one segment).
- Never active in the start pad, the first 3 segments of a run, or a segment marked
  `precision: true`.
- One event at a time below 600 m; two allowed above 600 m, never the same pair twice in a row.
- Modifiers apply to the physics constants, and the HUD shows the active modifier.
- An event cannot start if the next 2 segments are in the same family as the last 2.

## 8. Checkpoints and revive

- Checkpoint markers sit at the start of a segment, every 3–5 segments.
- Ranked: the first fall offers a revive at the last checkpoint passed, for 25% of the current
  score. The offer lasts 5 s, then the run ends. One revive per run.
- Practice: every checkpoint is a free respawn. Progress and best distance are saved locally.
- A revive restores the clean factor to 0.00, keeps shards, and keeps distance.

## 9. Idle, pause and focus loss

| Case | Behaviour |
|---|---|
| Tab loses focus | keys clear. Auto-pause is not built yet |
| Pause during a ranked run | allowed, but the run is marked `paused` and cannot enter the weekly top 100 |
| 10 s with no input | the run continues; the game never pauses itself mid-run |
| Browser resize | resize the canvas, keep the camera FOV rule, no restart |

Day 3 implements the pause, settings, quit and results panels. The pause menu stops the run timer
and the simulation. Auto-pause on focus loss is not built yet.

The pause rule exists because a pause button is a way to freeze a hazard and time a jump.
Practice mode can pause freely. Ranked runs can pause to answer a door, but not to compete.

## 10. Acceptance tests for this document

1. A player with exact inputs on flat ground jumps 5.00 m ± 0.05 m. Measured in `sim` tests.
2. A jump from a slide reaches 5.75 m ± 0.05 m. Measured in `sim` tests.
3. A dash adds 3.3 m ± 0.2 m and is ready again after 1.2 s. Measured in `sim` tests.
4. The 5.6 m maximum gap is crossed by a bot with a long jump or a dash.
5. A tap and a hold reach the same 1.33 m peak (D-32).
6. Slide under a 0.95 m bar never clips the bar.
7. A fall at 312 m shows exactly `fell at 312 m` plus the cause line, in under 1 s.
8. Score terms recomputed by hand from a recorded run match the results screen exactly.
9. A pause during a ranked run removes the run from top-100 eligibility.
