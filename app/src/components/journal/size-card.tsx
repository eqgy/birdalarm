/**
 * "How big", as a card from a field guide: this bird's photo standing on a line beside a sparrow,
 * a robin and a crow, all drawn to the same scale, with lengths underneath.
 */

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { type Focus } from '@/data/birds';
import { useStore } from '@/state/store';

import { BirdFigure, figureSize, CROW, ROBIN, SPARROW, type FigureLook } from './bird-shapes';
import { previewVariant } from './preview-variant';
import { MaskingTape } from './bits';
import { FONT, type Paper } from './paper';
import { Text } from './text';
import { FocusImage } from '@/components/journal/focus-image';

// Typical length in cm for each size class, and how to say it in each measure.
const SIZES: Record<string, { cm: number; inches: string; metric: string }> = {
  'Smaller than a sparrow': { cm: 12, inches: 'under 6 in', metric: 'under 15 cm' },
  'About the size of a sparrow': { cm: 15, inches: 'about 6 in', metric: 'about 15 cm' },
  'Between a sparrow and a robin': { cm: 20, inches: '6 to 10 in', metric: '15 to 25 cm' },
  'About the size of a robin': { cm: 25, inches: 'about 10 in', metric: 'about 25 cm' },
  'Between a robin and a crow': { cm: 33, inches: '10 to 17 in', metric: '25 to 45 cm' },
  'About the size of a crow': { cm: 45, inches: 'about 17 in', metric: 'about 45 cm' },
  // Loons, cranes and turkeys are far bigger; drawn just bigger than the crow so the row still fits.
  'Bigger than a crow': { cm: 58, inches: 'over 17 in', metric: 'over 45 cm' },
};
const REFERENCES = [
  { name: 'Sparrow', cm: 15, shape: SPARROW, inches: 'about 6 in', metric: 'about 15 cm' },
  { name: 'Robin', cm: 25, shape: ROBIN, inches: 'about 10 in', metric: 'about 25 cm' },
  { name: 'Crow', cm: 45, shape: CROW, inches: 'about 17 in', metric: 'about 45 cm' },
];

/** Points per cm when there's room, and the narrowest a column can be and still fit its label. */
const SCALE = 3.5;

/** The comparison birds' look: 1 ink, 2 pencil outline (used), 3 paper cut-out, 4 stamp. ?sil=N in the web preview. */
const LOOKS: FigureLook[] = ['ink', 'outline', 'cutout', 'stamp'];
const COLUMN = 76;

export function SizeCard({ size, source, focus, paper }: { size: string; source?: number; focus?: Focus; paper: Paper }) {
  const metric = useStore().region === 'europe';
  const [width, setWidth] = useState(0);
  const own = SIZES[size];
  const look = LOOKS[previewVariant('sil', 2) - 1] ?? 'ink';
  if (!own) return null;

  const items = [
    ...REFERENCES.filter((r) => r.cm !== own.cm).map((r) => ({ ...r, self: false })),
    { name: 'This bird', cm: own.cm + 0.1, shape: undefined, inches: own.inches, metric: own.metric, self: true },
  ].sort((a, b) => a.cm - b.cm);
  const wide = (it: (typeof items)[number], k: number) =>
    Math.max(COLUMN, it.shape ? figureSize(it.shape, it.cm * k).width : it.cm * k + 4);
  // One scale for all of them, so they stay true to each other, small enough to fit the card.
  let k = SCALE;
  while (width && k > 1 && items.reduce((sum, it) => sum + wide(it, k), 0) > width) k -= 0.05;

  // With four in a row there's no room to say "about" under each one.
  const length = (it: (typeof items)[number]) => {
    const text = metric ? it.metric : it.inches;
    return items.length > 3 ? text.replace('about ', '') : text;
  };

  const others = items.filter((it) => !it.self).map((it) => it.name.toLowerCase());
  return (
    <View
      style={[styles.card, { backgroundColor: paper.card, boxShadow: `0 4px 14px ${paper.shadow}` }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${size}, ${metric ? own.metric : own.inches}. Drawn to scale beside a ${others.join(', a ')}.`}>
      <MaskingTape color={paper.tape} tilt="-3deg" style={styles.tape} />
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <View style={styles.row}>
              {items.map((it) => (
                <View key={it.name} style={{ width: wide(it, k), alignItems: 'center' }}>
                  {it.shape ? (
                    <BirdFigure
                      shape={it.shape}
                      length={it.cm * k}
                      look={look}
                      color={look === 'stamp' ? paper.accent : paper.ink2}
                      fill={paper.dark ? paper.place : paper.kraft}
                    />
                  ) : (
                    <View style={[styles.photo, { width: it.cm * k + 4, height: it.cm * k + 4, borderRadius: it.cm * k, borderColor: paper.accent }]}>
                      {source && <FocusImage source={source} style={{ flex: 1 }} focus={focus} />}
                    </View>
                  )}
                </View>
              ))}
            </View>
            {/* The ground they all stand on. */}
            <Svg width={width} height={10} style={styles.ground}>
              <Path
                d={`M0 5 Q ${width * 0.12} 3 ${width * 0.26} 5.5 T ${width * 0.52} 4.6 T ${width * 0.78} 5.4 T ${width} 4.6`}
                fill="none"
                stroke={paper.ink2}
                strokeWidth={1.8}
                strokeLinecap="round"
              />
            </Svg>
            <View style={[styles.row, { alignItems: 'flex-start' }]}>
              {items.map((it) => (
                <View key={it.name} style={{ width: wide(it, k), alignItems: 'center' }}>
                  <Text maxFontSizeMultiplier={1.15} style={[styles.name, { color: it.self ? paper.ink : paper.ink2 }]}>{it.name.toUpperCase()}</Text>
                  <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={[styles.length, { color: paper.accent }]}>
                    {length(it)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 22, marginHorizontal: -8, paddingTop: 22, paddingBottom: 10, paddingHorizontal: 6, transform: [{ rotate: '-0.8deg' }] },
  tape: { top: -11, left: '50%', marginLeft: -40 },
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  photo: { marginBottom: 3, borderWidth: 2, overflow: 'hidden' },
  ground: { marginTop: -5 },
  name: { fontFamily: FONT.mono, fontSize: 10, lineHeight: 13, letterSpacing: 1 },
  length: { fontFamily: FONT.hand, fontSize: 19, lineHeight: 22 },
});
