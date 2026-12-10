# Places of GTAVIMap, taken through the GTA6Help list

`points.json` holds 5,112 places in this app's source format. It is written by
`node scripts/convert-gta6help-places.mjs <places.csv>` and is not edited by hand.

## Where the places come from

- **GTAVIMap by Jean Ropke**, https://jeanropke.github.io/GTAVIMap/ — the map that collected the
  places. Its site states that the data GTAVIMap collected may be reused, subject to the rights of
  the owners of the game. The sentence was read on the site on 9 December 2026. The site gives no
  separate licence and names no condition of attribution; credit is given all the same.
  A dated public record of the wording: `ATTRIBUTION.md` of the GTA6Help list quotes the same
  sentence at the commit named below.
  Credit line: `Location data: GTAVIMap by jeanropke (https://jeanropke.github.io/GTAVIMap/)`.
- **GTA6Help map data**, https://github.com/clientswebynite-blip/gta6-leonida-data, commit
  `ed1b8df860bed5a3e3e9824f7b48ff8253969fba` (9 December 2026), file `data/map/places.csv`. The
  GTAVIMap repository is not public, so the places were taken from this list, which republishes
  them with whole-metre coordinates, stable keys and its own split into categories. The list's own
  work is under CC BY 4.0; it does not relicense the GTAVIMap rows.
  Credit line: `Map data: GTA6Help (https://gta6help.com/map/data/), CC BY 4.0`.

## What was taken and what was not

Taken: rows whose `source` is `gtavimap` — key, name, category, X and Y, and the code of a safe
where the list gives one.

Not taken here: the list's GTADB rows (the app has GTADB's own, newer data), the notes other than
safe codes, links to photos. Of the 98 places GTA6Help marked itself, 12 go to `../gta6help/`.

## What was changed

- Categories are renamed to the categories of this app (`CATEGORY` in the converter). WAiNK scans
  are split into the app's five kinds by the prefix of their name.
- Nothing else: ids, names and coordinates are copied as they are. Positions are not moved.

This base is not a copy of the base removed on 9 December 2026: coordinates and names differ
(186 of 5,112 places share exact coordinates with it; most lie 2 to 15 game units apart).
