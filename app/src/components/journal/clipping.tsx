/**
 * The bird's photo as a newspaper clipping that someone balled up and smoothed out again.
 * Once a day per bird it starts as a ball and opens up; holding it does that again.
 * Tapping it opens the photo full screen.
 * Each day gets its own scissor cuts and its own creases.
 *
 * React Native has no clip-path, so the outline is made the other way round: the clipping is
 * drawn whole, and paper-coloured cover is laid over everything outside the outline. The page
 * behind it is plain paper, so you can't tell the difference. The shadow is clipped to fall
 * only outside the outline.
 */
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { type Focus } from '@/data/birds';

import { MaskingTape, useSvgId } from './bits';
import { FONT, hashStr, seeded, type Paper } from './paper';
import { Text } from './text';
import { previewVariant } from './preview-variant';
import { FocusImage } from '@/components/journal/focus-image';

const CREASES = [
  require('../../../assets/paper/crease-0.png'),
  require('../../../assets/paper/crease-1.png'),
  require('../../../assets/paper/crease-2.png'),
  require('../../../assets/paper/crease-3.png'),
];

/** Height of the clipping on the page. The outline is worked out for 280 and stretched, as in the mockup. */
export const SHEET_H = 300;
const OUTLINE_H = 280;
export const NEWSPRINT = '#EEE8DA';

/** The sheet's padding around the photo, and the two lines of caption under it. */
const PAD_X = 20;
const PAD_Y = 22 + 32;
/** How much taller than usual the clipping can get for a tall photo. */
const MAX_GROW = 130;

/**
 * The clipping's size on the page. A photo taller than the usual frame gets a taller clipping,
 * so the whole bird shows, but only as far as `maxH` allows: the clipping grows into empty space
 * on the page and never pushes anything else around.
 */
export function clippingBox(width: number, shape?: number, maxH = SHEET_H) {
  const w = Math.round(width * 0.75);
  const want = shape ? (w - PAD_X) * shape + PAD_Y : SHEET_H;
  const h = Math.round(Math.max(SHEET_H, Math.min(want, SHEET_H + MAX_GROW, maxH)));
  return { w, h };
}

export type Pt = [number, number];

/**
 * Three outlines with the same number of points, so one can morph into the next:
 * a lumpy ball, a half-opened sheet, and the flat clipping with slightly wandering scissor cuts.
 */
export function clippingShapes(seed: string, W: number, sheetH = SHEET_H): [Pt[], Pt[], Pt[]] {
  const H = OUTLINE_H * (sheetH / SHEET_H);
  const rand = seeded(hashStr(seed + '/clipping'));
  const PER = 14;
  const corners: Pt[] = [[0, 0], [W, 0], [W, H], [0, H]];
  const edge: { x: number; y: number; jx: number; jy: number }[] = [];
  let off = 0.8;
  for (let s = 0; s < 4; s++) {
    const [x0, y0] = corners[s]!;
    const [x1, y1] = corners[(s + 1) % 4]!;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / len;
    const uy = (y1 - y0) / len;
    for (let k = 0; k < PER; k++) {
      const t = k === 0 ? 0 : (k + (rand() - 0.5) * 0.5) / PER;
      off = Math.min(2.6, Math.max(0, off + (rand() - 0.5) * 1.2));
      const d = k === 0 ? rand() * 1.5 : off + (rand() < 0.06 ? 1.8 : 0);
      edge.push({ x: x0 + ux * len * t, y: y0 + uy * len * t, jx: -uy * d, jy: ux * d });
    }
  }
  const R = Math.min(W, H) * 0.28;
  const p1 = rand() * 6.28;
  const p2 = rand() * 6.28;
  // Percent of the sheet plus a few pixels, the way the mockup's clip-path points work.
  const at = (xp: number, xl: number, yp: number, yl: number): Pt => [(xp / 100) * W + xl, (yp / 100) * sheetH + yl];
  const ball: Pt[] = [];
  const half: Pt[] = [];
  const flat: Pt[] = [];
  const t = 0.58;
  for (const e of edge) {
    const a = Math.atan2(e.y - H / 2, e.x - W / 2);
    const r = R * (1 + 0.12 * Math.sin(3 * a + p1) + 0.07 * Math.sin(5 * a + p2) + (rand() - 0.5) * 0.1);
    const bx = r * Math.cos(a);
    const by = r * Math.sin(a);
    const xp = (e.x / W) * 100;
    const yp = (e.y / H) * 100;
    ball.push(at(50, bx, 50, by));
    half.push(at(50 + (xp - 50) * t, bx * (1 - t) + e.jx * t + (rand() - 0.5) * 16, 50 + (yp - 50) * t, by * (1 - t) + e.jy * t + (rand() - 0.5) * 16));
    flat.push(at(xp, e.jx, yp, e.jy));
  }
  return [ball, half, flat];
}

