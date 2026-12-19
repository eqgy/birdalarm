/**
 * The app's name, where you come across it: signed at the bottom of the pages, and as a
 * dictionary entry for "warble" in Settings.
 *
 * The signature is the logo with a handwritten line under it. When you scroll to the end of a
 * page the logo drops in with a little bounce, then stays (see page-end.tsx for when). Its rays
 * answer the scrolling (see logo-rays.ts).
 *
 * The logo sits on a scrap of paper taped into the page. Three scraps to compare with ?scrap=1|2|3
 * on the web (1 by default):
 *   1 a torn strip of the card stock, taped at the top, the line written on the page under it
 *   2 a square of kraft paper with a tape corner, the line written on the scrap itself
 *   3 a ticket stub with a dashed edge, tilted the other way
 */
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import Svg, { Path } from 'react-native-svg';

import { Dots, MaskingTape } from './bits';
import { previewVariant } from './preview-variant';
import { Logo, LOGO_W, RAY_ROOM } from './logo';
import { useRays } from './logo-rays';
import { useReduceMotion } from './motion';
import { usePageEnd } from './page-end';
import { FONT, type Paper } from './paper';
import { Text } from './text';

const NATIVE = Platform.OS !== 'web';
/** How far above its place the logo starts, and how long the drop and bounce take. */
const DROP = 56;
const DROP_MS = 450;
const SCRAP = previewVariant('scrap', 1);

/** A ragged edge along the top or bottom of a scrap, the way paper tears. */
function TornEdge({ width, color, flip }: { width: number; color: string; flip?: boolean }) {
  const h = 7;
  let d = `M0 ${h}`;
  for (let x = 0, i = 0; x <= width; x += 6, i++) d += ` L${x} ${((i * 7919) % 5) + (i % 3)}`;
  d += ` L${width} ${h} Z`;
  return (
    <View style={{ transform: flip ? undefined : [{ scaleY: -1 }] }}>
      <Svg width={width} height={h}>
        <Path d={d} fill={color} />
      </Svg>
    </View>
  );
}

/** The paper the logo sits on. */
function Scrap({ paper, children, line }: { paper: Paper; children: React.ReactNode; line?: React.ReactNode }) {
  if (SCRAP === 2) {
    const kraft = paper.dark ? '#5A4634' : '#D9C3A0';
    return (
      <View style={[styles.kraft, { backgroundColor: kraft, boxShadow: `0 3px 10px ${paper.shadow}` }]}>
        <MaskingTape color={paper.tape} width={54} tilt="-38deg" style={{ top: -2, left: -16 }} />
        {children}
        {line}
      </View>
    );
  }
  if (SCRAP === 3) {
    return (
      <View style={{ alignItems: 'center', transform: [{ rotate: '2.2deg' }] }}>
        <View style={[styles.stub, { backgroundColor: paper.card, borderColor: paper.dash }]}>{children}</View>
      </View>
    );
  }
  const w = 168;
  return (
    <View style={{ width: w, transform: [{ rotate: '-1.8deg' }], filter: `drop-shadow(0 3px 6px ${paper.shadow})` }}>
      <TornEdge width={w} color={paper.card} flip />
      <View style={{ backgroundColor: paper.card, paddingTop: 16, paddingBottom: 8, alignItems: 'center', overflow: 'hidden' }}>
        <Dots color={paper.dot} />
        {children}
      </View>
      <TornEdge width={w} color={paper.card} />
      <MaskingTape color={paper.tape} width={62} tilt="3deg" style={{ top: -8, left: w / 2 - 31 }} />
    </View>
  );
}

/** The logo, its rays growing as you reach the end. Kept apart so only it redraws as you scroll. */
function SingingLogo({ paper, width }: { paper: Paper; width: number }) {
  const reduce = useReduceMotion();
  const { rays, drift } = useRays(!reduce);
  // Room above for the longest rays, taken back out of the layout so the spacing stays the same.
  const room = (RAY_ROOM * width) / LOGO_W;
  return (
    <View style={{ marginTop: -room }}>
      <Logo paper={paper} width={width} rays={rays} room={RAY_ROOM} drift={drift} />
    </View>
  );
}

