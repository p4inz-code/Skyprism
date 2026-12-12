# Naming — title shortlist and checks

Checks done on **12 December 2026**. A web and registry search cannot prove that a name is
legally free. It can only show known conflicts. Treat this document as a filter, not a clearance.

## 1. Rules the name must pass

| Rule | Why |
|---|---|
| Short, 2–3 syllables, easy to spell aloud | Players search for it and type it |
| No number, no hyphen | Bad for a domain, worse in a store listing |
| Domain likely available in `.com` or `.io` | Checked before any art or logo work |
| npm package name free, or acceptable to scope | The repo is public; a package name may follow |
| Not a shipped game, not a live trademark in class 9 or 41 | Avoids a rename after launch |
| Says "run, height, risk" without saying "runner" | "Runner" is a crowded, forgettable word |
| Works in the subtitle form: `<Title> — endless obstacle survival` | Store and menu copy |

## 2. Results

| Name | Verdict | Notes |
|---|---|---|
| **Zephyrift** | Best available | Coined from "zephyr" (a soft wind) + "rift". No game, product or app of that name found. Fits the gust event and the floating-course look. |
| **Ledgebreak** | Strong | Builds from "ledge" (a platform edge) and "break" (the fail state). Reads as a game. No product found with this exact spelling. Slightly heavy for a family audience. |
| **Skyprism** | Strong | Reads "high, coloured light". Works with the low-poly palette. No exact match found. Less obvious as a game name, more as a brand. |
| Cairnline | Risky | "Cairn" is a 2026 climbing game from The Game Bakers, with press coverage. A stacked-stones game name near a climbing game invites confusion. |
| Nimbus Rift | Weak | "Nimbus" is used by many products, including cloud and drone brands. The pair is memorable but the family is crowded. |
| Dropstep | Weak | Several unrelated brands use "Dropstep"; a dance step is the common meaning. |
| Vaultfall | **Do not use** | Several shipped games already use this name. |
| Riftstep | **Do not use** | `RIFTSTEP: Step to Survive` is shipped on the App Store and Google Play. |

Checked and clear on that date:

| Check | Zephyrift | Ledgebreak | Skyprism |
|---|---|---|---|
| GitHub repo `p4inz-code/<name>` | 404 | 404 | 404 |
| npm package (unscoped) | free | free | free |
| Exact-match web game or app | none found | none found | none found |

npm names that were already taken among the candidates: `overleap`, `plummet`. This is one more
reason to prefer a coined pair over a common English word.

## 3. The choice

**Skyprism** is the title. The owner chose it on 12 December 2026 (D-15). It is the repo name, the
browser title and the name in the test build.

If the registry check in §4 fails, the order is `Zephyrift`, then `Ledgebreak`. All three carry the
subtitle `endless obstacle survival`. Do not use Vaultfall or Riftstep; both are shipped games.

## 4. Before committing to one

Do these in order. Do not skip step 2 because step 1 looked clear.

1. **Registries.** Search the exact word mark in:
   - USPTO TESS (US), classes **9** (software) and **41** (entertainment services);
   - EUIPO eSearch plus, same classes;
   - TMview for a fast multi-office sweep;
   - IP India public search if the launch is India-first.
2. **Company and app names.** App Store, Google Play, Steam, itch.io, and a plain web search for
   `"<name>" game`.
3. **Domain.** `.com` first, then `.io` and `.gg`. A parked domain with a price is not a free
   domain. Do not buy before step 1.
4. **Social handles.** At least the two you will actually use. Do not register ten.
5. **npm and GitHub org.** Reserve the npm name only if a package will really be published.
   Create the GitHub repo under `p4inz-code` at M1, not before the name is final.
6. **Record it.** Add a row to `DECISIONS.md` D-15 with the date, the checks done and who did
   them. A name chosen without a record gets re-litigated in three months.

None of this is legal advice. For a public commercial launch, a trademark attorney's knockout
search costs far less than a rename.

## 5. Copy that uses the name

| Where | Format |
|---|---|
| Browser title | `Skyprism — endless obstacle survival` |
| Menu | `Skyprism` large, subtitle under it in `--text-dim` |
| Repo description | `Endless 3D obstacle survival for the browser. Run, jump and slide across floating ruins. TypeScript, Three.js, Rapier.` |
| Store or portal blurb | one sentence, no adjectives like "revolutionary" |
| README first line | plain description, no tagline |

## 6. Internal code

The title is **Skyprism** (D-15). Keep `PVL` as the internal project code in file names, storage
keys (`pv.profile.v1`) and the input log magic (`PVL1`). That code is not a product name and must
never appear in the UI.

Do not rename a storage key when a product name changes. A new key erases every local best.