// Ball, half open, flat.
const STAGES = [
  { ty: 10, rot: -24, scale: 0.92, wrap: 0.86, crease: 1, shade: 1, tape: 0 },
  { ty: 4, rot: -9, scale: 0.97, wrap: 0, crease: 0.8, shade: 0.3, tape: 0 },
  { ty: 0, rot: -2, scale: 1, wrap: 0, crease: 0.14, shade: 0, tape: 1 },
] as const;
type StageKey = keyof (typeof STAGES)[number];

/** When it starts to open, and when it goes flat (ms). */
const STEPS = [550, 1300];
type Track = { dur: number; delay: number; ease: (t: number) => number };
const CSS_EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
const MOVE: Track = { dur: 800, delay: 0, ease: Easing.bezier(0.3, 1.3, 0.5, 1) };
const SHAPE: Track = { dur: 800, delay: 0, ease: Easing.bezier(0.2, 0.9, 0.3, 1) };
const FADE: Track = { dur: 700, delay: 0, ease: CSS_EASE };
const TAPE: Track = { dur: 300, delay: 500, ease: CSS_EASE };
const END = 1300 + 800 + 60;

/**
 * How much of each stage shows at time t, the way CSS transitions behave:
 * each new stage starts from wherever the previous move had got to.
 */
function weights(t: number, tr: Track, upTo = STEPS.length): number[] {
  for (let k = upTo - 1; k >= 0; k--) {
    const at = STEPS[k]!;
    if (t < at) continue;
    const from = weights(at, tr, k);
    const p = tr.ease(Math.min(1, Math.max(0, (t - at - tr.delay) / tr.dur)));
    return from.map((f, i) => f + ((i === k + 1 ? 1 : 0) - f) * p);
  }
  return [1, 0, 0];
}
const mix = (w: number[], key: StageKey) => w.reduce((sum, wi, i) => sum + wi * STAGES[i]![key], 0);

// Clippings that have already opened today, so coming back to the page doesn't replay it.
const opened = new Set<string>();

/** Newsprint text showing through on the outside of the ball. */
function Veil() {
  const lines = useSvgId('veil');
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <Pattern id={lines} width={52} height={4.2} patternUnits="userSpaceOnUse">
          <Rect width={44} height={1.4} fill="rgba(40,30,20,0.15)" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="#E9E2D3" />
      <Rect width="100%" height="100%" fill={`url(#${lines})`} />
    </Svg>
  );
}

