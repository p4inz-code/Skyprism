# Privacy

This page describes the test build planned for Sprint 1. It says what that build does, not what a
later version may do.

## What the test build does not do

- No accounts and no sign in.
- No analytics and no third-party script.
- No ads.
- No server. The game is static files.
- No cookies are set by us.

## What stays in your browser

The game saves two things in your browser's local storage, under the key `pv.profile.v1`:

| What | Why |
| --- | --- |
| Your best score and best distance | Show your best on the menu and on the results screen |
| Your settings: sound on or off, quality, reduced motion, control hint seen | Keep the game the way you left it |

Nothing from that record is sent anywhere. Two people on the same computer share it, and a private
window forgets it when it closes.

To erase it, clear the site data for the game's address in your browser settings. That removes the
best score and the settings. There is no other copy.

## What a later version may add

Sprint 2 plans a server for scores. Sprint 5 plans ads. If either arrives, this page is rewritten in
the same change, before the feature goes live. The game is never required to talk to a server to be
played.

## Contact

Open an issue at <https://github.com/p4inz-code/Skyprism/issues>.
