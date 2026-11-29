# LEONIDA — GTA VI Companion

A personal GTA VI companion built on [Leonida Atlas](https://github.com/navanem/gta6-leonida-atlas) v0.8.2.
This fork keeps the Atlas map engine, coordinate frame, local storage, backups, offline worker
and optional 3D explorer, and adds a mobile-first companion on top.

**Modified work notice (AGPL-3.0-only).** Changes relative to upstream commit `4c40cb6`, made on
2026-11-29, are listed in [docs/leonida/AUDIT.md](docs/leonida/AUDIT.md). The fork stays under
AGPL-3.0-only; anyone who can use a published copy must be able to get this source.

## What is added

- The owner's point base: 6,512 places in 115 categories, imported without changing ids, names,
  raw X/Y or descriptions (`data/sources/owner/` → `public/data/leonida/points.v1.json`).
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
pnpm icons:build         # regenerate icon table and app icons
pnpm build:preview       # sandbox-friendly build without service worker and 3D assets
```

## Updating the point base

From the app, without rebuilding: My game → Point base → Update from a file. The file is checked,
a summary of what changes is shown, and nothing is replaced until confirmed.

In the repository (changes the bundled base for everyone):

1. Replace `data/sources/owner/gta6_leonida_all_coordinates.json` (same record shape:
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

Before making a copy public, read "Rights" in the audit: the point base and the poster were
supplied by the owner for personal use and carry no redistribution licence.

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

## Public build without the owner's data

The public repository contains code and the hand-written guide only. Two things stay out:

- the point base (`data/sources/owner/*.json`, `public/data/leonida/points.v1.json`): its origin
  has no published licence, so it is not redistributed. On first launch the app asks for the
  file and keeps it on the device (My game → Point base);
- the poster (`public/assets/leonida/poster.webp`): Rockstar Games artwork. The Pages build sets
  `VITE_LEONIDA_POSTER=0`; the owner can load their own copy under My game → Leonida poster.

With the files present locally, `pnpm test:unit` also runs the four suites that check the real
6,512 records; without them those suites are skipped (`vitest.config.ts`). The companion
browser tests (`tests/e2e/leonida-companion.spec.ts`) need the files as well.

## Automation in this fork

- `.github/workflows/pages.yml` builds and publishes the app. GitHub Pages must be switched on
  once by the owner (Settings → Pages → Source: GitHub Actions); until then the deploy job
  only prints a notice.
- `.github/workflows/ci.yml` is upstream's quality gate. Without the owner's point base it runs
  `tests/e2e/leonida-public.spec.ts` instead of the full companion suite (`playwright.config.ts`).
- Upstream's Dependabot configuration is removed: this is a personal fork, and weekly
  dependency pull requests would only add noise. Dependencies are updated by hand from upstream.
