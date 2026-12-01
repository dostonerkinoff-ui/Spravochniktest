#!/usr/bin/env python3
"""Draws the companion's own basemap.

    python3 scripts/build-own-map.py                        # shapes read from the in-game map (default)
    python3 scripts/build-own-map.py --geometry community   # the Yanis v16 community map restyled

Writes a tile pyramid to public/assets/own-map. No network. Needs Python 3 with numpy,
opencv-python and Pillow.

--geometry game (since 2 December 2026)

Reads the level-6 tiles of the in-game map (two pixels per game unit) in
data/sources/gtadb-day-z6, which scripts/fetch-game-map-z6.sh fetches from GTADB and which are
not committed; about forty minutes, levels 0-6. With `--game public/assets/gtadb-map/day/5` it
reads the level-5 tiles the app ships instead: about five minutes, levels 0-5, less sharp.
survey() works out where the water, vegetation, sand, buildings, railways, streets, lesser
roads, paved yards and main roads are; draw() paints each afresh in the companion's palette.
No pixel of the game map is copied and its colours, roof shading and sea depth pattern are not
reproduced, but the position of everything is the game map's, and that map is the work of
Rockstar Games: there is no licence for it. See public/assets/own-map/ATTRIBUTION.md.

--geometry community (the version published on 1 December 2026)

Reads the pinned Yanis v16 tiles in data/sources/gtadb-yanis-16-z5 (GTADB, CC BY 4.0) and restyles
them with restyle():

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

That result is an APPROXIMATE community reconstruction made before the game's release: it shows
about six tenths of the game's road area, and its coast differs from the game's in places.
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
GAME_X = (17, 83)       # level-5 tiles of the in-game map (the road source)
GAME_Y = (17, 103)
GAME_SEA = (46, 146, 178)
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
    'minor': (138, 152, 152), 'paved': (188, 194, 186), 'highway_mark': (236, 205, 148),
    'veg_dark': (171, 192, 142), 'veg_light': (202, 215, 170), 'field': (208, 210, 152), 'runway': (214, 216, 204),
}
# Greys of the source drawing: (name, source luminance, tolerance).
NEUTRAL = [('street', 85, 10), ('highway', 119, 13), ('tarmac', 119, 13), ('building_dark', 170, 8),
           ('building', 187, 8), ('ground', 221, 8), ('light', 238, 7)]


def k(n: int) -> np.ndarray:
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1))


# Pixels per game unit (metre) of the picture being surveyed: 1 at level 5, 2 at level 6. Set by main().
ZOOM = 1


def m(metres: float) -> np.ndarray:
    """A disc of this radius in game units."""
    return k(max(1, int(round(metres * ZOOM))))


def sq(area: float) -> int:
    """An area given in square game units, in pixels."""
    return int(area * ZOOM * ZOOM)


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


def guided(guide: np.ndarray, value: np.ndarray, radius: int, eps: float) -> np.ndarray:
    """Guided filter: smooths `value` but lets it step where `guide` steps."""
    size = (2 * radius + 1, 2 * radius + 1)
    mean_g, mean_v = cv2.blur(guide, size), cv2.blur(value, size)
    var_g = cv2.blur(guide * guide, size) - mean_g * mean_g
    cov = cv2.blur(guide * value, size) - mean_g * mean_v
    a = cov / (var_g + eps)
    return cv2.blur(a, size) * guide + cv2.blur(mean_v - a * mean_g, size)


def straighten(mask: np.ndarray, tolerance: float) -> np.ndarray:
    """Redraws every blob of the mask as a polygon with straight sides. Returns coverage 0..1."""
    contours, hierarchy = cv2.findContours(u8(mask), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    canvas = np.zeros(mask.shape, np.uint8)
    if hierarchy is None:
        return canvas.astype(np.float32)
    outer, holes = [], []
    for contour, info in zip(contours, hierarchy[0]):
        poly = cv2.approxPolyDP(contour, tolerance, True)
        if len(poly) >= 3:
            (outer if info[3] < 0 else holes).append(poly)
    cv2.fillPoly(canvas, outer, 255, lineType=cv2.LINE_AA)
    cv2.fillPoly(canvas, holes, 0, lineType=cv2.LINE_AA)
    return canvas.astype(np.float32) / 255


def fill_holes(mask: np.ndarray, area: int) -> np.ndarray:
    lab, stats = components(~mask)
    hole = (stats[:, cv2.CC_STAT_AREA] < area) & ~touches_border(stats, mask.shape)
    hole[0] = False
    return mask | hole[lab]


def survey(rgb: np.ndarray) -> dict:
    """Reads the in-game map: where the water, vegetation, sand, buildings, railways and roads are.

    Only positions and kinds are taken. Nothing of the game's drawing goes into the result:
    draw() paints every surface afresh in the companion's palette. Sizes below are in game units
    (m(), sq(), ZOOM) unless they are about single pixels of the source.
    """
    raw = rgb.astype(np.int16)
    rgb = cv2.bilateralFilter(rgb, 5, 14, 1.5)
    r, g, b = [rgb[..., i].astype(np.float32) for i in range(3)]
    lum = (r + g + b) / 3
    spread = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    warm = r - b
    two = np.ones((2, 2), np.uint8)

    def reach_of(stats: np.ndarray) -> np.ndarray:
        return np.hypot(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT]) / ZOOM

    water_w = soft(b - r, 30, 56) * soft(b - g, -10, 2) * soft(g - r, 18, 34)
    veg_w = soft(g - r, 8, 22) * soft(g - b, -2, 8) * (1 - water_w)
    sand_w = soft(warm, 22, 38) * soft(r - g, -2, 6) * (1 - soft(lum, 184, 192)) * soft(lum, 130, 150)
    water = water_w > 0.5
    sand = (warm > 34) & (lum <= 184) & (lum > 140)
    lightish = (lum > 192) & (spread < 40)

    # Roofs are a touch bluer than the ground they stand on. The blue is soft-edged in the source
    # (colour is stored coarser than lightness), so it is sharpened along the steps of the lightness.
    # The outline is put halfway between the ground's blue and the roof's own: a fixed bar would
    # let a strongly blue roof swell by the width of that softness.
    blue = guided(lum, cv2.GaussianBlur(b - r, (0, 0), 0.8), 3, 2.0)
    crest = np.minimum(cv2.dilate(blue, k(4)), 45)
    roofish = (blue >= np.maximum(17.5, 0.5 * (14.0 + crest))) & (g - r < 22) & (lum > 138) & (lum < 206) & (water_w < 0.3)
    roofish = cv2.medianBlur(u8(roofish) * 255, 3) > 127
    # The railway and the metro: two thin blue lines side by side, laid over whatever they cross.
    # A long thin blue line alone is the edge of something else; only a pair with a gap makes a track.
    steel0 = (b - r >= 27) & (lum >= 150) & (lum <= 197) & (g - r >= 6) & (g - r <= 37)
    steel = steel0 & ~(cv2.dilate(cv2.morphologyEx(u8(steel0), cv2.MORPH_OPEN, m(5)), m(5)) > 0)
    lab, stats = components(cv2.morphologyEx(u8(steel), cv2.MORPH_CLOSE, k(1)) > 0)
    lines = (reach_of(stats) >= 60)[lab] & (lab > 0)
    pair = cv2.morphologyEx(u8(lines), cv2.MORPH_CLOSE, m(4)) > 0
    lab, stats = components(pair)
    n = stats.shape[0]
    gap = np.bincount(lab[pair & ~lines], minlength=n) / np.maximum(stats[:, cv2.CC_STAT_AREA], 1)
    track = (reach_of(stats) >= 130) & (gap >= 0.08)
    track[0] = False
    rail = track[lab]
    # A station or a stretch where the two lines run together: a long blue piece that touches the track.
    lab, stats = components(cv2.morphologyEx(u8(steel0), cv2.MORPH_CLOSE, k(1)) > 0)
    n = stats.shape[0]
    reach = reach_of(stats)
    area = stats[:, cv2.CC_STAT_AREA] / (ZOOM * ZOOM)
    touching = np.bincount(lab[cv2.dilate(u8(rail), m(8)) > 0], minlength=n) > 0
    joins = touching & (area < 2500) & (reach >= 30) & (area < 0.25 * reach * reach)
    joins[0] = False
    rail |= joins[lab]
    # Carried across a short gap wherever something blue lies between two stretches of track.
    loose = (b - r >= 23) & (lum >= 138) & (lum <= 200) & (g - r >= 6) & (g - r <= 40)
    rail |= (cv2.morphologyEx(u8(rail), cv2.MORPH_CLOSE, m(24)) > 0) & (loose | roofish)
    under_rail = cv2.dilate(u8(rail), m(3)) > 0

    # Main roads and motorways: cream lanes between white edge lines. Sand is warmer and darker; its fringe is kept out.
    core = (warm > 9) & (lum > 184) & ~(cv2.dilate(u8(sand), m(2)) > 0)
    core = cv2.morphologyEx(u8(core), cv2.MORPH_OPEN, two)
    region = (cv2.morphologyEx(core, cv2.MORPH_CLOSE, m(3)) > 0) & ((core > 0) | lightish)
    region = drop_small(region, sq(250))
    near = cv2.dilate(u8(region), m(3)) > 0
    whitish = (lum > 199) & (spread < 22)
    thin = whitish & ~(cv2.morphologyEx(u8(whitish), cv2.MORPH_OPEN, m(2)) > 0)
    highway = region | (thin & near) | ((cv2.dilate(u8(region), m(1)) > 0) & lightish)
    # A road runs on under a railway, and under any narrow roof-coloured band laid across it.
    slim = roofish & ~(cv2.morphologyEx(u8(roofish), cv2.MORPH_OPEN, m(8)) > 0)
    across = under_rail | slim
    highway |= (cv2.morphologyEx(u8(highway), cv2.MORPH_CLOSE, m(8)) > 0) & across
    highway = fill_holes(highway, sq(500))

    # Streets and paved yards: flat white. A yard is white wider than a street can be.
    white = (lum > 199) & (spread < 19) & ~highway
    white = cv2.morphologyEx(u8(white), cv2.MORPH_OPEN, two) > 0
    white |= (cv2.morphologyEx(u8(white), cv2.MORPH_CLOSE, m(8)) > 0) & across & ~highway
    # A white island closed in by ramps, or a sliver left beside one, is part of the junction, not a street.
    lab, stats = components(white)
    n = stats.shape[0]
    grown = cv2.dilate(lab.astype(np.float32), m(2)).astype(np.int32)
    ring = (grown > 0) & (lab == 0)
    closed_in = np.bincount(grown[ring & highway], minlength=n) / np.maximum(np.bincount(grown[ring], minlength=n), 1)
    area = stats[:, cv2.CC_STAT_AREA] / (ZOOM * ZOOM)
    island = ((area < 700) & (closed_in > 0.55)) | ((area < 160) & (closed_in > 0.2))
    island &= ~touches_border(stats, white.shape)
    island[0] = False
    gore = island[lab]
    highway |= gore
    white &= ~gore
    highway = cv2.morphologyEx(cv2.morphologyEx(u8(highway), cv2.MORPH_OPEN, m(1)), cv2.MORPH_CLOSE, m(1)) > 0   # no hairs
    highway_w = straighten(highway, 0.3 + 0.5 * ZOOM)                                  # a smooth outline
    highway = highway_w > 0.5
    white &= ~highway
    # Inside a main road: lanes, the paler lane markings, and the white edge lines. Where a ramp passes
    # over another road its edge lines run on across it, which is what tells the two apart.
    raw_lum = raw.sum(2).astype(np.float32) / 3
    raw_warm = (raw[..., 0] - raw[..., 2]).astype(np.float32)
    inside = highway & ~gore & ~under_rail
    line = np.where(inside, soft(raw_lum, 211.5, 216.5) * (1 - soft(raw_warm, 13, 19)), 0).astype(np.float32)
    line *= drop_small(line > 0.4, sq(6))
    mark = np.where(inside, soft(raw_lum, 203, 210), 0).astype(np.float32) * (1 - line)

    # A yard, an apron, a car park: white wider than a street can be, and the lanes that lead out of it
    # for a little way, fading into street. Measured along the white, so it never jumps across a block.
    wide = drop_small(cv2.morphologyEx(u8(white), cv2.MORPH_OPEN, m(20)) > 0, sq(200))
    reached = cv2.dilate(u8(wide), m(22)) & u8(white)
    steps = np.where(reached > 0, 0, 255).astype(np.uint8)
    for step in range(1, 65):                                          # one game unit a step
        grown = cv2.dilate(reached, m(1)) & u8(white)
        steps[(grown > 0) & (reached == 0)] = step
        reached = grown
    yard = np.where(white, 1 - soft(steps.astype(np.float32), 30, 64), 0).astype(np.float32)
    # The soft rim of the white, as coverage between the local background and white.
    low = cv2.erode(lum, k(2))
    rim = (cv2.dilate(u8(white), k(1)) > 0) & ~white & ~highway & (spread < 46)
    rim_a = np.clip((lum - low - 6) / np.maximum(206 - low, 12), 0, 1) * rim
    white_a = np.where(white, 1.0, rim_a).astype(np.float32)
    yard = cv2.dilate(yard, k(1))                                      # the rim takes the tone of what it borders
    runway = soft(g - b, -3, 3)                                        # concrete, greener than the white of a street

    # Lesser roads. The game draws back lanes, car-park aisles and drives in a dimmer white; out in the
    # green a track is a thin line lighter than what it crosses.
    taken = (cv2.dilate(u8(white | highway), k(1)) > 0) | under_rail
    dim = (lum >= 184) & (lum <= 201) & (spread < 17) & (blue < 16.5) & ~white & ~highway & ~water
    body = cv2.morphologyEx(u8(dim), cv2.MORPH_OPEN, k(1))             # three pixels wide at least: not the rim of a street
    lane = drop_small((cv2.dilate(body, k(1)) > 0) & dim, sq(30))
    top = cv2.morphologyEx(np.clip(lum, 0, 255).astype(np.uint8), cv2.MORPH_TOPHAT, m(5)).astype(np.float32)
    back = cv2.morphologyEx(rgb, cv2.MORPH_OPEN, m(5)).astype(np.int16)
    on_green = (back[..., 1] - back[..., 0] > 14) & (back[..., 1] - back[..., 2] > 4)
    track = (top > 15) & on_green & (b - g < 8) & (lum > 140) & ~(cv2.dilate(u8(white | highway), m(2)) > 0) & ~under_rail & ~water & ~lane
    track &= ~(cv2.dilate(cv2.morphologyEx(u8(track), cv2.MORPH_OPEN, m(3)), m(3)) > 0)  # a blob is a roof, not a track
    track = drop_small(cv2.morphologyEx(u8(track), cv2.MORPH_CLOSE, k(1)) > 0, sq(36)) & track
    lane_a = cv2.GaussianBlur((lane & ~taken).astype(np.float32), (0, 0), 0.6)
    path_a = np.maximum(lane_a, soft(top, 12, 40) * track).astype(np.float32)

    building = drop_small(roofish & ~(cv2.dilate(u8(rail), m(2)) > 0) & ~white & ~highway, sq(16))
    return dict(lum=lum, warm=warm, water_w=water_w, veg_w=veg_w, sand_w=sand_w,
                building_w=straighten(building, 0.75 + 0.375 * ZOOM),
                rail=rail, highway=highway, highway_w=highway_w, line=line, mark=mark,
                white_a=white_a, yard=yard, runway=runway, path_a=path_a)


def draw(s: dict, shore: np.ndarray) -> np.ndarray:
    """Paints the surveyed map in the companion's own colours."""
    colour = {name: np.array(value, np.float32) for name, value in P.items()}
    lum = s['lum']
    out = np.empty(lum.shape + (3,), np.float32)
    out[:] = colour['ground']

    def over(c: np.ndarray, alpha: np.ndarray) -> None:
        nonlocal out
        out = out * (1 - alpha[..., None]) + c * alpha[..., None]

    # Vegetation keeps a hint of the lie of the land: darker in the hollows, lighter on open ground.
    relief = soft(cv2.GaussianBlur(lum, (0, 0), 3.0 * ZOOM), 98, 152)[..., None]
    veg = colour['veg_dark'] * (1 - relief) + colour['veg_light'] * relief
    dry = soft(s['warm'], -6, 8)[..., None]
    veg = veg * (1 - dry) + colour['field'] * dry
    out = out * (1 - s['veg_w'][..., None]) + veg * s['veg_w'][..., None]
    over(colour['sand'], s['sand_w'])
    roof = soft(lum, 170, 182)[..., None]
    out = out * (1 - s['building_w'][..., None]) + (colour['building_dark'] * (1 - roof) + colour['building'] * roof) * s['building_w'][..., None]
    water_c = colour['water_deep'] * (1 - shore[..., None]) + colour['water_shore'] * shore[..., None]
    out = out * (1 - s['water_w'][..., None]) + water_c * s['water_w'][..., None]
    water0 = s['water_w'] > 0.5

    over(colour['minor'], s['path_a'])
    yard = s['yard'][..., None]
    concrete = (s['runway'] * s['yard'])[..., None]
    surface = colour['street'] * (1 - yard) + colour['paved'] * (yard - concrete) + colour['runway'] * concrete
    out = out * (1 - s['white_a'][..., None]) + surface * s['white_a'][..., None]
    # A main road keeps its edge lines, so a ramp passing over another road reads as passing over it.
    highway = s['highway']
    edge = highway & ~(cv2.erode(u8(highway), np.ones((2 * ZOOM + 1, 2 * ZOOM + 1), np.uint8)) > 0)
    line = cv2.GaussianBlur(np.maximum(s['line'], edge.astype(np.float32)), (0, 0), 0.45)[..., None]
    mark = (cv2.GaussianBlur(s['mark'], (0, 0), 0.45) * 0.55)[..., None] * (1 - line)
    paint = colour['highway'] * (1 - line - mark) + colour['highway_mark'] * mark + colour['highway_edge'] * line
    out = out * (1 - s['highway_w'][..., None]) + paint * s['highway_w'][..., None]
    # Over water a road gets a pale casing: a bridge.
    solid = highway | (s['white_a'] > 0.5)
    casing = (cv2.dilate(u8(solid), m(2)) > 0) & ~(cv2.dilate(u8(solid), m(1)) > 0) & water0
    over(colour['light'], cv2.GaussianBlur(casing.astype(np.float32), (0, 0), 0.6) * 0.92)
    # The railway runs over everything it crosses: a line down the middle of its band, on a pale bed.
    depth = cv2.distanceTransform(u8(s['rail']), cv2.DIST_L2, 5)
    spine = (depth >= cv2.dilate(depth, m(3)) - 1.0 * ZOOM) & (depth >= 1.5 * ZOOM)
    bed = cv2.dilate(u8(spine), m(2)).astype(np.float32)
    over(colour['light'], cv2.GaussianBlur(bed, (0, 0), 0.7) * 0.9)
    over(colour['rail'], np.clip(cv2.GaussianBlur(spine.astype(np.float32), (0, 0), 0.75) * 1.7, 0, 1))
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------------------------------------
def tile_path(source: Path, x: int, y: int, level: int = 5) -> Path:
    return source / f'{level},{y},{x}.jpg'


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


