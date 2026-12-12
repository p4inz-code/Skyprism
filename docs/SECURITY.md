# Security and Privacy

The game is free, has no accounts, and stores almost nothing. That keeps the attack surface
small. It does not remove it: a leaderboard creates a motive to cheat, and a public repo
creates a motive to find weaknesses.

Trust boundaries: `ARCHITECTURE.md` §7. Score validation: `MULTIPLAYER.md` §5.

## 1. Assets to protect

| Asset | Why it matters | Where it lives |
|---|---|---|
| Leaderboard integrity | The only competitive thing in the game | Postgres, server writes only |
| Guest tokens | Identity of a profile and its best score | `localStorage`, signed by server |
| Player rows and handles | Small personal data set | Neon Postgres |
| Server process | DoS takes multiplayer down for everyone | Fly.io machine |
| Ad and analytics keys | Money and metrics | server env only, never the client |
| Repo and CI secrets | Deploy path | GitHub Actions secrets |

## 2. Threat model

| # | Threat | Likelihood | Impact | Control |
|---|---|---|---|---|
| T-01 | Client edits score before submit | High | Medium | Score recomputed from input log; client number ignored |
| T-02 | Client submits a log from a bot or a modified sim | Medium | Medium | Replay tolerance, reaction-time flags, rate limits, manual review of top 100 |
| T-03 | Replay flood to exhaust CPU | Medium | High | Rate limit 20/hour/player, queue, per-IP cap, 64 KB log cap, 200 s frame cap |
| T-04 | Room flood (create/join spam) | Medium | High | Token bucket per IP and per token, max rooms per process, 8 players per room |
| T-05 | Handle with HTML or a bidi override | Medium | Medium | Server-side allowlist regex, stored as plain text, rendered with `textContent`, Unicode bidi controls rejected |
| T-06 | XSS through a message field | Low | High | Zod validation, no `innerHTML` with user data, strict CSP |
| T-07 | Token forgery to write another player's score | Low | High | HMAC-SHA256 token, server-side verify, `player_id` taken from the token only |
| T-08 | SQL injection | Low | High | Parameterised queries only; no string-built SQL |
| T-09 | Dependency compromise | Medium | High | Lockfile, `npm ci`, Dependabot, no postinstall scripts from unknown packages, 2FA on npm and GitHub |
| T-10 | Ad script reads game state or keys | Medium | Medium | Ads in a sandboxed iframe, no keys in client, CSP `frame-src` allowlist |
| T-11 | Analytics endpoint used as a free database | Medium | Low | Zod schema, 20 events per batch, 1 KB per event, per-IP rate limit |
| T-12 | DoS by huge WebSocket frames | Medium | Medium | 512 B message cap, close on violation, 30 msg/s per client |
| T-13 | Enumeration of player handles | Low | Low | No public player search in MVP |
| T-14 | Leaked `.env` or database URL | Low | High | Secrets only in Fly secrets and CI; `.env*` in `.gitignore`; rotate on leak |

## 3. What the server trusts

| Input | Trust |
|---|---|
| Seed | server only |
| Score, distance, duration | never; recomputed |
| Live avatar position | cosmetic only, sanity-clamped to ±1000 m and 20 m/s |
| Settings, cosmetics | client, no competitive value |
| Guest token | verified signature, then trusted for identity |
| Handle | validated, then trusted as display text |

## 4. Tokens and sessions

- Issue on first contact: `playerId` (uuid v4) + `issuedAt` + HMAC-SHA256 over the payload,
  base64url. Secret in `TOKEN_SECRET`, rotated every 90 days with a 30-day overlap.
- Store in `localStorage` under `pv.profile.v1`. Not a cookie, so no CSRF surface.
- Expiry after 30 days; refresh on next successful submit.
- A token gives write access to that player's own runs only. There is no admin token in the
  public API.
- No passwords, no email, no OAuth in MVP. Account linking is post-MVP and needs a new design.

## 5. Rate limits

| Action | Limit | Scope |
|---|---|---|
| Score submit | 1 per 5 s, 20 per hour | token |
| Score submit | 100 per hour | IP |
| Replay CPU | 2 concurrent per process | process |
| Room create | 10 per minute | token |
| Room join | 30 per minute | token |
| Room join | 200 per minute | IP |
| WebSocket messages | 30 per second, burst 60 | connection |
| WebSocket frame | 512 B | connection |
| Analytics batch | 1 per 10 s, 20 events | token/IP |
| Profile read | 60 per minute | IP |
| Leaderboard read | 30 per minute | IP |
| HTTP body | 256 KB, except the 64 KB log | endpoint |

Limits are enforced in memory on one process. With two processes they need Redis
(`ARCHITECTURE.md` §9). State that limit clearly: the in-memory limiter is per process, so it is
a speed bump, not a wall.

## 6. Privacy

