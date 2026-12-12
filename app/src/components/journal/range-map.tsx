/**
 * Where a bird lives, as one small map drawn the way you'd sketch it. The data is a coarse grid
 * of land squares (pipeline/make_range_maps.py, shipped with the app, so no connection is
 * needed), but nobody thinks of a continent as squares. So the grid is only used to find the
 * edges: each region is blurred a little, an outline is traced through it, and that outline is
 * drawn with a slightly shaky pen, twice, like ink that didn't quite land in the same place.
 *
 * Summer and winter are two washes of the bird's color on the same map. Where only one is
 * lit it's a lighter wash; where both overlap, the washes add up and it's darker. The summer
 * outline is solid and the winter one is dashed. The coast is drawn first, then the ranges,
 * each as if a pen were tracing it, when the map scrolls into view.
 *
 * Tap the map to mark where you live (an X, like treasure maps).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import MAPS from '@/data/range-maps.json';
import { useStore } from '@/state/store';

import { Hand } from './bits';
import { useReduceMotion } from './motion';
import { FONT, hashStr, seeded, type Paper } from './paper';
import { Text } from './text';

type GridName = keyof typeof MAPS.grids;
const RANGES = MAPS.birds as Record<string, { grid: string; seasons: string }>;

type Pt = [number, number];
const PAD = 4; // empty squares all round, so every outline closes

// ---------------------------------------------------------------- the grid, as smooth shapes

interface Fields { cols: number; rows: number; land: number[]; summer: number[]; winter: number[] }

/** Land, summer and winter as 0-or-1 on a grid with a margin of sea all around. */
function fieldsFor(birdId: string): Fields {
  const range = RANGES[birdId]!;
  const grid = MAPS.grids[range.grid as GridName];
  const cols = grid.cols + PAD * 2;
  const rows = grid.rows + PAD * 2;
  const land = new Array<number>(cols * rows).fill(0);
  const summer = land.slice();
  const winter = land.slice();
  let k = 0;
  for (let i = 0; i < grid.land.length; i++) {
    if (grid.land[i] !== '1') continue;
    const at = (Math.floor(i / grid.cols) + PAD) * cols + (i % grid.cols) + PAD;
    const n = Number(range.seasons[k++]);
    land[at] = 1;
    if (n & 1) summer[at] = 1;
    if (n & 2) winter[at] = 1;
  }
  return { cols, rows, land, summer, winter };
}

/** One 3x3 box blur. */
function blur(src: number[], cols: number, rows: number): number[] {
  const out = new Array<number>(src.length).fill(0);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr, cc = c + dc;
          if (rr >= 0 && cc >= 0 && rr < rows && cc < cols) sum += src[rr * cols + cc]!;
        }
      }
      out[r * cols + c] = sum / 9;
    }
  }
  return out;
}

/**
 * A region's smooth version. Sightings are patchy, so a range is blurred across the land around
 * it (never counting the sea, so a coast doesn't thin it out), and what's left is the shape.
 */
function soften(cells: number[], land: number[], cols: number, rows: number, passes: number): number[] {
  let a = cells, b = land;
  for (let i = 0; i < passes; i++) { a = blur(a, cols, rows); b = blur(b, cols, rows); }
  // Nothing may touch the edge of the grid, or an outline there would be left open.
  return a.map((v, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    return c === 0 || r === 0 || c === cols - 1 || r === rows - 1 || b[i]! <= 0.001 ? 0 : v / b[i]!;
  });
}

