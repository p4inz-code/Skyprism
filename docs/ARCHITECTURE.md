# Architecture

No code exists yet. This document fixes the shape so each milestone has a known place to land.
Stack and reasons: `RESEARCH.md`. Decisions: `DECISIONS.md`.

## 1. Principles

1. **One simulation, two hosts.** Movement, collision, scoring and generation live in
   `packages/sim` and `packages/gen`. They import no DOM and no network code. The browser runs
   them for play. Node runs them for validation. A change to one is a change to both.
2. **The client draws and reads input. That is all.** If a rule needs to be true, it lives in
   `sim`, not in a scene class.
3. **The server owns identity, seeds, accepted scores and the leaderboard.** It does not own
   per-frame character position in MVP.
4. **Everything that can be data is data.** Segments, obstacles, tiers and balance numbers are
   JSON with a Zod schema, not code branches.
5. **Every system has an off switch.** Ads, analytics, multiplayer, leaderboard submit.

## 2. Repository layout

```
apps/client
  src/main.ts            boot, canvas, quality detect
  src/game/              scene, render loop, segment streaming, avatars
  src/ui/                DOM screens: menu, HUD, results, settings
  src/net/               Colyseus client, message types
  src/platform/          input (keyboard, touch, gamepad), storage, ads
  public/                assets, atlases, sounds
apps/server
  src/index.ts           Colyseus bootstrap, health endpoint
  src/rooms/RaceRoom.ts  room lifecycle, seed, score accept
  src/http/              /api/events, /api/scores, /api/leaderboard, /api/profile
  src/db/                schema, queries, migrations
packages/sim
  src/player.ts          movement state machine (the same code on both hosts)
  src/collide.ts         Rapier world wrapper, shape casts, triggers
  src/score.ts           scoring formula, pure functions
  src/replay.ts          input log format, step, compare
packages/gen
  src/generator.ts       seed → segment list
  src/rules.ts           fairness constraints
  src/rng.ts             seeded RNG (xoshiro128**)
packages/content
  segments/*.json        hand-built segment definitions
  obstacles/*.json       obstacle definitions
  balance.json           tiers, speeds, gravity, jump values
tools
  bots/                  headless player bots for fairness and load
  bench/                 frame-time and bundle-size reports
```

Workspace: npm workspaces (no extra tool). One `package.json` per package.

## 3. Client architecture

### 3.1 Layers

```
input ──► intent (move, jump, slide, camera) ──► sim.step(state, intent, dt) ──► state
                                                          │
                        gen.output (read only) ◄───────────┘
                                                          ▼
                                              renderer (three.js) + HUD (DOM)
```

- The render loop is a single `requestAnimationFrame` function with a fixed-step accumulator:
  simulation at 60 Hz, render at display rate with interpolation between the last two states.
- Render never mutates simulation state. It reads a snapshot.
- HUD updates are event-driven (score changed, tier changed, player died), not per frame DOM writes.

### 3.2 Fixed step

```ts
const STEP = 1 / 60;
let acc = 0;
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.25); // clamp after a tab stall
  last = now;
  acc += dt;
  while (acc >= STEP) { sim.step(world, intent, STEP); acc -= STEP; }
  render(acc / STEP); // alpha for interpolation
  requestAnimationFrame(frame);
}
```

A clamped delta prevents the "tabbed away, came back, fell through the floor" bug.

### 3.3 Streaming

The generator returns a list of segment descriptors for the whole run (it is cheap, pure and
seeded). The client only instantiates:

- the current segment,
- the next 2 segments,
- the previous 1 segment (for camera pull-back and death framing).

Beyond that, descriptors are numbers. Geometry for a segment is built once, then returned to a
pool when the segment leaves the window. Target: 3 segments of geometry alive, under 60k triangles.

### 3.4 Rendering

- One `WebGLRenderer`, `antialias` off on mobile, `powerPreference: 'high-performance'`.
- One directional light, no shadow map on mobile. Blob shadow mesh under the player.
- Materials: `MeshLambertMaterial` or a single custom flat-shaded shader. No PBR.
- Draw calls: merge static segment geometry into one mesh per segment per material. Target under
  60 draw calls.
- No post-processing in MVP.

### 3.5 UI

Plain DOM overlay above the canvas. Screens: `menu`, `play`, `results`, `settings`, `leaderboard`,
`profile`. One router function that swaps a container's contents. CSS custom properties hold the
design tokens from `UI-UX.md`.

## 4. Server architecture

