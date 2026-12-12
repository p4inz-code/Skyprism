# Security policy

## Report a problem privately

Use GitHub's private report form:
<https://github.com/p4inz-code/Skyprism/security/advisories/new>

Do not open a public issue for a security problem. Say what you found, how to repeat it, and which
browser and device you used. A reply can take a few days.

Do not test against a live system in a way that harms other players, and do not change data that is
not yours. There is no bug bounty.

## What this repository protects

The test build is static files. It has no server, no accounts and no stored player data beyond the
browser's own local storage. That keeps the attack surface small for Sprint 1.

Server, scores and the leaderboard arrive in Sprint 2. The threat model for those, the input limits
and the anti-cheat rules are already written in [docs/SECURITY.md](docs/SECURITY.md).

## Supported versions

Only the current public test build is supported. There is no release yet.
