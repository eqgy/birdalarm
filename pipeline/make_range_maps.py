"""Make the range maps on each bird's page: where it is in summer, in winter and on the way between.

Sightings come from the eBird Observation Dataset on GBIF (CC BY 4.0). Land and lakes come from
Natural Earth (public domain). The app draws the map itself, one dot per grid square, so all it
ships is a short string per bird in app/src/data/range-maps.json and works offline.

A bird counts as present in a square when it makes up a real share of all the bird sightings
there, which ignores the odd lost bird that turns up far from home.

Usage: python pipeline/make_range_maps.py
Downloads are kept in pipeline/.cache/ranges/, so running it again only fetches what's new.
"""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BIRDS = ROOT / "app/src/data/birds.json"
OUT = ROOT / "app/src/data/range-maps.json"
CACHE = ROOT / "pipeline/.cache/ranges"
UA = {"User-Agent": "WarbleAwakeRangeMaps/1.0 (open-source birdsong alarm)"}

EBIRD = "4fa7b334-ce0d-4e88-aaae-2e0c138d049e"
NATURAL_EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
SEASONS = {"summer": [6, 7], "winter": [12, 1, 2], "between": [4, 9, 10]}
BIT = {"summer": 1, "winter": 2, "between": 4}

# Map windows. A square is dlon by dlat degrees, chosen so it looks square on screen.
GRIDS = {
    "north-america": {"west": -168.0, "east": -52.0, "south": 8.0, "north": 72.0, "dlon": 2.8, "dlat": 2.0},
    "europe": {"west": -11.0, "east": 41.0, "south": 35.0, "north": 71.0, "dlon": 1.9, "dlat": 1.3},
}


def fetch(url: str) -> bytes:
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            # GBIF answers a tile with no sightings in it with an error saying its layer is missing.
            if e.code == 204 or (e.code == 400 and b"missing the expected layer" in e.read()):
                return b""
            if e.code not in (429, 500, 502, 503) or attempt == 4:
                raise
        except (urllib.error.URLError, TimeoutError):
            if attempt == 4:
                raise
        time.sleep(5 * (attempt + 1))
    raise RuntimeError("unreachable")


def cached(name: str, url: str) -> bytes:
    path = CACHE / name
    if path.exists():
        return path.read_bytes()
    data = fetch(url)
    path.write_bytes(data)
    time.sleep(0.3)
    return data


# ---- just enough of the vector tile format to read the sighting counts ----

def varint(b: bytes, i: int) -> tuple[int, int]:
    value = shift = 0
    while True:
        byte = b[i]
        i += 1
        value |= (byte & 0x7F) << shift
        if byte < 0x80:
            return value, i
        shift += 7


def fields(b: bytes):
    """(field number, value) pairs of one protobuf message."""
    i = 0
    while i < len(b):
        key, i = varint(b, i)
        number, wire = key >> 3, key & 7
        if wire == 0:
            value, i = varint(b, i)
        elif wire == 2:
            n, i = varint(b, i)
            value, i = b[i:i + n], i + n
        elif wire == 5:
            value, i = b[i:i + 4], i + 4
        elif wire == 1:
            value, i = b[i:i + 8], i + 8
        else:
            raise ValueError(f"wire type {wire}")
        yield number, value


def packed(b: bytes) -> list[int]:
    out, i = [], 0
    while i < len(b):
        v, i = varint(b, i)
        out.append(v)
    return out


def tile_counts(b: bytes):
    """(x, y, count) for each square in a tile, x and y as fractions of the tile."""
    for number, layer in fields(b):
        if number != 3:
            continue
        keys, values, features, extent = [], [], [], 4096
        for n, v in fields(layer):
            if n == 3:
                keys.append(v.decode())
            elif n == 4:
                values.append(next((x for k, x in fields(v) if k in (4, 5, 6)), 0))
            elif n == 2:
                features.append(v)
            elif n == 5:
                extent = v
        for feature in features:
            tags, geometry = [], []
            for n, v in fields(feature):
                if n == 2:
                    tags = packed(v)
                elif n == 4:
                    geometry = packed(v)
            total = next((values[tags[i + 1]] for i in range(0, len(tags), 2) if keys[tags[i]] == "total"), 0)
            # Walk the square's outline and take its middle.
            x = y = i = 0
            xs, ys = [], []
            while i < len(geometry):
                command, count = geometry[i] & 7, geometry[i] >> 3
                i += 1
                if command == 7:
                    continue
                for _ in range(count):
                    x += (geometry[i] >> 1) ^ -(geometry[i] & 1)
                    y += (geometry[i + 1] >> 1) ^ -(geometry[i + 1] & 1)
                    i += 2
                    xs.append(x)
                    ys.append(y)
            if xs and total:
                yield (min(xs) + max(xs)) / 2 / extent, (min(ys) + max(ys)) / 2 / extent, total


def size(g: dict) -> tuple[int, int]:
    return round((g["east"] - g["west"]) / g["dlon"]), round((g["north"] - g["south"]) / g["dlat"])


