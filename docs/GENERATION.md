# Course Generation — seed to segments, and fairness

The generator turns one 32-bit seed into a list of segment descriptors. It is pure, fast and
has no side effects. The client calls it for play. The server calls it to validate a score.
The bot tool calls it 10,000 times at build time to prove the courses are fair.

Interface: `ARCHITECTURE.md` §5. Physics limits: `GAMEPLAY.md` §3.

## 1. Why a generator and not a fixed course

A fixed course is fair and cheap, but players memorise it in an hour. A pure random course
produces impossible jumps. The generator is the middle: random order, constrained geometry,
checked by a bot before a seed ever ships.

The generator never invents geometry from nothing. It picks hand-built segments from
`packages/content` and adjusts a small set of allowed parameters. Every segment in the pack is
a designer's work, tested alone.

## 2. Pipeline

```
seed (uint32)
  │
  ├─► rng = xoshiro128** (seed, contentVersion hash)
  │
  ├─► family bag: weighted shuffle of 4 obstacle families
  ├─► tier plan: distance → tier, with gates at 150 / 350 / 600 m
  ├─► loop: pick segment that fits (family, tier, entry/exit height, width)
  │       place, advance cursor, record descriptor
  │
  ├─► rule check on the whole list (GENERATION §4)
  │       fail → repair local window, max 8 attempts
  │
  └─► SegmentDesc[]  (numbers only, no geometry)
```

Cost target: under 2 ms for 400 segments on a laptop, under 8 ms on the mobile baseline.
The client generates at run start, before the countdown, not during play.

### 2.1 Seed derivation

| Source | Seed |
|---|---|
| Solo run | `crypto.getRandomValues` uint32, shown in the pause menu as a 8-char code |
| Daily challenge | `hash32("daily:" + YYYY-MM-DD + contentVersion)` |
| Multiplayer room | server `crypto.randomInt(0, 2^32)` once per round |
| Practice, chosen seed | the code typed by the player, decoded to uint32 |

`contentVersion` is the first 8 hex characters of the SHA-256 of the content pack
(`segments/*.json` + `obstacles/*.json` + `balance.json`). Two builds with the same content
produce the same course. A content edit changes every course, which is correct: the old
courses no longer exist.

### 2.2 RNG

`xoshiro128**` with a SplitMix32 warm-up, implemented in `packages/gen/src/rng.ts`. It is
small, fast, and identical in every browser and in Node, because it uses only 32-bit integer
maths. Do not use `Math.random`, and do not use floating-point trig in the RNG.

The RNG produces:

- `nextU32()`,
- `rangeInt(min, max)` inclusive,
- `pick(list)`,
- `shuffle(list)` (Fisher–Yates),
- `chance(p)` with integer compare, not float compare.

Every call is part of the seed contract. Changing the number or order of calls changes every
course. The generator version is therefore part of `contentVersion`.

## 3. Segment descriptors

A segment is data. The generator chooses it; the client builds geometry from it.

```jsonc
{
  "id": "gap_wide_02",
  "family": "static",
  "tier": 1,
  "lengthM": 24,
  "entry": { "widthM": 6.0, "heightM": 0.0 },
  "exit":  { "widthM": 6.0, "heightM": 0.0 },
  "slots": ["early", "mid"],
  "requires": ["run", "jump"],
  "precision": false,
  "parts": [
    { "type": "platform", "fromM": 0,  "toM": 5,  "widthM": 6.0 },
    { "type": "gap",      "fromM": 5,  "toM": 7.4, "dropM": 0 },
    { "type": "platform", "fromM": 7.4, "toM": 24, "widthM": 6.0 }
  ],
  "pickups": [ { "atM": 6.2, "heightM": 1.0, "kind": "shard" } ],
  "difficultyTags": ["gap"],
  "minTier": 1,
  "weight": 10,
  "notes": "Teaching gap. Wide landing. Never has a hazard."
}
```

Field rules:

| Field | Rule |
|---|---|
| `lengthM` | 8–40 m. The generator knows the cursor position from this. |
| `entry` / `exit` | width and height must match the neighbouring segment within 1.5 m width and 0.5 m height. |
| `slots` | `start`, `early`, `mid`, `late`, `precision`. The generator obeys the tier plan. |
| `tier` | one tier, or `minTier` plus a scaling table for a segment that can appear in several tiers. |
| `parts` | platform, gap, beam, step, movingPlatform, spinner, press, slidingWall, fallAway, bridge, bar, eventAnchor. |
| `pickups` | at most 1 shard per 40 m of course, placed by the generator, not by the segment. |
| `precision` | true means no event starts here and no new hazard is introduced here. |

A segment that can appear in more than one tier declares a `tiers` map with the parameters that
change, for example gap width and hazard period. The generator picks the entry for the current
tier. A segment without a tier entry is not used at that tier.

## 4. Fairness rules (the contract)

These rules are checked on the final list. Each rule has a stable code, used in test output.

