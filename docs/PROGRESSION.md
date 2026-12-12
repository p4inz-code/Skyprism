# Progression: XP, levels, unlocks, achievements

Scope for MVP: `GDD.md` §10. Local profile, XP and level, 3 starter characters plus 6 colour
variants, 12 achievements, one daily challenge, one weekly leaderboard. No accounts, no shop,
no seasons, no friends.

Everything here must work with **no login**. A profile is a row in `localStorage`, plus a guest
row on the server when the player has been online once. If the server is missing, XP still
counts locally and syncs later.

## 1. XP

XP is a small, readable number. It rewards play and distance, not luck.

```
run_xp = floor(distance_m / 2)          // 500 m = 250 XP
       + 5 * segments_cleared           // 12 segments = 60 XP
       + 5 * shards                     // 8 shards = 40 XP
       + 10 * highest_tier              // tier 3 = 30 XP
       + 25 (first completed run of the day)
```

| Rule | Value |
|---|---|
| Minimum run to earn XP | 40 m |
| Practice mode | 50% XP, no first-run bonus |
| Revive | no XP penalty (the score already pays) |
| Daily challenge | ×1.5 XP for the first attempt of the day |
| Cap per run | 600 XP, so a single 3 min run cannot skip levels |
| Cap per day | 2,000 XP, to keep progression a habit, not a grind |

A typical 500 m run gives about 380 XP. A 20-minute session of 8 runs gives about 1,500–2,000
XP, which is most of a level in the middle of the curve.

## 2. Level curve

`xp_to_next(L) = 120 + 60 * (L - 1)`

| Level | XP to next | Total XP to reach it |
|---|---|---|
| 2 | 120 | 120 |
| 3 | 180 | 300 |
| 5 | 300 | 840 |
| 10 | 660 | 3,240 |
| 20 | 1,260 | 12,540 |
| 30 | 1,860 | 27,840 |
| 40 | 2,460 | 49,140 |
| 50 | 3,060 | 76,440 |

At about 1,800 XP per session, level 10 is roughly a week of casual play and level 50 is a long
tail. Levels above 50 give no unlocks, only a number and a badge. No prestige in MVP.

XP has no effect on score, speed or difficulty. State this on the level-up screen. A player
who joins today can reach the top of the leaderboard today.

## 3. Unlocks

| Unlock | Level | Kind |
|---|---|---|
| Runner 1 "Ash" | 1 | starter character |
| Runner 2 "Brass" | 1 | starter character |
| Colour: default 3 | 1 | colour variants |
| Runner 3 "Kite" | 8 | character |
| Colour variants 4–6 | 3, 6, 12 | colours |
| Title badge "First 100" (reach 100 m) | none | achievement reward |
| Trail effect "dust" | 15 | cosmetic, no gameplay change |
| Trail effect "spark" | 25 | cosmetic |

No character changes the collider, speed, jump or score. Cosmetic only, and the loading screen
says so.

If a number of levels is stored and the curve changes later, the client re-derives the level
from total XP. It never trusts a stored level.

## 4. Achievements (12 for MVP)

| ID | Name | Condition |
|---|---|---|
| `first-steps` | First Steps | finish a run of 100 m |
| `clean-150` | Untouched | 150 m without a hit |
| `tier-3` | Pressure | reach tier 3 (350 m) |
| `deep-600` | Deep End | reach 600 m |
| `shard-10` | Collector | 10 shards in one run |
| `no-revive-500` | One Life | 500 m with no revive |
| `daily-done` | Daily Habit | finish a daily challenge |
| `daily-7` | Week Streak | 7 daily challenges in a row |
| `level-10` | Regular | reach level 10 |
| `runs-25` | Persistent | finish 25 runs |
| `all-families` | Full Tour | clear all 4 obstacle families in one run |
| `comeback` | Comeback | revive, then add 200 m |

Rules:

- Local first: an achievement fires on the client and is stored at once.
- Server confirmation only for `daily-7` and anything with a leaderboard value. Everything else
  is cosmetic and can be local.
