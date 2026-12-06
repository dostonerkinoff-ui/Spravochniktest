# Companion: an unofficial fan guide app for GTA VI

A personal GTA VI companion built on [Leonida Atlas by Emanuel De Almeida](https://github.com/lmdatech/gta6-leonida-atlas) v0.8.2.
This fork keeps the Atlas map engine, coordinate frame, local storage, backups and offline
worker, and adds a mobile-first companion on top. The original's optional 3D explorer is not
part of this fork: see "What is removed" below.

**Modified work notice (AGPL-3.0-only).** Changes relative to upstream commit `4c40cb6`, made on
2026-11-29, are listed in [docs/leonida/AUDIT.md](docs/leonida/AUDIT.md). The fork stays under
AGPL-3.0-only; anyone who can use a published copy must be able to get this source.

**Permission for the App Store (30 November 2026).** The author of Leonida Atlas allowed this
fork to be distributed through the App Store on four conditions; see
[PERMISSIONS.md](PERMISSIONS.md). The one change in the original that was written by another
contributor (upstream commit `4c40cb6`, the sidebar's keyboard focus after "show next") is
removed from this fork, because the permission covers the author's own code only.

## What is added

- A publicly available point base: 6,512 places in 115 categories, imported without changing ids,
  names, raw X/Y or descriptions (`data/sources/public-base/` → `public/data/leonida/points.v1.json`).
- Russian descriptions for all of them: a machine translation shown above the untouched original
  and marked as translated (see "Russian descriptions" below).
- A Russian/English phone interface with six sections: Home, Missions, Map, Database, Tools, My game.
- Category icons (Tabler Icons, MIT) on the map and in lists; one map layer per category.
- Global search: Russian and English, typos, transliteration, wrong keyboard layout, coordinates,
  questions such as «банкоматы в Вайс-Сити».
- Filters that intersect (group, category, nearest town, found, favorites, notes, text) with saved sets.
- Found tracking, 100% tracker, twelve working tools (nearby, route, session plan, money targets,
  secret finder, card sets, coordinates, distance, poster grid, town comparison, random pick).
- The printable poster registered to game coordinates as an extra basemap, shown only when the
  reader loads their own file (the image itself is not part of the app).
- Spoiler levels, a source registry, companion backups that wrap unchanged Atlas backups.
- Installable PWA assets (manifest, icons) and offline pinning of the point base.

The original interface is still there: open `?classic=1` (and `?classic=0` to return).

## What is removed

- **The 3D explorer** (30 November 2026, at the owner's request). Removed: `src/features/explorer/`,
  the 35 `walk-*` modules under `src/features/street-leonida/` that only the 3D view used, their
  39 unit test files, the textures under `public/assets/street-leonida/` (facades, sprites,
  surfaces, textures, vegetation), the Three.js dependency, the "Open in 3D" button on place
  cards and the "3D explorer" button of the original shell. `walk-engine.ts` and
  `walk-geography.ts` stay because the map uses them. An old `?view=3d&place=…` link opens the
  map on the same place. The Yanis v16 tiles, which only the 3D travel map drew at run time, moved
  from `public/` to `data/sources/gtadb-yanis-16-z5/`: `pnpm build:basemap` still reads them to
  rebuild the sketch map, and the site no longer serves them. Everything is in the Git history
  and comes back with a revert of that one commit.
- **The poster image** (30 November 2026): see "Data without a licence in the published build".

## Commands

```sh
pnpm install --frozen-lockfile
pnpm dev                 # http://127.0.0.1:4330
pnpm typecheck && pnpm lint && pnpm test:unit
pnpm build && pnpm start # production build and local preview
E2E_CHANNEL=chrome pnpm test:e2e   # or install Playwright browsers and omit E2E_CHANNEL
pnpm data:import         # re-import the point base after replacing the source JSON
pnpm data:descriptions   # rebuild the Russian description file from the translation pairs
pnpm icons:build         # regenerate icon table and app icons
pnpm build:preview       # sandbox-friendly build without service worker
```

## Updating the point base

From the app, without rebuilding: My game → Point base → Update from a file. The file is checked,
a summary of what changes is shown, and nothing is replaced until confirmed.

In the repository (changes the bundled base for everyone):

1. Replace `data/sources/public-base/gta6_leonida_all_coordinates.json` (same record shape:
   `id`, `name`, `category`, `x`, `y`, `description`).
2. Run `pnpm data:import`. The import stops if a record is invalid or if an id that was published
   before has disappeared (`--allow-removal` overrides that on purpose).
3. New categories work at once with a neutral icon in the "Other" group. To give one a name, icon
   and group, add a row to `src/companion/data/categories.ts`.
4. Run `pnpm test:unit`; the suite compares the published base with the source record by record.

## Publishing

`.github/workflows/pages.yml` builds and deploys to GitHub Pages on every push to `main`.
Enable it once under repository Settings → Pages → Source: GitHub Actions. The site appears at
`https://<owner>.github.io/<repository>/`.

The point base and the game map tiles are not fully covered by a licence: see "Data without a licence in
the published build" below.

## Guide data (missions, reference, bugs)

`src/companion/guide/` holds the hand-written guide: 91 story missions with walkthrough steps,
choices and outcomes, endings, 55 trophies, 61 cheats, 53 guns with stats, unique weapon
variants, vehicles, and bugs and glitches.

- Every text is written for this app; nothing is copied verbatim. The publications it was
  written from are listed in `guide/sources.ts` and shown in the app under My game → Sources.
- Every record carries a confirmation level (`guide/types.ts`): `official` (published by
  Rockstar itself), `multi` (two or more independent outlets agree), `single`, `community`
  (player reports nobody confirmed) and `disputed` (outlets disagree; both versions are kept).
  Only Rockstar's own pages may be marked official; `tests/unit/leonida-guide.test.ts` enforces it.
- Spoilers: the walkthrough, the outcome of each choice and the story of a mission open
  separately, on tap or through the spoiler level setting. Story text is never put into the
  search index.
- To update after a patch: change `GAME_VERSION` and `PATCH` (`guide/sources.ts`,
  `guide/glitches.ts`), move fixed entries to `official-fix` only when Rockstar's notes say so,
  and set `GUIDE_CHECKED` to the date the sources were re-read.

## Russian descriptions

The 3,370 distinct English descriptions and all 6,068 distinct names of the point base have a Russian rendering (4,182 names by hand, the rest by fixed rules: see the next section).

- `data/sources/translations/leonida-descriptions.ru.json` holds the English → Russian pairs.
  They are a machine translation made by Claude; nobody has reviewed the meaning by hand.
- `pnpm data:descriptions` checks the pairs against the base (every description covered, every
  run of digits identical, so safe codes and sums cannot drift) and writes
  `public/data/leonida/descriptions.ru.v1.json`, which the app loads when Russian is chosen.
- `data/sources/translations/leonida-names.ru.json` holds the same for the 4,182 distinct point
  names. Only the generic part of a name is translated ("Safe: Balsero" → «Сейф: Balsero»);
  the stored title stays English, the Russian form is applied where a name is drawn, and the
  original is printed under it on the card.
- Names of places, brands, vehicles, weapons, cards, characters and missions stay as written in
  the source, so they match the game.
- In the app the Russian text is always followed by a "translated from English" mark and the
  original. A description without a translation is shown as supplied.
- Translations are looked up by the English text, not by record id: an edited description, or
  a base loaded from a file, falls back to the original instead of showing a stale text.

## Russian names for every object (30 November 2026)

Every one of the 6,068 distinct point names now has a Russian line.

- The hand-made list (4,182 pairs) is unchanged.
- `scripts/build-leonida-auto-names.mjs` writes `leonida-names.auto.ru.json` for the 1,886
  proper names that list leaves alone. It works by fixed rules, never by guessing: a known
  ending is translated and moved to the front ("Ambrosia Police Department" → «Полицейский
  участок Амброзия»), otherwise the kind of object is put in front («Журнал: Dazzle»), and a
  district after a dash is written in Russian («Магазин: 247, Бейсайд»). Brands, car models,
  weapon names and streets stay in Latin letters, as the game shows them.
- `pnpm data:descriptions` runs both scripts and stops if any name is left without a Russian
  line. Hand-made pairs win over rule-made ones.
- Lists and cards show the Russian line on top and the original under it, a little smaller.
- Russian spellings of regions, towns and districts live in `src/companion/geo/names-ru.json`
  and are shared by the map labels and the naming script. Six of them are the spellings the
  Russian-language press uses for the announced regions; the rest are transliterations.

## What objects of a category are for

2,701 points have no description of their own. A card of such a point now carries a block
"About such objects" (`src/companion/guide/category-notes.ts`): what the object is for, how to
do it, a confirmation label and the sources. A note describes a category, never one place, and
the card says so. Categories no read guide explains have no note, and the card says that too.
Numbers for full completion come from PowerPyx's checklist.

## Map tools

- One column holds every map button, so zoom and tools cannot overlap: help, layers, "every
  marker at once", "what is near", "add my marker", then zoom in, zoom out and "whole state".
- "Every marker at once" paints each place as its own icon on a canvas at any zoom
  (`src/features/map/all-markers.ts`); taps are answered by the nearest painted icon.
- Names of the state, regions, counties, towns and districts are written on the map
  (`src/companion/geo/map-names.ts`). A county or district is placed at the middle of the
  GTADB places whose address names it: a label marks where its places cluster, not a border.
- Each section has a short how-to sheet behind a question mark (`src/companion/ui/Help.tsx`).

## Transport

- `src/companion/guide/vehicle-stats.ts`: stat bars of 127 cars from PlayDay's table, a single
  source; its typos are corrected against the game's spelling. Ratings by asphalt handling,
  off-road handling, both (the app's own arithmetic, labelled), speed, acceleration, strength.
- A car card shows where the model spawns, orders for it and the standout cars with its name,
  matched against the point base by whole words (`vehicle-places.ts`).
- No pictures of cars are bundled: in-game shots and other sites' images have owners. A card
  takes the owner's own screenshot, scaled to 1280 px and stored on the device only
  (`src/companion/data/photos.ts`, raw bytes in IndexedDB so Safari private windows work), and
  links to an image search. Any place card can take a screenshot the same way.

## Own basemap (1 December 2026, redrawn from the game map on 2 December 2026)

- A third basemap, "Own" (`settings.basemap === 'own'`), next to the game map and the old
  sketch. Nothing was removed: the owner compares the three.
- `scripts/build-own-map.py` (Python 3 with numpy, opencv-python and Pillow; no network; about
  forty minutes) writes `public/assets/own-map`: 10,731 WebP tiles for levels 0–6 (46 MB),
  `sea.webp`, `metadata.json`. Open sea has no tile files; `rows` in the metadata says where a
  file exists and `src/companion/ownmap.ts` hands out the shared sea tile elsewhere.
- The pyramid shares the grid of GTADB's game tiles and goes one level deeper: level 6 has two
  pixels per game unit, where the "Game" basemap stops at one. `MapView` draws it through the
  same `tiles` prop (`variant: 'own'`: no filter, own sea colour); the deepest level sets
  `maxNativeZoom`.
- Its input, the level-6 tiles of the in-game map (23,182 files, 108 MB), is fetched by
  `scripts/fetch-game-map-z6.sh` into `data/sources/gtadb-day-z6` and is not committed
  (`.gitignore`): the repository carries no more of the game's picture than the "Game" basemap
  already did. Levels 5 and below are averaged down from the level-6 drawing.
- **Why it was redrawn.** The first version restyled the Yanis v16 community map. Measured
  against the game map it showed about six tenths of the game's road area (86% in a Vice City
  sample, 10–20% in parts of the countryside), nearly all of what it drew was real (97%) but
  shifted by a few metres, and the newer community map (v18) was no better on the same
  samples. The owner asked for roads that match the game.
- **What it is now** (`--geometry game`, the default). `survey()` reads the level-6 tiles of
  the in-game map and classifies every pixel: water,
  vegetation, sand, buildings, railways, streets (the game's white), lesser roads (its dimmer
  white: back lanes, car-park aisles; and thin tracks in the green), paved yards and runways
  (white wider than a street), main roads and motorways (its cream). `draw()` paints each in
  the companion palette. Buildings are redrawn as straight-sided polygons; main roads keep
  their edge lines, so a ramp passing over another road reads as passing over it; a road over
  water gets a pale casing; a railway is a thin line on a pale bed; a street runs on under a
  narrow band laid across it.
- **What it is not.** No pixel of the game map is in the result (a unit test compares a
  downtown tile of both), but the position of everything is the game map's, and that map is
  Rockstar Games' work. There is no licence for it. The layer says so where it is chosen, in
  `ATTRIBUTION.md`, in `metadata.json` (`confidence: 'TRACED_FROM_GAME_MAP'`) and in the
  sources list. See `PERMISSIONS.md` for what this means for an App Store build.
- Measured: of the 6,512 points of the base, none falls on water here where the game map has
  land (the first version had about 120); 345 fall on water on both maps (boats, reefs,
  wrecks, piers).
- The first redrawing (2 December, early) read the level-5 tiles the app ships: 2,902 tiles,
  19 MB, ragged ramp edges and rounded buildings up close. The owner asked for the sharper
  one. `--game public/assets/gtadb-map/day/5` still builds it without any download.
- Known limits: roofs are told from the ground by a soft-edged colour difference (the source
  stores colour coarser than lightness), so building outlines are right to about a metre; the
  elevated railway in Vice City is recognised only where it does not run over blue roofs,
  elsewhere it shows as a narrow building; a pale roof can be taken for a yard and the other
  way round.
- The first version is still buildable: `python3 scripts/build-own-map.py --geometry community`
  (input in `data/sources/gtadb-yanis-16-z5`), and it is in the history at commit `a70b09f`.
- The offline cache pins levels 0–2 and keeps deeper tiles as they are viewed
  (`scripts/finalize-build.mjs`).

## Community base: the stuck filter and readable rows (2 December 2026)

- **The bug.** "Community base" and "My markers" open a list of that base alone by narrowing
  the shared filters (`datasets`). The narrowing outlived the list: the map and the other lists
  then showed only the 5,072 community places, and "Reset" kept `datasets`. The owner took it
  for lost data. Filters are not saved, so a reload cleared it.
- **The fix** (`withMainBase` / `withoutMainBase` in `src/companion/filters.ts`): leaving such
  a list by the back arrow, the tab bar or any `go()` puts the main base back; `showMap()`
  ("Show on the map") keeps the view on purpose; the view counts as an active filter, so the
  map offers "Clear filters"; "Reset" ends it but still keeps a community base that was added
  next to the main one.
- **What a community record is.** GTADB's landmarks: an in-game address, a position, tags and,
  for 2,080 of 5,066, the real building it is compared with. There is no description and, for
  3,271, no name: GTADB writes "?" there. The app shows "Unnamed" ("Без названия") instead of
  the bare question mark and never invents a name.
- **The line under the name** (`src/companion/data/community-kinds.ts`): kind of place from the
  tags (73 tags with a plain meaning are translated), "can be entered", "unconfirmed" and the
  first part of the real-world reference. The mapping project's working marks (levels, notes,
  colours, character tags) and tags of unclear meaning ("demolished", "closed", "reused") are
  not shown.
- **Bare records are hidden by default** (owner's decision, 2 December 2026). 1,760 of the
  5,072 community places hold nothing but a position: no name, no kind, no open door, no
  real-world reference (`isBareCommunityPlace`). They stay in the data; the lists and the map
  leave them out unless `filters.bareCommunity` is on. The community list says how many are
  hidden and offers "Show all"; the filter sheet has the same switch. It is a way of looking,
  not a filter: it does not count as one and a reset keeps it. The tile on the base screen
  shows the number its list will show (3,312).

## Default basemap, two glitches, sources pruned (2 December 2026)

- **Default basemap.** Until the user picks one, the map shows "Own" (it was "Game"). A stored
  choice is kept; a stored "auto" with the owner's poster loaded still means poster far, game
  tiles near. The order of the buttons is Own, Game, Sketch.
- **Glitches added** (`src/companion/guide/glitches.ts`): the stash bag money glitch
  (`stash-bag`), copying a car through a garage and Scooter Bros (`car-dupe-garage`) and the
  '98 Burrito variant (`car-dupe-burrito`). Written in the guide's own words from the press;
  none was tried by this project and each note says so. Where outlets disagree (how much the
  bag grows; whether it was patched) both versions are kept. Sportskeeda disallows automated
  reading and the games.gg page did not open: only their search summaries were used, and the
  source entries and the note say that.
- **A newer game update.** 01.003.000 came out on 30 November 2026. Rockstar's page for it
  could not be opened from the work session, so the guide's official list still ends at
  01.002.002 and the screen says so. Rows re-read after the update carry `version:
  '01.003.000'`; the others keep the version they were checked on.
- **A new state, `closed`** ("the press says it stopped working"): the Apollo Aggregates loot
  loop, by GTA BOOM's own test. `fixed` stays reserved for what Rockstar's notes list.
- **Sources pruned.** Removed from the in-app list: nine sites that were only planned and never
  used (GTABase as a general site, GTA Club, Leonida Guide, GTA Addict, Leonida Explorer, GTA
  Wiki, IGN, r/GTA6, Rockstar's site), the poster file (not part of the app) and the separate
  "reference only" entry for gta-vi.duckdns.org (where the base file came from is still said
  in the base's own entry). Two guide sources nothing referred to were removed (`vgc-ch3`,
  `atlas-eggs`). Every remaining source is used by something on screen.

## Comparison tool and guns on the map (30 November 2026)

- `src/companion/tools/compare.ts` and `ui/tools/CompareTool.tsx`: two or three cars, or two
  or three guns, bar by bar. It arranges the numbers the reference already shows and marks the
  single best value on each bar; equal values are a tie. It names no overall winner and adds
  no score of its own. A missing value takes no part. A car card and the weapons page open
  the tool with the item already picked (`openCompare` in `store.ts`).
- `src/companion/guide/weapon-places.ts` matches the weapons list against the point base. A
  gun on sale gets the shops whose description names its stock ("Inventory: Standard") and
  the points where the same model can be picked up. A unique gun gets the point that carries
  its name. Matching is by whole words and refuses anything doubtful: variants, and points the
  base itself calls unique or special, never count as the stock gun. A gun without a match has
  no map link. 109 of the 119 unique guns have a point; the shop list repeats what the base
  records and was not checked in the game.
- The weapons page has a "Legendary guns only" switch. The game's sources call these guns
  unique variants; the switch uses the word players use. Its button opens the map on the
  whole state with only the unique-weapon category on (`showAllOnMap`).

## Tips

`src/companion/guide/tips.ts`: 59 tips in eight topics, retold from published guides. Each has
a "how to do it" line with controller glyphs for both consoles, a confirmation label and its
sources. A tip is "several sources" only when two different publishers say it. No tip comes
from a discussion thread: Reddit and Threads threads were not reachable, and none was made up.

## Other languages

The app is written in Russian and English. Settings offer twelve more languages as what they
are: Google Translate reading the live site (`src/companion/translate.ts`). The block is
labelled "machine translation"; in-game names, codes, coordinates and controller buttons carry
`translate="no"`; `<html lang>` follows the interface language; no service worker is
registered inside the translating proxy. This path was not tried on a device.

## Characters

`src/companion/guide/characters.ts` lists 277 characters: the 57 main-cast roles, supporting
and side-mission characters, people met in random encounters, the remaining credited roles,
and the radio, podcast and TV voices, each with the credited performer.

- The page (Database → Characters, also a tile on Home) has its own search: every word of the
  query must occur in the name, other names, Russian spelling, performer, description,
  station or group. Russian words match by stem. The app-wide search lists characters too,
  with the performer in the title.
- Names and performers follow the game's credits as relayed by several publications. Who a
  character is comes from the publications named in the record, retold in the app's own
  words; where nobody has described a role, the record says so.
- Anything that gives the story away sits in `secret` and opens on request (automatically at
  spoiler level 2). It is searchable but not shown.
- An open record has a section "Где встречается" (where they appear): tappable rows for story
  missions, the character's side-mission line, encounters and map points. A mission or side
  line opens with "Back" returning to the same card; a place opens as a card over the page.
  The lookup is in `src/companion/guide/whereabouts.ts` and has no UI in it, so it is tested
  directly.
- Story-mission links come from two places. `APPEARS` in `characters.ts` holds, by character
  name, the missions whose description on the GTA Wiki mission list names the character or
  which sit under the character as their giver (source `wiki-missions`). The page was read
  twice, mission by mission and name by name, and a link was kept only where both readings
  agreed. On top of that, a mission is linked when its guide in the app names the character
  (whole-word match on the `find` words). The card says the list may be incomplete.
- Map points are matched by the same `find` words against the title and description of a
  point. `not` lists phrases that belong to a namesake (a collectible card "Kyle Lewicki" is
  not Kyle McKittrick). The first six points are listed; the rest are summed up.
- The two leads get one row to the full mission list with the number of missions played as
  them, instead of some seventy rows. Radio hosts have no such section.
- Known gap: the wiki, PowerPyx and GTABase list a story mission "Blood Sweat and Gear"
  (chapter 4, Lucia, with Nate) that the app's 91-mission list does not have, and the wiki
  lists "If the Clothes Fit" in chapter 1 where PowerPyx and GTABase have the optional job
  "Get Lucia's Clothes". Neither is added yet, so neither is linked.
- No portraits: images of the characters are Rockstar artwork.

## What to do at random events and easter eggs

Cards of the `random-event` and `easter-egg` categories have a "What to do" block.

- `src/companion/guide/events-secret.ts` (secret missions, multi-step easter eggs) and
  `events-random.ts` (random encounters) hold the guides; `events.ts` attaches them to points
  by id. One guide covers every place where the same encounter is reported.
- 119 guides cover 393 of the 633 points. A point without a guide says so and shows only its
  description; nothing is filled in by guesswork. Seven points have no information at all.
- The opening line and the conditions are spoiler-free. Steps, reward and tips open at spoiler
  level 1, where each option of a choice leads at level 2, the same as for story missions.
- Every guide carries a confirmation level and its sources. Texts are written for this app
  from the publications listed in `guide/sources.ts`; where publications disagree (reward
  sums, the alien keypad code) both versions are kept. An outcome nobody has described is
  shown as "not described in the sources".
- Guides that rest only on player descriptions from the point base are marked "From
  discussions".

## Codes and safes

`src/companion/guide/codes.ts` answers one question for a place: is there a lock, and what
opens it. The page is Database → Codes and safes (also a tile on Home); the same block is on
the place card.

- `codes-read.ts` reads codes out of the wording of the point base: a stated code, a player's
  report, "one of" lists, "no code needed". It only looks at sentences that talk about a code,
  a PIN, a password or a member's report, so money, years and room numbers are left alone.
- `FACTS` in `codes.ts` holds the records checked against published lists (GTA 6 Atlas, Beebom,
  The Click), by point id: where the code is found in the game, what is behind the lock, how many
  guides agree. Where guides or players differ, every value is shown with who gives it.
- Statuses: known, disputed, pool (the game picks one of a list), random (new on every robbery:
  any value shown is what other players had), find (needed, found on site), none, unknown.
- Shop, pawn, jewelry, loan and bank safes are `random` with the steps to get the code from the
  staff. The three shops of Yasmani's Jewelry Jobs have a fixed code inside the job only.
- `EXTRA_CODES` lists codes for places the base has no point for; they carry a text location.
- On a place card at spoiler level 0 the values and hints open on request, like the
  descriptions of safes. The codes page shows them outright: that is what it is for.
- To add a checked code: add an entry to `FACTS` under the point id, with sources from
  `guide/sources.ts`. `pnpm test:unit` fails if the id is not in the base or a source is unknown.

## Missions: tasks between the missions

The mission list keeps the 91 missions most guides count. Longer lists add short story tasks
(calls, payments, errands) and optional entries; `CHAPTERS[].between` in `guide/missions.ts`
lists those by chapter with the mission they follow, and `disputed` marks the ones only some
guides count. `counts` states the number per guide, `order` the known order disputes, `notes`
the choice or time limit of single optional tasks. `ADDENDA` adds later tips to missions by
name without replacing earlier ones. "Blood Sweat and Gear" is one of the in-between rows of
chapter 4: GTABase and PowerPyx count it as a story mission, KeenGamer's 91 do not.

## Cross-check of mission steps (30 November 2026)

Before this check, 58 of the 91 missions had steps from one guide. Each was compared with a
second walkthrough; `src/companion/guide/crosscheck.ts` holds the result per mission, and
`withSteps` in `missions.ts` applies it last.

- **Second guides.** VGC (Video Games Chronicle) writes each page from its own playthrough and
  covers chapters 1 to 3 and the first two missions of chapter 4: agreement with it counts as an
  independent check. The Click covers chapters 3 to 5, but it is a compilation (its pages lean
  on PowerPyx's mission index and use stock images), so agreement with it is recorded as
  "compared" and never as a check. GTABase mission pages say their walkthroughs are "coming
  soon"; giga.de and Beebom have steps for the first chapters only.
- **Levels** (`Mission.detail`, computed by `detailOf`): `full` = two independent guides (58
  missions), `compared` = one independent guide plus the compilation (23), `single` = one guide
  (10), `brief` = objective only (0). Nine of the ten single missions have a page at The Click
  that returned an error on the day of the check (`UNREAD`); Taking Liberties has no second page.
- **What changed.** Steps were rewritten in this app's own words where the second guide added
  or corrected something. Two steps that this app had wrong, not the guides, were fixed:
  in Starting From Zero the hard drive comes from Andrea and the statue from Big House Storage,
  and in Protective Custody Lucia is in the police transport, not in a cell. Dubious Provenance
  had only its first part and now has all three.
- **Disagreements** are kept with both versions in `Mission.differs` and shown on the card:
  who chases which thief in Caught Slipping, which train carriage in Crosstown Traffic, how to
  get the sneakers in Ride or Die, when Bricked Up and Power Play unlock, the name of Monty's
  pistol, the watch in Dubious Provenance, and others.
- **Point of no return in chapter 4.** Earlier sources named VCIA Takedown; VGC's chapter page
  and The Click name Sunset. Both missions carry the mark, and both say which guides say what.
- Fetching followed the usual rule: pages were read one at a time through search results, and
  pages that refused to load were left unread and reported as such.

## Game map tiles and the community layer (GTADB)

`node scripts/sync-leonida-gtadb.mjs path/to/gtadb.org` copies two things from a local
checkout of [rolux/gtadb.org](https://github.com/rolux/gtadb.org) (its readme asks to use git,
not the live site; the header of the script has the sparse-checkout commands):

- `public/assets/gtadb-map/day/`: the in-game map as 256 px tiles, levels 0 to 5 (level 5 is one
  game unit per pixel). The grid is centred on the game's origin, so the tiles are registered to
  game coordinates by construction; `tests/unit/leonida-gamemap.test.ts` checks that land places
  of the base fall on land and sea places in the sea. `MapView` takes them through the `tiles`
  prop; the basemap choice is Game or Sketch; a reader who has loaded their own poster file also gets
  Auto (poster in the overview, game map from zoom −3.25) and Poster. The service worker pins levels 0 to 2 and keeps deeper tiles in their own
  cache as they are viewed; that cache survives app updates.
- `public/data/leonida/gtadb-landmarks.v1.json`: the current landmark data. The companion's
  community layer reads it through the original project's strict parser
  (`src/companion/data/community.ts`) and falls back to the snapshot the original project pins.
  The pinned snapshot is left as it is for the original shell and the original tests.

Tiles and data are CC BY 4.0 (attribution: gtadb.org and all contributors). The map artwork on
the tiles is Rockstar Games': see the next section.

## Data without a licence in the published build

The published build includes material that is not fully covered by the project's licences:

- the point base (`data/sources/public-base/gta6_leonida_all_coordinates.json`, the generated
  `public/data/leonida/points.v1.json` and the Russian descriptions derived from it): loaded from
  a publicly available base whose contents match the interactive map of GTABase (the file itself came from the catalogue at gta-vi.duckdns.org, which publishes no licence or terms; permission was requested from GTABase in November 2026, no answer yet);
- the game map tiles (`public/assets/gtadb-map/day/`): GTADB publishes the tiles under CC BY 4.0,
  but the artwork they show is the in-game map, which is Rockstar Games'. Deleting the folder
  leaves the map on the sketch.

They are not AGPL or CC BY material and are included without a redistribution licence. If a
rights holder objects, delete the files and push: nothing else has to change. Without them the
app asks for the point base on first launch (My game → Point base). `pnpm test:unit` then skips the suites that check the real 6,512 records
(`vitest.config.ts`), and the browser tests switch to `tests/e2e/leonida-public.spec.ts`.

## Automation in this fork

- `.github/workflows/pages.yml` builds and publishes the app. GitHub Pages must be switched on
  once in the repository settings (Settings → Pages → Source: GitHub Actions); until then the deploy job
  only prints a notice.
- `.github/workflows/ci.yml` is upstream's quality gate. It runs the full companion suite when the
  point base is in the repository and `tests/e2e/leonida-public.spec.ts` when it is not
  (`playwright.config.ts`).
- Upstream's Dependabot configuration is removed: this is a personal fork, and weekly
  dependency pull requests would only add noise. Dependencies are updated by hand from upstream.

## Closest zoom: no numbered circle; the map opens where it was left

- **Reported:** at the closest zoom some markers stayed merged in a circle with "2" that could
  only be opened by tapping it. Cause: markers are merged per grid cell of `60 / 2^zoom` game
  units, so two places in one 7.5-unit cell stayed merged with nowhere closer to zoom to.
- **Now:** at the closest zoom nothing is merged (`apart` in `clusterPlaces`,
  `src/features/map/spatial.ts`). Places nearer than 0.7 of a marker's width (about 3.9 game
  units there) are drawn one marker apart around their common centre: two left and right, four
  as a square, an odd number starting from the top; the order follows the ids. Each moved place
  carries the side for its name, so names point away from the neighbours. Only the drawing
  moves: the card, search, routes and distances use the place's own coordinates. In the main
  base this touches 459 places (169 pairs, 29 threes, 7 fours, one six).
- The map reads a little beyond the screen edge at that zoom, so a close group is drawn the
  same way whether or not all of it is on screen; the "on screen" counter still counts only
  what is on screen.
- **Found on the way:** the map could be created before the saved state (with the last map
  position) had been read, and then opened on the whole state instead of where it was left.
  `CompanionApp` now mounts the map once the saved state is read, or after 3 s if storage does
  not answer.
- Not tested on a real iPhone; checked in Chrome with phone emulation (unit test in
  `tests/unit/atlas-map-core.test.ts`, browser test "closest zoom…" in
  `tests/e2e/leonida-companion.spec.ts`).

## First visit: less text, clearer first steps (interface review, part 1)

Walked every main screen on a phone-sized viewport as a first-time visitor (2 December 2026).
Findings and what part 1 changes:

- **A page of text opened before anything else.** The map is mounted hidden on every screen,
  and its "how to use" sheet (eight paragraphs) opened by itself on the first launch, on top of
  the home screen. Automated browsers were spared (`navigator.webdriver`), so tests never saw
  it. Now no help sheet opens by itself anywhere (`useFirstHelp` is gone); each stays behind
  its question-mark button, and the map sheet is cut to one line per item.
- **Map buttons had icons only.** The first two times the map is opened, the names of the five
  tool buttons stand beside them for seven seconds (`.lz-railtips`, counted in
  `settings.helpSeen` as `rail-tips-1`, `rail-tips-2`).
- **Home.** The subtitle was cut to "GTA V" under the settings button: it wraps now. With
  nothing marked yet, the top card asks "Where do we start?" with three buttons (map, missions,
  codes) instead of "0% found"; progress returns once something is marked. The eight reference
  tiles are a compact grid without descriptions; the tools block is left to its tab; the closing
  paragraph is one line with the link to sources and licences. The page went from about 2,220 px
  to about 1,320 px on an iPhone 14.
- **Missions.** Spoiler level and current chapter took the whole first screen. They are one
  folded row now ("Spoiler protection: No spoilers, chapter: auto"); the mission list starts
  right under the progress card.
- **Map layers.** Three paragraphs stood before the switches. One line now says what the chosen
  map is and whose the original is (for the own map: "…map © Rockstar Games… Unofficial"); the
  long description, sources and the note on district names open under "More, and where the map
  comes from". Switch hints are a few words each.
- **Tools.** Descriptions are four to five words.

Left for the next parts: place card and mission card, filters, settings (paragraphs about
translation), reference pages, the duplicated "tracker" and "current chapter" entries, six tabs
in the bottom bar. Not tested on a real iPhone.

## Update 01.003.000 on the bugs page; advice before a mission (2 December 2026)

- **Patch.** Rockstar's notes for 01.003.000 (title update 930.087.001, 30 November 2026, 117
  fixes) were read as Game Rant, Insider Gaming and MeowDB reproduce them; the three agree line
  by line. Rockstar's own "Launch Updates" page still lists only 23 November, and a separate page
  for this update could not be found, so the new rows are labelled "several sources", not
  "official". Sixteen rows (`p3-…`) retell the fixes players are most likely to care about.
- **What it did to our rows** (`PATCH_EFFECT` in `src/companion/guide/glitches.ts`):
  fixed — the Xbox frame-rate trick, the first-person view, cars vanishing in front of the player
  (the notes name the symptom); *possibly fixed* (new state `likely`) — fifteen rows where the
  notes fix that kind of problem without naming the case (missions that do not start, the store
  reset, JoySystem, pool, items stuck in the hand, menus); still working — the stash bag glitch
  (not in the notes; outlets say it survived) and the garage car copy. The row about Jason greyed
  out is *not* called fixed: the notes fix character switching after a different mission.
  The Apollo warehouse keeps both sides of conflicting reports. Cheats are not in the notes.
- The bugs page opens with the update, three one-tap filters (fixed, possibly fixed, still
  works) and a fold saying where the list was read.
- **Advice before a mission** (`Mission.prep`). A line stands in the mission list right before a
  mission that has such advice ("There is advice before this mission"), so a player going down
  the story cannot miss it; the advice itself is behind a spoiler button on the mission page
  (open by default from spoiler level 1). Filled for three missions so far: Coming Home (house
  repairs and five errands before picking Lucia up; three guides opened, one known from a search
  summary, the disagreement about repairs after her return is kept), Tourist Trap and Checking
  Out (from the advice the guide already had). The rest of the story still has to be read
  mission by mission. Nothing was tried in the game.

## Advice before a mission: the whole story (6 December 2026)

- All 91 missions were checked against guides that list missables and points of no return.
  Opened and read: GameRiv (all chapters), Game Checklists (all chapters, with its own notes on
  what is unconfirmed), Leonida Hub (overview with disagreements), KeenGamer (chapters 2 and 3),
  gta6.house (chapter 4; a fan site that says its article was written by AI from listed
  sources), VICE (chapter 5). A few pages are known only from search summaries and are named so.
- `Mission.prep` now stands on 25 missions (was 3): eight in chapter 1, three in chapter 2, five
  in chapter 3, seven in chapter 4 (counting Ocean Beach, which opens it), two in chapter 5. It
  holds both "do this before it starts" and "do not miss this inside the mission" (a unique
  weapon on the floor, a bag on a table), since neither can be recovered afterwards.
- Disagreements are kept, not resolved: the pistol's name (Monty's 1992 or 1922), the watch
  from Halifax, whether the balcony meditation counts for the trophy, which motel cards are
  really missable, when Shayna's hourglass job appears, what happens to money in chapter 5.
  One item rests on a single player's report and is labelled "from discussions".
- The line in the mission list is a slim single row now, since chapter 1 alone has eight.
- Nothing was tried in the game; every block says so.
