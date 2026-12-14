"""Make the outline of land the range maps are drawn on.

The range maps are a coarse grid of squares, which is too blocky to recognize as a place (Florida
and Hudson Bay vanish). This makes one real coastline per map window from Natural Earth (public
domain), in the same units as the grid, so a range lines up with the coast under it. The result
is a few short path strings in app/src/data/coastlines.json: one shared outline per region, not a
picture per bird, and it works offline.

Run pipeline/make_range_maps.py first: it downloads the Natural Earth files this reads from
pipeline/.cache/ranges/.

Usage: python pipeline/make_coastlines.py
"""
from __future__ import annotations

import json
from pathlib import Path

from make_range_maps import CACHE, GRIDS, ROOT, rings, size

OUT = ROOT / "app/src/data/coastlines.json"
KEEP_AREA = 0.12     # land smaller than this many grid squares is left out
KEEP_LAKE = 0.35
SLIVER = 3.0         # cut-off pieces smaller than this many squares are dropped
TOLERANCE = 0.045    # how far a simplified line may stray from the real coast, in grid squares


def simplify(points: list[tuple[float, float]], tol: float) -> list[tuple[float, float]]:
    """Douglas-Peucker: drop points that sit within `tol` of the line between their neighbors."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = points[a], points[b]
        dx, dy = bx - ax, by - ay
        norm = dx * dx + dy * dy
        far, at = 0.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            if norm == 0:
                d = ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / norm))
                d = ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2) ** 0.5
            if d > far:
                far, at = d, i
        if far > tol and at >= 0:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k in zip(points, keep) if k]


def clip(poly: list[tuple[float, float]], w: float, h: float) -> list[tuple[float, float]]:
    """Cut a polygon to the window (Sutherland-Hodgman)."""
    def run(pts, inside, cross):
        out = []
        for i, cur in enumerate(pts):
            prev = pts[i - 1]
            if inside(cur):
                if not inside(prev):
                    out.append(cross(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cross(prev, cur))
        return out

    def at_x(x):
        return lambda a, b: (x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))

    def at_y(y):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y)

    for inside, cross in (
        (lambda p: p[0] >= 0, at_x(0)), (lambda p: p[0] <= w, at_x(w)),
        (lambda p: p[1] >= 0, at_y(0)), (lambda p: p[1] <= h, at_y(h)),
    ):
        if not poly:
            break
        poly = run(poly, inside, cross)
    return poly


def area(poly) -> float:
    return abs(sum(p[0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * p[1] for i, p in enumerate(poly))) / 2


def on_edge(a, b, w, h, eps=1e-6) -> bool:
    """A segment that only runs along the window's edge is not coast."""
    return any(abs(a[k] - v) < eps and abs(b[k] - v) < eps for k, v in ((0, 0), (0, w), (1, 0), (1, h)))


def num(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".")


def shapes(source: dict, g: dict, min_area: float):
    cols, rows = size(g)
    for (west, south, east, north), polygon in rings(source):
        if east < g["west"] or west > g["east"] or north < g["south"] or south > g["north"]:
            continue
        ring = [((p[0] - g["west"]) / g["dlon"], (g["north"] - p[1]) / g["dlat"]) for p in polygon[0]]
        ring = simplify(ring, TOLERANCE)[:-1]
        whole = area(ring)
        ring = clip(ring, cols, rows)
        # A sliver of a big landmass cut off by the window edge (the tip of Greenland) is only noise.
        if len(ring) >= 3 and area(ring) >= min_area and not (area(ring) < 0.5 * whole and area(ring) < SLIVER):
            yield ring, cols, rows


def paths(source: dict, g: dict, min_area: float) -> tuple[str, str]:
    fill, line = [], []
    for ring, cols, rows in shapes(source, g, min_area):
        fill.append("M" + "L".join(f"{num(x)} {num(y)}" for x, y in ring) + "Z")
        run: list[tuple[float, float]] = []
        for i, a in enumerate(ring):
            b = ring[(i + 1) % len(ring)]
            if on_edge(a, b, cols, rows):
                if len(run) > 1:
                    line.append("M" + "L".join(f"{num(x)} {num(y)}" for x, y in run))
                run = []
            else:
                run = run or [a]
                run.append(b)
        if len(run) > 1:
            line.append("M" + "L".join(f"{num(x)} {num(y)}" for x, y in run))
    return "".join(fill), "".join(line)


def main() -> int:
    land = json.loads((CACHE / "land.geojson").read_text(encoding="utf-8"))
    lakes = json.loads((CACHE / "lakes.geojson").read_text(encoding="utf-8"))
    out = {}
    for name, g in GRIDS.items():
        land_fill, land_line = paths(land, g, KEEP_AREA)
        lake_fill, lake_line = paths(lakes, g, KEEP_LAKE)
        out[name] = {"land": land_fill, "coast": land_line, "lakes": lake_fill, "shore": lake_line}
        print(name, {k: len(v) for k, v in out[name].items()}, "characters")
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
