# Repo standard: how a p4inz-code repo looks

Written 12 December 2026, after reading `kanvaz`, `kinoz` and `beamdrop` at their current `main`.
This note records what those three share, what Skyprism already matches, and what waits for the
first build. Rule 12 of `P4INZ_RULES.md` applies: when this file stops being true, fix it.

## 1. What the three repos share

| Part | kanvaz | kinoz | beamdrop |
| --- | --- | --- | --- |
| Centered title block with a tagline | yes | yes | yes |
| Action buttons or a link row under the title | 3 SVG buttons | yes | yes |
| Facts strip (licence, price, platforms) | `facts.svg` | text | text |
| Animated `divider.svg` between sections | yes | no | `docs/divider.svg` |
| Download or run table | yes | yes | yes |
| Screenshots or a promo loop | yes | yes | yes |
| Documentation list | yes | yes | yes |
| Privacy section | yes | yes | yes |
| Related projects | yes | no | no |
| Licence line with the author and the studio | yes | yes | yes |
| UPI and Buy me a coffee support block | yes | yes | yes |
| Root `P4INZ_RULES.md` | yes | yes | yes |
| `CODE_OF_CONDUCT.md` | yes | no | yes |
| `THIRD_PARTY_NOTICES.md` | yes | yes | yes |
| `SUPPORT.md` | yes | yes | no |
| `docs/SKILLS_TOP5.md` | yes | yes | yes |
| `docs/KNOWN_ISSUES.md` | no | yes | yes |
| `.github/FUNDING.yml` | yes | no | no |
| Issue templates and a PR template | yes | yes | yes |
| Topics on GitHub | 19 | 18 | 6 |
| GitHub Pages site as the homepage | yes | no | yes |
| Licence | MIT | GPLv3 plus terms | GPLv3 |

The tone is the same in all three: plain words, real numbers, faults stated before features, and no
marketing voice. A reader should be able to tell what works today, what does not, and what is next.

## 2. What Skyprism has now

Done, and matching:

- centered title, tagline, link row, status line, divider;
- `P4INZ_RULES.md`, `LICENSE`, `ADDITIONAL_TERMS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`,
  `SUPPORT.md`, `PRIVACY.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `THIRD_PARTY_NOTICES.md`;
- `docs/SKILLS_TOP5.md`, `docs/KNOWN_ISSUES.md`, `docs/DESIGN_RULES.md`;
- issue templates, PR template, `CODEOWNERS`, `FUNDING.yml`, editor config, git attributes;
- 12 topics, the repo description, GPL-3.0 shown by GitHub.

Waits for the first build, because a fake version would break rule 5:

| Part | Why it waits |
| --- | --- |
| Download or play button | There is no build. The button says "Read the plan" until the test URL exists. |
| Screenshots and a promo loop | The game has no art yet. Day 1 of the sprint starts the scene. |
| Facts strip about frames and platforms | The frame rate and the device list are targets, not measurements. |
| GitHub Pages site as the homepage | The game deploys to Cloudflare Pages on day 1. Link that URL when it is live. |
| Dependabot for npm | It needs a `package.json`, which arrives on day 1. |
| CI workflows | They need something to build and test. |
| Release and version table | No release exists. Version 0.1.0 is set on day 1. |

## 3. Rules for every README change

1. The first screen says what the repo is, and whether there is something to play.
2. Every claim is checked. No frame rate, size, date or score that was not measured.
3. A fault goes above a feature, not below it.
4. No em dashes and no stock AI words (`P4INZ_RULES.md` rule 6).
5. The licence line at the bottom names the author, the studio and the place.
6. Keep the support block as it is. It is the same block in every repo.

## 4. Order of work for the first build

1. Day 1: `package.json`, so dependabot and CI can be added, and the Cloudflare URL so the homepage
   field can be filled.
2. Day 2: the first real screenshot of the scene goes in `assets/readme/`.
3. Day 6: the HUD screenshot, once the HUD exists.
4. Day 9: the promo loop, after the frame budget is measured.
5. Day 10: replace the status line with the test build line and a Play button, and add the version
   table.

Until then the README says "no build yet" in the first screen. That is the honest state, and it is
what the other three repos would say on day 0.