```
Browser ──HTTPS──► Cloudflare Pages (static bundle)
        └─WSS────► Fly.io  Node 24  ┌─ Colyseus: /race room (10 Hz state)
                                     └─ HTTP: /api/*  ──►  Neon Postgres
```

- One Node process holds all rooms. A room is created on demand and disposed 30 s after the last
  player leaves.
- Tick rate: 10 Hz for avatar positions and scores. Input is not relayed; each client simulates
  its own body from the shared seed, so the network carries state, not input.
- HTTP API is the same process, mounted on `/api`, so there is one deploy unit.

### 4.1 Room limits

| Limit | M4 value | Note |
|---|---|---|
| Players per room | 8 | Measured before raising (`MULTIPLAYER.md` §7) |
| Rooms per process | 40 | ~320 players, target < 25% CPU on 1 shared vCPU |
| Room idle timeout | 30 s | Then dispose |
| Max message size | 512 B | Reject larger frames |
| Messages per second per client | 30 | Token bucket, drop excess |

## 5. Generator interface

```ts
// packages/gen
type GenInput = {
  seed: number;          // server-chosen, uint32
  difficultyRamp: 'standard' | 'gentle' | 'hard';
  contentVersion: string; // hash of the content pack
  countSegments: number;  // default 400 (enough for ~13 km)
};
function generate(input: GenInput): SegmentDesc[];
```

`contentVersion` is part of the seed derivation. A content change makes old replays
unverifiable, which is honest and expected: scores from an old content version keep their
leaderboard entry but cannot be re-verified.

## 6. Data model

```sql
player(id uuid pk, handle text, created_at, last_seen_at, is_guest bool, settings jsonb)
run(id bigserial pk, player_id uuid, seed int, content_version text,
    mode text, score int, distance_m int, duration_ms int, death_cause text,
    revives int, input_log bytea, created_at timestamptz)
run_validation(run_id bigint pk, verdict text, score_delta int, checked_at timestamptz)
best_score(player_id uuid, mode text, score int, run_id bigint, updated_at,
           primary key (player_id, mode))
daily_seed(day date pk, seed int, content_version text)
event_day(day date, name text, mode text, count bigint, sum_a int, sum_b int,
          primary key (day, name, mode))
```

- `run` is append-only. No updates after insert except the companion validation row.
- `best_score` is a small table, not a view, so a leaderboard read is one index scan.
- The leaderboard query orders by `score desc` on `best_score` filtered by `mode`, with an index
  on `(mode, score desc)`.
- Guests are real `player` rows with `is_guest = true` and a handle like `Guest-7f3a`. This keeps
  every score path identical and makes account linking a row update, not a migration.

## 7. Trust boundaries

| Data | Trusted from client? | Why |
|---|---|---|
| Seed | No | Comes from server room state or `daily_seed` |
| Score | No | Recomputed from the input log on the server |
| Distance | No | Derived from the same replay |
| Position (live) | Yes, cosmetic | Only affects what other players see |
| Settings, cosmetics | Yes | Local, no competitive value |
| Guest identity | Partial | Server issues the token; the client stores it |

## 8. Failure behaviour

| Failure | Behaviour |
|---|---|
| Server unreachable | Solo still plays. Score queues locally, submits on next load. |
| Leaderboard down | Results screen hides rank, shows score. No error dialog. |
| Replay rejected | Score keeps local best, is not published. Player sees "score under review" once. |
| Room full | Auto-retry another room, then fall back to solo with a short notice. |
| WebGL2 missing | Show a static page: "This game needs WebGL2" with a browser link. |
| Database down | Server serves rooms, refuses score writes, returns 503. Game does not break. |

## 9. Scaling path

1. **One machine** (launch): one Fly machine, one Neon instance. Handles about 40 rooms.
2. **Two machines**: add Colyseus Redis presence driver so the matchmaker sees all rooms.
3. **Read scale**: leaderboard served from a cache table refreshed every 30 s.
4. **Regional**: second Fly region, matchmaking prefers lowest latency region.

No step needs a rewrite. Steps 2 and 3 are additive.

## 10. Diagram

```
             ┌─────────────┐
  player ───►│  CF Pages   │  static bundle (TS + assets)
             └──────┬──────┘
                    │ WSS  10 Hz state
             ┌──────▼──────┐       ┌──────────────┐
             │ Colyseus    │──────►│ Neon Postgres│
             │ RaceRoom    │       └──────────────┘
             │ /api/*      │
             └──────┬──────┘
                    │ replay job (in-process queue)
             ┌──────▼──────┐
             │ packages/sim│  recompute score from input log
             └─────────────┘
```
