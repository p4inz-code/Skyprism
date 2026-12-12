# Known issues

An honest list. Most of this is about the plan, not about bugs.

| Area | Status |
| --- | --- |
| Playable build | Day 3 runs on `127.0.0.1` only. No public URL (D-30). |
| Movement values | Reach 5.00 m, long jump 5.75 m, dash 3.3 m with a 1.2 s cooldown, coyote 0.10 s, buffer 0.12 s and slide 0.55 s are measured by 22 `sim` tests. No person outside the author has felt them yet. |
| Side collision | The body stands on flat box tops. It does not stop against a tall wall and cannot walk a slope (D-31). |
| Course content | The endless generator makes flat platforms with gaps of 2.0–5.6 m and streams them. It has no obstacles, shards or hand-authored pacing, and the visuals repeat. |
| Screens | Title, pause, settings, quit and results are built. Touch and gamepad input are not. |
| Promo | `assets/promo/skyprism.gif` is a real capture of the local build, 960×750, 9.5 s. It has no audio and it is not a rendered trailer. |
| itch.io | The `dist` build has relative paths and a manifest. No upload has been made. |
| Frame rate | 60 steps/s and 60 frames/s were seen at 1280×800 in Chrome on the development machine. No phone and no p95 measurement. |
| Phone layout | Touch controls and the portrait layout are planned, not built. The camera FOV switches at 78° in portrait. |
| Sound | The four sounds are picked by name. No file is in the repo. |
| Browsers | Chrome on the development machine has run day 3. Firefox, Safari and every phone are untested. |
| Score | The maths is checked by hand against the worked example (3 920 points). No run has produced it. |
| Name | Skyprism is chosen. The trademark check in classes 9 and 41 is not done. |
| Server, scores, leaderboard | Out of Sprint 1. See `ROADMAP.md` for the sprint that adds them. |

A fault is added here the day it is found, with the build it was found in. Nothing is removed from
this page by wish.
