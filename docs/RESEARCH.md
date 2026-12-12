# Technology Research and Stack Choice

Checked: 12 December 2026. Version numbers come from the npm registry on that date
(`npm view <package> version`). Prices and policies come from the vendor pages linked below.
Where I could not verify a claim, the document says so instead of guessing.

## 1. What the game actually needs

This is not a general engine question. The game needs:

1. 60 FPS on integrated desktop graphics, 30 FPS on a 2022 mid-range phone, with low-poly art.
2. A character controller with ground friction, slide, air control and coyote time.
3. Box and capsule collision against static level geometry, plus a few moving bodies.
4. Streaming in and out of segments without a garbage-collection stall.
5. One shared code path for client play and server score validation.
6. A small download and a fast first frame.

It does **not** need: skinned animation at scale, global illumination, post-processing,
large open worlds, vehicle physics, ragdolls, or a scene editor as a product dependency.

## 2. Rendering engine

| | Three.js | Babylon.js | PlayCanvas |
|---|---|---|---|
| Latest version (npm, 12 Dec 2026) | **0.187.0** | **9.39.0** (`@babylonjs/core`) | **2.24.4** |
| Licence | MIT | Apache-2.0 | MIT |
| TypeScript | Community `@types/three` | Written in TS, bundled types | Bundled types |
| API surface | Small, unopinionated | Large, batteries-included | Medium, engine plus editor |
| WebGPU | `WebGPURenderer`, falls back to WebGL2, async start | Supported since 5.0, documented status page | Opt-in, WebGL2 default |
| Physics built in | No | Yes (Havok plugin, ammo) | Yes (ammo) |
| Editor | No | Inspector | Hosted editor, paid plans ($15/mo Personal per plans page) |

