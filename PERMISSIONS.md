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

### The author's follow-up (30 November 2026)

In the same issue the author wrote that he had checked the fork and that the links and
credit, the unofficial notice, the revert of pull request 39 and this file look good, and
that the permission text in the issue stays the reference. He added one clarification about
the map:

- the tiles this fork uses for the "Game" basemap (GTADB tile set `day`) are the in-game map;
  that artwork is Rockstar Games', GTADB's CC BY 4.0 does not cover it, and it should not go
  into an App Store build;
- Leonida Atlas itself draws its basemap from the Yanis v16 community reconstruction (GTADB
  tile set `yanis,16`, CC BY 4.0), drawn by the community and not taken from the game; for an
  App Store build the fork could use those tiles with the GTADB attribution, the Leonida
  Atlas basemap, or its own sketch;
- GTADB's own notes on the Yanis map should be checked before relying on it.

What this fork did: on 1 December 2026 it added a third basemap, "Own", drawn from the Yanis
v16 tiles (`public/assets/own-map`). That version was replaced the next day; see the next
section. GTADB's FAQ was read: it says
that GTADB uses materials owned by Rockstar Games, that the mapping project drew on leaks
among other things, and that GTADB has no commercial interest. So this basemap holds no
Rockstar Games artwork, but it depicts their game's world, and GTADB's own reasoning does not
carry over to a paid app.

### The "Own" basemap redrawn from the in-game map (2 December 2026)

On 2 December 2026 the owner of this fork decided to redraw the "Own" basemap from the in-game
map, because the community map lacked a large share of the game's roads and players would be
misled. A program reads the positions of roads, buildings, the shore and the railway from the
in-game map and paints them afresh in the app's palette (`scripts/build-own-map.py`,
`public/assets/own-map/ATTRIBUTION.md`).

What is true of it:

- no pixel of the in-game map is in the result, and its colours and shading are not repeated;
- every position in it is the in-game map's, and that map is the work of Rockstar Games.
  There is no licence for it and nobody gave permission;
- the author of Leonida Atlas was not asked about this version. His follow-up of 30 November
  named "its own sketch" as one of the alternatives to the in-game tiles; it did not say
  whether a sketch traced by a program from the in-game map counts. Issue 45 was closed on
  30 November 2026, and his permission says he is not responsible for the app, its content or
  its distribution;
- the owner's position is that the drawing is his own and that the in-game map is not used
  directly. That is the owner's reading, not a ruling by the author or by a rights holder.

The version drawn from the Yanis v16 community map, which the author's follow-up did name,
is kept: `python3 scripts/build-own-map.py --geometry community`, or commit `a70b09f`.

### What still stands between this fork and the App Store

The free website is distributed under the AGPL-3.0 and does not rely on this permission. An
App Store build does, and condition 4 is not met while the build contains:

- the in-game map tiles: the tiles are CC BY 4.0 from GTADB, but the map artwork is Rockstar
  Games', and the GTADB licence does not cover it. An App Store build has to leave them out;
- the "Own" basemap as it stands since 2 December 2026 (see below): a redrawing whose every
  position is read from the in-game map. Whether it is material the owner "has no right to
  redistribute" has not been settled by anyone;
- the names of the game, its places and characters, which belong to their owners.

Until each of these is licensed or removed, no App Store build is to be made from this
repository.

### The point base (9 December 2026)

The base of points an earlier version carried had no licence. Its rights holder was asked for
permission in November 2026 and answered on 9 December 2026: the data may not be reused in
other sites or apps, free or paid. The base, the Russian translation made from it, the notes
retold from its descriptions and the codes attached to its points were removed from the app and
from the repository's current tree the same day. Only places the owner found himself, or has
permission to use, may be added.

### The point base from GTAVIMap (10 December 2026)

The app now carries 5,112 places collected by GTAVIMap (Jean Ropke,
https://jeanropke.github.io/GTAVIMap/). The permission is a public statement on that site, read
on 9 December 2026: the data GTAVIMap collected may be reused, subject to the rights of the owners
of the game. It is one sentence, not a licence: it names no condition, does not mention paid apps
either way, and can be changed by its author. The owner of this fork decided on 10 December 2026
to use the places on that basis, without writing to the author first.

The GTAVIMap repository is not public, so the places were taken from the GTA6Help list
(https://github.com/clientswebynite-blip/gta6-leonida-data, commit `ed1b8df`), which republishes
them and puts only its own work under CC BY 4.0. Both are credited in the app ("My game → Sources
and credits"), in `THIRD_PARTY_LICENSES.md` and in `data/sources/gtavimap/README.md`, which also
says what was taken, what was left out and what was changed.

Before a paid or ad-supported App Store build, asking the author of GTAVIMap for a plain yes is
still the safer course.

### More places from open sources (11 December 2026)

The owner asked for more data from sources that may be used without asking. Three were found and
their terms read on 11 December 2026:

- **GTAVIMap**: the same sentence as above, read again on its site. Another 1,005 of its places were
  added (rare and unique vehicle spawns, rare and legendary animals, clothing and shoe shops,
  watches, easter eggs, keypad doors and others). They were received through the open dataset of
  Leonida Atlas by phall1 (https://github.com/phall1/leonida-atlas, code MIT, data under each
  source's own terms; built on 8 December 2026), because the GTAVIMap site cannot be read from the
  build machine. About 18 thousand spawn points of ordinary traffic and ordinary wildlife were left
  out on purpose. The remark above about a paid or ad-supported build applies to these places too.
- **GTA6Help** (https://gta6help.com/map/data/): CC BY 4.0 for the places GTA6Help placed itself.
  Twelve were taken straight from its list: seven car meets, two unique weapons, one car, one rare
  animal, one easter egg. Each card says how the place was put on the map. Its 84 shops were not
  taken: they are the shops GTAVIMap marks at their exact spots.
- **GTA Atlas** (https://atlasgta.com/data/index.json): CC BY-SA 4.0. Nothing is taken from it yet.
  Share-alike means that anything adapted from it must be passed on under the same licence; that
  has to be decided before its tables (cheats, trophies, vehicles, weapons) are used.

Not used, although open on GitHub under a code licence: repositories whose data has no stated
origin. A licence on a repository does not make data copied from somewhere else free to use.

This file is a record, not legal advice.