/** Where the line v = level crosses, found square by square (marching squares), then joined into loops. */
function trace(field: number[], cols: number, rows: number, level: number): Pt[][] {
  const pts = new Map<string, Pt>();
  const next = new Map<string, string[]>();
  const edge = (c: number, r: number, horizontal: boolean): string => {
    const id = `${horizontal ? 'h' : 'v'}${c},${r}`;
    if (!pts.has(id)) {
      const a = field[r * cols + c]!;
      const b = horizontal ? field[r * cols + c + 1]! : field[(r + 1) * cols + c]!;
      const t = a === b ? 0.5 : (level - a) / (b - a);
      pts.set(id, horizontal ? [c + t, r] : [c, r + t]);
    }
    return id;
  };
  const link = (a: string, b: string) => {
    next.set(a, [...(next.get(a) ?? []), b]);
    next.set(b, [...(next.get(b) ?? []), a]);
  };
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const tl = field[r * cols + c]! >= level, tr = field[r * cols + c + 1]! >= level;
      const bl = field[(r + 1) * cols + c]! >= level, br = field[(r + 1) * cols + c + 1]! >= level;
      const code = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const top = () => edge(c, r, true), bottom = () => edge(c, r + 1, true);
      const left = () => edge(c, r, false), right = () => edge(c + 1, r, false);
      switch (code) {
        case 1: case 14: link(left(), bottom()); break;
        case 2: case 13: link(bottom(), right()); break;
        case 3: case 12: link(left(), right()); break;
        case 4: case 11: link(top(), right()); break;
        case 6: case 9: link(top(), bottom()); break;
        case 7: case 8: link(left(), top()); break;
        case 5: link(left(), top()); link(bottom(), right()); break;
        case 10: link(top(), right()); link(left(), bottom()); break;
      }
    }
  }
  const loops: Pt[][] = [];
  const used = new Set<string>();
  for (const start of next.keys()) {
    if (used.has(start)) continue;
    const loop: Pt[] = [];
    let here: string | undefined = start, from: string | undefined;
    while (here && !used.has(here)) {
      used.add(here);
      loop.push(pts.get(here)!);
      const options: string[] = next.get(here) ?? [];
      const step: string | undefined = options.find((o) => o !== from && !used.has(o));
      from = here;
      here = step;
    }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}

/** Corners cut off twice over, so a polygon reads as a curve. */
function round(loop: Pt[]): Pt[] {
  let p = loop;
  for (let pass = 0; pass < 2; pass++) {
    const out: Pt[] = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!;
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = out;
  }
  return p;
}

interface Stroke { d: string; len: number }

