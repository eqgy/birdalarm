/** The recycled-paper texture on the page behind everything. */
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';

import type { Paper } from './paper';

// Flecks and fibres in black ink on nothing, tinted to suit light or dark paper.
const GRAIN = require('../../../assets/paper/grain.png');
/** How often it repeats, in points. */
const TILE = 300;

/**
 * Fills its parent with the texture, lined up with the screen: `offset` is how far down the
 * screen the parent starts, so solid strips like the top bar match the page around them.
 * Give `height` for a thin parent, so only that much gets drawn.
 */
export function PaperTexture({ paper, offset = 0, height }: { paper: Paper; offset?: number; height?: number }) {
  const screen = useWindowDimensions();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Image
        source={GRAIN}
        resizeMode="repeat"
        tintColor={paper.dark ? '#FFF1DC' : '#3B2A1A'}
        style={{
          position: 'absolute',
          left: 0,
          width: screen.width,
          // Starts at the nearest repeat above the parent.
          top: -(offset % TILE),
          height: (height ?? screen.height) + TILE,
          opacity: paper.dark ? 0.28 : 0.6,
        }}
      />
    </View>
  );
}

const FADE_H = 24;
const STEPS = 12;

/**
 * Content scrolling up fades into the page, texture and all. A plain colour gradient would
 * leave a visible line where the texture stopped, so this is thin strips of textured paper,
 * each more see-through than the one above. `offset` is how far down the screen it starts.
 */
export function PageFade({ paper, offset }: { paper: Paper; offset: number }) {
  const h = FADE_H / STEPS;
  return Array.from({ length: STEPS }, (_, i) => (
    <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: i * h, height: h, opacity: 1 - i / STEPS, backgroundColor: paper.paper }}>
      <PaperTexture paper={paper} offset={offset + i * h} height={h} />
    </View>
  ));
}
