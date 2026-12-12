# Monetization: advertising plan and running costs

Status: plan only. No ad code until M5. The game ships with the `none` provider and is fully
playable and fully monetisable-off.

Constraint that shaped this document: a games-only site is commonly rejected by AdSense, which
reviews sites for content. Google's H5 Games ads product needs an already-approved AdSense
account plus a separate approval. Portal SDKs exist to solve that, at a revenue share. Sources
and links: `RESEARCH.md` §9.

Revenue per thousand impressions (eCPM) is not published by any network and varies by region,
device and season. **No revenue forecast is given here**, because a made-up number would be
worse than none.

## 1. Principles

1. **Never inside the canvas.** No banner over play, no interstitial between death and results.
2. **The run is sacred.** No ad can delay a rematch. Results appear first; the ad slot fills
   after.
3. **No pay-to-win.** Nothing sold changes score, speed, jump, revive or leaderboard access.
4. **Opt-in only for reward.** A rewarded ad can give a cosmetic currency. It never gives a
   revive or points.
5. **One switch off.** `ads.enabled = false` removes every ad and every ad script.

## 2. Allowed surfaces

| Surface | Format | Rule |
|---|---|---|
| Main menu | display banner | below the buttons, never above Play |
| Results screen | display banner | below Play again, fixed height, fills after results |
| Leaderboard page | display banner | below the top 100 |
| Settings / profile | none | keep these clean |
| Play canvas | none | absolute rule |
| Between death and results | none | absolute rule |
| First load | none | no ad before the first run |

Rewrite the last one honestly: no ad on the very first load. After the first completed run, the
menu may show a banner.

## 3. Provider options

| Provider | Model | Share or cost | Approval reality |
|---|---|---|---|
| `none` | no ads | none | Ships first. Used for development and for a clean launch. |
| Portal SDK (CrazyGames, Poki) | their site, their ads | Revenue share per agreement; terms are not public, ask each portal | You publish on their portal. They own the audience and the ad stack. |
| GameMonetize | own site, their SDK | Stated 45% / 45% split on their site | Easier than AdSense for game sites; check current terms before integrating |
| GameDistribution | own site, their SDK | Stated 33% share | Similar; check current terms |
| AdSense H5 Games | own site | Standard AdSense share | Needs an approved AdSense account and separate H5 approval. A games-only site is often rejected. |
| Direct sponsor | own site | Negotiated | Needs traffic first. Not an MVP option. |

Shares and eligibility change. Verify on the provider's own page on the day of integration and
record the date in `DECISIONS.md`. Do not copy a number from this table into a contract.

### 3.1 Decision path at M5

```
Traffic exists? ── no ─► ship `none`, revisit at 1,000 weekly players
        │ yes
        ▼
Own site with content? ── no ─► portal SDK (CrazyGames or Poki) is the realistic route
        │ yes
        ▼
AdSense approved? ── yes ─► AdSense H5 Games
        │ no
        ▼
GameMonetize or GameDistribution, with a 2-week test and a measured fill rate
```

The cheapest route to revenue is a portal, and it also solves discovery. The cost is that the
portal owns the player relationship and the ad stack. That trade is the owner's call
(`GDD.md` §13.3).

## 4. Consent and policy

| Region | Requirement | Implementation |
|---|---|---|
| EEA, UK, Switzerland | Consent before ad cookies or identifiers; a Google-certified TCF v2.3 CMP if Google ads are used | CMP loads before any ad script; "Reject" is as easy as "Accept" |
| US states with privacy laws | Opt-out of sale or sharing | "Do not sell or share" link in settings, honoured by the ad provider's API |
| India | DPDP notice and consent for ad processing | Plain-language notice in the CMP, separate from game analytics |
| Children | No personalised ads; no ad identifiers | If age positioning is family, contextual-only mode |

