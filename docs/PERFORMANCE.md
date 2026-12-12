# Performance: budgets, quality tiers, device tests

Mobile browser 3D is the largest technical risk in this project (`GDD.md` §2.4). This document
sets budgets that are measured, not assumed, and a degradation ladder for devices that miss them.

## 1. Frame budget

| Target | Frame | Simulation | Render (CPU) | UI |
|---|---|---|---|---|
| Desktop 60 FPS | 16.6 ms | ≤ 2.0 ms | ≤ 10.0 ms | ≤ 1.0 ms |
| Mobile 30 FPS | 33.3 ms | ≤ 4.0 ms | ≤ 22.0 ms | ≤ 2.0 ms |
| Mobile 60 FPS (high tier) | 16.6 ms | ≤ 3.0 ms | ≤ 11.0 ms | ≤ 1.0 ms |

The budget is for the 95th percentile frame, not the average. A game that averages 12 ms and
stutters every 40 frames feels worse than one that holds 15 ms.

Simulation runs at a fixed 60 Hz on every device (`ARCHITECTURE.md` §3.2). On a 30 FPS screen
that means two simulation steps per drawn frame. The step cost must stay under 2 ms for that to
fit the 33 ms budget.

## 2. Draw calls, triangles and memory

| Resource | Low | Medium | High | Hard cap |
|---|---|---|---|---|
| Draw calls | ≤ 30 | ≤ 45 | ≤ 60 | 80 |
| Triangles on screen | ≤ 25k | ≤ 45k | ≤ 60k | 90k |
| Materials alive | ≤ 8 | ≤ 12 | ≤ 16 | 24 |
| Textures | 256 px | 512 px | 1024 px | 4 total |
| Shadow map | off | off | 1024, desktop only | 1 |
| Lights | 1 dir | 1 dir | 1 dir + ambient | 2 |
| Post-processing | none | none | none | none |
| JS heap | ≤ 90 MB | ≤ 140 MB | ≤ 200 MB | 300 MB |
| GPU memory | ≤ 60 MB | ≤ 120 MB | ≤ 200 MB | 256 MB |
| Live segments | 3 | 3 | 4 | 5 |
| Audio voices | 6 | 10 | 16 | 24 |

Hard cap means: if a build goes over it, CI fails. Soft values are performance targets.

## 3. Quality tiers

Chosen at load by a 2-second frame check (`GDD.md` §9.2), then adjustable in settings.

| Setting | Low | Medium | High |
|---|---|---|---|
| Device pixel ratio | 1.0 | min(dpr, 1.5) | min(dpr, 2.0) |
| Antialias | off | off | on (desktop) |
| Shadows | blob only | blob only | directional, 1024, player only |
| Draw distance | 70 m | 110 m | 160 m |
| Fog | near, hides pop-in | medium | light |
| Geometry LOD | low | medium | high |
| Particles | 0 | 60 | 200 |
| FPS cap | 30 | 30 or 60 | 60 |
| Texture size | 256 | 512 | 1024 |

The auto-detect rule: run 120 frames, compute p95 frame time, then pick the highest tier whose
budget fits with 20% headroom. If the device cannot hold 28 FPS at low, drop the FPS cap to 30
and show "reduced quality" in settings once, with no dialog.

Never change quality mid-run. Change at the next run start, so the frame time does not jump
while the player is jumping.

## 4. Load budget

| Asset group | Budget (gzip) |
|---|---|
| HTML + CSS | ≤ 12 KB |
| JS for first frame | ≤ 220 KB |
| Total JS (all chunks) | ≤ 420 KB |
| Fonts | 0 KB (system stack) |
| Textures | ≤ 600 KB |
| Audio | ≤ 400 KB, streamed after first run |
| Total first load | **≤ 1.2 MB** |
| Time to Play button, 4G | ≤ 1.5 s |
| Time to first playable frame, 4G | ≤ 3.0 s |
| Time to Play button, slow 3G | ≤ 6.0 s |

