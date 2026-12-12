# Multiplayer and Score Validation

Model: **shared seed, isolated bodies**. Everyone in a room runs the same course at the same
time. Each player simulates only their own body. Players see each other as avatars with no
collision. Everyone has their own score. A fall ends that player's run and does not affect
anyone else.

Why: `GDD.md` §8 and `ARCHITECTURE.md` §1. Server simulation of 8 bodies costs CPU and adds
prediction bugs, and it is not needed to trust a score if the server replays the input log.

## 1. Room lifecycle

```
create ─► lobby (≤ 10 s) ─► countdown (3 s) ─► run (45 s–3 min) ─► results (8 s) ─► lobby
                                    ▲                                              │
                                    └──────────────── new seed ───────────────────┘
```

| Phase | Duration | What happens |
|---|---|---|
| `lobby` | until 2 players or 10 s | players join, names shown, seed not yet sent |
| `countdown` | 3 s | seed and `startAt` sent; client generates the course |
| `run` | 45 s – 3 min | 10 Hz state, each client simulates its own body |
| `results` | 8 s | scores validated, leaderboard written, requeue button |

- A room holds **8 players**. A joining player above the limit goes to a new room.
- A room is disposed **30 s** after the last player leaves.
- A player who joins during `run` watches until the next round. The UI says "next round in
  N s" and offers solo play now.
- A player who falls can watch the remaining players or press Play again, which puts them in
  a new room. Never a forced wait.

## 2. Wire protocol

Transport: Colyseus WebSocket, one room per round, `@colyseus/schema` for state,
`@colyseus/sdk` on the client.

### 2.1 Server to client

| Message | Rate | Payload |
|---|---|---|
| room state | on change | phase, seed, startAt, round, contentVersion, player count |
| player state | **10 Hz** | id, x, y, z (cm), yaw (1°), anim, score, tier, alive, finished |
| event | on change | event name, start in s, duration, global flag |
| score ack | once per run | verdict, accepted score, rank |

Player state is packed: 3 × int16 for position, 1 × uint8 for yaw, 1 × uint8 for anim, 2 ×
uint32 for score and tier, plus id. About 20 bytes per player. At 8 players and 10 Hz that is
about **1.7 KB/s down** per client. Upstream from a client is only join, leave and the end of
run message; the input log goes over HTTPS, not the socket.

### 2.2 Client to server

| Message | Rate | Payload |
|---|---|---|
| ready | once | protocol version, client build hash |
| finish | once | distance, time, score claim, log hash, log size |
| ping | 1 Hz | client clock sample for the offset estimate |

The input log is uploaded by `POST /api/scores` after `finish`. It is not sent on the socket,
so a slow upload cannot stall the room and a large log cannot block the game channel.

## 3. Start synchronisation

1. Server sets `startAt = serverNow + 3000 ms` and sends it with the seed.
2. Client estimates the clock offset from Colyseus server time, corrected over 5 samples.
3. Client starts simulating when the offset clock reaches `startAt`. The 3 s countdown hides
   an offset error of up to ±150 ms.
4. If the offset error is larger than 250 ms, the client starts anyway but does not submit a
   ranked score. It shows "connection jitter, this run is practice" once.
5. The server accepts a run that starts within ±400 ms of `startAt`. A start outside that
   window is validated as practice, not ranked.

This is why the score does not need frame-perfect start agreement: the server replays from
the seed and the log, not from wall-clock time.

## 4. Input log format

```
header (16 B)   magic "PVL1" | version u8 | mode u8 | flags u8 | reserved u8
                seed u32 | contentVersion u32 | startOffsetMs u16
frames          N × 3 B at 60 Hz
                buttons u8 (bit0 left, bit1 right, bit2 jump, bit3 slide, bit4 reserved)
                axisX   i8 (-127..127)
                cameraYawDelta i8 (-127..127, 1.4° per unit, clamped)
tail (12 B)     claimedDistanceM u32 | claimedScore u32 | crc32 u32
```

| Property | Value |
|---|---|
| Frame rate | 60 Hz, fixed, same as the simulation |
| Size for 3 min | 3 × 60 × 180 = **32.4 KB** plus 28 B header/tail |
| Max accepted size | **64 KB** (a longer run is clamped, not rejected) |
| Max accepted duration | 200 s of frames |
| Compression | none; the log is small and gzip is not worth the CPU |
| Integrity | CRC32 over the frames, checked before replay |
| Storage | `bytea` in `run.input_log` (`ARCHITECTURE.md` §6) |

If the frame count and the claimed duration disagree by more than 1 s, the log is rejected.