- **TFAT** (Google's TCF 2.2 "Additional Consent" technical spec) replaced the older TFCD and
  TFUA flags. Use the current spec; do not implement the retired flags.
- The game's own analytics need no consent because they use no cookies and no identifiers
  (`ANALYTICS.md`). The CMP therefore covers ads only. This keeps the banner small and honest.
- A "non-personalised ads" fallback must exist for a rejected consent. A rejected consent must
  not block the game, only the ad.

## 5. Running costs

Unit prices and sources: `RESEARCH.md` §7. Estimates use one Fly machine, Neon, and Cloudflare
Pages. The client is static, so its bandwidth is free at this scale.

| Item | 100 DAU | 1,000 DAU | 10,000 DAU |
|---|---|---|---|
| Cloudflare Pages (static) | $0 | $0 | $0 |
| Fly machine (512 MB → 1 GB) | $3.69 | $6.70 | $6.70 × 2 = $13.40 |
| Fly egress (NA/EU $0.02/GB) | ~$0.20 | ~$1.50 | ~$15 |
| Neon Postgres | $0 (Free) | ~$5 (Launch, low CU) | ~$20–35 |
| Domain | ~$1/mo | ~$1/mo | ~$1/mo |
| Backups / monitoring | $0 | $0–5 | $5–10 |
| **Estimate** | **~$5/mo** | **~$10–20/mo** | **~$50–80/mo** |

Notes that change the number:

- **India region egress is $0.12/GB**, six times the NA/EU price. An India-first launch with
  heavy WebSocket traffic is the worst case for egress. Measure real bytes per session at M4.
  At 8 players and 10 Hz the downlink is about 1.7 KB/s per client (`MULTIPLAYER.md` §2.1),
  which is small, but it is not zero.
- Neon Launch bills per compute-hour ($0.106/CU-hour). A scale-to-zero database with low
  traffic can stay near the free tier. A always-on server that polls the database will not.
- Cloudflare Workers would cost $5/mo minimum and need Durable Objects for rooms, which is a
  rewrite (`RESEARCH.md` §7). Not a cost saving at this scale.
- Ads, when added, add a script and a CMP. Neither costs money. Both cost page weight and a
  privacy surface.

Do not start paid services before M4. The free tiers cover development, the M2 content pass and
the single-machine load test.

## 6. Asset licensing

| Asset | Rule |
|---|---|
| Code | GPL-3.0 (proposed, D-16). Ad code must still be GPL-compatible, or isolated behind a plugin boundary. |
| Art | Own work, or CC0 / CC-BY with the licence recorded in `assets/LICENSE.md` |
| Audio | CC0 preferred; CC-BY only with attribution in the credits screen |
| Fonts | System stack only in MVP, so no font licence |
| Music | None in M1–M2. One loop by M3, licence recorded. |
| Trademarks | The title is **Skyprism** (D-15). Do not print merch or buy a domain before the registry check (`NAMING.md`). |

A `CREDITS.md` ships in the game footer by M3. A missing attribution is a licence breach, not a
polish item.

## 7. Provider interface

Design now, implement at M5:

```ts
export interface AdProvider {
  readonly name: string;
  init(opts: { consent: ConsentState; test: boolean }): Promise<void>;
  showBanner(slot: 'menu' | 'results' | 'leaderboard'): void;
  hideBanner(slot: 'menu' | 'results' | 'leaderboard'): void;
  requestRewarded(): Promise<'rewarded' | 'skipped' | 'unavailable'>;
  setConsent(consent: ConsentState): void;
  dispose(): void;
}
```

Implementations: `NoneProvider` (every method resolves, draws nothing), `PortalProvider` (portal
SDK), `AdSenseH5Provider`, `GameMonetizeProvider`. The game code calls only the interface. It
never imports a vendor SDK directly.

Rules for every implementation:

- No ad call before the first completed run or before consent, whichever is later.
- Banner slots have a fixed height, so no layout shift.
- A failed or empty ad leaves the slot blank. No error to the player.
- A rewarded ad is offered only on the profile screen, with a plain "watch to get 1 colour
  token" label. Cancel is the default.
- No ad request carries the player handle or the guest id. Read the provider's data policy and
  record it.

## 8. What this plan does not claim

- No revenue estimate. eCPM is unpublished and varies too much.
- No claim that AdSense will approve the site.
- No claim that a portal will accept the game.
- No affiliate, crypto, NFT or "play to earn" scheme. They add regulatory work and do not fit
  a score-chasing game.

## 9. Acceptance tests

1. With `AD_PROVIDER=none`, no ad script loads and no network request leaves for an ad host.
2. No ad element exists inside the canvas or between death and results.
3. A rejected consent still starts a run, with no ad shown.
4. A blocked ad request leaves the slot blank with no layout shift.
5. The consent choice is honoured on the next visit without asking again before expiry.
6. Each banner slot has a fixed reserved height in CSS.
7. `grep` over the client bundle finds no vendor ad key.
