/**
 * The app's name, where you come across it: signed at the bottom of the pages, and as a
 * dictionary entry for "warble" in Settings.
 *
 * The signature is the logo with a handwritten line under it. When you scroll to the end of a
 * page the logo drops in with a little bounce, then stays (see page-end.tsx for when). Its rays
 * answer the scrolling (see logo-rays.ts).
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Dots, MaskingTape } from './bits';
import { NameCollage } from './collage';
import { Logo, LOGO_W, RAY_ROOM } from './logo';
import { RAY_MODES, useRays, type RayMode } from './logo-rays';
import { useReduceMotion } from './motion';
import { usePageEnd } from './page-end';
import { FONT, type Paper } from './paper';
import { Text } from './text';

const NATIVE = Platform.OS !== 'web';
/** How far above its place the logo starts, and how long the drop and bounce take. */
const DROP = 56;
const DROP_MS = 450;

/**
 * Three ways to sign the page, to compare in the web preview with ?footer=mark, signed or taped.
 * mark: the logo on its own. signed: the logo over the cut-out name. taped: the logo on a card taped in.
 */
type Look = 'mark' | 'signed' | 'taped';
const LOOKS: Look[] = ['mark', 'signed', 'taped'];
// Read once, when the app loads: moving between pages drops the address's query.
const asked = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('footer') : null;
const LOOK: Look = LOOKS.find((l) => l === asked) ?? 'mark';

/**
 * How the rays answer the scrolling. To compare them: ?rays=rise, speed or wave in the web
 * preview, or, in a development copy of the app (Expo Go included), tap the logo to move to the next.
 */
const askedRays = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('rays') : null;
let rayMode: RayMode = RAY_MODES.find((m) => m === askedRays) ?? 'rise';
const rayWatchers = new Set<() => void>();
const nextRayMode = () => {
  rayMode = RAY_MODES[(RAY_MODES.indexOf(rayMode) + 1) % RAY_MODES.length]!;
  rayWatchers.forEach((fn) => fn());
};
const watchRayMode = (fn: () => void) => {
  rayWatchers.add(fn);
  return () => {
    rayWatchers.delete(fn);
  };
};

/** The logo, its rays moving with the scroll. Kept apart so only it redraws as you scroll. */
function SingingLogo({ paper, width }: { paper: Paper; width: number }) {
  const mode = useSyncExternalStore(watchRayMode, () => rayMode);
  const reduce = useReduceMotion();
  const rays = useRays(mode, !reduce);
  // Room above for the longest rays, taken back out of the layout so the spacing stays the same.
  const room = (RAY_ROOM * width) / LOGO_W;
  const logo = (
    <View style={{ marginTop: -room }}>
      <Logo paper={paper} width={width} rays={rays} room={RAY_ROOM} />
    </View>
  );
  if (!__DEV__) return logo;
  return (
    <Pressable onPress={nextRayMode} accessibilityLabel={`Rays: ${mode}. Tap for the next way`}>
      {logo}
      <Text style={[styles.devMode, { color: paper.ink2 }]}>rays: {mode} · tap</Text>
    </Pressable>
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

  const logo =
    LOOK === 'taped' ? (
      <View style={[styles.card, { backgroundColor: paper.card, boxShadow: `0 4px 12px ${paper.shadow}` }]}>
        <Dots color={paper.dot} />
        <MaskingTape color={paper.tape} width={58} tilt="3deg" style={styles.cardTape} />
        <SingingLogo paper={paper} width={84} />
      </View>
    ) : (
      <SingingLogo paper={paper} width={LOOK === 'signed' ? 76 : 92} />
    );

  return (
    <View style={styles.signature} accessible accessibilityLabel={['Warble Awake', line, version && `Version ${version}`].filter(Boolean).join('. ')}>
      <Animated.View style={falling}>{logo}</Animated.View>
      {LOOK === 'signed' && (
        <Animated.View style={[styles.name, writing]}>
          <NameCollage name="Warble Awake" seed="warble-awake" accent={paper.dayAccent} soft={paper.daySoft} width={170} dark={paper.dark} />
        </Animated.View>
      )}
      {line && (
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
  name: { marginTop: 10 },
  card: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10, transform: [{ rotate: '-2deg' }] },
  cardTape: { top: -10, left: '50%', marginLeft: -29 },
  line: { marginTop: 10, maxWidth: 290, fontFamily: FONT.hand, fontSize: 23, lineHeight: 26, textAlign: 'center', transform: [{ rotate: '-1.5deg' }] },
  devMode: { position: 'absolute', top: '100%', left: -40, right: -40, marginTop: 2, fontFamily: FONT.mono, fontSize: 9, lineHeight: 11, textAlign: 'center', opacity: 0.6 },
  version: { marginTop: 12, fontFamily: FONT.mono, fontSize: 10, lineHeight: 13, letterSpacing: 1.4 },
  entry: { marginTop: 30, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 16, transform: [{ rotate: '-1deg' }] },
  tape: { top: -11, left: '50%', marginLeft: -36 },
  headword: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
  word: { fontFamily: FONT.serif, fontSize: 30, lineHeight: 38 },
  say: { fontFamily: FONT.hand, fontSize: 24, lineHeight: 28 },
  kind: { fontFamily: FONT.serifItalic, fontSize: 14, lineHeight: 20 },
  meaning: { marginTop: 8, fontFamily: FONT.serif, fontSize: 18, lineHeight: 25 },
});
