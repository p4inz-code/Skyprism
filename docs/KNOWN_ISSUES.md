# Known issues

An honest list. Most of this is about the plan, not about bugs.

| Area | Status |
| --- | --- |
| Playable build | Day 2 runs on `127.0.0.1` only. No public URL (D-30). |
| Movement values | Reach 5.00 m ± 0.05 m, coyote 0.10 s, buffer 0.12 s, slide 0.55 s and the jump cut are measured by 17 `sim` tests. No person outside the author has felt them yet. |
| Side collision | The body stands on flat box tops. It does not stop against a tall wall and cannot walk a slope (D-31). Day 3. |
| Course content | The day 2 test course is 4 gaps and one test shard. The 9 segments and the generator are not built, and no bot has checked a seed. |
| Frame rate | 60 steps/s and 60 frames/s were seen at 1280×800 in Chrome on the development machine. No phone and no p95 measurement. |
| Phone layout | Touch controls and the portrait layout are planned, not built. The camera FOV switches at 78° in portrait. |
| Sound | The four sounds are picked by name. No file is in the repo. |
| Browsers | Chrome on the development machine has run day 2. Firefox, Safari and every phone are untested. |
| Score | The maths is checked by hand against the worked example (3 920 points). No run has produced it. |
| Name | Skyprism is chosen. The trademark check in classes 9 and 41 is not done. |
| Server, scores, leaderboard | Out of Sprint 1. See `ROADMAP.md` for the sprint that adds them. |

A fault is added here the day it is found, with the build it was found in. Nothing is removed from
this page by wish.
