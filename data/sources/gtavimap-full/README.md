# The rest of GTAVIMap, taken through the Leonida Atlas dataset of phall1

`points.json` holds 1,005 places in this app's source format. It is written by
`node scripts/convert-leonida-atlas-places.mjs <data/atlas.json>` and is not edited by hand.

## Where the places come from

- **GTAVIMap by Jean Ropke**, https://jeanropke.github.io/GTAVIMap/ — the map that collected the
  places. Its site states: "You may reuse the data collected by GTAVIMap, subject to the rights of
  the game's owners." Read on the site on 9 and 11 December 2026. It is one sentence, not a licence.
  Credit line: `Location data: GTAVIMap by jeanropke (https://jeanropke.github.io/GTAVIMap/)`.
- **Leonida Atlas by phall1**, https://github.com/phall1/leonida-atlas, file `data/atlas.json`
  built on 8 December 2026. Code: MIT. Data: each source's own terms (`DATA-LICENSE.md`). The
  GTAVIMap site cannot be read from the build machine, so its places were taken from this dataset,
  which names the source of every record. This is not Leonida Atlas by Emanuel De Almeida.

## What was taken and what was not

Taken: records whose source is `gtavimap` and that the base did not already hold — name, kind,
X and Y, description.

Not taken: records of other sources; GTAVIMap places already in `data/sources/gtavimap/` (5,051);
fuel pumps, spawn points of ordinary vehicles and ordinary wildlife (18,331); images.

## What was changed

- Categories are renamed to the categories of this app (`CATEGORY` in the converter). Where several
  source categories share one category here, the source category's name stands in front of the
  description ("Super.", "Big Bank.").
- Cross-link marks (double square brackets) are removed from descriptions.
- Coordinates are rounded to two decimals. Positions are not moved.
