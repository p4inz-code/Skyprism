# Analytics — events, metrics and privacy

Own endpoint, own aggregates, no third-party script, no cookies in MVP (`RESEARCH.md` §8).
`POST /api/events` takes a small batch, validates with Zod, and increments daily counters.

Why not PostHog or Plausible: one more vendor, one more consent surface, one more script in a
page that must load fast. The questions this game needs answered are few and simple.

## 1. Questions the data must answer

1. Do new players finish a first run, and do they start a second?
2. Where do players die, and is it "their fault"?
3. Does the tutorial teach without blocking?
4. Which tier is the drop-off wall?
5. Does the page load fast enough on real phones?
6. Does anyone use practice, daily, or multiplayer?
7. Is the leaderboard alive (enough entries to look competitive)?
8. What does a session look like: runs, minutes, devices?

If an event does not serve one of these, it is not added.

## 2. Event model

One event = one row increment. No user timeline is stored. No event carries a handle, email or
free text.

```jsonc
{
  "v": 1,
  "sid": "session uuid, client-generated, dies with the tab",
  "ev": "run_end",
  "t": 1734028800000,
  "p": { "mode": "ranked", "dist": 312, "score": 1872, "cause": "fell",
         "tier": 2, "revive": 0, "dur": 58, "seed": 1234 }
}
```

| Field | Rule |
|---|---|
| `v` | event schema version, integer |
| `sid` | random per tab, not linked to `playerId` |
| `ev` | one of the names in §3 |
| `t` | client time, used only for hour-of-day buckets |
| `p` | flat payload, strings and integers only, max 1 KB total |

Hard rules:

- No `playerId`, no token, no IP in the payload. The count of distinct players comes from the
  server's score submissions, not from analytics.
- No page URL with query strings, no referrer, no screen fingerprint.
- No free text. Enum values are validated against a list.
- Numbers are clamped before storage: distance 0–100,000, score 0–10,000,000, duration 0–600 s.

## 3. Event list

| Event | When | Payload |
|---|---|---|
| `boot` | page start, once | `msToPlay`, `webgl`, `dpr`, `w`, `h`, `device` |
| `menu_play` | Play pressed | `mode` |
| `run_start` | countdown ends | `mode`, `seed`, `content`, `tierStart` |
| `run_end` | death or quit | `mode`, `dist`, `score`, `cause`, `tier`, `revive`, `dur`, `segments`, `shards` |
| `run_retry` | Play again pressed | `msSinceEnd`, `runsThisSession` |
| `tutorial_step` | each prompt | `step` (1–4), `skipped` |
| `tier_gate` | tier increases | `tier`, `dist`, `dur` |
| `event_start` | environmental event | `name`, `dist`, `tier` |
| `checkpoint` | checkpoint passed | `dist`, `index`, `tier` |
| `revive_offer` | revive shown | `dist`, `score`, `tier` |
| `revive_take` | revive accepted | `dist`, `score`, `tier` |
| `settings_change` | a setting changes | `key`, `value` (enum or number) |
| `quality_pick` | auto quality chosen | `tier`, `p95FrameMs`, `gpu` |
| `perf` | end of run, at most 1 per run | `p50`, `p95`, `p99`, `longTasks`, `tier`, `mode` |
| `error` | caught error | `code`, `where` (enum) |
| `net_fail` | submit or socket fails | `kind`, `stage` |
| `leaderboard_view` | leaderboard opened | `mode`, `rankShown` |
| `achievement` | achievement fires | `id` |
| `level_up` | level increases | `level` |
| `ad_request` | ad requested | `slot`, `provider` |
| `ad_fill` | ad filled | `slot`, `provider`, `ms` |
| `ad_error` | no fill or blocked | `slot`, `provider`, `code` |
| `consent` | CMP answer | `ads` (granted/denied), `region` |

Payload values are strings or integers. No floats except the perf timings, rounded to whole ms.

## 4. Transport

| Property | Value |
|---|---|
| Endpoint | `POST /api/events` |
| Body | `{ events: [...] }`, max 20 events, 8 KB |
| Rate | flush every 10 s or 10 events, whichever first |
| Beacon | `navigator.sendBeacon` on page hide |
| Retry | 2 attempts, then drop; analytics loss is acceptable |
| Offline | queued in memory only, dropped on unload; never in `localStorage` |
| Auth | optional guest token, used only for rate limiting, never stored with the event |
| Response | `204`, no body, no CORS beyond the game origin |
| Sampling | 100% of `boot`, `run_*`, `error`; 10% of `perf` above 60 FPS devices |