Three.js and Rapier are the two large dependencies. Import only the modules used
(`three/src/Three.js` submodule imports, no `examples/jsm` bulk import). Rapier's WASM is
loaded with `await` before the countdown, not at page load. The Play button works before the
physics module is ready; it shows "preparing" for the first run only.

CI records the bundle size on every pull request and fails when a budget is exceeded by more
than 5%.

## 5. Device test matrix

Each row is a real device, tested by a person, results written into this table at M3.

| Device | Class | Browser | Target |
|---|---|---|---|
| 2022 mid-range Android (6 GB, 60 Hz) | mobile baseline | Chrome | 30 FPS medium, 1× DPR |
| iPhone 12 | mobile baseline | Safari | 30 FPS medium |
| iPhone SE (2020) | mobile low | Safari | 30 FPS low |
| Low-end Android (3 GB, 2020) | floor | Chrome | 30 FPS low, or a clear "not supported" note |
| Windows laptop, Intel Iris Xe | desktop baseline | Chrome, Edge | 60 FPS high, 1080p |
| MacBook Air M1 | desktop | Safari, Chrome | 60 FPS high |
| Desktop with discrete GPU | desktop high | Firefox | 60 FPS high, 1440p |
| iPad (9th gen) | tablet | Safari | 30 FPS medium |

A device below the low tier is not blocked. It gets low quality and a note in settings. Blocking
a device is a last resort, because a blocked player is a lost player.

## 6. Measurement method

- **Frame time:** in-app rolling histogram of `requestAnimationFrame` deltas, p50/p95/p99, sent as
  an aggregate event (`ANALYTICS.md`). No per-frame logging.
- **Render cost:** `renderer.info` read once per second in a debug overlay, and in the automated
  bench only.
- **Sim cost:** `performance.now()` around the fixed-step loop, 1 s average.
- **Memory:** `performance.memory` where available (Chromium), plus a heap snapshot in the bench.
- **Bundle:** Vite build output plus `gzip -9` size, recorded in CI.
- **Long tasks:** `PerformanceObserver` for tasks over 50 ms, count per session.

Bench: `tools/bench/` runs the client headless in Playwright at fixed viewport sizes, records a
30 s scripted run, and writes a JSON report. This is the number used in the table above, not a
developer's impression.

Do not report a frame rate from a single run. Report p95 over at least 600 frames.

## 7. Known costs and mitigations

| Cost | Mitigation |
|---|---|
| Rapier WASM download (~1 MB raw) | load after first frame; gzip/brotli from CDN; cache header 1 year |
| GC stalls from per-frame allocation | object pools for vectors, segment meshes, particles; no `new` in the loop |
| Geometry creation when a segment enters | build behind the camera, one segment per frame at most, reuse from pool |
| Draw calls from many small platform meshes | merge per segment per material at build |
| Texture memory on mobile | one small atlas, 512 px medium, no normal maps |
| Shadow pass doubling draw calls | shadows off on mobile, player-only on desktop |
| Tab stall | clamp `dt` to 0.25 s, pause on blur |
| Audio decode on load | decode after the first run, on idle |
| Ad script blocking the main thread | ads only on menu/results, loaded after first interaction, in an iframe |

## 8. Degradation ladder

When p95 frame time is over budget for 3 s, pick the next lower tier. Apply it at the next
run start: pixel ratio one step down (1.5 → 1.25 → 1.0), draw distance 20% less, particles off.

Never drop quality during a jump or mid-run. Never show a dialog. Write one analytics event per session
with the final tier and the reason.

## 9. Acceptance tests

1. p95 frame time within budget on every device row at its tier, measured by the bench.
2. Draw calls and triangles under the hard caps in a 3-minute run at tier 3.
3. Bundle sizes within the load budget, checked in CI.
4. No allocation inside the fixed-step loop: a 60 s run shows fewer than 100 minor GCs in the
   heap profile.
5. A forced 4× CPU slowdown (DevTools) still holds 30 FPS at low quality on desktop.
6. A tab hidden for 30 s and restored does not fall through the floor and does not jump ahead.
7. Quality change only happens between runs.
