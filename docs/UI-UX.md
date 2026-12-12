# UI and UX: screens, layout, design system

The interface is DOM and CSS above one canvas. No UI framework (`RESEARCH.md` §4). Screens are
plain sections swapped by one router. Reasons: small download, no second state system, and text
that scales and localises without a canvas rebuild.

## 1. Principles

1. **One primary action per screen.** Play, Play again, or Resume. Everything else is secondary.
2. **The run is never covered.** HUD sits at the edges. No modal during play, ever.
3. **Readable at arm's length on a phone.** Minimum body text 16 px, HUD numbers 24 px.
4. **Fast first paint.** A dark background and the Play button are visible before the 3D engine
   finishes loading. Target under 1 s on a mid-range phone.
5. **No dead ends.** Every screen has a way back, and every error has a retry.

## 2. Design tokens

```css
:root {
  /* colour: 12-colour palette, hazard red is reserved */
  --bg:        #0d1117;   /* page */
  --surface:   #161c24;   /* cards, panels */
  --surface-2: #1f2731;   /* pressed, hover */
  --line:      #2b3542;   /* borders */
  --text:      #e8edf3;   /* primary text */
  --text-dim:  #9aa7b6;   /* secondary text */
  --accent:    #62d6c4;   /* primary action, player trail */
  --accent-2:  #8ab4ff;   /* focus, links */
  --warn:      #f2c14e;   /* timer, low margin */
  --hazard:    #e5484d;   /* hazards only, never decoration */
  --ok:        #4cc38a;   /* clean streak */
  --gold:      #e6b450;   /* score, shards */

  /* type: one system stack, no web font in MVP */
  --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --fs-xs: 12px;  --fs-sm: 14px;  --fs-md: 16px;
  --fs-lg: 20px;  --fs-xl: 28px;  --fs-2xl: 40px; --fs-3xl: 64px;

  /* space: 4 px scale */
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px;
  --s5: 24px; --s6: 32px; --s8: 48px;

  --radius: 12px;
  --radius-sm: 8px;
  --shadow: 0 8px 24px rgba(0,0,0,.35);
  --tap: 44px;             /* minimum touch target */
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
}
```

Font scale is a multiplier on `--fs-*`, set by the settings slider (100–130%). Use `rem`, not
`px`, in components, so one root change scales everything.

Contrast: body text against `--bg` must be ≥ 4.5:1. `--text` and `--text-dim` are checked with a
contrast tool at M1 and recorded in the UI checklist.

## 3. Screens

```
boot ─► menu ─┬─► play ─► results ─┬─► play (rematch)
              │                    └─► menu
              ├─► practice ─► results (practice, no submit)
              ├─► leaderboard ─► menu
              ├─► profile ─► menu
              └─► settings ─► menu
```

| Screen | Purpose | Primary action |
|---|---|---|
| `boot` | load engine, check WebGL2, show progress | none |
| `menu` | title, Play, mode row, daily card, best score | **Play** |
| `play` | canvas plus HUD | none |
| `results` | score, breakdown, XP, rank | **Play again** |
| `leaderboard` | top 100 weekly, own rank | **Play** |
| `profile` | level, XP, achievements, bests | **Play** |
| `settings` | quality, audio, controls, accessibility, data | Back |

### 3.1 Menu

```
┌──────────────────────────────────────────────┐
│  P4inz Interactive Labs              [gear]  │
│                                              │
│                                             │
│              TITLE  (pending)                │
│        endless obstacle survival             │
│                                              │
│           ┌──────────────────┐               │
│           │      PLAY        │               │
│           └──────────────────┘               │
│        [ Practice ]   [ Daily  ]             │
│                                              │
│   Best 3 920     Level 10  ▓▓▓▓░░  3 240 XP  │
│                                              │
│   [ Leaderboard ]   [ Profile ]              │
└──────────────────────────────────────────────┘
```

- One button at 100% width on mobile, 320 px max on desktop.
- The daily card shows the date and "1 attempt left" or "done today".
- The menu is usable before the 3D engine is ready. Play waits for the first frame, not the
  other way round.
- Ad slot is below the fold on mobile and below the buttons on desktop. Never above Play.

### 3.2 HUD

```
┌──────────────────────────────────────────────┐
│ 3 240        ▓▓▓▓▓▓░░  clean ×0.10      [Ⅱ]  │
│                                              │
│                                              │
│                     (3D view)                │
│                                              │
│                                              │
│ 312 m                          tier 2        │
│ ● ● ● ○ ○   shards            ⚑ next ⚑       │
└──────────────────────────────────────────────┘
```

| HUD element | Position | Rule |
|---|---|---|
| Score | top left, 24 px, tabular figures | updates on change, not per frame |
| Clean meter | top centre, 4 segments | one segment per 0.05 step |
| Pause | top right, 44 px target | desktop `Esc` also works |
| Distance | bottom left, 20 px | integer metres, updates 10 Hz |
| Shards | bottom left, dots | max 5 dots, then `+N` |
| Tier | bottom right | appears for 3 s after a tier change, then dims |
| Checkpoint flag | bottom right, small | next checkpoint distance |
| Event banner | top centre, below clean meter | 8 s before an event, then during it |

