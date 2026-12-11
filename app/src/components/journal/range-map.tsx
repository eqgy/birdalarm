/**
 * Where a bird lives, as a map made of dots: one per square of land, coloured by the seasons the
 * bird is there. Tap the map to mark where you live and it tells you when to look for it.
 * The data is made by pipeline/make_range_maps.py and ships with the app, so no connection is needed.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import MAPS from '@/data/range-maps.json';
import { useStore } from '@/state/store';

import { Hand } from './bits';
import { FONT, type Paper } from './paper';
import { Text } from './text';

type GridName = keyof typeof MAPS.grids;
const RANGES = MAPS.birds as Record<string, { grid: string; seasons: string }>;

// Each square's number is a sum: 1 summer, 2 winter, 4 passing through in spring or autumn.
const KINDS = [
  { key: 'year', label: 'All year', light: '#7B4F9E', dark: '#B794D8', has: (n: number) => (n & 3) === 3 },
  { key: 'summer', label: 'Summer', light: '#D9661F', dark: '#F2975A', has: (n: number) => (n & 3) === 1 },
  { key: 'winter', label: 'Winter', light: '#2A6FB5', dark: '#7DB4EE', has: (n: number) => (n & 3) === 2 },
  { key: 'passing', label: 'Passing through', light: '#C99A12', dark: '#EBD070', has: (n: number) => n === 4 },
];

function nearby(n: number) {
  if ((n & 3) === 3) return 'Where you live, you can find it all year.';
  if (n & 1) return 'Where you live, it’s a summer bird. Listen for it in June and July.';
  if (n & 2) return 'Where you live, it’s a winter visitor. Look from December to February.';
  if (n) return 'Where you live, it only passes through, in spring or autumn.';
  return 'It isn’t usually found where you live.';
}

/** A filled circle as part of a path, so hundreds of dots draw as one shape. */
const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

export function RangeMap({ birdId, name, paper }: { birdId: string; name: string; paper: Paper }) {
  const { settings, update } = useStore();
  const [width, setWidth] = useState(0);
  const range = RANGES[birdId];
  if (!range) return null;
  const grid = MAPS.grids[range.grid as GridName];

  const cell = width / grid.cols;
  const height = cell * grid.rows;
  const centre = (i: number) => ({ x: ((i % grid.cols) + 0.5) * cell, y: (Math.floor(i / grid.cols) + 0.5) * cell });

  // `seasons` has one digit per land square, in reading order.
  const land: { at: number; n: number }[] = [];
  for (let at = 0; at < grid.land.length; at++) {
    if (grid.land[at] === '1') land.push({ at, n: Number(range.seasons[land.length]) });
  }
  const shown = KINDS.filter((k) => land.some((s) => k.has(s.n)));
  const path = (match: (n: number) => boolean, r: number) =>
    land.filter((s) => match(s.n)).map((s) => dot(centre(s.at).x, centre(s.at).y, r)).join('');

  const home = settings.home?.grid === range.grid ? land.find((s) => s.at === settings.home!.at) : undefined;
  const mark = (e: GestureResponderEvent) => {
    const touch = e.nativeEvent as unknown as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
    const x = touch.locationX ?? touch.offsetX;
    const y = touch.locationY ?? touch.offsetY;
    if (x === undefined || y === undefined) return;
    // The nearest land, so a tap just off the coast still counts.
    const far = (at: number) => (centre(at).x - x) ** 2 + (centre(at).y - y) ** 2;
    const best = land.reduce((a, b) => (far(b.at) < far(a.at) ? b : a));
    update({ home: { grid: range.grid, at: best.at } });
  };

  const words = shown.map((k) => k.label.toLowerCase()).join(', ');

  return (
    <>
      <Hand paper={paper} style={{ marginTop: 22 }}>on the map</Hand>
      <View style={[styles.card, { backgroundColor: paper.card, boxShadow: `0 3px 10px ${paper.shadow}` }]}>
        <View onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
          {width > 0 && (
            <Pressable
              onPress={mark}
              accessibilityRole="image"
              accessibilityLabel={`Map of where the ${name} lives, showing ${words}. Tap to mark where you live.`}
              style={{ width, height }}>
              {/* Touches go to the map as a whole, so they're measured from its corner. */}
              <View pointerEvents="none">
                <Svg width={width} height={height}>
                  <Path d={path((n) => n === 0 || !KINDS.some((k) => k.has(n)), cell * 0.2)} fill={paper.dark ? 'rgba(255,240,220,0.2)' : 'rgba(59,42,26,0.2)'} />
                  {shown.map((k) => (
                    <Path key={k.key} d={path(k.has, cell * 0.43)} fill={paper.dark ? k.dark : k.light} />
                  ))}
                  {home && (
                    <>
                      <Circle cx={centre(home.at).x} cy={centre(home.at).y} r={cell * 1.25} fill="none" stroke={paper.card} strokeWidth={5} />
                      <Circle cx={centre(home.at).x} cy={centre(home.at).y} r={cell * 1.25} fill="none" stroke={paper.ink} strokeWidth={2.2} />
                    </>
                  )}
                </Svg>
              </View>
            </Pressable>
          )}
        </View>
        <View style={styles.legend}>
          {shown.map((k) => (
            <View key={k.key} style={styles.key}>
              <View style={[styles.swatch, { backgroundColor: paper.dark ? k.dark : k.light }]} />
              <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink }]}>{k.label}</Text>
            </View>
          ))}
        </View>
      </View>
      {home ? (
        <Text accessibilityLiveRegion="polite" style={[styles.near, { color: paper.ink }]}>{nearby(home.n)}</Text>
      ) : (
        <Text style={[styles.hint, { color: paper.ink2 }]}>Tap the map where you live. It stays on your phone.</Text>
      )}
      <Text style={[styles.credit, { color: paper.ink2 }]}>Sightings from eBird via GBIF, CC BY 4.0</Text>
    </>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 10, padding: 10 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 6, marginTop: 10 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 11, height: 11, borderRadius: 6 },
  keyText: { fontFamily: FONT.sans, fontSize: 13, lineHeight: 17 },
  near: { marginTop: 12, fontFamily: FONT.serif, fontSize: 17, lineHeight: 24 },
  hint: { marginTop: 10, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  credit: { marginTop: 8, fontFamily: FONT.sans, fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