Sources: [three npm](https://www.npmjs.com/package/three) ·
[Three.js WebGPURenderer manual](https://threejs.org/manual/pages/webgpurenderer) ·
[Babylon WebGPU docs](https://doc.babylonjs.com/setup/support/webGPU) ·
[Babylon WebGPU status](https://doc.babylonjs.com/setup/support/webGPU/webGPUStatus) ·
[PlayCanvas supported browsers](https://developer.playcanvas.com/user-manual/engine/supported-browsers) ·
[PlayCanvas plans](https://playcanvas.com/plans)

Note: I found no official, comparable bundle-size numbers for the three engines. Final size
depends on what you import and how you bundle. **Do not** trust a "smaller" claim without
measuring your own build. `PERFORMANCE.md` sets that measurement as a milestone task.

### Recommendation: Three.js

- The smallest API that covers our needs. We own the game loop and the render order, which makes
  a fixed 16.6 ms frame budget easier to hold than with a framework that runs its own systems.
- MIT, so no interaction at all with the GPL-3.0 source release question.
- WebGPU is opt-in per renderer, with documented WebGL2 fallback, so we can ship WebGL2 and
  ignore WebGPU until it helps.
- Babylon's advantages (inspector, built-in physics, GUI) are real, but we replace its physics
  with Rapier for shared client/server code, and our UI is DOM, so those advantages shrink.
- PlayCanvas is attractive for its editor, but the editor is the paid part and the team is one
  developer working from code.

Rejected: Babylon.js (larger surface, no benefit for our narrow feature set), PlayCanvas
(editor-centric workflow), raw WebGL (no reason to rebuild matrix math).

## 3. Physics

| | Rapier (`@dimforge/rapier3d`) | `cannon-es` |
|---|---|---|
| Latest | **0.21.0** | **0.20.0** |
| Last release | Active, 2026 releases | 0.20.0 published 12 Aug 2022 |
| Licence | Apache-2.0 | MIT |
| Runtime | Rust compiled to WASM | JavaScript |
| Character controller | Built-in kinematic character controller | Not built-in, roll your own |
| Deterministic build | `@dimforge/rapier3d-deterministic` 0.21.0 | n/a |
| Node support | Yes, WASM loads in Node | Yes |

Sources: [Rapier JS guide](https://rapier.rs/docs/user_guides/javascript/getting_started_js) ·
[Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller) ·
[Rapier npm](https://www.npmjs.com/package/@dimforge/rapier3d) ·
[cannon-es releases](https://github.com/pmndrs/cannon-es/releases)

### Recommendation: Rapier, with a hand-written movement layer

- Rapier gives shape casts, a kinematic character controller and a stable broad phase. That is
  exactly the "hybrid controller" the design asks for in `GAMEPLAY.md` §3.
- The same WASM module runs in Node, so `packages/sim` is one implementation for client and
  server. This is the main reason to pick Rapier over cannon-es.
- `cannon-es` has no release since 2022. It works, but we would write the character controller,
  the shape casts and the stability work ourselves.

Important limit: **WASM floating point is not guaranteed bit-identical across browsers.**
Rapier's deterministic build reduces divergence, it does not promise cross-engine equality.
So score validation uses tolerance, not exact match (`MULTIPLAYER.md` §5).

Rejected: Ammo.js (large, unmaintained bindings), Jolt bindings (viable but less documented for
JS), Havok WASM (licence and hosting terms need review, not needed at our scale).

## 4. Frontend

| Layer | Choice | Reason |
|---|---|---|
| Language | **TypeScript 7.0.x** | Types across client, server and shared sim. `npm view typescript version` showed 7.0.2. |
| Bundler | **Vite 8.4.x** | Fast dev server, small production output, first-class TS. Verified 8.4.2. |
| UI | **Plain DOM + CSS** | Menus and HUD are text and boxes. A UI framework would add 40 KB+ and a second state system. |
| State | Small explicit store (one object plus listeners) | The game state is one run. No global state library needed. |
| Schema validation | **Zod 4.6.x** | Validate network messages and content JSON at build and at the server edge. |
| Unit tests | **Vitest** | Same config as Vite. Sim and gen run headless. |
| Browser smoke tests | **Playwright** | Real browser, console errors, screenshot. |

Caution on TypeScript 7: it is the new native compiler line. If a Vite or ESLint plugin lags,
pin the last 6.x release for the milestone and record it in `DECISIONS.md`. Verify at M1 setup,
do not assume.

## 5. Multiplayer and server

| | Colyseus 0.18 | Nakama 3.42 | Photon Fusion 2.1.4 | `ws` + custom |
|---|---|---|---|---|
| Type | Node room framework | Go backend with runtime code | Commercial SDK + hosting | Library only |
| Licence | MIT | Apache-2.0 | Commercial | MIT |
| Language fit | TypeScript end to end | Go core, JS/TS runtime modules | C#/JS SDK | TypeScript |
| Matchmaking | Built-in rooms and matchmaker | Built-in | Built-in | Write it |
| State sync | Built-in schema diffing | Built-in | Built-in | Write it |
| Self-host | Yes | Yes | Dedicated servers | Yes |

Sources: [Colyseus rooms](https://docs.colyseus.io/room) ·
[Colyseus matchmaker](https://docs.colyseus.io/matchmaker) ·
[Colyseus deployment](https://docs.colyseus.io/deployment) ·
[Nakama authoritative multiplayer](https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/) ·
[Photon Fusion dedicated servers](https://doc.photonengine.com/fusion/v2/concepts-and-patterns/dedicated-server-overview)

Packages verified: `@colyseus/core` 0.18.30, `@colyseus/sdk` 0.18.10, `@colyseus/schema` 5.0.53.

### Recommendation: Colyseus

- Rooms, matchmaking, join/leave lifecycle and state diffing exist and are documented. Those
  are the parts that take weeks to get right in a custom server.
- TypeScript on both sides, so `packages/sim` is shared.
- MIT, self-hostable.
- Our sync need is modest: 8 avatars at 10–15 Hz plus scores, not a fast shooter.

Rejected: Nakama (Go core, more product than we need), Photon (commercial, C#-first),
`ws` + custom (we would rebuild Colyseus), Geckos.io (UDP transport, but no rooms; Chrome-heavy
support for WebRTC data channels).

## 6. Data

| Need | Choice |
|---|---|
| Profiles, scores, runs, leaderboards | **PostgreSQL** |
| Access from Node | `pg` + SQL migrations (`node-pg-migrate`) or Drizzle ORM if typed queries pay off at M4 |
| Cache / presence / room routing across processes | **Redis**, used only when a second server process exists |
| Asset hosting | Static host (see §7). Large assets later on R2/B2 if needed |

Postgres is enough for every table in `ARCHITECTURE.md` §6. Scores are append-only rows plus a
materialised best-score view; a leaderboard is one indexed query. Estimated rows at 10,000 DAU:
about 30k runs/day, 11M rows/year. That is small for Postgres.

Redis is **not** in the MVP. Add it at the point where the matchmaker must see rooms on more
than one process.

## 7. Hosting

Unit prices from vendor pages on 12 December 2026:

| Service | Price | Source |
|---|---|---|
| Cloudflare static assets | Free, unlimited requests and bandwidth | [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/) |
| Cloudflare Workers Paid | $5/mo min, 10M requests + 30M CPU-ms included | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) |
| Fly.io `shared-cpu-1x` 512 MB | $3.69/mo | [Fly pricing](https://fly.io/docs/about/pricing) |
| Fly.io `shared-cpu-1x` 1 GB | $6.70/mo | same |
| Fly.io egress | $0.02/GB NA/EU, $0.12/GB India | same |
| Railway | Hobby $5 min, $20/vCPU-month, $10/GB-month RAM, $0.05/GB egress | [Railway plans](https://docs.railway.com/reference/pricing/plans) |
| Render 0.5 CPU / 512 MB | $7/mo; WebSocket replies billed as bandwidth at $0.15/GB | [Render pricing](https://render.com/pricing), [bandwidth doc](https://render.com/docs/outbound-bandwidth) |
| Neon Free | $0; 100 CU-hours, 1 GB storage; scale to zero | [Neon plans](https://neon.com/docs/introduction/plans) |
| Neon Launch | $0.106/CU-hour, $0.35/GB-month, no minimum | same |
| Supabase Pro | from $25/mo | [Supabase pricing](https://supabase.com/pricing) |

### Recommendation

- **Client:** Cloudflare Pages (static, free, global CDN). The game is a static bundle plus API
  calls, so bandwidth cost stays at zero.
- **Game server:** Fly.io, one machine, Mumbai or Singapore region, scale to a second machine
  when a single process cannot hold the rooms. Cheap at low traffic, no minimum contract.
- **Database:** Neon Postgres. Free tier until launch, Launch plan after.
- **Rejected for now:** Cloudflare Durable Objects. It is the cheapest at scale *with the
  WebSocket Hibernation API*, but a game loop server with rooms maps more directly to a normal
  Node process, and Colyseus on Fly is less work. Revisit only if egress cost becomes a problem.
- **Rejected:** Render, because WebSocket replies count as bandwidth at $0.15/GB, which is the
  worst fit for a real-time game.

Detailed monthly estimates: `MONETIZATION.md` §5.

## 8. Analytics

| Option | Cost | Cookies | Note |
|---|---|---|---|
| Own event endpoint → Postgres aggregates | $0 extra | None needed | Full control, small code, no third-party script |
| Cloudflare Web Analytics | Free | Cookieless | Page views only, no gameplay events |
| PostHog / Plausible hosted | Paid tiers | Varies | Extra vendor and consent surface |

**Recommendation: own endpoint + Cloudflare Web Analytics.** A `POST /api/events` that takes a
small batch, validates with Zod, and writes to a daily aggregate table. No personal data, no
third-party script in the page, no consent banner needed for the game's own metrics. It also
keeps the ad CMP as the only consent surface (`MONETIZATION.md` §4).

## 9. Advertising

Constraint discovered: Google AdSense reviews sites for content; a games-only site is commonly
rejected, and the H5 Games ads product needs an already-approved AdSense account plus a separate
approval. Portal SDKs (CrazyGames, Poki, GameDistribution, GameMonetize) exist to solve exactly
this, at a revenue share.

Decision: build an `AdProvider` interface now, ship with `none`, and decide the provider at M5.
Details, shares and policy requirements: `MONETIZATION.md` §2–§4.

## 10. Testing and tooling

| Layer | Tool | Why |
|---|---|---|
| Sim, gen, scoring | Vitest | Headless, same runner as the client build |
| Determinism | `packages/sim` replay harness in Node | Same code as client, no browser |
| Course fairness | Bot runner (tool, not test) over 10,000 seeds at build time | Finds impossible gaps fast |
| Multiplayer | Headless bot clients on localhost | 8 bots, measure tick time and bandwidth |
| Browser | Playwright, Chromium + WebKit | Console errors, first frame, screenshot |
| Performance | Chrome Performance panel, `renderer.info`, custom frame histogram | Measured, recorded in `PERFORMANCE.md` |
| CI | GitHub Actions | Typecheck, lint, unit, build, size budget |

## 11. Summary matrix

| Layer | Candidates | Evaluation result | Recommendation |
|---|---|---|---|
| Rendering | Three.js, Babylon.js, PlayCanvas | Three.js wins on size of surface and control of the frame | **Three.js 0.187** |
| Physics | Rapier, cannon-es, Ammo, Jolt | Rapier wins on character controller and Node parity | **Rapier 0.21** |
| Frontend | Vite + DOM, React, Svelte | DOM is enough, framework costs bytes and state duplication | **Vite 8 + TS 7 + DOM** |
| Multiplayer | Colyseus, Nakama, Photon, custom ws | Colyseus wins on rooms + TS + MIT | **Colyseus 0.18** |
| Backend | Node + Colyseus, Workers + DO | Node keeps one code path with sim | **Node 24 + Colyseus** |
| Database | Postgres, SQLite, MongoDB | Relational data, cheap managed option | **Postgres (Neon)** |
| Hosting | CF Pages, Fly, Railway, Render | Free static + cheap small VM, India region | **CF Pages + Fly** |
| Analytics | Own endpoint, CF Analytics, PostHog | No cookies, no vendor | **Own endpoint + CF Analytics** |
| Testing | Vitest, Playwright, custom bots | All needed, all free | **Vitest + Playwright + bots** |

## 12. What I could not verify

- No official bundle-size or device benchmark comparison between the three engines.
- No official browser support matrix for Rapier naming minimum versions.
- Cloudflare Durable Objects cost depends on the Hibernation API; without it the price is far
  higher than the numbers in `MONETIZATION.md`.
- Ad revenue per thousand impressions (eCPM) is not published by any network and varies by
  region and season. No revenue forecast is given for that reason.
