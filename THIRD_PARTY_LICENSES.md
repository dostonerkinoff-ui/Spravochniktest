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
  from `map/data/6/landmarks.json` at revision `b1dcf103283475a78c4eabff15eb7718c4d3e0bc`
  (29 November 2026). Preferred attribution: "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org".
  Changes: the nine source fields are kept under field names; nothing is filtered.
- Game map tiles: `public/assets/gtadb-map/day/`, tileset `day`, levels 0 to 5, from `maps/tiles/6/day`
  at the same revision. Preferred attribution: "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org".
  Changes: none, the tiles are copied byte for byte; level 6 is left out.
  **The map artwork on these tiles is © Rockstar Games.** GTADB's licence covers its tile work,
  not the artwork; see `public/assets/gtadb-map/ATTRIBUTION.md`.
- Both are taken with `git` from the repository, as its readme asks, not from the live site:
  `scripts/sync-leonida-gtadb.mjs`.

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
- **Publicly available point base** (`data/sources/public-base/gta6_leonida_all_coordinates.json`): no
  licence stated. Its contents match the interactive map of GTABase (the file itself came from the catalogue at gta-vi.duckdns.org, which publishes no licence or terms; permission was requested from GTABase in November 2026, no answer yet). Not covered by this repository's licences; removed on the catalogue author's request.
- **Map poster**: not included. The Rockstar Games poster image was removed from the repository's
  current tree on 30 November 2026 because it carries no redistribution licence. A reader can load
  their own copy in the app; it stays on their device.
