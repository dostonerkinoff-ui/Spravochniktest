# Third-party licenses and attribution

GTA6 Leonida Atlas separates project source code from third-party data and references.

## Project code

Original GTA6 Leonida Atlas source code in this repository is licensed under the GNU Affero General Public License v3.0 only (`AGPL-3.0-only`). See [LICENSE](./LICENSE).

## GTADB / Map GTA data

Some data and cartographic source material used by GTA6 Leonida Atlas originates from `gtadb.org` / Map GTA community reconstruction material.

- Source: https://github.com/rolux/gtadb.org
- Map: https://map.gtadb.org
- Pinned landmark catalogue revision: `5c1d69ff864623d181da5457afaacd00b623e1a4`
- Pinned Yanis v16 basemap revision: `7c3f8c295d64254e6b6d269b77c6f84fc4339f9c` (in this fork the
  tiles are kept as source material in `data/sources/gtadb-yanis-16-z5/` and are not served by the site)
- Data license: Creative Commons Attribution 4.0 International (`CC BY 4.0`)
- License URL: https://creativecommons.org/licenses/by/4.0/
- Attribution: `gtadb.org` and contributors

Adaptations made in this repository may include coordinate transforms, filtering, rendering windows, generalized/recolored basemap presentation, and derived metadata used to label entries as positioned, unpositioned, supported or uncertain.

Data originating from `gtadb.org` remains under CC BY 4.0 and must retain attribution.

### Added in this fork

- Landmark data for the companion's community layer: `public/data/leonida/gtadb-landmarks.v1.json`,
  from `map/data/6/landmarks.json` at revision `12a297d7fabe492437eb124c4fb9388a9ca7b432`
  (9 December 2026). Preferred attribution: "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org".
  Changes: the nine source fields are kept under field names; nothing is filtered.
- Game map tiles: `public/assets/gtadb-map/day/`, tileset `day`, levels 0 to 5, from `maps/tiles/6/day`
  at the same revision. Preferred attribution: "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org".
  Changes: none, the tiles are copied byte for byte; level 6 is left out.
  **The map artwork on these tiles is © Rockstar Games.** GTADB's licence covers its tile work,
  not the artwork; see `public/assets/gtadb-map/ATTRIBUTION.md`.
- Both are taken with `git` from the repository, as its readme asks, not from the live site:
  `scripts/sync-leonida-gtadb.mjs`.

## GTAVIMap places, through the GTA6Help list

- Places: GTAVIMap by Jean Ropke, https://jeanropke.github.io/GTAVIMap/. No separate licence; the
  site states that the data GTAVIMap collected may be reused, subject to the rights of the owners
  of the game (read on 9 December 2026).
  Credit line: `Location data: GTAVIMap by jeanropke (https://jeanropke.github.io/GTAVIMap/)`.
- Carrier: GTA6Help map data, https://github.com/clientswebynite-blip/gta6-leonida-data, commit
  `ed1b8df860bed5a3e3e9824f7b48ff8253969fba`. Its own work (keys, categories, documentation) is
  under CC BY 4.0, https://creativecommons.org/licenses/by/4.0/.
  Credit line: `Map data: GTA6Help (https://gta6help.com/map/data/), CC BY 4.0`.
- In this repository: `data/sources/gtavimap/points.json` and, built from it,
  `public/data/leonida/points.v1.json` (5,112 places, ids that start with `game:`).
- Changes: categories renamed to this app's categories, WAiNK scans split into five kinds by name,
  Russian lines added next to the original names. Positions were not changed.

## More GTAVIMap places, through the Leonida Atlas dataset of phall1

- Places: GTAVIMap by Jean Ropke, on the terms named above (read again on 11 December 2026).
- Carrier: Leonida Atlas by phall1, https://github.com/phall1/leonida-atlas, `data/atlas.json`
  built on 8 December 2026. Code: MIT. Data: each source's own terms (`DATA-LICENSE.md` there).
  This is not Leonida Atlas by Emanuel De Almeida, on which this app is built.
