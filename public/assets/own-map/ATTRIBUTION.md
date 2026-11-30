# The companion's own basemap

Source: **Yanis v16 GTA VI Community Map**, distributed by **GTADB** at pinned revision
`7c3f8c295d64254e6b6d269b77c6f84fc4339f9c`, tile set `maps/tiles/6/yanis,16`, level 5
([source](https://github.com/rolux/gtadb.org/tree/7c3f8c295d64254e6b6d269b77c6f84fc4339f9c/maps)).
The input tiles are kept in `data/sources/gtadb-yanis-16-z5`; their SHA-256 is in `metadata.json`.

Licence of the source: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
Attribution: **GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org**, gtadb.org and all
contributors of the GTA VI Mapping Project. No endorsement by the source authors is implied.

## Changes made

This is an adaptation, not the source drawing:

- recoloured to the companion's palette at the source's full resolution (one pixel per game unit);
- the left panel of the source (credits, legend, trailer frames) is left out entirely;
- reference marks, route shields and lettering are removed and the gaps are filled from the
  nearest drawn surface;
- relief shading is dropped, the sea is one colour with a decorative shore glow (not depth);
- railways are redrawn as thin lines; main roads and streets get different colours.

No coast, road or building was added. Rebuild: `python3 scripts/build-own-map.py`
(Python 3 with numpy, opencv-python and Pillow; no network).

## What this map is not

- **Not official.** It is a community reconstruction made before the game's release:
  **APPROXIMATE**. Streets and the coast differ from the game in places: the land of this map
  and of the game map overlap by about nine tenths, and about 120 of the 6,512 points of the
  base sit on water here where the game has land. Leftovers of removed marks may remain here
  and there and are not evidence of anything.
- **Not Rockstar Games artwork**, but a depiction of the world of their game. GTADB's own FAQ
  says the mapping project drew on trailers, screenshots and leaks, and that GTADB has no
  commercial interest. This project is unofficial and not affiliated with Rockstar Games or
  Take-Two Interactive; the basemap will be removed if a rights holder asks.
