<h1 align="center">Skyprism</h1>
<p align="center"><b>Run the ruins. Mind the gap.</b><br>A free, open-source, third-person endless survival game for the browser.</p>

<p align="center"><sub>Sprint 1, day 2. You can run, jump and slide on a local test course. No public build yet.</sub></p>

<p align="center">
  <a href="docs/ROADMAP.md"><b>The sprint plan</b></a> &nbsp;|&nbsp;
  <a href="docs/STATUS.md"><b>Where it stands</b></a> &nbsp;|&nbsp;
  <a href="docs/GDD.md"><b>Design</b></a> &nbsp;|&nbsp;
  <a href="docs/KNOWN_ISSUES.md"><b>Known issues</b></a> &nbsp;|&nbsp;
  <a href="https://discord.gg/8UKt8s5FbW"><b>Discord</b></a>
</p>

<p align="center"><img src="assets/readme/divider.svg" width="70%" alt=""></p>

**There is no public build yet.** Day 2 of the sprint gives movement on a four-gap test course,
running on the owner's machine only. The public test build is the last day of the sprint, and it goes
online only after the build passes locally (`docs/DECISIONS.md` D-30). Every claim on this page is
either a plan or a number checked by hand, and it says so.

Skyprism is a third-person endless survival game that runs in a browser tab. A climber runs across
floating ruins that never repeat. You jump the gaps, slide under swinging weights and pick up shards,
and a run lasts 45 seconds to 3 minutes. There is no account, no download, no install and no
paywall. It works with a keyboard, a gamepad or two thumbs.

The whole product answers one question: does the jump feel right? A course generator, a score table
and a tutorial are there to keep that question interesting. Nothing else ships in the first sprint.

## What a run looks like

| Part | Value |
| --- | --- |
| Run length | 45 s to 3 min, one solo mode |
| View | third person, low poly, no post-processing |
| Speed and jump | 7.5 m/s run, 8.0 m/s jump, 24 m/s² gravity, 5.00 m reach |
| Gaps | 2.0 to 4.5 m. The 5.00 m reach is the ceiling, so every gap is crossable |
| Difficulty | three tiers, gates at 150 m, 350 m and 600 m |
| Score | distance ×6, plus 15 per segment weight, 25 per shard, clean bonus, revive cost |
| Course | 9 segments in 4 families, seeded, with 15 fairness rules |
| Controls | A and D or arrows, Space to jump, Shift to slide. Touch and gamepad in the sprint |

The maths, the movement values and the fairness rules are in `docs/GAMEPLAY.md` and
`docs/GENERATION.md`. The worked score example is 500 m with 12 segments, which is 3 920 points.

## Where the project stands

| Part | State |
| --- | --- |
| Plan | Done, and audited. 12 findings, all fixed |
| Sprint | 10 working days, one developer, 12 acceptance tests |
| Code | Day 2: fixed step, movement, keyboard input, third-person camera, test course. No generator, score or HUD |
| Build | `npm run build` passes locally. No public URL yet (D-30) |
| Licence | GPL-3.0 with additional terms |
| Name | Skyprism. The trademark check is still to do |

The short list of what the sprint builds: the movement, 9 segments, the generator, the score, the
HUD and results, a local best, Play again, a first-run tutorial, touch and keyboard and gamepad, four
sounds, pause, a seed code and the deploy.

The short list of what it does not: server, leaderboard, replay check, levels, achievements, daily
challenge, practice mode, revive, ads, analytics and 18 more segments. Each one has a sprint number
in `docs/ROADMAP.md`.

## Run it locally

The scene runs on a local machine. Node 22.18 or newer.

```bash
npm install
npm run dev      # client on 127.0.0.1:5173, add ?debug for step and frame counts
npm test         # step and movement checks, 17 tests
npm run build    # static build in apps/client/dist
npm run demo     # design preview on 127.0.0.1:5174
```

The sprint ships no server, so there is no `npm run dev:server` until Sprint 2.

## Known limitations

No build, so no bug list yet. The honest list of what is unbuilt or unmeasured is in
[docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md). It says which numbers are calculated and not felt, and
which parts of the plan no person has tried.

## Private by design

No accounts, no analytics, no cookies from us and no server in the test build. Your best score and
your settings stay in your own browser, under one local key, and nothing is sent anywhere. When the
server and ads arrive in a later sprint, [PRIVACY.md](PRIVACY.md) is rewritten before they ship.

## Documentation

- [Sprint plan](docs/ROADMAP.md): 10 days, 12 acceptance tests, the cut list and the kill criteria
- [Status](docs/STATUS.md): where the work stopped, the fixed numbers, and the reading order for all
  documents
- [Design](docs/GDD.md) and [Gameplay](docs/GAMEPLAY.md): the game, the movement values, the score
- [Generation](docs/GENERATION.md): seeds, segment rules and the fairness checks
- [Decisions](docs/DECISIONS.md): every choice with its reason and its cost
- [Design rules](docs/DESIGN_RULES.md): the game's own visual language, and what it never looks like
- [Audit](docs/AUDIT.md): what was wrong in the first plan and how it was fixed
- [Changelog](CHANGELOG.md) and [Third-party notices](THIRD_PARTY_NOTICES.md)

## Related projects

Same author, same approach:

- [project-ascent](https://github.com/p4inz-code/project-ascent): a pixel-art platformer that runs in
  the browser
- [kanvaz](https://github.com/p4inz-code/kanvaz): a reference board for 3D and VFX artists
- [kinoz](https://github.com/p4inz-code/kinoz): an offline media player

## License

GPL-3.0, plus the terms in [ADDITIONAL_TERMS.md](ADDITIONAL_TERMS.md): keep the credit, mark a
changed version, and give a fork its own name.
Made by Atharva Patil | [P4inz](https://github.com/p4inz-code) | P4inz Interactive Labs, Navi Mumbai, India.

<p align="left">
  <a href="https://github.com/p4inz-code">Follow @p4inz-code on GitHub</a>
</p>

---

<!-- SUPPORT-BLOCK:START -->
<div align="center">

### Support my work

I make these tools on my own and keep them free. If one helped you, you can chip in by UPI. Any amount.

<a href="https://p4inz-code.github.io/donate/"><img src="https://raw.githubusercontent.com/p4inz-code/donate/main/qr.svg" alt="UPI QR code. Scan it with any UPI app." width="200"></a>

`9321614988@jio`

On your phone? [Open the donation page](https://p4inz-code.github.io/donate/).

Outside India, or prefer a card?

<a href="https://buymeacoffee.com/p4inz"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-p4inz-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>

</div>
<!-- SUPPORT-BLOCK:END -->