def counts(g: dict, who: str, params: dict, season: str) -> dict[tuple[int, int], int]:
    """Sightings per map square for one bird (or all birds) in one season."""
    cols, rows = size(g)
    # Zoom 1 tiles are 90 degrees across: columns run from -180, row 0 is the northern half.
    first, last = int((g["west"] + 180) // 90), int((g["east"] + 180) // 90)
    query = urllib.parse.urlencode(
        [("srs", "EPSG:4326"), ("datasetKey", EBIRD), ("bin", "square"), ("squareSize", 32), *params.items()]
        + [("month", m) for m in SEASONS[season]])
    out: dict[tuple[int, int], int] = {}
    for tx in range(first, last + 1):
        data = cached(f"{who}-{season}-{tx}.mvt", f"https://api.gbif.org/v2/map/occurrence/adhoc/1/{tx}/0.mvt?{query}")
        for fx, fy, total in tile_counts(data):
            if not (0 <= fx < 1 and 0 <= fy < 1):
                continue  # squares from the tile's margin belong to the tile next door
            lon, lat = -180 + (tx + fx) * 90, 90 - fy * 90
            col, row = int((lon - g["west"]) // g["dlon"]), int((g["north"] - lat) // g["dlat"])
            if 0 <= col < cols and 0 <= row < rows:
                out[col, row] = out.get((col, row), 0) + total
    return out


def rings(geojson: dict):
    for f in geojson["features"]:
        geometry = f["geometry"]
        polygons = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
        for polygon in polygons:
            outline = polygon[0]
            xs, ys = [p[0] for p in outline], [p[1] for p in outline]
            yield (min(xs), min(ys), max(xs), max(ys)), polygon


def land_squares(g: dict, land: list, lakes: list) -> list[tuple[int, int]]:
    """The squares that are at least 45% land, found by painting the coastlines onto a small image."""
    cols, rows = size(g)
    fine = 8  # pixels per square
    mask = Image.new("L", (cols * fine, rows * fine), 0)
    draw = ImageDraw.Draw(mask)

    def paint(shapes: list, fill: int) -> None:
        for (w, s, e, n), polygon in shapes:
            if e < g["west"] or w > g["east"] or n < g["south"] or s > g["north"]:
                continue
            for k, ring in enumerate(polygon):
                points = [((p[0] - g["west"]) / g["dlon"] * fine, (g["north"] - p[1]) / g["dlat"] * fine) for p in ring]
                draw.polygon(points, fill=fill if k == 0 else 255 - fill)

    paint(land, 255)
    paint(lakes, 0)
    share = mask.resize((cols, rows), Image.BOX)
    return [(col, row) for row in range(rows) for col in range(cols) if share.getpixel((col, row)) >= 115]


def presence(bird: dict, everyone: dict, squares: list) -> list[int]:
    """One number per land square: which seasons the bird is there, as bits."""
    marks = [0] * len(squares)
    for season, sightings in bird.items():
        share = {s: sightings.get(s, 0) / everyone[season][s] for s in squares if everyone[season].get(s, 0) >= 40}
        seen = sorted(v for s, v in share.items() if sightings.get(s, 0) >= 3)
        if not seen:
            continue
        # A tenth of what's normal where the bird is common, and never below 1 sighting in 1,000.
        floor = max(0.001, seen[int(len(seen) * 0.9)] * 0.08)
        for i, s in enumerate(squares):
            if sightings.get(s, 0) >= 3 and share.get(s, 0) >= floor:
                marks[i] |= BIT[season]
    return marks


def main() -> int:
    CACHE.mkdir(parents=True, exist_ok=True)
    birds = json.loads(BIRDS.read_text(encoding="utf-8"))
    land = list(rings(json.loads(cached("land.geojson", NATURAL_EARTH + "ne_50m_land.geojson"))))
    lakes = list(rings(json.loads(cached("lakes.geojson", NATURAL_EARTH + "ne_110m_lakes.geojson"))))

    grids, squares, everyone = {}, {}, {}
    for name, g in GRIDS.items():
        squares[name] = land_squares(g, land, lakes)
        everyone[name] = {s: counts(g, f"all-{name}", {"classKey": 212}, s) for s in SEASONS}
        cols, rows = size(g)
        dots = set(squares[name])
        grids[name] = {"cols": cols, "rows": rows,
                       "land": "".join("1" if (c, r) in dots else "0" for r in range(rows) for c in range(cols))}
        print(f"{name}: {cols} x {rows}, {len(dots)} land squares", flush=True)

    ranges, missing = {}, []
    for b in birds:
        name = "north-america" if "north-america" in b["regions"] else "europe"
        try:
            found = json.loads(cached(
                f"{b['id']}-key.json",
                "https://api.gbif.org/v1/species/match?" + urllib.parse.urlencode({"name": b["scientificName"], "class": "Aves"})))
            key = found.get("acceptedUsageKey") or found["usageKey"]
            if found.get("matchType") != "EXACT":
                missing.append(f"{b['id']}: GBIF only has a {found.get('matchType')} match for {b['scientificName']}")
                continue
            seen = {s: counts(GRIDS[name], b["id"], {"taxonKey": key}, s) for s in SEASONS}
        except Exception as e:  # keep going; report at the end
            missing.append(f"{b['id']}: {e}")
            continue
        marks = presence(seen, everyone[name], squares[name])
        if sum(1 for m in marks if m) < 3:
            missing.append(f"{b['id']}: almost no sightings found")
            continue
        ranges[b["id"]] = {"grid": name, "seasons": "".join(map(str, marks))}
        print(f"ok   {b['id']:30} {sum(1 for m in marks if m):4} squares", flush=True)

    OUT.write_text(json.dumps({"grids": grids, "birds": ranges}, indent=1) + "\n", encoding="utf-8")
    print(f"\n{len(ranges)}/{len(birds)} birds have a range map")
    for m in missing:
        print("MISSING", m)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
