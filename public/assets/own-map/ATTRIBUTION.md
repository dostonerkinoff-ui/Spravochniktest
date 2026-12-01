# The companion's own basemap

Since 2 December 2026 this basemap is a **redrawing of the in-game map of Grand Theft Auto VI**.

## Where the shapes come from

A program, `scripts/build-own-map.py`, reads the level-6 tiles of the in-game map (two pixels
per game unit) and works out where the water, vegetation, sand, buildings, railways, streets,
lesser roads, paved yards and main roads are. Those input tiles are fetched from GTADB by
`scripts/fetch-game-map-z6.sh` into `data/sources/gtadb-day-z6` and are **not** part of this
repository: 23,182 files, 108 MB, at the same pinned GTADB revision as the level 0–5 tiles of
the "Game" basemap. Their SHA-256 and the revision are in `metadata.json`.

**The in-game map is the work of Rockstar Games.** There is no licence for it and nobody gave
permission to trace it. The tiles were published by GTADB; GTADB's licence
([Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/), attribution
**GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org**, gtadb.org and all contributors)
covers GTADB's tile work, not the map itself.

## Changes made

This is a redrawing, not a copy of the picture:

- every surface is painted afresh in the companion's palette; the game map's colours, its
  roof shading and its sea depth pattern are not reproduced;
- buildings are redrawn as straight-sided polygons in two flat tones;
- motorways are amber with their edge lines kept, so that a ramp passing over another road
  reads as passing over it; streets are dark, lesser roads (back lanes, car-park aisles,
  tracks) lighter; paved yards, aprons and runways have their own pale tones;
- a road over water gets a pale casing (a bridge); railways are a thin line on a pale bed;
- the sea is one colour with a decorative shore glow (it is not depth);
- vegetation keeps only a faint hint of the lie of the land.

No pixel of the game map is in the result. **The position of everything is the game map's.**

Rebuild: `sh scripts/fetch-game-map-z6.sh` once (git, one partial clone of the GTADB
repository), then `python3 scripts/build-own-map.py` (Python 3 with numpy, opencv-python and
Pillow; no network; about forty minutes). Without the level-6 input,
`python3 scripts/build-own-map.py --game public/assets/gtadb-map/day/5` draws a less sharp map
of levels 0–5 from the tiles the app already ships.

## What this map is not

- **Not official**, and not a licensed product. It is an unofficial fan redrawing made by
  decision of the owner of this fork. This project is not affiliated with Rockstar Games or
  Take-Two Interactive; the basemap will be removed if a rights holder asks.
- **Not an independent map.** Calling the drawing "own" describes who painted it, not who
  designed the world it shows.
- **Not free of mistakes.** The program can miss a narrow lane, take a pale roof for a yard,
  or lose a stretch of the elevated railway where it passes over blue roofs. Building
  outlines are redrawn from a soft-edged colour difference and are right to about a metre.

## The earlier version

Until 2 December 2026 this folder held a restyling of the **Yanis v16 GTA VI Community Map**
(GTADB tile set `maps/tiles/6/yanis,16`, revision
`7c3f8c295d64254e6b6d269b77c6f84fc4339f9c`, CC BY 4.0), a reconstruction drawn by the
community before the game's release: APPROXIMATE. Measured against the game map it showed
about six tenths of the game's road area, and its land overlapped the game's by about nine
tenths. The same script still builds it: `python3 scripts/build-own-map.py --geometry community`
(input tiles in `data/sources/gtadb-yanis-16-z5`). It is also in the history of this
repository at commit `a70b09f`.