- In this repository: `data/sources/gtavimap-full/points.json` (1,005 places, ids that start with
  `gvm:`), written by `scripts/convert-leonida-atlas-places.mjs`.
- Changes: categories renamed to this app's categories; where several source categories share one
  category here, the source category's name is put in front of the description; cross-link marks
  removed from descriptions; coordinates rounded to two decimals; descriptions translated into
  Russian next to the original. Positions were not changed. Places already in the base, ordinary
  vehicle spawn points, fuel pumps and ordinary wildlife are left out.

## GTA6Help's own places

- Source: GTA6Help map data, https://github.com/clientswebynite-blip/gta6-leonida-data, commit
  `ed1b8df860bed5a3e3e9824f7b48ff8253969fba`, rows whose `source` is `gta6help`.
  Licence: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Copyright 2026 GTA6Help.
  Credit line: `Map data: GTA6Help (https://gta6help.com/map/data/), CC BY 4.0`.
- In this repository: `data/sources/gta6help/points.json` (12 places, ids that start with `g6h:`),
  written by `scripts/convert-gta6help-places.mjs`.
- Changes: categories renamed; the list's `verification` field and note are written out as a
  sentence on the card; names got a Russian line. Positions were not changed. 84 shops and 2 places
  that GTAVIMap marks more exactly are left out. Photos are not taken.

## GTADB code

If code is copied directly from `gtadb.org`, it remains subject to that project's MIT license and copyright notices. This release is structured to keep direct third-party code notices here when applicable.

## Rockstar Games references

Rockstar Games / Take-Two Interactive own Grand Theft Auto, Grand Theft Auto VI, GTA VI names, logos, imagery, video and related intellectual property.

Rockstar media is used only as cited visual/reference evidence and outbound source attribution. It is not licensed as part of this repository.

GTA6 Leonida Atlas is an independent fan/community project and is not affiliated with, endorsed by or sponsored by Rockstar Games or Take-Two Interactive.

## Photographic surface maps — v0.8.0 (not included in this fork)

This fork removed the 3D explorer on 30 November 2026, and with it these surface maps, the other
3D textures and the Three.js library. The original project's notice is kept for the record.

The following Poly Haven assets are licensed under **CC0-1.0** ([asset license](https://polyhaven.com/license)). Clean Asphalt uses its documented 2.1 m physical coverage in the road shader. Their 1K diffuse, OpenGL normal and roughness maps are served locally as WebP. The diffuse/roughness maps use quality 88; normals use lossless encoding. No cropping or resampling was applied.

- [Clean Asphalt](https://polyhaven.com/a/clean_asphalt)
- [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007)
- [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry)
- [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey)
- [Sandy Gravel 02](https://polyhaven.com/a/sandy_gravel_02)

Acquired on 6 September 2026 through the public asset API. Exact download URLs, source and converted SHA-256 checksums, dimensions and byte sizes are recorded in `public/assets/street-leonida/surfaces/manifest.json`. These generic surface materials are original Poly Haven assets, not textures extracted from GTA.

## LEONIDA companion additions — November 2026

- **Tabler Icons** 3.53.0, MIT, https://github.com/tabler/tabler-icons — interface and category
  icons, bundled as generated SVG paths in `src/companion/icons/icons.generated.ts`. Three glyphs
  (`leo:pistol`, `leo:pistol-star`, `leo:flamingo`) and the app icon are original to this fork.
- **Golos Text** via Fontsource, SIL Open Font License 1.1.
- **Point base**: none. The base an earlier version carried was removed on 9 December 2026 at
  its rights holder's request, together with the Russian translation made from it.
- **Map poster**: not included. The Rockstar Games poster image was removed from the repository's
  current tree on 30 November 2026 because it carries no redistribution licence. A reader can load
  their own copy in the app; it stays on their device.
