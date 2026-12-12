# Third-party notices

Skyprism has no build yet, so no third-party code is bundled or shipped. This page lists the
libraries the plan uses, with the licence of each, so the choice is on record before the code
arrives.

## Planned runtime libraries

| Library | Version in the plan | Licence | Used for |
| --- | --- | --- | --- |
| [three](https://www.npmjs.com/package/three) | 0.187.0 | MIT | Renderer |
| [@dimforge/rapier3d](https://www.npmjs.com/package/@dimforge/rapier3d) | 0.21.0 | Apache-2.0 | Physics and the character controller |

Rapier ships a WebAssembly module. The Apache-2.0 licence allows that, and its notice has to stay
with the distributed files.

## Planned build and test tools

| Tool | Version in the plan | Licence |
| --- | --- | --- |
| [vite](https://www.npmjs.com/package/vite) | 8.4.2 | MIT |
| [typescript](https://www.npmjs.com/package/typescript) | 7.0.2 | Apache-2.0 |

Build tools are not shipped in the game. They are listed because they are part of the source tree.

## Later sprints

The server would add [colyseus](https://www.npmjs.com/package/colyseus) (MIT) and
[zod](https://www.npmjs.com/package/zod) (MIT). Neither is in the Sprint 1 build.

## Fonts and art

No font, texture, model or sound is in the repository yet. Every asset gets its own row here with
its source and licence before it lands. An asset with no record does not ship.

## Checking this page

The versions above come from `docs/RESEARCH.md`, checked on 12 December 2026. When a real
`package.json` exists, compare it with this page and correct any difference.