| Code | Rule | Value |
|---|---|---|
| F-01 | Gap length | ≤ 4.5 m flat, ≤ 3.4 m with 0.5 m rise, ≤ 2.3 m with 1.0 m rise |
| F-02 | Same-height rule | A gap at the maximum is always flat; a rise is only allowed with a shorter gap |
| F-03 | Landing width | ≥ 2.4 m at tier 1, ≥ 2.0 m at tier 2, ≥ 1.6 m at tier 3 |
| F-04 | Run-up before a gap | ≥ 3.0 m of flat ground, or the segment declares `noRunUp` and uses a short gap (≤ 2.0 m) |
| F-05 | Landing run-out | ≥ 2.0 m after a gap before the next hazard |
| F-06 | Reaction time | ≥ 900 / 650 / 450 ms by tier, measured from visibility at the baseline camera |
| F-07 | Hazard count | 1 at tier 1, 2 at tier 2, 2–3 at tier 3, never more |
| F-08 | Family streak | No more than 2 segments of the same family in a row |
| F-09 | New hazard intro | The first segment after a tier gate introduces one hazard, alone, on a wide platform |
| F-10 | Checkpoint spacing | Ranked: a checkpoint at least every 5 segments; practice: every 3 |
| F-11 | Event safety | No event starts in a `precision` segment or in the first 3 segments |
| F-12 | Height budget | Total rise from the start ≤ 60 m over any 400 m, so the camera reads the course |
| F-13 | Ceiling clearance | Slide bars leave ≥ 0.95 m; jump space leaves ≥ 2.2 m above the head |
| F-14 | Kill plane | Every segment has a kill plane 12 m below its lowest platform |
| F-15 | Pickup reach | Every shard is reachable from the natural run line with no extra jump |

Rules F-01 to F-05 are the ones that prevent unfair deaths. F-06 is the difficulty knob. If a
designer wants a harder segment, they raise hazard speed or lower the reaction time to the
tier floor, not the gap width past 4.5 m.

### 4.1 Repair, then reject

The generator keeps the last 4 segments in a window. When a rule fails at the cursor:

1. Re-pick the current segment with the offending family excluded (up to 4 attempts).
2. If it still fails, insert a `breather` segment from tier 1 and continue.
3. If a whole seed fails after 8 repairs, throw. The bot tool reports it. The seed is never
   served: the server picks a new seed, and the client shows "preparing course" for under 1 s.

A throw is a bug, not a normal path. Build fails if any seed in the 10,000-seed corpus throws.

## 5. Bot validation

`tools/bots/fairness.ts` runs in Node with the same `gen` and `sim` packages as the game.

| Property | Value |
|---|---|
| Seeds per build | **10,000** fixed seeds from a stored list |
| Player model | greedy bot: jumps at the last legal frame, slides when a bar is ahead |
| Step size | the same 1/60 s fixed step |
| Timeout | 3 min of simulated time per seed |
| Pass condition | the bot reaches 1,000 m on every seed |
| Report | deaths per rule code, worst 20 seeds, distance histogram |

The bot is deliberately simple. If a greedy bot cannot pass, a human cannot pass without luck.
A human-optimal bot is not needed and would hide precision problems.

Add a second bot with 80 ms of input delay and 5% random action noise. It should reach 300 m
on 95% of seeds. That is the "human" check. Both bots are tools, not unit tests, because a
10,000-seed run takes minutes.

At M3 the corpus grows to 25,000 seeds and runs on every pull request that touches
`packages/content`, `packages/gen` or `packages/sim`.

## 6. Content pack rules

| Rule | Value |
|---|---|
| Segments in the test sprint | **9**, in 4 families |
| Segments at the public build | **18** |
| Segments after launch | 30 |
| Obstacle types at M3 | 12 |
| Max triangles per segment | 3,000 |
| Max materials per segment | 2 |
| Max moving bodies per segment | 3 |
| Naming | `<family>_<shape>_<two digits>`, for example `vanish_bridge_01` |
| Validation | Zod schema at build, plus `npm run content:check` |

A designer adds a segment by writing one JSON file and a small geometry helper. They do not
edit the generator. The generator learns about a new segment from its `family`, `tier` and
`slots` fields.

## 7. Determinism limits

The generator is integer-only and fully deterministic. The simulation is not bit-identical
across browsers, because WASM float maths differs. So:

- the same seed gives the same segments, always;
- the same input log gives almost the same trajectory, within tolerance
  (`MULTIPLAYER.md` §5).

Keep floats out of segment placement. Positions snap to 0.1 m and angles to 1°. This removes
one source of divergence at almost no visual cost.

## 8. Acceptance tests

1. `generate({seed: 1234})` twice gives byte-identical JSON.
2. All 10,000 corpus seeds pass the greedy bot to 1,000 m.
3. No seed trips a fairness rule in the final list. Checked by re-running the rule pass.
4. The noisy bot reaches 300 m on ≥ 95% of seeds.
5. Generation of 400 segments is under 2 ms on desktop, under 8 ms on the mobile baseline.
6. Changing one byte of a segment changes `contentVersion` and therefore every course.
7. A rejected seed never reaches the player: the server retries with seed + 1 and logs it.