Facts this design depends on, each of which the owner must confirm before launch
(`GDD.md` §13, `DECISIONS.md` D-18):

- No user account, no email address, no real name.
- Stored: a random guest id, an optional handle, settings, run records, input logs, aggregates.
- The handle is player-chosen. It can contain a real name. Treat it as personal data.
- IP addresses are used for rate limiting and not stored beyond a short-lived in-memory counter.
  The web server access log keeps IPs for 14 days, then is deleted. Confirm with the host.
- Analytics are aggregate only: no per-player event stream kept beyond 30 days.
- No third-party script in the game page in MVP. Ads add one later, behind consent.

| Region | Rule that applies | What we do |
|---|---|---|
| EU / UK | GDPR, ePrivacy | No cookies in MVP; consent only for ads; data export and delete on request by guest token |
| India | DPDP Act 2023, DPDP Rules 2025 | Notice in plain language; consent for ads; child handling if the age positioning is family |
| US / California | CCPA/CPRA | No sale of personal data; ads must not use it for cross-site targeting without consent |
| Children | COPPA (US), GDPR Art. 8 (EU) | If under-13 play is possible, no personalised ads, no ad identifiers |

The DPDP Rules 2025 were notified in November 2025, with the main obligations taking effect
about 18 months later (around May 2027). A game that ships in 2027 must plan for them now, not
after launch.

Age positioning is undecided. If the answer is "family / all ages", the ad plan changes to
contextual-only, and the consent banner needs a child path. That is a decision, not a detail.

### 6.1 Data retention

| Data | Keep | Then |
|---|---|---|
| `run` rows with input logs | 90 days | delete the log, keep the score row |
| `run` rows without logs | indefinite | aggregate only |
| `player` rows | until delete request or 24 months inactive | delete |
| Analytics daily aggregates | indefinite | no personal data |
| Server logs | 14 days | delete |
| Rate-limit counters | minutes | in memory only |

A delete request: `DELETE /api/profile` with the token. The server deletes the player row and
anonymises the run rows (`player_id = null`). Scores vanish from the board. Reply within 30 days.

## 7. Application hardening

| Area | Control |
|---|---|
| HTTP headers | `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` with camera, mic and geolocation off |
| CSP | `default-src 'self'`; `script-src 'self'`; `connect-src 'self' wss://game.example`; `img-src 'self' data:`; `frame-src` only the chosen ad host; no `unsafe-eval` |
| CORS | `POST /api/*` accepts only the game origin |
| Validation | Zod at every edge: socket messages, HTTP bodies, content JSON |
| SQL | Parameterised queries, least-privilege database role (no DDL at runtime) |
| Errors | No stack trace or SQL text to the client; request id only |
| Logging | No token, no full IP, no handle in error logs |
| Dependencies | `npm ci`, lockfile committed, `npm audit` in CI, pin major versions |
| Build | Reproducible build from a tagged commit; `package-lock.json` reviewed |
| Secrets | Fly secrets and GitHub secrets only; `.env` never committed; no key in the client bundle |
| Admin | No admin UI in MVP. Leaderboard review is a SQL script run by hand. |

The client bundle is public and readable, because the code is GPL-3.0. Assume a cheater reads
every line. That is why the server never trusts the client.

## 8. Incident response

1. **Detect:** error-rate alert, replay rejection spike, CPU alert, or a report.
2. **Contain:** flip the system switch (`DECISIONS.md` D-20): disable leaderboard submit,
   multiplayer, ads or analytics independently. The game keeps working in solo.
3. **Assess:** read logs by request id; check `run_validation` verdicts for the window.
4. **Fix:** deploy a small patch. Rotate `TOKEN_SECRET` if identity is involved.
5. **Notify:** if personal data was exposed, follow the 72-hour GDPR notification rule; for
   India, follow the DPDP breach notification rule once in force.
6. **Review:** add one test or limit that would have caught it.

An incident runbook lives in the repo after M4. It is not a document to write from memory at
2 a.m.

## 9. Anti-cheat honesty

No client-side anti-cheat exists in this design and none is planned. The server proves a score
is *reproducible from inputs*. It cannot prove a human produced the inputs. Any public claim
must say that. Do not put "cheat-proof" or "anti-cheat" in store copy.

## 10. Acceptance tests

1. A forged token is rejected with 401 and writes nothing.
2. A handle with `<script>` or U+202E is rejected by the server and rendered inert.
3. A 1 KB WebSocket message closes the connection with a policy code.
4. Submitting 30 scores in a minute returns 429 after the limit, with `Retry-After`.
5. CSP blocks an inline script in a test page and the game still boots.
6. `DELETE /api/profile` removes the player and hides the scores.
7. No secret string appears in the built client bundle. Checked by a CI grep over `dist/`.
8. A replay with a modified frame fails CRC, or lands outside tolerance, and is not published.