## 5. Replay validation

The server loads the same `packages/sim` and `packages/gen`, rebuilds the course from the seed
and steps the body at 60 Hz with the logged inputs. It does not trust any client number.

| Compared value | Tolerance | Reason |
|---|---|---|
| Final distance | max(2 m, 0.5%) | float divergence in WASM |
| Final score | max(50 points, 2%) | score is derived from distance and timers |
| Duration | ±400 ms | clock and frame alignment |
| Death cause | must match, or `quit` | a wrong cause means a wrong simulation |
| Segment reached | must match exactly | integer data, no float |

Verdicts:

| Verdict | Condition | Effect |
|---|---|---|
| `accept` | all values inside tolerance | server score published, client score ignored |
| `clamp` | score differs but distance is inside tolerance | server score published, player sees no message |
| `reject` | distance or segment outside tolerance, bad CRC, bad header | score not published, `run_validation` row written |
| `error` | server could not replay (bug, missing content version) | score held, retried once, then rejected |

The accepted score is always the **server** number, never the client number. A `clamp` is not
an accusation; it is normal float drift.

### 5.1 Cost and queue

| Item | Value |
|---|---|
| Steps for a 3 min run | 10,800 |
| Target CPU per replay | ≤ 1.5 s on one shared vCPU |
| Queue | in-process, one job at a time per room, concurrency 2 per process |
| Rate limit | one submission per player per 5 s, 20 per hour |
| Priority | top-100 candidate scores first, then first-in-first-out |

If p95 replay cost passes 2 s at M4 load test, the fallback is: validate 100% of scores that
would enter the top 100, and a random 10% of other scores immediately; the rest are validated
in a nightly batch and hidden from the leaderboard until then. Recorded in `DECISIONS.md`
D-22, measured at M4, not assumed now.

### 5.2 Anti-cheat limits, stated honestly

- A player can still fake inputs that a human could not time. Replay proves the score is
  *possible*, not that a human did it.
- A modified client can send a valid log for a run it did not play. The log is only tied to the
  guest token, so this is detectable by statistics (impossible consistency, superhuman
  reaction distribution), not prevented.
- Never claim "cheat-proof". The claim is "score must be reproducible from inputs".
- Suspicious runs: flag when the reaction-time distribution is below 120 ms for 20+ inputs, or
  when the score jumps more than 3σ above the player's own history. Flagged runs stay on the
  board with a mark, and an operator reviews them.

## 6. Identity and rooms

- On first load the server issues a guest token: `playerId` (uuid) + HMAC-SHA256 signature,
  stored in `localStorage`. No email, no password, no third-party login in MVP.
- A token is 30 days old before refresh. A lost token means a new guest row; the old best
  score stays on the leaderboard under the old handle.
- Handle: 3–16 characters, letters, digits, `_` and `-`. Sanitised on the server, rendered as
  text only. No HTML.
- A room is public by default. Private rooms with a code are post-MVP.

## 7. Load test and limits

`tools/bots/loadtest.ts` starts N headless clients against a local server.

| Test | Target |
|---|---|
| 8 bots, 1 room, 3 min | tick p95 under 20 ms, server CPU under 25% of one vCPU |
| 40 rooms, 320 bots | tick p95 under 20 ms, memory under 512 MB |
| 1 client on a 3G profile | join in under 4 s, no disconnect |
| Log upload, 32 KB, 100 at once | all accepted under 10 s |

Raising the room limit above 8 needs a new measurement and a new decision. Do not raise it
because "8 feels small".

## 8. Failure behaviour

| Failure | Behaviour |
|---|---|
| Socket drops mid-run | run continues locally; score submits by HTTPS when the run ends |
| Server restarts | room is lost; client shows "round ended", offers solo, no penalty |
| Client clock way off | run is practice, as in §3.4 |
| Log upload fails | retry 3 times with backoff, then queue for next load |
| Replay service down | score held with "under review", local best kept |
| Duplicate submission | idempotent by `(player_id, log crc32, startOffsetMs)` |

## 9. Acceptance tests

1. Two clients on the same seed see the same course layout, segment for segment.
2. A client with a 300 ms clock offset is marked practice, not rejected.
3. A modified log (one frame changed) fails CRC or lands outside tolerance and is rejected.
4. Server score equals a reference replay of the same log, exactly, on the same machine.
5. The same log replayed twice on one machine gives the same score. Across browsers it stays
   inside tolerance.
6. 40 rooms of 8 bots hold tick p95 under 20 ms on the target machine.
7. A fall ends only that player's run; other players' scores and timers do not change.
