# Permissions

This file records permissions given to this fork beyond the licences in the repository. Each
entry is a summary written by the fork. The text that counts is the one at the link.

## Leonida Atlas: distribution through the App Store

- **Given by:** Emanuel De Almeida, the copyright holder of Leonida Atlas.
- **Date:** 30 November 2026.
- **Where:** https://github.com/lmdatech/gta6-leonida-atlas/issues/45 (the reply that closes
  the issue).
- **Given to:** Doston Erkinov, for builds of this fork, "Справочник / Companion".

### What is permitted

Builds of this fork may be distributed through Apple's App Store even where App Store terms
conflict with the GNU AGPL-3.0. The permission is free of charge, non-exclusive and
non-transferable. The app may be paid or carry ads. No revenue share is asked, and no
partnership or other business relationship is created. The software comes without warranty,
and the author of Leonida Atlas is not responsible for the app, its content or its
distribution.

### Conditions

1. The complete source code of every published build stays public under the AGPL-3.0.
2. The app credits "Leonida Atlas by Emanuel De Almeida" with a link to
   https://github.com/lmdatech/gta6-leonida-atlas.
3. The app says it is unofficial and not affiliated with Rockstar Games, Take-Two Interactive
   or the author of Leonida Atlas.
4. The app holds no third-party data or images that its owner has no right to redistribute.

### What the permission does not cover

- Code written by anyone other than the author of Leonida Atlas.
- Third-party data and images.
- Names, logos and trademarks, beyond the credit above.
- Anyone else: for every other person the AGPL-3.0 applies unchanged.

## How this fork meets the conditions

| Condition | State |
| --- | --- |
| Public source | This repository. Every App Store build is to be tagged (`appstore-<version>`), so its exact source can be found. |
| Credit and link | `README.md`, `COMPANION.md`, and in the app under "My game → Sources and credits". |
| Unofficial notice | `src/companion/brand.ts`, shown in the app; `README.md`. |
| Other contributors' code | The original contained one change by another contributor (commit `4c40cb6`, pull request 39: keyboard focus after "show next" in the sidebar of the original interface). This fork removed that change on 30 November 2026; the file is back to the author's own previous version. The commit stays in the Git history under the AGPL-3.0. |
| Third-party data and images | **Not met yet for an App Store build.** See below. |

### What still stands between this fork and the App Store

The free website is distributed under the AGPL-3.0 and does not rely on this permission. An
App Store build does, and condition 4 is not met while the build contains:

- the base of 6,512 points and its Russian translation: no licence; permission was asked from
  GTABase in November 2026 and no answer has come;
- the in-game map tiles: the tiles are CC BY 4.0 from GTADB, but the map artwork is Rockstar
  Games', and the GTADB licence does not cover it;
- the names of the game, its places and characters, which belong to their owners.

Until each of these is licensed or removed, no App Store build is to be made from this
repository.

This file is a record, not legal advice.