function Halftone() {
  const id = useSvgId('dots');
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern id={id} width={3} height={3} patternUnits="userSpaceOnUse">
          <Circle cx={1.5} cy={1.5} r={0.75} fill="rgba(30,22,14,0.08)" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** Light from the top left over the ball. */
function Shade({ W, H }: { W: number; H: number }) {
  const id = useSvgId('shade');
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx={W / 2 - 24} cy={H / 2 - 28} r={96} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
          <Stop offset="0.42" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="1" stopColor="#2D2014" stopOpacity={0.24} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

export const toPath = (pts: Pt[], dx = 0, dy = 0) =>
  'M' + pts.map(([x, y]) => `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`).join(' L') + ' Z';

export function Clipping({
  date, birdId, width: W, height: SH = SHEET_H, photo, focus, caption, credit, paper, still, alt, onPress, captionRoom = 30,
}: {
  date: string;
  birdId: string;
  width: number;
  height?: number;
  photo?: number;
  focus?: Focus;
  caption: string;
  credit?: string;
  paper: Paper;
  still: boolean;
  alt: string;
  onPress: () => void;
  /** Room the caption leaves on its right for the buttons over that corner. */
  captionRoom?: number;
}) {
  const key = `${date}/${birdId}`;
  // Where the credit shows once the "i" is tapped (?credit=): 1 a strip over the photo, 2 in place of
  // the caption, 3 a paper tag above the "i".
  const creditLook = previewVariant('credit', 3);
  const [showCredit, setShowCredit] = useState(false);
  const [t, setT] = useState(() => (opened.has(key) ? END : 0));
  const raf = useRef(0);
  const clipId = useSvgId('outside');

  const run = useCallback(() => {
    cancelAnimationFrame(raf.current);
    opened.add(key);
    const start = Date.now();
    const tick = () => {
      const e = Date.now() - start;
      setT(Math.min(e, END));
      if (e < END) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [key]);

  const replay = () => {
    if (still) return;
    setT(0);
    run();
  };

  useEffect(() => {
    if (!still && !opened.has(key)) run();
    return () => cancelAnimationFrame(raf.current);
  }, [key, still, run]);
  // With Reduce Motion it is simply flat.
  const at = still ? END : t;
  const settled = at >= END;
  // Android holds on to the first clip shape it's given, which left the ball's shadow mask over
  // the flat photo. So it waits for the paper to lie flat, then draws the shadow from scratch.
  const shadowed = settled || Platform.OS !== 'android';

  const shapes = useMemo(() => clippingShapes(date, W, SH), [date, W, SH]);
  const crease = useMemo(() => {
    const h = hashStr(date + '/creases');
    return { source: CREASES[h % CREASES.length], flip: (h >> 3) % 2 === 1 };
  }, [date]);

  const wm = weights(at, MOVE);
  const ws = weights(at, SHAPE);
  const wf = weights(at, FADE);
  const wt = weights(at, TAPE);
  const outline = shapes[0].map((_, i): Pt => [
    ws[0]! * shapes[0][i]![0] + ws[1]! * shapes[1][i]![0] + ws[2]! * shapes[2][i]![0],
    ws[0]! * shapes[0][i]![1] + ws[1]! * shapes[1][i]![1] + ws[2]! * shapes[2][i]![1],
  ]);
  const M = 14; // room around the sheet for its shadow
  const outer = (pad: number) => `M${-pad} ${-pad} H${W + pad} V${SH + pad} H${-pad} Z`;
  const inside = toPath(outline);
  const shadow = paper.dark ? 'rgba(0,0,0,0.32)' : 'rgba(59,42,26,0.10)';

  return (
    <View
      style={{
        width: W,
        height: SH,
        transform: [{ translateY: mix(wm, 'ty') }, { rotate: `${mix(wm, 'rot').toFixed(2)}deg` }, { scale: mix(wm, 'scale') }],
      }}>
      <Pressable
        onPress={onPress}
        onLongPress={replay}
        accessibilityRole="imagebutton"
        accessibilityLabel={`${alt}. ${caption}`}
        accessibilityHint="Opens the photo full screen"
        style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, styles.sheet]}>
          <View style={styles.photo}>
            {photo && <FocusImage source={photo} style={StyleSheet.absoluteFill} focus={focus} />}
            {/* Newsprint takes the colour out of a photo and warms it. */}
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(176,136,80,0.07)' }]} />
            <Halftone />
            {credit && settled && (
              <>
                {showCredit && creditLook === 3 && (
                  <View style={[styles.creditTag, { maxWidth: W - 44, boxShadow: `0 3px 8px ${paper.shadowStrong}` }]}>
                    <Text maxFontSizeMultiplier={1.3} style={styles.creditTagText}>Photo: {credit}</Text>
                  </View>
                )}
                {/* The photo's credit, behind a small "i" on the photo's corner. */}
                <Pressable
                  onPress={() => setShowCredit((v) => !v)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={showCredit ? 'Hide photo credit' : `Photo credit: ${credit}`}
                  style={[styles.info, showCredit && { backgroundColor: '#27221C' }]}>
                  <Text maxFontSizeMultiplier={1} style={[styles.infoText, showCredit && { color: '#FFFFFF' }]}>i</Text>
                </Pressable>
              </>
            )}
            {credit && showCredit && creditLook === 1 && (
              <View style={styles.creditStrip}>
                <Text maxFontSizeMultiplier={1.3} style={styles.creditStripText}>Photo: {credit}</Text>
              </View>
            )}
          </View>
          <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={[styles.caption, { paddingRight: captionRoom }]}>
            {credit && showCredit && creditLook === 2 ? <Text style={{ fontFamily: FONT.news }}>Photo: {credit}</Text> : caption}
          </Text>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: mix(wf, 'wrap') }]}>
            <Veil />
          </View>
          <Image
            source={crease.source}
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { opacity: mix(wf, 'crease'), transform: [{ scaleX: crease.flip ? -1 : 1 }] }]}
            contentFit="fill"
          />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: mix(wf, 'shade') }]}>
            <Shade W={W} H={SH} />
          </View>
          {paper.dark && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: paper.paperDim }]} />}
        </View>
        <Svg
          key={settled ? 'flat' : 'moving'}
          pointerEvents="none"
          style={{ position: 'absolute', left: -M, top: -M }}
          width={W + 2 * M}
          height={SH + 2 * M}
          viewBox={`${-M} ${-M} ${W + 2 * M} ${SH + 2 * M}`}>
          <Defs>
            <ClipPath id={clipId}>
              <Path d={`${outer(M)} ${inside}`} clipRule="evenodd" />
            </ClipPath>
          </Defs>
          <Path d={`${outer(1)} ${inside}`} fill={paper.paper} fillRule="evenodd" />
          {shadowed && (
            <G clipPath={`url(#${clipId})`}>
              <Path d={toPath(outline, 0, 7)} fill={shadow} opacity={0.5} />
              <Path d={toPath(outline, 0, 4)} fill={shadow} opacity={0.8} />
              <Path d={toPath(outline, 0, 1.5)} fill={shadow} />
            </G>
          )}
          {/* A hairline where the scissors went, so pale photos still have an edge. */}
          <Path d={inside} fill="none" stroke="rgba(40,30,20,0.08)" strokeWidth={0.6} />
        </Svg>
      </Pressable>
      <MaskingTape color={paper.tape} style={{ top: -10, left: W / 2 - 40, opacity: mix(wt, 'tape') }} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: NEWSPRINT, paddingTop: 10, paddingHorizontal: 10, paddingBottom: 12, overflow: 'hidden' },
  photo: { flex: 1, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  // Stops short of the play button, which sits on this corner.
  caption: { marginTop: 6, paddingRight: 30, fontFamily: FONT.newsItalic, fontSize: 11, lineHeight: 13, color: '#27221C' },
  info: { position: 'absolute', zIndex: 2, left: 6, bottom: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(250,246,236,0.88)', alignItems: 'center', justifyContent: 'center' },
  infoText: { color: '#27221C', fontFamily: FONT.serifItalic, fontSize: 15, lineHeight: 18 },
  creditStrip: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 6, paddingLeft: 34, paddingRight: 10, backgroundColor: 'rgba(20,16,12,0.74)' },
  creditStripText: { color: '#FFFFFF', fontFamily: FONT.sans, fontSize: 11, lineHeight: 14 },
  creditTag: { position: 'absolute', left: 6, bottom: 34, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#FBF6EA', transform: [{ rotate: '-1.5deg' }] },
  creditTagText: { color: '#27221C', fontFamily: FONT.sans, fontSize: 11, lineHeight: 14 },
});