- One toast per achievement, 2.5 s, never during a run. Queue them for the results screen.
- No achievement needs a second player. Never make multiplayer a gate.

## 5. Daily challenge

- One seed per UTC day, derived as in `GENERATION.md` §2.1.
- The same seed for everyone, all day. One ranked attempt per player per day.
- Practice attempts are unlimited and marked practice.
- First finish of the day gives 25 XP extra and `daily-done`.
- `daily-7` counts consecutive UTC days with a finished daily run.
- A missed day resets the streak. The streak is shown on the menu, not pushed as a notification.

## 6. Leaderboard

| Property | Value |
|---|---|
| Scope | global, one board per mode (ranked, daily) |
| Depth | top 100 shown, player's own rank always shown |
| Reset | weekly, Monday 00:00 UTC; daily board resets daily |
| Tie break | higher distance, then earlier `created_at` |
| Entry | best validated score per player per period |
| Cache | read table refreshed every 30 s (`ARCHITECTURE.md` §9) |
| Empty state | "No scores yet this week. Be first." Never an error |

The weekly board is the default. An all-time board is a single extra query and ships only if
the weekly board has enough entries to look alive (200 or more).

## 7. Local profile

```jsonc
{
  "version": 1,
  "playerId": "uuid or null",
  "token": "signed guest token or null",
  "handle": "Guest-7f3a",
  "xp": 3240,
  "level": 10,
  "achievements": ["first-steps", "clean-150"],
  "unlocks": ["runner-ash", "runner-brass", "colour-4"],
  "best": { "ranked": 3920, "daily": 3900, "practice": 5200 },
  "settings": { "quality": "auto", "shake": 0.5, "music": 0.0, "sfx": 0.8,
                "reducedMotion": false, "fontScale": 1.0, "touchLeftHanded": false },
  "daily": { "day": "2026-12-12", "attempts": 1, "best": 3900 },
  "pendingSubmissions": []
}
```

| Rule | Value |
|---|---|
| Storage key | `pv.profile.v1` |
| Size cap | 32 KB; drop `pendingSubmissions` oldest first if over |
| Migration | `version` field, one migration function per step, never a silent reset |
| Corrupt data | back up to `pv.profile.bad`, start fresh, tell the player once |
| Private mode | if `localStorage` throws, run in memory-only mode and say so in settings |
| Sync | server row on submit; client profile wins for settings, server wins for best score |

## 8. First-session flow

| Step | What the player sees |
|---|---|
| 1 | Menu, one button: **Play**. No login, no name prompt before play. |
| 2 | First run is the tutorial inside the course (`GDD.md` §6.2), skippable. |
| 3 | Results: score, XP bar, "Level 2 in 40 XP". |
| 4 | Second run, no prompts. |
| 5 | After the third run, one small card: "Set a name" (optional, 16 characters). |

Never block play behind a name, an email or a settings screen.

## 9. Anti-abuse

| Risk | Control |
|---|---|
| XP farming by restarting at 40 m | 40 m minimum, 600 XP per run, 2,000 XP per day |
| Clock change to reset the daily | daily uses the server UTC date on submit; local date only for display |
| Save editing for unlocks | unlocks are cosmetic; leaderboard uses server scores only |
| Multiple tabs on one profile | last write wins, and a 5 s stale write is ignored |
| Shared device | no account, so a second player shares the profile; a "New profile" button exists in settings |

## 10. Acceptance tests

1. XP from a 500 m run with 12 segments, 8 shards and tier 3 equals 380 before the daily bonus.
2. Level re-derived from total XP matches the stored level after a curve change.
3. `daily-7` fires only on 7 consecutive UTC days with a finished daily run.
4. A corrupt profile does not crash the game; it starts fresh and says so once.
5. A profile at the 32 KB cap still loads and submits.
6. The leaderboard shows the player's own rank when outside the top 100.
7. Every unlock is cosmetic: a test compares movement constants for all characters and finds
   no difference.
