/**
 * Where a bird lives, as a map made of dots: one per square of land, drawn a little unevenly, like
 * a stippled pen drawing. Solid dots are where it stays all year; rings are where it comes for the
 * summer (the bird's color) or the winter (grey). Tap the map to mark where you live: your spot is
 * circled in pen, and the matching line in the key gets circled too.
 * The data is made by pipeline/make_range_maps.py and ships with the app, so no connection is needed.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import MAPS from '@/data/range-maps.json';
import { useStore } from '@/state/store';

import { Hand } from './bits';
import { FONT, seeded, type Paper } from './paper';
import { Text } from './text';

type GridName = keyof typeof MAPS.grids;
const RANGES = MAPS.birds as Record<string, { grid: string; seasons: string }>;

// Each square's number is a sum: 1 summer, 2 winter, 4 passing through in spring or autumn.
// Passing through is drawn as plain land: the map only says where a bird stays.
type Kind = 'year' | 'summer' | 'winter';
const kindOf = (n: number): Kind | undefined => ((n & 3) === 3 ? 'year' : (n & 3) === 1 ? 'summer' : (n & 3) === 2 ? 'winter' : undefined);
const LABELS: Record<Kind, string> = { year: 'all year', summer: 'summer', winter: 'winter' };

/** A circle as part of a path, so hundreds of dots draw as one shape. */
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** A circle drawn with a pen: it doesn't quite close, and wanders a little. */
function penCircle(x: number, y: number, r: number, seed: number) {
  const rand = seeded(seed);
  const start = rand() * Math.PI * 2;
  const wobble = 0.05 + rand() * 0.04;
  const phase = rand() * 6;
  const steps = 40;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + t * Math.PI * 2 * 1.12;
    // It starts a little inside and finishes a little outside, as a loop does.
    const rr = r * (0.94 + t * 0.12 + wobble * Math.sin(a * 2 + phase));
    d += `${i ? 'L' : 'M'}${(x + rr * Math.cos(a) * 1.06).toFixed(1)} ${(y + rr * Math.sin(a) * 0.94).toFixed(1)}`;
  }
  return d;
}