/** The logo at the bottom of a page, with the page's handwritten line and, in Settings, the version. */
export function Signature({ paper, line, version }: { paper: Paper; line?: string; version?: string }) {
  const { reached, still } = usePageEnd();
  const reduce = useReduceMotion();
  const [drop] = useState(() => new Animated.Value(reached ? 1 : 0));

  useEffect(() => {
    if (!reached) {
      drop.setValue(0);
      return;
    }
    if (still || reduce) {
      drop.setValue(1);
      return;
    }
    drop.setValue(0);
    // Easing.bounce lands at 1 then hops back up twice, smaller each time.
    const anim = Animated.timing(drop, { toValue: 1, duration: DROP_MS, easing: Easing.bounce, useNativeDriver: NATIVE });
    anim.start();
    return () => anim.stop();
  }, [reached, still, reduce, drop]);

  const falling = {
    // The bounces never go back above three quarters, so it stays fully seen once it lands.
    opacity: drop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
    transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-DROP, 0] }) }],
  };
  // The writing shows up as the logo lands, rather than waiting there on its own.
  const writing = { opacity: drop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }) };

  return (
    <View style={styles.signature} accessible accessibilityLabel={['Warble Awake', line, version && `Version ${version}`].filter(Boolean).join('. ')}>
      <Animated.View style={falling}>
        <Scrap
          paper={paper}
          line={SCRAP === 2 && line ? <Text style={[styles.line, styles.onScrap, { color: paper.dark ? '#F6E7CF' : '#5B3A22' }]}>{line}</Text> : undefined}>
          <SingingLogo paper={paper} width={92} />
        </Scrap>
      </Animated.View>
      {line && SCRAP !== 2 && (
        <Animated.View style={writing}>
          <Text style={[styles.line, { color: paper.accent }]}>{line}</Text>
        </Animated.View>
      )}
      {version && <Text style={[styles.version, { color: paper.ink2 }]}>VERSION {version}</Text>}
    </View>
  );
}

/** A dictionary entry torn out and taped in. */
export function NameEntry({ paper }: { paper: Paper }) {
  return (
    <View
      style={[styles.entry, { backgroundColor: paper.card, boxShadow: `0 4px 12px ${paper.shadow}` }]}
      accessible
      accessibilityLabel="Warble, a verb: to sing softly with trills and runs, the way a songbird does.">
      <Dots color={paper.dot} />
      <MaskingTape color={paper.tape} width={72} tilt="-4deg" style={styles.tape} />
      <View style={styles.headword}>
        <Text style={[styles.word, { color: paper.ink }]}>war·ble</Text>
        <Text style={[styles.say, { color: paper.accent }]}>as in “warble awake”</Text>
      </View>
      <Text style={[styles.kind, { color: paper.ink2 }]}>verb</Text>
      <Text style={[styles.meaning, { color: paper.ink }]}>To sing softly with trills and runs, the way a songbird does.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  signature: { alignItems: 'center', marginTop: 36 },
  kraft: { alignItems: 'center', paddingTop: 22, paddingBottom: 14, paddingHorizontal: 18, maxWidth: 260, transform: [{ rotate: '-2deg' }] },
  onScrap: { marginTop: 8, fontSize: 20, lineHeight: 23, transform: [] },
  stub: { paddingTop: 18, paddingBottom: 10, paddingHorizontal: 26, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 4 },
  line: { marginTop: 10, maxWidth: 290, fontFamily: FONT.hand, fontSize: 23, lineHeight: 26, textAlign: 'center', transform: [{ rotate: '-1.5deg' }] },
  version: { marginTop: 12, fontFamily: FONT.mono, fontSize: 10, lineHeight: 13, letterSpacing: 1.4 },
  entry: { marginTop: 30, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 16, transform: [{ rotate: '-1deg' }] },
  tape: { top: -11, left: '50%', marginLeft: -36 },
  headword: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
  word: { fontFamily: FONT.serif, fontSize: 30, lineHeight: 38 },
  say: { fontFamily: FONT.hand, fontSize: 24, lineHeight: 28 },
  kind: { fontFamily: FONT.serifItalic, fontSize: 14, lineHeight: 20 },
  meaning: { marginTop: 8, fontFamily: FONT.serif, fontSize: 18, lineHeight: 25 },
});