/** A loop as a pen line: scaled to the screen, nudged off true by a wandering amount, and left not quite closed. */
function inked(loop: Pt[], s: number, wander: number, seed: number): Stroke {
  const rand = seeded(seed);
  // Two slow waves of different lengths push the line sideways, so it drifts rather than jitters.
  const [p1, p2, p3, p4] = [rand() * 6.28, rand() * 6.28, rand() * 6.28, rand() * 6.28];
  const f1 = 0.11 + rand() * 0.05, f2 = 0.27 + rand() * 0.1;
  const pts = round(loop).map(([x, y], i): Pt => [
    x * s + wander * (Math.sin(i * f1 + p1) * 0.7 + Math.sin(i * f2 + p2) * 0.3),
    y * s + wander * (Math.sin(i * f1 + p3) * 0.7 + Math.sin(i * f2 + p4) * 0.3),
  ]);
  const cut = Math.max(1, Math.floor(pts.length * 0.012)); // lift the pen just before it meets itself
  const drawn = pts.slice(0, pts.length - cut);
  let len = 0;
  let d = '';
  drawn.forEach(([x, y], i) => {
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    if (i) { const q = drawn[i - 1]!; len += Math.hypot(x - q[0], y - q[1]); }
  });
  return { d, len: Math.ceil(len) + 2 };
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Everything drawn for one bird at one size. */
function drawing(birdId: string, s: number) {
  const f = fieldsFor(birdId);
  const seed = hashStr(birdId);
  const land = trace(blur(f.land, f.cols, f.rows), f.cols, f.rows, 0.35);
  const sum = trace(soften(f.summer, f.land, f.cols, f.rows, 3), f.cols, f.rows, 0.5);
  const win = trace(soften(f.winter, f.land, f.cols, f.rows, 3), f.cols, f.rows, 0.5);
  const same = f.land.every((_, i) => f.summer[i] === f.winter[i]) || sum.length + win.length === 0
    ? true
    : sameShape(sum, win);
  const strokes = (loops: Pt[][], wander: number, salt: number) => loops.map((l, i) => inked(l, s, wander, seed + salt + i * 17));
  const clip = land.map((l) => inked(l, s, 0, 1).d + 'Z').join('');
  return {
    cols: f.cols, rows: f.rows, same, clip,
    coast: [...strokes(land, 0.5, 1), ...strokes(land, 0.7, 2)],
    summer: [...strokes(sum, 0.7, 3), ...strokes(sum, 1.1, 4)],
    winter: [...strokes(win, 0.7, 5), ...strokes(win, 1.1, 6)],
    sumFill: sum.map((l) => inked(l, s, 0.4, seed + 9).d + 'Z').join(''),
    winFill: win.map((l) => inked(l, s, 0.4, seed + 10).d + 'Z').join(''),
    seed,
  };
}

/** True when summer and winter come out as the same outlines (a bird that stays put). */
function sameShape(a: Pt[][], b: Pt[][]): boolean {
  const area = (loops: Pt[][]) => loops.reduce((sum, l) => sum + Math.abs(l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, 0);
  const A = area(a), B = area(b);
  return Math.abs(A - B) <= 0.12 * Math.max(A, B, 1);
}

// ------------------------------------------------------------------------------ the component

const MAX_W = 360;
const MAX_H = 320;

export function RangeMap({ birdId, name, paper, scrollY }: { birdId: string; name: string; paper: Paper; scrollY?: Animated.Value }) {
  const { settings, update } = useStore();
  const reduce = useReduceMotion();
  const { height: screenH } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  const range = RANGES[birdId];
  const box = useRef<ComponentRef<typeof View>>(null);
  const [coast] = useState(() => new Animated.Value(0));
  const [ranges] = useState(() => new Animated.Value(0));
  const [started, setStarted] = useState(!scrollY);

  const grid = range ? MAPS.grids[range.grid as GridName] : undefined;
  const cols = grid ? grid.cols + PAD * 2 : 1;
  const rows = grid ? grid.rows + PAD * 2 : 1;
  const s = Math.min(MAX_W, room) / cols;
  const scale = Math.min(s, MAX_H / rows);
  const mapW = cols * scale;
  const mapH = rows * scale;
  const art = useMemo(() => (range && room > 0 ? drawing(birdId, scale) : undefined), [birdId, scale, room, range]);

  // Draw it when it comes into view; with Reduce Motion on, it's just there.
  const begin = useCallback(() => setStarted(true), []);
  useEffect(() => {
    if (!started) return;
    if (reduce) { coast.setValue(1); ranges.setValue(1); return; }
    Animated.sequence([
      Animated.timing(coast, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      Animated.timing(ranges, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start();
  }, [started, reduce, coast, ranges]);

  const check = useCallback(() => {
    box.current?.measureInWindow((_x, y, _w, hh) => {
      if (hh > 0 && y < screenH * 0.85) begin();
    });
  }, [begin, screenH]);
  useEffect(() => {
    if (started || !scrollY) return;
    const id = scrollY.addListener(() => check());
    return () => scrollY.removeListener(id);
  }, [started, scrollY, check, begin]);

  if (!range || !grid) return null;

  const homeAt = settings.home?.grid === range.grid ? settings.home.at : undefined;
  const home: Pt | undefined = homeAt === undefined ? undefined : [(PAD + (homeAt % grid.cols) + 0.5) * scale, (PAD + Math.floor(homeAt / grid.cols) + 0.5) * scale];

  const mark = (e: GestureResponderEvent) => {
    const t = e.nativeEvent as unknown as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
    const x = t.locationX ?? t.offsetX, y = t.locationY ?? t.offsetY;
    if (x === undefined || y === undefined) return;
    // The nearest land, so a tap just off the coast still counts.
    let best = -1, bestD = Infinity;
    for (let i = 0; i < grid.land.length; i++) {
      if (grid.land[i] !== '1') continue;
      const cx = (PAD + (i % grid.cols) + 0.5) * scale, cy = (PAD + Math.floor(i / grid.cols) + 0.5) * scale;
      const d = (cx - x) ** 2 + (cy - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best >= 0) update({ home: { grid: range.grid, at: best } });
  };

  const ink = paper.ink;
  const wash = paper.accent;
  const water = paper.dark ? 'rgba(255,240,220,0.07)' : 'rgba(59,42,26,0.05)';
  const draw = (strokes: Stroke[], progress: Animated.Value, color: string, width: number, dashed?: boolean) =>
    strokes.map((st, i) => (
      <AnimatedPath
        key={i}
        d={st.d}
        fill="none"
        stroke={color}
        strokeWidth={i % 2 ? width * 0.6 : width}
        strokeOpacity={i % 2 ? 0.6 : 1}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashed ? `${5} ${4}` : [st.len, st.len]}
        strokeDashoffset={dashed ? undefined : progress.interpolate({ inputRange: [0, 1], outputRange: [st.len, 0] })}
        opacity={dashed ? progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] }) : 1}
      />
    ));

  const words = art?.same ? 'the same all year' : 'summer and winter';
  const washIn = ranges.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <View style={{ marginTop: 22 }}>
      <Hand paper={paper}>on the map</Hand>
      <View ref={box} onLayout={(e) => { setRoom(e.nativeEvent.layout.width); check(); }} style={{ marginTop: 10, alignItems: 'center' }}>
        {art && (
          <Pressable
            onPress={mark}
            accessibilityRole="image"
            accessibilityLabel={`Map of where the ${name} lives, ${words}. Tap to mark where you live. It stays on your phone.`}
            style={{ width: mapW, height: mapH }}>
            <View pointerEvents="none">
              <Svg width={mapW} height={mapH}>
                <Defs>
                  <ClipPath id={`land-${birdId}`}>
                    <Path d={art.clip} />
                  </ClipPath>
                </Defs>
                <Path d={art.clip} fill={water} />
                <G clipPath={`url(#land-${birdId})`}>
                  {/* Two washes of one color: lighter where only one season is lit, darker where they overlap. */}
                  <AnimatedPath d={art.sumFill} fill={wash} fillOpacity={washIn.interpolate({ inputRange: [0, 1], outputRange: [0, art.same ? 0.5 : 0.3] })} />
                  {!art.same && <AnimatedPath d={art.winFill} fill={wash} fillOpacity={washIn.interpolate({ inputRange: [0, 1], outputRange: [0, 0.3] })} />}
                </G>
                {/* A range never runs out over the sea; the coast line is drawn over its edge. */}
                <G clipPath={`url(#land-${birdId})`}>
                  {draw(art.summer, ranges, wash, 2)}
                  {!art.same && draw(art.winter, ranges, wash, 2, true)}
                </G>
                {draw(art.coast, coast, ink, 1.4)}
                {home && (
                  <G opacity={1}>
                    <Path d={`M${home[0] - 5} ${home[1] - 5}L${home[0] + 5} ${home[1] + 5}M${home[0] + 5} ${home[1] - 5}L${home[0] - 5} ${home[1] + 5}`} stroke={paper.card} strokeWidth={6} strokeLinecap="round" />
                    <Path d={`M${home[0] - 5} ${home[1] - 4.6}L${home[0] + 4.8} ${home[1] + 5}M${home[0] + 4.6} ${home[1] - 5}L${home[0] - 5} ${home[1] + 4.4}`} stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
                  </G>
                )}
              </Svg>
            </View>
          </Pressable>
        )}
      </View>
      {!art?.same && (
        <View style={styles.key}>
          <View style={[styles.swatch, { backgroundColor: wash, opacity: 0.35 }]} />
          <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink }]}>summer</Text>
          <View style={[styles.swatch, { borderColor: wash, borderWidth: 2, borderStyle: 'dashed' }]} />
          <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink }]}>winter</Text>
          <View style={[styles.swatch, { backgroundColor: wash, opacity: 0.65 }]} />
          <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink }]}>both</Text>
        </View>
      )}
      {art?.same && (
        <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink, textAlign: 'center', marginTop: 8 }]}>all year</Text>
      )}
      <Text style={[styles.hint, { color: paper.ink2 }]}>{home ? 'X is you. tap to move it' : 'tap the map to mark where you live'}</Text>
      <Text style={[styles.credit, { color: paper.ink2 }]}>Sightings from eBird via GBIF, CC BY 4.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  key: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8 },
  swatch: { width: 18, height: 12, borderRadius: 3 },
  keyText: { fontFamily: FONT.handLight, fontSize: 19, lineHeight: 22, marginRight: 8 },
  hint: { marginTop: 6, fontFamily: FONT.handLight, fontSize: 18, lineHeight: 22, textAlign: 'center' },
  credit: { marginTop: 8, fontFamily: FONT.sans, fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
