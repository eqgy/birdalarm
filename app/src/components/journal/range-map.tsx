/**
 * Where a bird lives, as two little maps: one for summer, one for winter. Each square of land is
 * filled in where the bird is, so what changes between the two is the whole story: a robin is
 * across the north in summer and the south in winter; a chickadee is in the same place in both.
 * A bird that doesn't move gets one map, "all year".
 *
 * The squares are a quarter of a block of the folder's dot grid, and lined up with it, so every
 * dot sits where four squares meet. Tap a map to mark where you live: that square is outlined
 * on both. The data is made by pipeline/make_range_maps.py and ships with the app, so no
 * connection is needed.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import MAPS from '@/data/range-maps.json';
import { useStore } from '@/state/store';

import { DOT_GAP, Hand } from './bits';
import { FONT, type Paper } from './paper';
import { Text } from './text';

type GridName = keyof typeof MAPS.grids;
const RANGES = MAPS.birds as Record<string, { grid: string; seasons: string }>;

// Each land square's number is a sum: 1 summer, 2 winter, 4 passing through in spring or autumn.
// Passing through isn't drawn: the maps only say where a bird stays.
type Cat = 'Y' | 'S' | 'W' | '.';

/** One square on a map is a quarter of a block of the dot grid. */
const CELL = DOT_GAP / 2;
/** Space between two maps, and under a map for its name. */
const BETWEEN = 14;
/** The smallest a map can be before it's better to put the two above each other. */
const MIN_MAP = 120;

interface Blocks { bc: number; br: number; cat: (Cat | undefined)[] }

/** The map at the size it'll be drawn: `f` land squares across become one, and the odd one out takes after its neighbors. */
function blocksFor(birdId: string, f: number): Blocks {
  const range = RANGES[birdId]!;
  const grid = MAPS.grids[range.grid as GridName];
  const { cols, rows } = grid;
  const full: (number | undefined)[] = new Array(cols * rows);
  let k = 0;
  for (let i = 0; i < grid.land.length; i++) if (grid.land[i] === '1') full[i] = Number(range.seasons[k++]);
  const bc = Math.ceil(cols / f);
  const br = Math.ceil(rows / f);
  const cat: (Cat | undefined)[] = new Array(bc * br);
  for (let R = 0; R < br; R++) {
    for (let C = 0; C < bc; C++) {
      let y = 0, s = 0, w = 0, any = false;
      for (let dr = 0; dr < f; dr++) {
        for (let dc = 0; dc < f; dc++) {
          const r = R * f + dr, c = C * f + dc;
          if (r >= rows || c >= cols) continue;
          const n = full[r * cols + c];
          if (n === undefined) continue;
          any = true;
          const m = n & 3;
          if (m === 3) y++; else if (m === 1) s++; else if (m === 2) w++;
        }
      }
      if (!any) continue;
      cat[R * bc + C] = y + s + w === 0 ? '.' : y >= s && y >= w ? 'Y' : s >= w ? 'S' : 'W';
    }
  }
  // Sightings are patchy, so a lone summer square among winter-and-summer ones is noise. Each
  // square takes the most common season around it.
  const out = cat.slice();
  for (let R = 0; R < br; R++) {
    for (let C = 0; C < bc; C++) {
      const here = cat[R * bc + C];
      if (!here || here === '.') continue;
      const tally = { Y: 0, S: 0, W: 0 };
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = R + dr, c = C + dc;
          if (r < 0 || c < 0 || r >= br || c >= bc) continue;
          const n = cat[r * bc + c];
          if (n === 'Y' || n === 'S' || n === 'W') tally[n]++;
        }
      }
      let best: 'Y' | 'S' | 'W' = here;
      for (const key of ['Y', 'S', 'W'] as const) if (tally[key] > tally[best]) best = key;
      out[R * bc + C] = best;
    }
  }
  return { bc, br, cat: out };
}

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;

type Season = 'summer' | 'winter' | 'year';
const there = (c: Cat | undefined, season: Season) => (season === 'summer' ? c === 'Y' || c === 'S' : season === 'winter' ? c === 'Y' || c === 'W' : c === 'Y');