export function RangeMap({ birdId, name, paper, bg }: { birdId: string; name: string; paper: Paper; bg: string }) {
  const { settings, update } = useStore();
  const [width, setWidth] = useState(0);
  const range = RANGES[birdId];
  if (!range) return null;
  const grid = MAPS.grids[range.grid as GridName];

  const cell = width / grid.cols;
  const height = cell * grid.rows;

  // `seasons` has one digit per land square, in reading order.
  const land: { at: number; n: number; x: number; y: number; r: number }[] = [];
  for (let at = 0; at < grid.land.length; at++) {
    if (grid.land[at] !== '1') continue;
    // Each dot sits a little off its square and is a little different in size, the same way every time.
    const rand = seeded(at + 1);
    land.push({
      at,
      n: Number(range.seasons[land.length]),
      x: ((at % grid.cols) + 0.5 + (rand() - 0.5) * 0.24) * cell,
      y: (Math.floor(at / grid.cols) + 0.5 + (rand() - 0.5) * 0.24) * cell,
      r: 0.88 + rand() * 0.24,
    });
  }
  const has = (k: Kind) => land.some((s) => kindOf(s.n) === k);
  const shown = (['year', 'summer', 'winter'] as Kind[]).filter(has);
  const path = (match: (n: number) => boolean, r: number) => land.filter((s) => match(s.n)).map((s) => circle(s.x, s.y, r * s.r)).join('');

  const ink = paper.dark ? 'rgba(255,240,220,0.22)' : 'rgba(59,42,26,0.22)';
  const colors: Record<Kind, string> = { year: paper.accent, summer: paper.accent, winter: paper.ink2 };

  const home = settings.home?.grid === range.grid ? land.find((s) => s.at === settings.home!.at) : undefined;
  const homeKind = home ? kindOf(home.n) : undefined;
  const mark = (e: GestureResponderEvent) => {
    const touch = e.nativeEvent as unknown as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number };
    const x = touch.locationX ?? touch.offsetX;
    const y = touch.locationY ?? touch.offsetY;
    if (x === undefined || y === undefined) return;
    // The nearest land, so a tap just off the coast still counts.
    const far = (s: { x: number; y: number }) => (s.x - x) ** 2 + (s.y - y) ** 2;
    const best = land.reduce((a, b) => (far(b) < far(a) ? b : a));
    update({ home: { grid: range.grid, at: best.at } });
  };

  // "You are here", off to the side of the circle with an arrow, on whichever side has room.
  const R = Math.max(10, cell * 1.9);
  const LABEL_W = 92;
  let note: { left: number; top: number; arrow: string } | undefined;
  if (home) {
    const left = home.x > width / 2;
    const below = home.y < 40;
    const lx = Math.max(0, Math.min(width - LABEL_W, left ? home.x - R - 10 - LABEL_W : home.x + R + 10));
    const ly = below ? home.y + R + 8 : Math.max(0, home.y - R - 26);
    // The arrow runs from the end of the words to the edge of the circle, with a small head on it.
    const sx = left ? lx + LABEL_W + 2 : lx - 2;
    const sy = ly + 12;
    const ex = home.x + (left ? -1 : 1) * R * 0.85;
    const ey = home.y + (below ? R * 0.45 : -R * 0.45);
    const cx = (sx + ex) / 2;
    const cy = below ? sy - 2 : sy + 14;
    const angle = Math.atan2(ey - cy, ex - cx);
    const head = (turn: number) => `M${ex} ${ey}l${(-6 * Math.cos(angle + turn)).toFixed(1)} ${(-6 * Math.sin(angle + turn)).toFixed(1)}`;
    note = { left: lx, top: ly, arrow: `M${sx} ${sy}Q${cx} ${cy} ${ex} ${ey}${head(0.5)}${head(-0.5)}` };
  }

  const words = shown.map((k) => LABELS[k]).join(', ');

  return (
    <View style={{ marginTop: 22 }}>
      <Hand paper={paper}>on the map</Hand>
      <View style={{ marginTop: 10 }} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
        {width > 0 && (
          <Pressable
            onPress={mark}
            accessibilityRole="image"
            accessibilityLabel={`Map of where the ${name} lives: ${words}. Tap to mark where you live. It stays on your phone.`}
            style={{ width, height }}>
            {/* Touches go to the map as a whole, so they're measured from its corner. */}
            <View pointerEvents="none">
              <Svg width={width} height={height}>
                <Path d={path((n) => !kindOf(n), cell * 0.17)} fill={ink} />
                <Path d={path((n) => kindOf(n) === 'year', cell * 0.42)} fill={colors.year} />
                <Path d={path((n) => kindOf(n) === 'summer', cell * 0.36)} fill="none" stroke={colors.summer} strokeWidth={Math.max(1.2, cell * 0.2)} />
                <Path d={path((n) => kindOf(n) === 'winter', cell * 0.36)} fill="none" stroke={colors.winter} strokeWidth={Math.max(1.2, cell * 0.2)} />
                {home && note && (
                  <>
                    <Path d={penCircle(home.x, home.y, R, 7)} fill="none" stroke={paper.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                    <Path d={note.arrow} fill="none" stroke={paper.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                  </>
                )}
              </Svg>
              {note && <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.here, { left: note.left, top: note.top, width: LABEL_W, color: paper.ink, backgroundColor: bg }]}>you are here</Text>}
            </View>
          </Pressable>
        )}
      </View>
      <View style={styles.legend}>
        {shown.map((k) => (
          <View key={k} style={styles.key}>
            <Svg width={26} height={26} viewBox="0 0 26 26">
              {k === 'year' ? <Path d={circle(13, 13, 5)} fill={colors[k]} /> : <Path d={circle(13, 13, 4.4)} fill="none" stroke={colors[k]} strokeWidth={2.2} />}
              {homeKind === k && <Path d={penCircle(13, 13, 10.5, 11)} fill="none" stroke={paper.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />}
            </Svg>
            <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink }]}>{LABELS[k]}</Text>
          </View>
        ))}
      </View>
      {!home && <Text style={[styles.hint, { color: paper.ink2 }]}>tap the map to mark where you live</Text>}
      <Text style={[styles.credit, { color: paper.ink2 }]}>Sightings from eBird via GBIF, CC BY 4.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18, rowGap: 4, marginTop: 10 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  keyText: { fontFamily: FONT.handLight, fontSize: 19, lineHeight: 22 },
  here: { position: 'absolute', borderRadius: 6, fontFamily: FONT.hand, fontSize: 19, lineHeight: 22, textAlign: 'center', transform: [{ rotate: '-3deg' }] },
  hint: { marginTop: 4, fontFamily: FONT.handLight, fontSize: 18, lineHeight: 22, textAlign: 'center' },
  credit: { marginTop: 8, fontFamily: FONT.sans, fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
