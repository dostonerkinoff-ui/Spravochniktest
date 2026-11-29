# Companion: an unofficial fan guide app for GTA VI

A personal GTA VI companion built on [Leonida Atlas](https://github.com/navanem/gta6-leonida-atlas) v0.8.2.
This fork keeps the Atlas map engine, coordinate frame, local storage, backups, offline worker
and optional 3D explorer, and adds a mobile-first companion on top.

**Modified work notice (AGPL-3.0-only).** Changes relative to upstream commit `4c40cb6`, made on
2026-11-29, are listed in [docs/leonida/AUDIT.md](docs/leonida/AUDIT.md). The fork stays under
AGPL-3.0-only; anyone who can use a published copy must be able to get this source.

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
- The printable poster registered to game coordinates as a second basemap.
- Spoiler levels, a source registry, companion backups that wrap unchanged Atlas backups.
- Installable PWA assets (manifest, icons) and offline pinning of the point base.

The original interface is still there: open `?classic=1` (and `?classic=0` to return).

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
pnpm build:preview       # sandbox-friendly build without service worker and 3D assets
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

The point base and the poster carry no redistribution licence: see "Data without a licence in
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

The 3,370 distinct English descriptions and the 4,182 distinct names of the point base have a Russian rendering.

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

## Data without a licence in the published build

The published build includes two files that are not covered by the project's licences:

- the point base (`data/sources/public-base/gta6_leonida_all_coordinates.json`, the generated
  `public/data/leonida/points.v1.json` and the Russian descriptions derived from it): loaded from
  a publicly available base whose contents match the interactive map of GTABase (the file itself came from the catalogue at gta-vi.duckdns.org, which publishes no licence or terms; a permission request to GTABase is being prepared);
- the poster (`public/assets/leonida/poster.webp`): Rockstar Games artwork.

They are not AGPL or CC BY material and are included without a redistribution licence. If a
rights holder objects, delete the files and push: nothing else has to change. Without them the
app asks for the point base on first launch (My game → Point base), offers to load the poster
from a file (My game → Poster), and the build drops the poster automatically
(`vite.config.ts`). `pnpm test:unit` then skips the suites that check the real 6,512 records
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