def load_game_region(game: Path, px0: int, py0: int, width: int, height: int, level: int = 5) -> np.ndarray:
    """In-game map pixels of a rectangle of that level; sea where it has no tile."""
    up = level - 5
    region = np.empty((height, width, 3), np.uint8)
    region[:] = GAME_SEA
    for ty in range(py0 // TILE, (py0 + height - 1) // TILE + 1):
        for tx in range(px0 // TILE, (px0 + width - 1) // TILE + 1):
            if not (GAME_X[0] <= tx >> up <= GAME_X[1] and GAME_Y[0] <= ty >> up <= GAME_Y[1]):
                continue
            path = tile_path(game, tx, ty, level)
            if not path.exists():
                continue
            tile = np.asarray(Image.open(path).convert('RGB'))
            x0, y0 = tx * TILE, ty * TILE
            ax0, ay0 = max(x0, px0), max(y0, py0)
            ax1, ay1 = min(x0 + TILE, px0 + width), min(y0 + TILE, py0 + height)
            region[ay0 - py0:ay1 - py0, ax0 - px0:ax1 - px0] = tile[ay0 - y0:ay1 - y0, ax0 - x0:ax1 - x0]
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


def land_mask_quarter_game(game: Path, level: int = 5) -> np.ndarray:
    """Land of the whole worked area at four game units a pixel, read from the in-game map."""
    up = level - 5
    cell = 64 >> up
    wx, wy = (WORK_X[1] - WORK_X[0]) * 64, (WORK_Y[1] - WORK_Y[0]) * 64
    land = np.zeros((wy, wx), np.uint8)
    for ty in range(GAME_Y[0] << up, (GAME_Y[1] + 1) << up):
        for tx in range(GAME_X[0] << up, (GAME_X[1] + 1) << up):
            path = tile_path(game, tx, ty, level)
            if not path.exists():
                continue
            small = cv2.resize(np.asarray(Image.open(path).convert('RGB')), (cell, cell), interpolation=cv2.INTER_AREA).astype(np.float32)
            water = soft(small[..., 2] - small[..., 0], 30, 56) * soft(small[..., 2] - small[..., 1], -10, 2)
            y0, x0 = (ty - (WORK_Y[0] << up)) * cell, (tx - (WORK_X[0] << up)) * cell
            land[y0:y0 + cell, x0:x0 + cell] = water < 0.5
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
    parser.add_argument('--geometry', choices=['game', 'community'], default='game',
                        help='game: shapes read from the in-game map (default); community: the Yanis v16 map restyled')
    parser.add_argument('--game', default=str(ROOT / 'data/sources/gtadb-day-z6'),
                        help='tiles of the in-game map: level 6 (scripts/fetch-game-map-z6.sh) or level 5 (public/assets/gtadb-map/day/5)')
    args = parser.parse_args()
    from_game = args.geometry == 'game'
    source, out = Path(args.game if from_game else args.source), Path(args.out)
    # The deepest level drawn: that of the source. Level 6 has two pixels per game unit.
    deep = 6 if from_game and any(source.glob('6,*.jpg')) else 5
    up = deep - 5
    global ZOOM
    ZOOM = 1 << up
    if not tile_path(source, 60 << up, 60 << up, deep).exists():
        hint = ' Run scripts/fetch-game-map-z6.sh first.' if from_game else ''
        sys.exit(f'No source tiles in {source}.{hint}')
    shutil.rmtree(out / 'tiles', ignore_errors=True)
    out.mkdir(parents=True, exist_ok=True)

    sea = np.array(P['water_deep'], np.uint8)
    digest = hashlib.sha256()
    for path in sorted(source.glob(f'{deep},*.jpg')):
        digest.update(path.name.encode())
        digest.update(path.read_bytes())

    print('land mask…', flush=True)
    glow = shore_glow(land_mask_quarter_game(source, deep) if from_game else land_mask_quarter(source), 4)

    # ---- the deepest level, block by block; the levels down to 4 are made from each block on the way ----
    work_x = (WORK_X[0] << up, WORK_X[1] << up)
    work_y = (WORK_Y[0] << up, WORK_Y[1] << up)
    margin = MARGIN << up
    cell = 4 << up                                          # source pixels per pixel of the shore field
    part = (BLOCK * TILE) >> (deep - 4)                     # a block at level 4, in pixels
    half = np.empty(((WORK_Y[1] - WORK_Y[0]) * 128, (WORK_X[1] - WORK_X[0]) * 128, 3), np.uint8)
    half[:] = sea
    present: dict[int, set[tuple[int, int]]] = {level: set() for level in range(deep + 1)}
    total_bytes = 0

    def keep(level: int, tx: int, ty: int, tile: np.ndarray) -> int:
        shift = 5 - level
        lx = (OUT_X[0] >> shift, OUT_X[1] >> shift) if shift >= 0 else (OUT_X[0] << -shift, ((OUT_X[1] + 1) << -shift) - 1)
        ly = (OUT_Y[0] >> shift, OUT_Y[1] >> shift) if shift >= 0 else (OUT_Y[0] << -shift, ((OUT_Y[1] + 1) << -shift) - 1)
        if not (lx[0] <= tx <= lx[1] and ly[0] <= ty <= ly[1]) or (tile == sea).all():
            return 0
        present[level].add((tx, ty))
        return write_tile(out, level, tx, ty, tile)

    for by in range(work_y[0], work_y[1], BLOCK):
        for bx in range(work_x[0], work_x[1], BLOCK):
            px0, py0 = bx * TILE - margin, by * TILE - margin
            size = BLOCK * TILE + 2 * margin
            if from_game:
                raw = load_game_region(source, px0, py0, size, size, deep)
                thumb = raw[::8, ::8].astype(np.int16)
                open_sea = ((thumb[..., 2] - thumb[..., 0] > 60) & (thumb[..., 1] - thumb[..., 0] > 40)).all()
            else:
                raw = load_region(source, px0, py0, size, size)
                open_sea = (raw == np.array(SRC_SEA, np.uint8)).all()
            if open_sea:
                continue                                   # open sea: nothing to draw, nothing to write
            gx0, gy0 = (px0 - work_x[0] * TILE) // cell, (py0 - work_y[0] * TILE) // cell
            field = np.zeros((size // cell, size // cell), np.float32)
            sx0, sy0 = max(gx0, 0), max(gy0, 0)
            sx1, sy1 = min(gx0 + size // cell, glow.shape[1]), min(gy0 + size // cell, glow.shape[0])
            field[sy0 - gy0:sy1 - gy0, sx0 - gx0:sx1 - gx0] = glow[sy0:sy1, sx0:sx1]
            shore = cv2.resize(field, (size, size), interpolation=cv2.INTER_CUBIC).clip(0, 1)
            styled = (draw(survey(raw), shore) if from_game else restyle(raw, shore))[margin:-margin, margin:-margin]
            hx, hy = ((bx - work_x[0]) * TILE) >> (deep - 4), ((by - work_y[0]) * TILE) >> (deep - 4)
            half[hy:hy + part, hx:hx + part] = cv2.resize(styled, (part, part), interpolation=cv2.INTER_AREA)
            for ty in range(BLOCK):
                for tx in range(BLOCK):
                    total_bytes += keep(deep, bx + tx, by + ty, styled[ty * TILE:(ty + 1) * TILE, tx * TILE:(tx + 1) * TILE])
            if deep == 6:                                  # level 5 from the same block, averaged down
                lower = cv2.resize(styled, (BLOCK * TILE // 2, BLOCK * TILE // 2), interpolation=cv2.INTER_AREA)
                for ty in range(BLOCK // 2):
                    for tx in range(BLOCK // 2):
                        total_bytes += keep(5, bx // 2 + tx, by // 2 + ty, lower[ty * TILE:(ty + 1) * TILE, tx * TILE:(tx + 1) * TILE])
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

    for level in range(deep + 1):
        shift = 5 - level
        if shift >= 0:
            lx, ly = (OUT_X[0] >> shift, OUT_X[1] >> shift), (OUT_Y[0] >> shift, OUT_Y[1] >> shift)
        else:
            lx = (OUT_X[0] << -shift, ((OUT_X[1] + 1) << -shift) - 1)
            ly = (OUT_Y[0] << -shift, ((OUT_Y[1] + 1) << -shift) - 1)
        metres = 2 ** shift if shift >= 0 else 1 / (2 ** -shift)
        span = TILE * metres
        rows = []
        for ty in range(ly[0], ly[1] + 1):
            rows.append(''.join('1' if (tx, ty) in present[level] else '0' for tx in range(lx[0], lx[1] + 1)))
        levels.append({
            'level': level, 'tiles': len(present[level]), 'x': list(lx), 'y': list(ly), 'metresPerPixel': metres,
            'bounds': {'west': int(lx[0] * span - 16384), 'east': int((lx[1] + 1) * span - 16384),
                       'north': int(16384 - ly[0] * span), 'south': int(16384 - (ly[1] + 1) * span)},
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
    if from_game:
        try:
            pinned = json.loads((ROOT / 'public/assets/gtadb-map/metadata.json').read_text())['source']['revision']
        except (OSError, KeyError, ValueError):
            pinned = ''
        described = {
            'title': 'Companion basemap redrawn from the in-game map of GTA VI',
            'geometry': 'game',
            'source': {
                'name': 'the in-game map of GTA VI (© Rockstar Games), read from the GTADB "day" tiles',
                'repository': 'https://github.com/rolux/gtadb.org',
                'revision': pinned,
                'path': f'maps/tiles/6/day/{deep}',
                'license': 'No licence for the in-game map itself (© Rockstar Games). GTADB tile work: CC BY 4.0',
                'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
                'attribution': 'GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org',
                'artwork': 'The shapes follow the in-game map, which is © Rockstar Games',
                'inputSha256': digest.hexdigest(),
            },
            'confidence': 'TRACED_FROM_GAME_MAP',
            'official': False,
            'changes': 'A redrawing, not a copy: a program reads from the in-game map where the water, vegetation, '
                       'sand, buildings, railways, streets, lesser roads, paved yards and motorways are, and paints '
                       'each afresh in the companion palette. Buildings are redrawn as straight-sided polygons; '
                       'motorways keep their edge lines so that a ramp passing over another road reads as passing '
                       'over it; roads over water get a pale casing; the sea is one colour with a decorative shore '
                       'glow. No pixel of the game map is copied, and its roof shading, sea depth pattern and '
                       'colours are not reproduced. The positions of everything are those of the game map.',
        }
    else:
        described = {
            'title': 'Companion basemap drawn from the Yanis v16 GTA VI Community Map',
            'geometry': 'community',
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
        }
    metadata = {
        **described,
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
