#!/bin/sh
# Fetches the level-6 tiles of the in-game map (two pixels per game unit) from GTADB, at the
# revision pinned in public/assets/gtadb-map/metadata.json, into data/sources/gtadb-day-z6.
# They are the input of scripts/build-own-map.py and are not committed: about 23,000 files, 108 MB.
# The in-game map is the work of Rockstar Games; GTADB's CC BY 4.0 licence covers its tile work only.
#
#     sh scripts/fetch-game-map-z6.sh
#
# Needs git and node. One partial clone of https://github.com/rolux/gtadb.org; nothing else is contacted.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
revision=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$root/public/assets/gtadb-map/metadata.json','utf8')).source.revision)")
target="$root/data/sources/gtadb-day-z6"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git clone --quiet --filter=blob:none --no-checkout https://github.com/rolux/gtadb.org "$work/gtadb"
git -C "$work/gtadb" sparse-checkout set --no-cone /maps/tiles/6/day/6/
git -C "$work/gtadb" checkout --quiet "$revision"
mkdir -p "$target"
find "$target" -name '6,*.jpg' -delete
cp "$work/gtadb/maps/tiles/6/day/6/"6,*.jpg "$target/"
echo "$(ls "$target" | wc -l) tiles of revision $revision in $target"
