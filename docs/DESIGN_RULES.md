# Design rules for Skyprism

This is the game's own design language. It follows `P4INZ_RULES.md` rules 1 and 2: every part of the
screen is ours, and no part looks like a template. Tokens, sizes and screens are in `UI-UX.md`.

The owner approves the look in a preview before the build uses it (`P4INZ_RULES.md` rule 3).

## 1. What the look is

A surveyor's instrument on a floating ruin. Thin lines, small numbers, matte surfaces, one colour
that means "move" (a warm signal orange) and one that means "danger" (a cold red). The world is low
poly and quiet, so the interface can be thin and exact.

## 2. The parts that are ours

| Part | Rule |
| --- | --- |
| Panel corner | One sharp corner per panel, the other three at 2 px. Never fully rounded. |
| Distance meter | A tick scale, not a smooth bar. A labelled tick every 50 m. |
| Score | Tabular numbers, right aligned, fixed width, so it does not jump as it counts. |
| Buttons | Flat, 1 px rule, no glow, no shadow, no pill shape. Press moves the label 1 px down. |
| Motion | A "settle" curve: fast out, slow in, no bounce, no overshoot. |
| Rules and frames | 1 px lines in `--line`, never a drop shadow to separate two areas. |
| Type | Two sizes for numbers, three for text. No more. |

These names point at the tokens in `UI-UX.md` §2. If a token is missing, add it there first.

## 3. What is banned

The list from `P4INZ_RULES.md` rule 2, plus this game's own mistakes:

- gradient buttons, frosted glass, glow, neon outlines;
- a centred hero block on the menu with a big tagline;
- fade up on every element, hover lift, bounce, shimmer;
- emoji as decoration, a stock icon set used as it comes;
- three equal cards in a row on the results screen;
- a smooth progress bar where a tick scale belongs.

## 4. No system controls

The game must not show a control drawn by the browser or the system:

- no `select`, no `input type="color"`, `range`, `checkbox` or `number`;
- no `alert`, `confirm` or `prompt`;
- no native `title` hint, no native scroll bar on our own panels;
- no system focus ring: we draw our own, 2 px, offset 2 px.

The game builds one small set of custom parts and uses it everywhere: drop-down, switch, slider,
number field, message box, hover hint. A demo or preview page uses the same set, so the owner
approves a look the game can really have.

Full screen and pointer lock are browser features, not controls, and are allowed. Say so in the
settings screen when the game asks for them.

## 5. Motion and comfort

- A reduced motion switch in settings, and the system setting is respected on first load.
- Never more than 200 ms for a menu transition.
- No screen shake by default. The setting is off until a player turns it on.
- A flash never carries meaning alone.

## 6. Text on screen

- Contrast passes WCAG AA against the surface behind it, in every theme.
- State is a word plus a colour, never colour alone.
- Numbers use the unit: `1 240 m`, `3 920 pts`, `00:42`.
- Plain words. No "epic", no "insane", no exclamation mark.

## 7. Before the build

1. Draw the HUD, the menu and the results screen as a preview page in `demo/`.
2. The owner says go, or sends marks.
3. Only then does the client use the parts from the preview.