Server-side: parse, validate, increment `event_day(day, name, mode, count, sum_a, sum_b)` in
Postgres (`ARCHITECTURE.md` §6). Two numbered fields cover the two numbers an event needs; more
than two means a new aggregate row, not a new table per event.

No raw event rows are kept. The aggregate is written with an `ON CONFLICT DO UPDATE` increment,
so one event costs one small write. Batch the writes per request, not per event.

## 5. Metrics and targets

| Metric | Definition | Target |
|---|---|---|
| First-run completion | `run_end` with dist ≥ 100 / `run_start` (first run) | ≥ 80% |
| Retry rate | `run_retry` / `run_end` | ≥ 60% |
| Runs per session | mean `run_start` per `sid` | 6 or more |
| Session length | last event − first event per `sid` | 12–20 min median |
| Tutorial completion | `tutorial_step` 4 / `tutorial_step` 1 | ≥ 90% |
| Tutorial skip | `skipped: true` / step 1 | measure, no target |
| Death by "my fault" | playtest survey, not analytics | ≥ 70% |
| Tier wall | share of `run_end` at each tier gate | find it, then fix content |
| Revive uptake | `revive_take` / `revive_offer` | 15–35% |
| Practice share | practice `run_start` / all `run_start` | 10–30% |
| Daily participation | daily `run_start` / DAU | ≥ 15% |
| p95 frame time | `perf`, by quality tier | `PERFORMANCE.md` §1 |
| Boot to Play | `boot.msToPlay` p95 on mobile | ≤ 1.5 s on 4G; first playable frame ≤ 3 s |
| Score submit success | server accepts / submits | ≥ 99% |
| Leaderboard alive | entries in the current week | ≥ 200 before promoting it |

The tier wall metric is the important one. If 60% of runs end in the first third of tier 2, the
content is wrong, not the players.

## 6. Privacy

- No cookies, no local storage key for analytics, no fingerprint. `sid` is random per tab.
- No consent needed for these events under GDPR's "strictly necessary / aggregate" reading, as
  long as no identifier is stored. Keep it that way: adding a stored id would create a consent
  question.
- IP is used for rate limiting in memory and not written to the aggregate.
- Retention: aggregates forever (they are counts), raw request logs 14 days.
- Ads have their own consent path (`MONETIZATION.md` §4). Analytics and ads are separate systems
  with separate switches.
- If the age positioning becomes "family", remove `perf` device detail and re-check this section
  with a lawyer, not with a blog post.

## 7. What is deliberately not collected

- No heatmap of player positions. It would be the most useful data and the most invasive.
- No per-player run history in analytics. The server has run rows for validation; that is a
  different system with a different retention rule.
- No A/B test framework. Two variants of a menu button are not worth a bucketing system.
- No third-party tag manager. One script tag is one more thing to trust.
- No cross-site pixels.

## 8. Kill switch

`ANALYTICS_ENABLED=false` in the server environment stops the endpoint (returns 204 without
writing) and the client stops sending. Analytics must never be able to break a run: every call
is wrapped, failures are silent, and the game does not wait for a response.

## 9. Dashboards (plain SQL, no BI tool in MVP)

| Query | Use |
|---|---|
| `event_day` for `run_start`, `run_end` by day | daily players and runs |
| `run_end` grouped by `sum_a` bucket (dist) | where runs end |
| death cause counts by day | fairness check |
| submit accept/reject counts by day | validation health |
| `perf` p95 by quality tier | performance regression |

One page, refreshed by hand or a 5-minute cron into a small JSON file. A chart with no owner is
decoration.

## 10. Acceptance tests

1. A batch of 21 events is rejected.
2. An event with an unknown name, an unknown mode, or a float distance is rejected.
3. A 2 KB payload is rejected; a normal batch is accepted with `204`.
4. Killing the endpoint leaves the game playable with no console error visible to the player.
5. `event_day` increments by exactly the number of accepted events.
6. No `playerId`, token or handle appears in any stored analytics row.
7. `sendBeacon` on page hide delivers the last batch in a real browser test.