HUD never takes a click except Pause. `pointer-events: none` on the container.

Rules:
- No damage numbers, no combo text, no floating score popups. They add noise to a game about
  reading the course.
- On mobile, the HUD scales to 0.85 and sits inside the safe area.
- Colour is never the only signal: the clean meter also changes length, and hazards use shape
  plus colour.

### 3.3 Results

```
┌──────────────────────────────────────────────┐
│                 3 920                        │
│            new best  ▲ +540                  │
│                                              │
│   fell at 312 m: gap after the hammer        │
│   312 m · 0:58 · tier 2                      │
│                                              │
│   distance      3 000  ████████████          │
│   sections        420  ██                    │
│   shards          200  █                    │
│   clean bonus     300  █                    │
│                                              │
│   XP +380   ▓▓▓▓▓▓▓▓░░  Level 11 in 280 XP   │
│                                              │
│           ┌──────────────────┐               │
│           │    PLAY AGAIN    │               │
│           └──────────────────┘               │
│        [ Menu ]      [ Leaderboard ]         │
│                                              │
│   ── ad slot (below this line) ──            │
└──────────────────────────────────────────────┘
```

- Appears in under 1 s after the fall. No loading spinner before it.
- The primary button is focused, so `Enter` works. One press starts the next run.
- Rank is hidden if it is not known in 1.5 s. Never show "loading rank" for long.
- The ad slot has a fixed height, so the layout does not jump when an ad fills.

### 3.4 Settings

| Group | Controls |
|---|---|
| Graphics | quality auto / low / medium / high, FPS cap 30/60, motion blur off (fixed) |
| Audio | music, effects sliders, mute all |
| Controls | sensitivity, invert camera Y, left-handed touch, remap keys |
| Accessibility | reduced motion, screen shake 0–100%, flash intensity, font scale, high contrast |
| Data | clear profile, export profile (JSON download), reset achievements |

Every change applies at once and saves at once. No Save button.

## 4. Mobile layout

- Portrait first, but landscape supported. The course is read ahead, so portrait needs a wider
  FOV: 78° portrait, 70° landscape.
- Touch zones: left third of the screen is steer (drag), right third is jump (tap) and slide
  (swipe down). A visible hint appears for the first 3 runs, then fades.
- Nothing interactive in the bottom 24 px plus `--safe-bottom` (iOS home bar).
- A pause button is mandatory on mobile: there is no `Esc`.
- No hover states. Every control has a pressed state that lasts at least 100 ms.
- Test sizes: 360×640, 390×844, 412×915, 768×1024, 1280×800, 1920×1080.

## 5. Accessibility

| Requirement | Implementation |
|---|---|
| Keyboard only | full menu navigation, visible focus ring 2 px `--accent-2` |
| Screen reader | menus and results are real DOM text with headings; canvas has `aria-hidden` and a text summary of the run |
| Reduced motion | no camera shake, no screen flash over 20% opacity, no parallax |
| Colour blindness | hazard = red plus a stripe pattern and a distinct silhouette |
| Photosensitivity | no flash above 3 Hz; flash slider can set it to 0 |
| Font scale | 100–130%, whole UI in rem |
| Pause on blur | automatic, and stated in settings |

A run is not fully playable without sight. State that honestly in the store copy. The game does
not claim full accessibility.

## 6. Copy rules

- Buttons say what they do: **Play**, **Play again**, **Retry**, **Back**. No "Let's go".
- Errors say what happened and what to do: "No connection. Your score is saved and will send
  later." Not "Oops!".
- Numbers use a narrow space for thousands: `3 920`. Score and distance use tabular figures.
- All strings live in `src/ui/strings.ts`, keyed, so translation is possible later. MVP ships
  English only.

## 7. States to design for

| State | Design |
|---|---|
| Loading | logo mark, progress bar tied to real asset progress, Play button disabled with reason |
| WebGL2 missing | static page, plain text, link to a browser support page, no retry loop |
| Offline | banner in menu: "Offline. Solo works. Scores will send later." |
| Server down | menu stays playable, multiplayer button hidden, no error dialog |
| Empty leaderboard | "No scores yet this week. Be first." plus Play |
| Long handle | truncate to 12 characters plus ellipsis in lists |
| Slow network | boot shows the Play button as soon as the bundle parses; assets stream after |

## 8. Acceptance tests

1. Menu is interactive before the first 3D frame.
2. Results appear within 1 s of the fall.
3. Every tap target is at least 44×44 px.
4. The UI works at 200% browser zoom and at font scale 130%.
5. Keyboard alone can reach Play, complete a run control set, and reach Play again.
6. No ad, modal or banner sits over the play canvas.
7. HUD text stays inside safe areas on all test sizes.
8. A missing leaderboard never shows an error dialog.
