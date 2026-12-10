# Places GTA6Help placed itself

`points.json` holds 12 places in this app's source format. It is written by
`node scripts/convert-gta6help-places.mjs <places.csv>` and is not edited by hand.

Source: GTA6Help map data, https://github.com/clientswebynite-blip/gta6-leonida-data, commit
`ed1b8df860bed5a3e3e9824f7b48ff8253969fba` (9 December 2026), rows whose `source` is `gta6help`.
Licence: CC BY 4.0. Copyright 2026 GTA6Help (https://gta6help.com).
Credit line: `Map data: GTA6Help (https://gta6help.com/map/data/), CC BY 4.0`.

Taken: seven car meets, two unique weapons, one car, one rare animal, one easter egg. The card of
each says how GTA6Help placed it (from a guide's map or from a written description) and where the
position is approximate.

Not taken: 84 clothing and shoe shops (GTAVIMap lists the same shops at measured spots, see
`../gtavimap-full/`), two places GTAVIMap marks more exactly (`OWN_COVERED` in the converter),
photos.

Changed: categories renamed; the `verification` field and the note are written out as a sentence.
Positions are not moved.