export function RangeMap({ birdId, name, paper }: { birdId: string; name: string; paper: Paper }) {
  const { settings, update } = useStore();
  const [wrap, setWrap] = useState<{ x: number; y: number; w: number }>();
  const [headH, setHeadH] = useState<number>();
  const range = RANGES[birdId];
  if (!range) return null;
  const grid = MAPS.grids[range.grid as GridName];

  // As crisp as will fit: every land square if the two maps fit side by side, else squares of
  // four, else the two maps one above the other.
  const room = wrap?.w ?? 0;
  const side = (f: number) => 2 * Math.ceil(grid.cols / f) * CELL + BETWEEN <= room;
  let f = 1, stacked = false;
  if (!side(1)) {
    if (side(2) && Math.ceil(grid.cols / 2) * CELL >= MIN_MAP) f = 2;
    else stacked = true;
  }
  const blocks = blocksFor(birdId, f);
  const mapW = blocks.bc * CELL;
  const mapH = blocks.br * CELL;

  // Whether the two seasons come out the same: then one map says it all.
  const sameBoth = blocks.cat.every((c) => there(c, 'summer') === there(c, 'winter'));
  const seasons: Season[] = sameBoth ? ['year'] : ['summer', 'winter'];

  // Line the squares up with the folder's dots, which are printed every 14 points from its corner.
  const ready = wrap && headH !== undefined && room > 0;
  const totalW = stacked || sameBoth ? mapW : 2 * mapW + BETWEEN;
  const topRaw = ready ? wrap.y + headH + 10 : 0;
  const snapY = (DOT_GAP - (topRaw % DOT_GAP)) % DOT_GAP;
  const baseX = ready ? (DOT_GAP - (wrap.x % DOT_GAP)) % DOT_GAP : 0;
  const left = ready ? baseX + DOT_GAP * Math.max(0, Math.floor((room - totalW - baseX) / 2 / DOT_GAP)) : 0;

  const land = paper.dark ? 'rgba(255,240,220,0.1)' : 'rgba(59,42,26,0.08)';
  const homeAt = settings.home?.grid === range.grid ? settings.home.at : undefined;
  const homeBlock = homeAt === undefined ? undefined : { c: Math.floor((homeAt % grid.cols) / f), r: Math.floor(Math.floor(homeAt / grid.cols) / f) };

  const mark = (e: GestureResponderEvent) => {
    const touch = e.nativeEvent as unknown as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
    const x = touch.locationX ?? touch.offsetX;
    const y = touch.locationY ?? touch.offsetY;
    if (x === undefined || y === undefined) return;
    // The nearest land, so a tap just off the coast still counts.
    let best: { c: number; r: number } | undefined;
    let bestD = Infinity;
    blocks.cat.forEach((c, i) => {
      if (!c) return;
      const bx = ((i % blocks.bc) + 0.5) * CELL, by = (Math.floor(i / blocks.bc) + 0.5) * CELL;
      const d = (bx - x) ** 2 + (by - y) ** 2;
      if (d < bestD) { bestD = d; best = { c: i % blocks.bc, r: Math.floor(i / blocks.bc) }; }
    });
    if (best) update({ home: { grid: range.grid, at: best.r * f * grid.cols + best.c * f } });
  };

  const base = blocks.cat.flatMap((c, i) => (c ? [rect((i % blocks.bc) * CELL + 0.4, Math.floor(i / blocks.bc) * CELL + 0.4, CELL - 0.8, CELL - 0.8)] : [])).join('');
  const fill = (season: Season) =>
    blocks.cat.flatMap((c, i) => (there(c, season) ? [rect((i % blocks.bc) * CELL - 0.1, Math.floor(i / blocks.bc) * CELL - 0.1, CELL + 0.2, CELL + 0.2)] : [])).join('');

  const words = sameBoth ? 'the same all year' : 'summer and winter';

  return (
    <View style={{ marginTop: 22 }} onLayout={(e) => setWrap({ x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y, w: e.nativeEvent.layout.width })}>
      <View onLayout={(e) => setHeadH(e.nativeEvent.layout.height)}>
        <Hand paper={paper}>on the map</Hand>
      </View>
      {ready && (
        <View
          style={{ marginTop: 10 + snapY, marginLeft: left, flexDirection: stacked ? 'column' : 'row', gap: BETWEEN, alignItems: 'flex-start' }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Map of where the ${name} lives, ${words}. Tap to mark where you live. It stays on your phone.`}>
          {seasons.map((season) => (
            <View key={season} style={{ width: mapW }}>
              <Pressable onPress={mark} style={{ width: mapW, height: mapH }}>
                {/* Touches go to the map as a whole, so they're measured from its corner. */}
                <View pointerEvents="none">
                  <Svg width={mapW} height={mapH}>
                    <Path d={base} fill={land} />
                    <Path d={fill(season)} fill={paper.accent} />
                    {homeBlock && (
                      <>
                        <Path d={rect(homeBlock.c * CELL - 1.5, homeBlock.r * CELL - 1.5, CELL + 3, CELL + 3)} fill="none" stroke={paper.card} strokeWidth={4.5} />
                        <Path d={rect(homeBlock.c * CELL - 0.5, homeBlock.r * CELL - 0.5, CELL + 1, CELL + 1)} fill="none" stroke={paper.ink} strokeWidth={2.2} />
                      </>
                    )}
                  </Svg>
                </View>
              </Pressable>
              <Text maxFontSizeMultiplier={1.3} style={[styles.cap, { color: paper.ink }]}>{season === 'year' ? 'all year' : season}</Text>
            </View>
          ))}
        </View>
      )}
      {homeBlock ? (
        <View style={styles.key}>
          <Svg width={16} height={16}>
            <Path d={rect(1, 1, 14, 14)} fill="none" stroke={paper.card} strokeWidth={4.5} />
            <Path d={rect(3.5, 3.5, 9, 9)} fill="none" stroke={paper.ink} strokeWidth={2.2} />
          </Svg>
          <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink }]}>you are here</Text>
        </View>
      ) : (
        <Text style={[styles.hint, { color: paper.ink2 }]}>{sameBoth ? 'tap the map to mark where you live' : 'tap a map to mark where you live'}</Text>
      )}
      <Text style={[styles.credit, { color: paper.ink2 }]}>Sightings from eBird via GBIF, CC BY 4.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cap: { marginTop: 6, textAlign: 'center', fontFamily: FONT.hand, fontSize: 21, lineHeight: 24 },
  key: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8 },
  keyText: { fontFamily: FONT.handLight, fontSize: 19, lineHeight: 22 },
  hint: { marginTop: 8, fontFamily: FONT.handLight, fontSize: 18, lineHeight: 22, textAlign: 'center' },
  credit: { marginTop: 8, fontFamily: FONT.sans, fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
