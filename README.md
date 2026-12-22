<h1 align="center">Skyprism</h1>
<p align="center"><b>Run the ruins. Do not fall.</b><br>A free, open-source, third-person endless survival game for the browser.</p>

<p align="center"><sub>Sprint 1, day 3. Run, jump, slide, dash and long jump on an endless local course. No public build yet.</sub></p>

<p align="center">
  <a href="#run-it-locally"><img src="assets/readme/btn-run.svg" width="248" alt="Run Skyprism on your machine"></a>
  <a href="docs/ROADMAP.md"><img src="assets/readme/btn-plan.svg" width="248" alt="Read the sprint plan"></a>
  <a href="https://discord.gg/8UKt8s5FbW"><img src="assets/readme/btn-discord.svg" width="248" alt="Join the Discord"></a>
</p>
<p align="center"><img src="assets/readme/facts.svg" width="640" alt="Free. Open source. Browser. No install."></p>

<p align="center"><img src="assets/promo/skyprism.gif" width="720" alt="Skyprism: the title screen, then a run across floating ruins"></p>
<p align="center"><sub>The title screen and the first run. Real capture, no sound.</sub></p>

<p align="center"><img src="assets/readme/divider.svg" width="70%" alt=""></p>

**There is no public build yet.** Day 3 of the sprint gives an endless course, dash, long jump and
all five screens. It runs on the owner's machine only. The public test build is the last day of the
sprint. It goes online only after the build passes locally (`docs/DECISIONS.md` D-30). This page
marks what runs today and what is still a plan.

Skyprism is a third-person endless survival game that runs in a browser tab. A climber runs across
floating ruins. The course keeps going. You jump the gaps and slide under bars. Obstacles and shards
come next. There is no account, no download, no install and no paywall. It works with a keyboard
today. Touch and gamepad are planned.

The first sprint answers one question: does the jump feel right? The course generator, the score
table and the tutorial support that question. The rest of the sprint builds them.

<p align="center">
  <a href="docs/STATUS.md">Status</a> &nbsp;|&nbsp;
  <a href="docs/GDD.md">Design</a> &nbsp;|&nbsp;
  <a href="docs/KNOWN_ISSUES.md">Known issues</a> &nbsp;|&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

## What a run looks like

| Part | Value |
| --- | --- |
| Run length | 45 s to 3 min, one solo mode |
| View | third person, low poly, no post-processing |
| Speed and jump | 7.5 m/s run, 8.0 m/s jump, 24 m/s² gravity, 5.00 m reach |
| Dash | 18 m/s for 0.18 s, 1.2 s cooldown, works on the ground and in the air |
| Long jump | jump during a slide: 5.75 m reach at 1.15x speed |
| Gaps | 2.0 to 5.6 m. A long jump or a dash clears the widest gap |
| Difficulty | three tiers, gates at 150 m, 350 m and 600 m |
| Score | distance ×6, plus 15 per segment weight, 25 per shard, clean bonus, revive cost |
| Course | endless and seeded, streamed 110 m ahead, gaps 2.0 to 5.6 m |
| Controls | A and D or arrows, Space to jump, Ctrl or S to slide, Shift or E to dash, Esc to pause |

The movement values and the fairness rules are in `docs/GAMEPLAY.md` and `docs/GENERATION.md`. The
worked score example is 500 m with 12 segments, which is 3 920 points.

<p align="center"><img src="assets/readme/divider.svg" width="70%" alt=""></p>

## Where the project stands

| Part | State |
| --- | --- |
| Plan | Done, and audited. 12 findings, all fixed |
| Sprint | 10 working days, one developer, 12 acceptance tests |
| Code | Day 3: fixed step, movement, dash, long jump, endless generator, keyboard input, third-person camera, HUD and five screens. No score or obstacles yet |
| Screens | Title, pause, settings, quit and results panels. Touch and gamepad not built |
| Build | `npm run build` passes locally. `dist` is itch.io-ready. No public URL yet (D-30) |
| Licence | GPL-3.0 with additional terms |
| Name | Skyprism. The trademark check is still to do |

The sprint plan also covers touch, gamepad, four sounds, a tutorial, a seed code and the deploy. The
build has keyboard input and the five screens today.

The short list of what it does not: server, leaderboard, replay check, levels, achievements, daily
challenge, practice mode, revive, ads, analytics and 18 more segments. Each one has a sprint number
in `docs/ROADMAP.md`.

## Run it locally

The scene runs on a local machine. Node 22.18 or newer.

```bash
npm install
npm run dev      # client on 127.0.0.1:5173, add ?debug for step and frame counts
npm test         # step, movement, dash, long jump and generator checks, 22 tests
npm run build    # static build in apps/client/dist
npm run demo     # design preview on 127.0.0.1:5174
```

The sprint ships no server, so there is no `npm run dev:server` until Sprint 2.

## Screens

The game has five screens, all DOM panels over the canvas:

| Screen | What it does |
| --- | --- |
| Title | Run, Settings, the controls and the best distance |
| Pause | Resume, Restart, Settings, Quit to title |
| Settings | Reduced motion, frame stats, reset best |
| Quit | Confirm, or keep playing |
| Results | Distance, best, Run again, Title |

Esc opens the pause menu. Settings and the best distance stay in `localStorage`.

## Play on itch.io

The build is a static folder with relative paths, so it runs from an itch.io HTML5 upload.

```bash
npm run build
# then zip the contents of apps/client/dist, not the folder itself
```

On itch.io, create a new project, set the kind to HTML, upload the zip, set the viewport to
1280×720, enable fullscreen, and tick "This file will be played in the browser". The manifest and
the relative base are already set.

No upload has been made. The local build is the only build that exists (D-30).

## Known limitations

The list of what is unbuilt or unmeasured is in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md). It
says which numbers are calculated and not felt, and which parts of the plan no person has tried.

## Private by design

No accounts, no analytics, no cookies from us and no server in the test build. Your best score and
your settings stay in your own browser, under two local keys. Nothing is sent anywhere. When the
server and ads arrive in a later sprint, [PRIVACY.md](PRIVACY.md) is rewritten before they ship.

<p align="center"><img src="assets/readme/divider.svg" width="70%" alt=""></p>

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

## More from P4INZ

- [Kanvaz](https://atharvapatil.tech/kanvaz/): Your references, connected.
- [BeamDrop](https://atharvapatil.tech/beamdrop/): Send files to your phone over your own Wi-Fi.
- [MINK](https://atharvapatil.tech/projects/mink/): A programming language that compiles to one native Windows .exe.
- [Project Ascent](https://atharvapatil.tech/ascent/): A climber, a rotten tower, and levels that re-roll every time you die.
- [Painz Browser](https://atharvapatil.tech/painz-browser/): A browser that keeps quiet.

All projects are on [atharvapatil.tech/work](https://atharvapatil.tech/work/), the portfolio is [atharvapatil.tech](https://atharvapatil.tech/), the code is at [github.com/p4inz-code](https://github.com/p4inz-code) and email is [atharva.patil.cg@gmail.com](mailto:atharva.patil.cg@gmail.com).
