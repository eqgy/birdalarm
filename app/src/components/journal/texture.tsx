/**
 * The texture on the page behind everything. There are three to try for now, with a button
 * floating over the app to flip between them; once one is picked, the others and the button go.
 */
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { useStore } from '@/state/store';

import { LabelTape, useSvgId } from './bits';
import type { Paper } from './paper';

// Both are black ink on nothing, tinted to suit light or dark paper.
const GRAIN = require('../../../assets/paper/grain.png');
const CREASE = require('../../../assets/paper/crease-1.png');

export const TEXTURES = [
  { id: 'grain', tape: 'TEXTURE 1', name: 'recycled paper' },
  { id: 'graph', tape: 'TEXTURE 2', name: 'graph paper' },
  { id: 'crumple', tape: 'TEXTURE 3', name: 'crumpled paper' },
  { id: 'none', tape: 'NO TEXTURE', name: 'plain' },
];

function Graph({ paper, width, height }: { paper: Paper; width: number; height: number }) {
  const id = useSvgId('graph');
  const line = paper.dark ? 'rgba(255,240,220,0.075)' : 'rgba(59,42,26,0.095)';
  return (
    <Svg width={width} height={height}>
      <Defs>
        <Pattern id={id} width={22} height={22} patternUnits="userSpaceOnUse">
          <Path d="M0 0.5 H22 M0.5 0 V22" stroke={line} strokeWidth={1} />
        </Pattern>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id})`} />
    </Svg>
  );
}

/** How often each texture repeats, in points. */
const GRAIN_TILE = 300;
const GRAPH_TILE = 22;

/**
 * Fills its parent with the chosen texture, lined up with the screen: `offset` is how far down
 * the screen the parent starts, so solid strips like the top bar match the page around them.
 * Give `height` for a thin parent, so only that much gets drawn.
 */
export function PaperTexture({ paper, offset = 0, height }: { paper: Paper; offset?: number; height?: number }) {
  const { settings } = useStore();
  const screen = useWindowDimensions();
  const { width } = screen;
  const ink = paper.dark ? '#FFF1DC' : '#3B2A1A';
  // A repeating texture only needs to start at the nearest repeat above the parent.
  const tiled = (tile: number) => ({ top: -(offset % tile), height: (height ?? screen.height) + tile });
  const grain = tiled(GRAIN_TILE);
  const graph = tiled(GRAPH_TILE);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {settings.texture === 'grain' && (
        <Image source={GRAIN} resizeMode="repeat" tintColor={ink} style={{ position: 'absolute', left: 0, width, ...grain, opacity: paper.dark ? 0.28 : 0.6 }} />
      )}
      {settings.texture === 'graph' && (
        <View style={{ position: 'absolute', left: 0, top: graph.top }}>
          <Graph paper={paper} width={width} height={graph.height} />
        </View>
      )}
      {settings.texture === 'crumple' && (
        // One sheet the size of the screen, not a repeat.
        <Image source={CREASE} resizeMode="stretch" tintColor={ink} style={{ position: 'absolute', left: 0, top: -offset, width, height: screen.height, opacity: paper.dark ? 0.1 : 0.2 }} />
      )}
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

/** Temporary: tap to see the next texture. Blue so it doesn't look like part of the design. */
export function TextureSwitcher() {
  const { ready, settings, update } = useStore();
  const insets = useSafeAreaInsets();
  if (!ready) return null;
  const i = Math.max(0, TEXTURES.findIndex((t) => t.id === settings.texture));
  const next = TEXTURES[(i + 1) % TEXTURES.length]!;
  return (
    // Beside the Latin name on Today, where there's nothing to cover.
    <View style={{ position: 'absolute', right: 6, top: insets.top + 488 }}>
      <LabelTape
        color="#1D6FE0"
        ink="#FFFFFF"
        height={36}
        size={12}
        label={`${TEXTURES[i]!.tape} ›`}
        accessibilityLabel={`Background: ${TEXTURES[i]!.name}. Tap for the next one`}
        onPress={() => update({ texture: next.id })}
      />
    </View>
  );
}
