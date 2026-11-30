#!/usr/bin/env python3
"""Draws the companion's own basemap from the Yanis v16 community map (GTADB, CC BY 4.0).

    python3 scripts/build-own-map.py

Reads the pinned level-5 tiles in data/sources/gtadb-yanis-16-z5 (one pixel per game unit) and
writes a tile pyramid to public/assets/own-map. No network. Needs Python 3 with numpy,
opencv-python and Pillow.

What it does to the source drawing, and why:

* The left panel of the source (credits, legend, trailer frames) is not geography and is left out.
* Reference marks, route shields and lettering are removed: they are research notes of the
  mapping project, partly speculative, and the app shows its own names. The hole is filled
  from the nearest drawn surface; no road, coast or building is invented.
* Every remaining surface is recoloured to the companion's own palette at full resolution.
  Greys are told apart with their surroundings (a grey band is a main road, the same grey
  ringed by an apron is a runway), so soft drawn edges stay soft instead of turning into fringes.
* Relief shading is dropped: in the source it covers only a rectangle and would leave a seam.
* The sea is one colour with a shore glow computed from the land mask. The glow is decoration,
  not depth.

The result is still an APPROXIMATE community reconstruction made before the game's release,
not official Rockstar geography: streets and the coast differ from the game in places.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import shutil
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TILE = 256
# The pyramid shares the grid of GTADB's game tiles: 128 x 128 tiles at level 5, one pixel per
# game unit, centred on the game's origin.
OUT_X = (17, 83)        # level-5 tile range written, the same extent as the game-map tiles
OUT_Y = (17, 103)
WORK_X = (16, 96)       # range worked on: padded so every lower level starts on an even tile
WORK_Y = (16, 104)
SRC_X = (21, 79)        # source tiles that hold geography (the panel ends inside tile 21)
SRC_Y = (21, 99)
PANEL_END = 5384        # first level-5 pixel column of geography
SRC_SEA = (44, 104, 166)
BLOCK = 8               # tiles per side worked on at once
MARGIN = 128            # context around a block, in pixels
QUALITY = 90

# ---- palette (RGB) ----
P = {
    'water_deep': (38, 94, 112), 'water_shore': (98, 164, 176),
    'ground': (235, 229, 211), 'building': (209, 201, 180), 'building_dark': (196, 187, 165),
    'street': (96, 114, 118), 'highway': (214, 172, 100), 'highway_edge': (171, 128, 62),
    'tarmac': (164, 174, 170), 'light': (246, 242, 230), 'outline': (70, 86, 90),
    'veg': (190, 206, 156), 'sand': (234, 217, 162), 'rail': (138, 108, 150),
}
# Greys of the source drawing: (name, source luminance, tolerance).
NEUTRAL = [('street', 85, 10), ('highway', 119, 13), ('tarmac', 119, 13), ('building_dark', 170, 8),
           ('building', 187, 8), ('ground', 221, 8), ('light', 238, 7)]


def k(n: int) -> np.ndarray:
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1))


def u8(mask: np.ndarray) -> np.ndarray:
    return mask.astype(np.uint8)


def components(mask: np.ndarray):
    _, lab, stats, _ = cv2.connectedComponentsWithStats(u8(mask), connectivity=8)
    return lab, stats


def touches_border(stats: np.ndarray, shape) -> np.ndarray:
    """A component cut by the edge of the worked block is larger than it looks."""
    h, w = shape
    x, y = stats[:, cv2.CC_STAT_LEFT], stats[:, cv2.CC_STAT_TOP]
    return (x == 0) | (y == 0) | (x + stats[:, cv2.CC_STAT_WIDTH] >= w) | (y + stats[:, cv2.CC_STAT_HEIGHT] >= h)


def drop_small(mask: np.ndarray, area: int) -> np.ndarray:
    lab, stats = components(mask)
    keep = (stats[:, cv2.CC_STAT_AREA] >= area) | touches_border(stats, mask.shape)
    keep[0] = False
    return keep[lab]


def small_only(mask: np.ndarray, area: int) -> np.ndarray:
    lab, stats = components(mask)
    small = (stats[:, cv2.CC_STAT_AREA] < area) & ~touches_border(stats, mask.shape)
    small[0] = False
    return small[lab]


def soft(x, a, c):
    return np.clip((x - a) / (c - a), 0, 1)


def water_weight(r, g, b):
    return soft(b - r, 24, 60) * soft(g - r, 4, 24)


def masks(rgb: np.ndarray) -> dict:
    """Colour families of the source."""
    r, g, b = [rgb[..., i].astype(np.int16) for i in range(3)]
    spread = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    lum = (r + g + b) // 3
    neutral = spread <= 22
    water = (b > r + 40) & (b >= g - 6) & (g > r + 10) & ~neutral
    hsv = cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2HSV)
    return dict(r=r, g=g, b=b, spread=spread, lum=lum, neutral=neutral, water=water,
                hue=hsv[..., 0], sat=hsv[..., 1], val=hsv[..., 2])


def line_masks(m: dict):
    """Long thin lines of the drawing: railways, other pale yellow lines, the white casing of bridges."""
    r, g, b, lum = m['r'], m['g'], m['b'], m['lum']
    shape = lum.shape
    # The metro: a pale yellow band with black edges. Sand is an area, the track is a line.
    cream = u8((r > 232) & (g > 222) & (b > 120) & (b < 215) & (r - b > 34))
    area = cv2.morphologyEx(cream, cv2.MORPH_OPEN, k(4))
    line = u8((cream > 0) & (cv2.dilate(area, k(6)) == 0))
    band = cv2.morphologyEx(line, cv2.MORPH_CLOSE, k(5))
    black_near = cv2.dilate(u8(m['neutral'] & (lum < 60)), k(3)) > 0
    lab, stats = components(band)
    n = stats.shape[0]
    edged = np.bincount(lab[(band > 0) & black_near], minlength=n) / np.maximum(stats[:, cv2.CC_STAT_AREA], 1)
    long_enough = (np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT]) >= 30) | touches_border(stats, shape)
    ok = long_enough & (edged > 0.45)
    ok[0] = False
    metro = ok[lab]
    other_cream = (band > 0) & ~metro
    # White lines: a railway in the country, or the casing of a bridge when the line hugs a road.
    white = u8((lum > 226) & (m['spread'] < 44) & (m['sat'] < 0.2))
    thin = u8((white > 0) & (cv2.morphologyEx(white, cv2.MORPH_OPEN, k(2)) == 0))
    joined = cv2.morphologyEx(thin, cv2.MORPH_CLOSE, k(3))
    lab, stats = components(joined)
    n = stats.shape[0]
    long_line = (np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT]) >= 140) | touches_border(stats, shape)
    long_line[0] = False
    road_near = cv2.dilate(u8(m['neutral'] & (lum < 138)), k(3)) > 0
    hug = np.bincount(lab[(joined > 0) & road_near], minlength=n) / np.maximum(stats[:, cv2.CC_STAT_AREA], 1)
    # A long pale line with water on both sides is a pier, not a railway.
    water_near = cv2.dilate(u8(m['water']), k(4)) > 0
    wet = np.bincount(lab[(joined > 0) & water_near], minlength=n) / np.maximum(stats[:, cv2.CC_STAT_AREA], 1)
    casing = (long_line & (hug > 0.5))[lab]
    track = (long_line & ~(hug > 0.5) & (wet < 0.5))[lab] & (thin > 0)
    return metro, track, other_cream, casing


def annotation_mask(m: dict, keep_white: np.ndarray) -> np.ndarray:
    """Everything drawn on top of the geography: reference marks, shields, lettering."""
    lum, hue, sat, val = m['lum'], m['hue'], m['sat'], m['val']
    real_hue = (hue >= 42) & (hue <= 222)                               # sand, greens, water and their blends
    coloured = ~real_hue & (sat > 0.2)                                  # magenta, purple, red, orange, brown
    coloured |= (hue >= 42) & (hue < 95) & (sat > 0.74) & (val > 0.55)  # the strong yellow of reference lines
    coloured |= (hue >= 95) & (hue < 175) & (sat > 0.72)                # the dark green of reference marks
    tint = u8((hue >= 42) & (hue < 100) & (sat > 0.2))
    body = cv2.dilate(cv2.morphologyEx(tint, cv2.MORPH_OPEN, k(1)), k(2))
    coloured |= (tint > 0) & (body == 0)                                # a hairline in a land hue is a leader line
    black = m['neutral'] & (lum < 52)
    white = m['neutral'] & (lum > 244) & ~keep_white
    specks = small_only(m['water'], 700)                                # cyan marks, shield blue lying on land
    ann = cv2.dilate(u8(coloured | specks | black), k(2)) > 0           # with the soft fringe around the marks
    ann |= cv2.dilate(u8(white), k(1)) > 0
    # Lettering on roads: thin light strokes in the narrow gaps a road closes over.
    road = u8(m['neutral'] & (lum < 138))
    closed = cv2.morphologyEx(road, cv2.MORPH_CLOSE, k(6)) > 0
    lightish = u8(m['neutral'] & (lum > 150) & ~keep_white)
    thin = (lightish > 0) & (cv2.morphologyEx(lightish, cv2.MORPH_OPEN, k(3)) == 0)
    ann |= (cv2.dilate(u8(thin & closed), k(2)) > 0) & closed
    return ann


def nearest(hole: np.ndarray):
    """For every pixel: coordinates of the nearest pixel outside the mask, and the distance to it."""
    dist, idx = cv2.distanceTransformWithLabels(u8(hole), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    coords = np.zeros((idx.max() + 1, 2), np.int32)
    ys, xs = np.nonzero(~hole)
    coords[idx[ys, xs]] = np.stack([ys, xs], 1)
    src = coords[idx]
    return src[..., 0], src[..., 1], dist


def shore_glow(land: np.ndarray, scale: float) -> np.ndarray:
    """How close the shore is, 0..1, as a smooth field. `scale` is map pixels per mask pixel."""
    near = cv2.GaussianBlur(land.astype(np.float32), (0, 0), 46 / scale)
    return np.clip(near * 2.2, 0, 1) ** 0.8


def restyle(rgb: np.ndarray, shore: np.ndarray) -> np.ndarray:
    rgb = cv2.bilateralFilter(rgb, 5, 16, 1.5)            # JPEG grain off, drawn edges kept
    m = masks(rgb)
    metro, track, other_cream, casing = line_masks(m)
    line_band = cv2.dilate(u8(metro | track | other_cream), k(2)) > 0
    hole = (annotation_mask(m, casing) | line_band) & ~casing
    if hole.all():
        hole[:] = False
    sy, sx, _ = nearest(hole)
    clean = rgb[sy, sx]
    # Lettering and marks lying on a road are filled from the road, so a thin bridge is not cut by its own name.
    lum0 = m['lum']
    road_all = m['neutral'] & (lum0 < 138)
    road = road_all & ~hole
    on_road = hole & (cv2.morphologyEx(u8(road_all), cv2.MORPH_CLOSE, k(15)) > 0)
    if road.any() and on_road.any():
        ry, rx, rd = nearest(~road)
        take = on_road & (rd <= 15)
        clean[take] = rgb[ry, rx][take]
    clean = np.where(hole[..., None], cv2.medianBlur(clean, 3), clean)
    # A shield or a mark lying on a highway: the highway simply continues under it.
    hw0 = drop_small(cv2.morphologyEx(u8(m['neutral'] & (np.abs(lum0 - 119) < 13)), cv2.MORPH_OPEN, k(2)) > 0, 500)
    under = hole & (cv2.morphologyEx(u8(hw0), cv2.MORPH_CLOSE, k(14)) > 0) & ~(cv2.dilate(u8(metro | track), k(2)) > 0)
    clean[under] = (119, 119, 119)

    m = masks(clean)
    lum = m['lum'].astype(np.float32)
    h, w = lum.shape
    r, g, b = m['r'].astype(np.float32), m['g'].astype(np.float32), m['b'].astype(np.float32)

    # ---- greys: a class counts only where a patch of it is near ----
    flat = (cv2.dilate(lum, k(1)) - cv2.erode(lum, k(1))) < 16
    cores = {}
    for name, level, tol in NEUTRAL:
        if name == 'tarmac':
            continue
        if name == 'highway':                             # a band at least five pixels wide: soft edges are thinner
            core = cv2.morphologyEx(u8(m['neutral'] & (np.abs(lum - level) < 17)), cv2.MORPH_OPEN, k(2)) > 0
        elif name == 'street':
            core = cv2.morphologyEx(u8(m['neutral'] & (np.abs(lum - level) < 14) & (lum >= 52)), cv2.MORPH_OPEN, k(1)) > 0
        else:
            core = cv2.morphologyEx(u8(m['neutral'] & flat & (np.abs(lum - level) < tol)), cv2.MORPH_OPEN, k(1)) > 0
        cores[name] = core
    # The same grey is a main road when it is a band and tarmac when an apron rings it (a runway).
    hw = drop_small(cores['highway'], 600)                # a junction blend or a dark roof is not a highway
    lab, stats = components(hw)
    grown = cv2.dilate(lab.astype(np.float32), k(7)).astype(np.int32)
    ring = (grown > 0) & (lab == 0)
    n = stats.shape[0]
    ring_all = np.bincount(grown[ring], minlength=n)
    ring_dark = np.bincount(grown[ring & m['neutral'] & (lum < 106)], minlength=n)
    apron = (ring_dark / np.maximum(ring_all, 1)) > 0.55
    apron[0] = False
    cores['tarmac'] = apron[lab]
    cores['highway'] = hw & ~cores['tarmac']
    cores['light'] = drop_small(cores['light'], 160)      # pale leftovers of lettering are not piers
    present = {name: cv2.dilate(u8(core), k(3)) > 0 for name, core in cores.items()}
    lo_l = np.full((h, w), -1, np.float32)
    hi_l = np.full((h, w), 999, np.float32)
    lo_c = np.zeros((h, w, 3), np.float32)
    hi_c = np.zeros((h, w, 3), np.float32)
    for name, level, tol in NEUTRAL:                      # ascending: keeps the nearest class below
        sel = present[name] & (level <= lum + 6)
        lo_l[sel] = level
        lo_c[sel] = P[name]
    for name, level, tol in reversed(NEUTRAL):            # descending: keeps the nearest class above
        sel = present[name] & (level >= lum - 6)
        hi_l[sel] = level
        hi_c[sel] = P[name]
    plain_l = np.array([60, 85, 187, 221, 255], np.float32)   # thin outlines and hairlines with no patch near
    plain_c = np.array([P['outline'], P['street'], P['building'], P['ground'], P['ground']], np.float32)
    grey = np.stack([np.interp(lum, plain_l, plain_c[:, i]) for i in range(3)], -1).astype(np.float32)
    has_lo = lo_l >= 0
    has_hi = hi_l < 999
    both = has_lo & has_hi & (hi_l > lo_l)
    t = np.clip((lum - lo_l) / np.maximum(hi_l - lo_l, 1), 0, 1)[..., None]
    grey[both] = (lo_c * (1 - t) + hi_c * t)[both]
    same = has_lo & has_hi & (hi_l <= lo_l)
    grey[same] = lo_c[same]
    # Lines between overlapping ramps: one consistent darker edge instead of whatever they blend to.
    inside = cv2.morphologyEx(u8(cores['highway']), cv2.MORPH_CLOSE, k(4)) > 0
    street_body = cv2.dilate(cv2.morphologyEx(u8(cores['street']), cv2.MORPH_OPEN, k(3)), k(1)) > 0
    edge = inside & ~street_body & m['neutral'] & (lum < 200)
    te = np.clip((np.abs(lum - 119) - 20) / 22, 0, 1)[..., None]
    grey[edge] = (np.array(P['highway'], np.float32) * (1 - te) + np.array(P['highway_edge'], np.float32) * te)[edge]
    # Grain and leftovers inside a street stay street.
    in_street = (cv2.morphologyEx(u8(cores['street']), cv2.MORPH_CLOSE, k(3)) > 0) & m['neutral'] & (lum < 165) & ~inside
    grey[in_street] = P['street']

    # ---- land and water hues, blended softly so drawn edges stay smooth ----
    veg_w = soft(g - b, 18, 52) * soft(g - r, -24, -6) * soft(r, 80, 110)
    sand_w = soft(r - b, 40, 75) * soft(g - b, 28, 55) * soft(lum, 160, 185) * (1 - soft(g - r, 4, 14))
    water_w = water_weight(r, g, b)
    hue_w = np.clip(veg_w + sand_w + water_w, 0, 1)
    # A pixel that mixes a grey with a hue takes its grey from the nearest patch, not from its own lightness.
    any_core = np.zeros((h, w), bool)
    core_c = np.zeros((h, w, 3), np.float32)
    for name, core in cores.items():
        any_core |= core
        core_c[core] = P[name]
    if any_core.any():
        cy, cx, dist = nearest(~any_core)
        mixed = (hue_w > 0.03) & ~m['neutral'] & (dist <= 4)
        grey[mixed] = core_c[cy, cx][mixed]
    out = grey
    out = out * (1 - veg_w[..., None]) + np.array(P['veg'], np.float32) * veg_w[..., None]
    out = out * (1 - sand_w[..., None]) + np.array(P['sand'], np.float32) * sand_w[..., None]
    water_c = np.array(P['water_deep'], np.float32) * (1 - shore[..., None]) + np.array(P['water_shore'], np.float32) * shore[..., None]
    out = out * (1 - water_w[..., None]) + water_c * water_w[..., None]

    # ---- railways, redrawn as quiet lines ----
    line = cv2.erode(u8(metro), k(1)) | u8(track)
    rail_w = np.clip(cv2.GaussianBlur(line.astype(np.float32), (0, 0), 0.7) * 1.25, 0, 1)[..., None]
    out = out * (1 - rail_w) + np.array(P['rail'], np.float32) * rail_w
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------------------------------------
def tile_path(source: Path, x: int, y: int) -> Path:
    return source / f'5,{y},{x}.jpg'


def load_region(source: Path, px0: int, py0: int, width: int, height: int) -> np.ndarray:
    """Source pixels of a level-5 rectangle; sea where the source has nothing or shows its panel."""
    region = np.empty((height, width, 3), np.uint8)
    region[:] = SRC_SEA
    for ty in range(py0 // TILE, (py0 + height - 1) // TILE + 1):
        for tx in range(px0 // TILE, (px0 + width - 1) // TILE + 1):
            if not (SRC_X[0] <= tx <= SRC_X[1] and SRC_Y[0] <= ty <= SRC_Y[1]):
                continue
            path = tile_path(source, tx, ty)
            if not path.exists():
                continue
            tile = np.asarray(Image.open(path).convert('RGB'))
            x0, y0 = tx * TILE, ty * TILE
            ax0, ay0 = max(x0, px0), max(y0, py0)
            ax1, ay1 = min(x0 + TILE, px0 + width), min(y0 + TILE, py0 + height)
            region[ay0 - py0:ay1 - py0, ax0 - px0:ax1 - px0] = tile[ay0 - y0:ay1 - y0, ax0 - x0:ax1 - x0]
    if px0 < PANEL_END:
        region[:, :max(0, min(width, PANEL_END - px0))] = SRC_SEA
    return region


def land_mask_quarter(source: Path) -> np.ndarray:
    """Land of the whole worked area at a quarter of the resolution, without thin things and marks."""
    wx, wy = (WORK_X[1] - WORK_X[0]) * 64, (WORK_Y[1] - WORK_Y[0]) * 64
    land = np.zeros((wy, wx), np.uint8)
    for ty in range(SRC_Y[0], SRC_Y[1] + 1):
        for tx in range(SRC_X[0], SRC_X[1] + 1):
            path = tile_path(source, tx, ty)
            if not path.exists():
                continue
            tile = np.asarray(Image.open(path).convert('RGB')).copy()
            if tx * TILE < PANEL_END:
                tile[:, :max(0, PANEL_END - tx * TILE)] = SRC_SEA
            small = cv2.resize(tile, (64, 64), interpolation=cv2.INTER_AREA).astype(np.float32)
            water = water_weight(small[..., 0], small[..., 1], small[..., 2])
            land[(ty - WORK_Y[0]) * 64:(ty - WORK_Y[0] + 1) * 64, (tx - WORK_X[0]) * 64:(tx - WORK_X[0] + 1) * 64] = water < 0.5
    # Marks drawn on the sea, piers and bridges are thinner than seven quarter-pixels: they cast no glow.
    return cv2.morphologyEx(land, cv2.MORPH_OPEN, k(3))


def write_tile(out: Path, level: int, x: int, y: int, pixels: np.ndarray) -> int:
    folder = out / 'tiles' / str(level)
    folder.mkdir(parents=True, exist_ok=True)
    buffer = io.BytesIO()
    Image.fromarray(pixels).save(buffer, format='WEBP', quality=QUALITY, method=6)
    (folder / f'{level},{y},{x}.webp').write_bytes(buffer.getvalue())
    return buffer.tell()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--source', default=str(ROOT / 'data/sources/gtadb-yanis-16-z5'))
    parser.add_argument('--out', default=str(ROOT / 'public/assets/own-map'))
    args = parser.parse_args()
    source, out = Path(args.source), Path(args.out)
    if not tile_path(source, 60, 60).exists():
        sys.exit(f'No source tiles in {source}')
    shutil.rmtree(out / 'tiles', ignore_errors=True)
    out.mkdir(parents=True, exist_ok=True)

    sea = np.array(P['water_deep'], np.uint8)
    digest = hashlib.sha256()
    for path in sorted(source.glob('5,*.jpg')):
        digest.update(path.name.encode())
        digest.update(path.read_bytes())

    print('land mask…', flush=True)
    glow = shore_glow(land_mask_quarter(source), 4)

    # ---- level 5, block by block; level 4 is collected on the way ----
    wx, wy = WORK_X[1] - WORK_X[0], WORK_Y[1] - WORK_Y[0]
    half = np.empty((wy * 128, wx * 128, 3), np.uint8)
    half[:] = sea
    present: dict[int, set[tuple[int, int]]] = {level: set() for level in range(6)}
    total_bytes = 0
    for by in range(WORK_Y[0], WORK_Y[1], BLOCK):
        for bx in range(WORK_X[0], WORK_X[1], BLOCK):
            px0, py0 = bx * TILE - MARGIN, by * TILE - MARGIN
            size = BLOCK * TILE + 2 * MARGIN
            raw = load_region(source, px0, py0, size, size)
            if (raw == np.array(SRC_SEA, np.uint8)).all():
                continue                                   # open sea: nothing to draw, nothing to write
            gx0, gy0 = (px0 - WORK_X[0] * TILE) // 4, (py0 - WORK_Y[0] * TILE) // 4
            field = np.zeros((size // 4, size // 4), np.float32)
            sx0, sy0 = max(gx0, 0), max(gy0, 0)
            sx1, sy1 = min(gx0 + size // 4, glow.shape[1]), min(gy0 + size // 4, glow.shape[0])
            field[sy0 - gy0:sy1 - gy0, sx0 - gx0:sx1 - gx0] = glow[sy0:sy1, sx0:sx1]
            shore = cv2.resize(field, (size, size), interpolation=cv2.INTER_CUBIC).clip(0, 1)
            styled = restyle(raw, shore)[MARGIN:-MARGIN, MARGIN:-MARGIN]
            hx, hy = (bx - WORK_X[0]) * 128, (by - WORK_Y[0]) * 128
            half[hy:hy + BLOCK * 128, hx:hx + BLOCK * 128] = cv2.resize(styled, (BLOCK * 128, BLOCK * 128), interpolation=cv2.INTER_AREA)
            for ty in range(by, by + BLOCK):
                for tx in range(bx, bx + BLOCK):
                    if not (OUT_X[0] <= tx <= OUT_X[1] and OUT_Y[0] <= ty <= OUT_Y[1]):
                        continue
                    tile = styled[(ty - by) * TILE:(ty - by + 1) * TILE, (tx - bx) * TILE:(tx - bx + 1) * TILE]
                    if (tile == sea).all():
                        continue
                    total_bytes += write_tile(out, 5, tx, ty, tile)
                    present[5].add((tx, ty))
            print(f'block {bx},{by} done', flush=True)

    # ---- levels 4 to 0 by halving ----
    levels = []
    image, x0, y0 = half, WORK_X[0] // 2, WORK_Y[0] // 2
    for level in range(4, -1, -1):
        shift = 5 - level
        lx = (OUT_X[0] >> shift, OUT_X[1] >> shift)
        ly = (OUT_Y[0] >> shift, OUT_Y[1] >> shift)
        for ty in range(ly[0], ly[1] + 1):
            for tx in range(lx[0], lx[1] + 1):
                tile = image[(ty - y0) * TILE:(ty - y0 + 1) * TILE, (tx - x0) * TILE:(tx - x0 + 1) * TILE]
                if tile.shape[:2] != (TILE, TILE) or (tile == sea).all():
                    continue
                total_bytes += write_tile(out, level, tx, ty, tile)
                present[level].add((tx, ty))
        if level == 0:
            break
        # Pad to an even tile grid, then halve.
        tiles_x, tiles_y = image.shape[1] // TILE, image.shape[0] // TILE
        left, top = x0 % 2, y0 % 2
        right, bottom = (tiles_x + left) % 2, (tiles_y + top) % 2
        padded = np.empty(((tiles_y + top + bottom) * TILE, (tiles_x + left + right) * TILE, 3), np.uint8)
        padded[:] = sea
        padded[top * TILE:top * TILE + image.shape[0], left * TILE:left * TILE + image.shape[1]] = image
        image = cv2.resize(padded, (padded.shape[1] // 2, padded.shape[0] // 2), interpolation=cv2.INTER_AREA)
        x0, y0 = (x0 - left) // 2, (y0 - top) // 2

    for level in range(6):
        shift = 5 - level
        lx = (OUT_X[0] >> shift, OUT_X[1] >> shift)
        ly = (OUT_Y[0] >> shift, OUT_Y[1] >> shift)
        metres = 2 ** shift
        span = TILE * metres
        rows = []
        for ty in range(ly[0], ly[1] + 1):
            rows.append(''.join('1' if (tx, ty) in present[level] else '0' for tx in range(lx[0], lx[1] + 1)))
        levels.append({
            'level': level, 'tiles': len(present[level]), 'x': list(lx), 'y': list(ly), 'metresPerPixel': metres,
            'bounds': {'west': lx[0] * span - 16384, 'east': (lx[1] + 1) * span - 16384,
                       'north': 16384 - ly[0] * span, 'south': 16384 - (ly[1] + 1) * span},
            # One string per tile row, west to east: "1" where a tile file exists, "0" where the sea tile is used.
            'rows': rows,
        })

    buffer = io.BytesIO()
    Image.fromarray(np.broadcast_to(sea, (TILE, TILE, 3)).copy()).save(buffer, format='WEBP', quality=QUALITY, method=6)
    (out / 'sea.webp').write_bytes(buffer.getvalue())

    script = Path(__file__).read_bytes()
    try:
        commit = subprocess.run(['git', '-C', str(ROOT), 'log', '-1', '--format=%cs', '--', str(source)], capture_output=True, text=True).stdout.strip()
    except OSError:
        commit = ''
    metadata = {
        'title': 'Companion basemap drawn from the Yanis v16 GTA VI Community Map',
        'source': {
            'name': 'Yanis v16 GTA VI Community Map via GTADB',
            'repository': 'https://github.com/rolux/gtadb.org',
            'revision': '7c3f8c295d64254e6b6d269b77c6f84fc4339f9c',
            'path': 'maps/tiles/6/yanis,16/5',
            'license': 'CC BY 4.0',
            'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
            'attribution': 'GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org',
            'inputSha256': digest.hexdigest(),
        },
        'confidence': 'APPROXIMATE',
        'official': False,
        'changes': 'Recoloured to the companion palette at full resolution; reference marks, route shields, '
                   'lettering, the legend and the screenshot panel removed and the gaps filled from the nearest '
                   'drawn surface; relief shading dropped; sea drawn in one colour with a decorative shore glow; '
                   'railways redrawn as thin lines. No coast, road or building was added.',
        'builder': {'script': 'scripts/build-own-map.py', 'sha256': hashlib.sha256(script).hexdigest(), 'sourceCommitted': commit},
        'tileSize': TILE,
        'format': 'webp',
        'naming': 'tiles/{level}/{level},{y},{x}.webp; x counts from the west edge, y from the north edge',
        'registration': 'pixel x = (X + 16384) / metresPerPixel; pixel y = (16384 - Y) / metresPerPixel; X, Y in game units',
        'sea': '#%02x%02x%02x' % tuple(int(v) for v in sea),
        'bytes': total_bytes,
        'levels': levels,
    }
    (out / 'metadata.json').write_text(json.dumps(metadata, indent=2) + '\n')
    print(f'tiles: {sum(len(v) for v in present.values())}, {total_bytes / 1e6:.1f} MB', flush=True)


if __name__ == '__main__':
    main()
