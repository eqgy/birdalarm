/**
 * The three folders at the bottom of the Today page: song, location and visual.
 *
 * Tabs you have scrolled past collect under the top bar the same way.
 * Until you scroll to a folder, its tab waits in a pile at the bottom of the screen, song at the
 * back (highest), visual at the front. Scrolling brings each one up into place; tapping a tab
 * jumps to it. Each folder's top sits a little crooked. The bodies stay straight and full width, since a
 * tall one tilted even a degree drifts sideways.
 *
 * The headers and bodies are siblings in the scroll view, so a folder's body covers the bottom
 * of its own tab's lip, and a folder still in the pile covers the one before it.
 */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Press } from '@/components/ui';
import { type Focus, focusOf } from '@/data/birds';

import { DashedRule, DOT_GAP, Dots, Hand, LabelTape, MaskingTape, Postmark, RubberStamp, TICKET_CREAM, TicketShape } from './bits';
import { FONT, ICONS, rgba, type Paper } from './paper';
import { RangeMap } from './range-map';
import { PaperTexture } from './texture';
import { FOLD, MARGIN } from './top-bar';
import { Text } from './text';
import { useScreen } from '@/components/journal/screen';

export const HEADER_H = 64;
export const PILE_STEP = 22;
/** How far below the top of a header its folder's edge starts; the tab stands above it. */
const LIP_TOP = 36;
/** How far a header is pulled up over the folder before it: well past its edge, so no page shows
 * under the crooked side. */
export const TUCK = LIP_TOP + 14;
const TILT = ['-1.1deg', '0.9deg', '-0.6deg'];
const TAB_W = [104, 116, 100];
const TAB_RADIUS: [number, number][] = [[16, 12], [12, 18], [14, 10]];
const LIP_RADIUS: [number, number][] = [[18, 22], [22, 16], [16, 20]];
const LABEL_TILT = ['-2.5deg', '1.5deg', '-1deg'];

/** Where each tab starts: first on the left margin, last on the right, the middle one between. */
function tabLefts(width: number, margin: number) {
  const left = [margin, 0, width - margin - TAB_W[2]!];
  left[1] = Math.round((left[0]! + TAB_W[0]! + left[2]!) / 2 - TAB_W[1]! / 2);
  return left;
}

/** Top of folder i's tab on screen while it waits in the pile. */
export const pileTop = (i: number, count: number, viewH: number, lift: number) =>
  viewH - HEADER_H - (count - 1 - i) * PILE_STEP - lift;

export function FolderHeader({
  index, count, label, bg, paper, width, margin, fold, lift, viewH, naturalY, scrollY, onPress,
}: {
  index: number;
  count: number;
  label: string;
  bg: string;
  paper: Paper;
  width: number;
  margin: number;
  fold: number;
  /** How far the pile sits above the bottom edge, clear of the home indicator. */
  lift: number;
  viewH: number;
  /** Where the header is in the page; undefined until it has been laid out. */
  naturalY?: number;
  scrollY: Animated.Value;
  onPress: () => void;
}) {
  // Sticky to the bottom: while the header would be below its place in the pile, hold it there.
  const limit = pileTop(index, count, viewH, lift);
  const start = (naturalY ?? 0) - limit;
  const stick =
    naturalY === undefined
      ? 0
      : scrollY.interpolate({ inputRange: [start - 10000, start], outputRange: [-10000, 0], extrapolateLeft: 'extend', extrapolateRight: 'clamp' });
  return (
    <Animated.View
      style={{ height: HEADER_H, marginTop: index ? -TUCK : 0, transform: [{ translateY: stick }, { rotate: TILT[index]! }], transformOrigin: '50% 100%' }}>
      <FolderTop index={index} label={label} bg={bg} paper={paper} width={width} margin={margin} fold={fold} lipBottom={-(18 + lift)} onPress={onPress} />
    </Animated.View>
  );
}

/**
 * A folder's top edge and its labelled tab. No shadow: a shadow cast up onto the folder above
 * reads as a gap between them.
 */
function FolderTop({ index, label, bg, paper, width, margin, fold, lipBottom, onPress, accessibilityLabel }: {
  index: number; label: string; bg: string; paper: Paper; width: number; margin: number; fold: number;
  lipBottom: number; onPress?: () => void; accessibilityLabel?: string;
}) {
  const [tl, tr] = TAB_RADIUS[index]!;
  const [ll, lr] = LIP_RADIUS[index]!;
  const lip = fold ? { borderTopLeftRadius: ll, borderTopRightRadius: lr } : { borderTopLeftRadius: 10, borderTopRightRadius: 10 };
  const tab = { borderTopLeftRadius: tl, borderTopRightRadius: tr };
  const words = (
    <>
      <View style={[StyleSheet.absoluteFill, tab, { overflow: 'hidden' }]}>
        <Dots color={paper.dot} />
      </View>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ alignSelf: 'stretch', textAlign: 'center', color: paper.ink, fontFamily: FONT.hand, fontSize: 24, lineHeight: 28, transform: [{ rotate: LABEL_TILT[index]! }] }}>{label}</Text>
    </>
  );
  return (
    <>
      <View style={[styles.lip, lip, { left: fold, right: fold, bottom: lipBottom, backgroundColor: bg }]}>
        <View style={[StyleSheet.absoluteFill, lip, { overflow: 'hidden' }]}>
          <Dots color={paper.dot} />
        </View>
      </View>
      <View style={[styles.tab, tab, { left: tabLefts(width, margin)[index], width: TAB_W[index], backgroundColor: bg }]}>
        {onPress ? (
          <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? `${label} folder`} hitSlop={6} style={[StyleSheet.absoluteFill, tab, styles.tabInner]}>
            {words}
          </Press>
        ) : (
          <View accessible accessibilityRole="header" style={[StyleSheet.absoluteFill, tab, styles.tabInner]}>
            {words}
          </View>
        )}
      </View>
    </>
  );
}

/**
 * The copy of a folder's tab that collects under the top bar, the way the tabs wait at the bottom.
 * It sits over the page, rides up with the real tab for the last stretch, then stays.
 */
export function PinnedFolder({ index, label, bg, paper, width, margin, fold, top, naturalY, scrollY, onPress }: {
  index: number; label: string; bg: string; paper: Paper; width: number; margin: number; fold: number;
  /** Where this tab comes to rest on screen. */
  top: number;
  naturalY?: number; scrollY: Animated.Value; onPress: () => void;
}) {
  if (naturalY === undefined) return null;
  const rest = naturalY - top;
  const translateY = scrollY.interpolate({
    inputRange: [rest - HEADER_H - 0.5, rest - HEADER_H, rest],
    outputRange: [-3000, HEADER_H, 0],
    extrapolate: 'clamp',
  });
  return (
    <>
    {/* Straight, like the folder it fades into. It starts up behind the tab: Android trims the
        bottom of the tab's crooked edge, and whatever scrolls under would show in the gap. */}
    <FolderFade bg={bg} paper={paper} fold={fold} top={top + HEADER_H - 14} bodyTop={naturalY + HEADER_H} rest={rest} scrollY={scrollY} />
    <Animated.View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, top, height: HEADER_H, transform: [{ translateY }, { rotate: TILT[index]! }], transformOrigin: '50% 100%' }}>
      {/* Plain paper behind the back folder, so the page doesn't show through beside its tab. */}
      {index === 0 && (
        <View style={{ position: 'absolute', left: -8, right: -8, top: -18, height: 66, backgroundColor: paper.paper }}>
          <PaperTexture paper={paper} offset={top - 18} height={66} />
        </View>
      )}
      {/* Neighbouring lips tilt opposite ways, so each reaches well under the next or the page peeks through at one end. */}
      <FolderTop index={index} label={label} bg={bg} paper={paper} width={width} margin={margin} fold={fold} lipBottom={-14} onPress={onPress} accessibilityLabel={`Back to ${label}`} />
    </Animated.View>
    </>
  );
}

const FADE_H = 72;
/** The top of the fade is solid, to cover the page right up to the tab's edge. */
const FADE_SOLID = 36;
const DOT_STRIPS = 12;

/**
 * Once a tab has come to rest, its folder fades out as it slides underneath. A smooth gradient
 * of the folder's colour does the fading, and since that would wipe out the dots too, they're
 * drawn back on top, in thin strips that get fainter as the gradient does.
 */
function FolderFade({ bg, paper, fold, top, bodyTop, rest, scrollY }: {
  bg: string; paper: Paper; fold: number;
  /** Where the fade starts on screen, and where the folder's body starts in the page. */
  top: number; bodyTop: number;
  rest: number; scrollY: Animated.Value;
}) {
  const shown = scrollY.interpolate({ inputRange: [rest, rest + 24], outputRange: [0, 1], extrapolate: 'clamp' });
  const h = FADE_H / DOT_STRIPS;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: fold, right: fold, top, height: FADE_H, opacity: shown }}>
      <LinearGradient colors={[bg, bg, rgba(bg, 0)]} locations={[0, FADE_SOLID / FADE_H, 1]} style={StyleSheet.absoluteFill} />
      {Array.from({ length: DOT_STRIPS }, (_, i) => {
        // The folder's dots are scrolling; these move with them so the two stay lined up.
        const from = bodyTop - (top + i * h);
        const shift = Animated.modulo(scrollY.interpolate({ inputRange: [0, 1], outputRange: [from, from - 1] }), DOT_GAP);
        const opacity = Math.min(1, (FADE_H - (i + 0.5) * h) / (FADE_H - FADE_SOLID));
        return (
          <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * h, height: h, overflow: 'hidden', opacity }}>
            <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: -DOT_GAP, height: h + 2 * DOT_GAP, transform: [{ translateY: shift }] }}>
              <Dots color={paper.dot} />
            </Animated.View>
          </View>
        );
      })}
    </Animated.View>
  );
}

export function FolderBody({ last, bg, paper, fold, pad, label, onHeight, children }: {
  last: boolean; bg: string; paper: Paper; fold: number; pad: number; label: string; onHeight?: (h: number) => void; children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityLabel={label}
      onLayout={(e) => onHeight?.(e.nativeEvent.layout.height)}
      style={{
        marginHorizontal: fold,
        paddingTop: 18,
        paddingHorizontal: pad,
        // The next folder's tab overlaps the end of this one, so there is no bare page between them.
        paddingBottom: last ? insets.bottom + 20 : TUCK + 28,
        // The last one runs to the bottom of the screen, however little is in it.
        flexGrow: last ? 1 : 0,
        backgroundColor: bg,
      }}>
      <Dots color={paper.dot} />
      {children}
    </View>
  );
}

/**
 * A folder that simply sits on a page, for the screens without a pile. `index` says where its
 * tab goes and which way it leans; each one after the first overlaps the one above.
 */
export function Folder({ index, last = false, label, bg, paper, children }: {
  index: number; last?: boolean; label: string; bg: string; paper: Paper; children: ReactNode;
}) {
  const { width } = useScreen();
  // There are three tab places; a fourth folder starts over at the left.
  const place = index % 3;
  return (
    <>
      <View style={{ height: HEADER_H, marginTop: index ? -TUCK : 0, transform: [{ rotate: TILT[place]! }], transformOrigin: '50% 100%' }}>
        <FolderTop index={place} label={label} bg={bg} paper={paper} width={width} margin={MARGIN} fold={FOLD} lipBottom={-18} />
      </View>
      <FolderBody last={last} bg={bg} paper={paper} fold={FOLD} pad={MARGIN - FOLD} label={`${label} folder`}>
        {children}
      </FolderBody>
    </>
  );
}

const P = (paper: Paper) => ({ color: paper.ink, fontFamily: FONT.sans, fontSize: 16, lineHeight: 24 });

/* ---------- song ---------- */

export interface Song {
  available: boolean;
  playing: boolean;
  progress: number;
  toggle: () => void;
  /** "Recorded by ... · XC... · CC BY-SA 4.0" */
  credit?: string;
}

export function PlayGlyph({ playing, color, size }: { playing: boolean; color: string; size: number }) {
  if (playing) {
    return (
      <View style={{ flexDirection: 'row', gap: size * 0.28 }}>
        <View style={{ width: size * 0.24, height: size * 0.9, borderRadius: 2, backgroundColor: color }} />
        <View style={{ width: size * 0.24, height: size * 0.9, borderRadius: 2, backgroundColor: color }} />
      </View>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="1.4 0 18 18">
      <Path d={ICONS.play} fill={color} />
    </Svg>
  );
}

/** A ticket to the song: play button, progress, credit, and a stub that says when it woke you. */
function Ticket({ song, paper, width, stub, name }: {
  song: Song; paper: Paper; width: number; name: string; stub: { big: string; small: string; top?: string; alarm: boolean };
}) {
  const grey = '#655D52';
  return (
    <View style={{ marginTop: 24, height: 80, transform: [{ rotate: '-1.4deg' }] }}>
      <TicketShape width={width} height={80} stub={70} shadow={paper.shadowStrong} cream={paper.dark ? '#E2DDD3' : TICKET_CREAM} />
      <View style={{ flexDirection: 'row', height: 80 }}>
        <View style={styles.ticketMain}>
          <Press
            disabled={!song.available}
            onPress={song.toggle}
            accessibilityLabel={song.available ? (song.playing ? 'Pause the song' : `Play the ${name}'s song`) : 'No recording yet'}
            style={[styles.ticketPlay, { backgroundColor: paper.dayAccent, opacity: song.available ? 1 : 0.4 }]}>
            <PlayGlyph playing={song.playing} color="#FFFFFF" size={16} />
          </Press>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text maxFontSizeMultiplier={1.15} style={[styles.mono, { color: grey, fontSize: 9, lineHeight: 11, letterSpacing: 1.6 }]}>ADMIT ONE</Text>
            <View style={styles.track}>
              <View style={{ height: 3, borderRadius: 2, width: `${Math.max(2, song.progress * 100)}%`, backgroundColor: paper.dayAccent }} />
            </View>
            <Text maxFontSizeMultiplier={1.15} numberOfLines={3} style={{ marginTop: 7, color: grey, fontFamily: FONT.sans, fontSize: 11.5, lineHeight: 14 }}>
              {song.credit ?? 'No recording for this bird yet'}
            </Text>
          </View>
        </View>
        <View style={styles.stub}>
          {stub.alarm ? (
            <Svg width={15} height={15} viewBox="0 0 24 24">
              <Path d={ICONS.alarm} fill="none" stroke={paper.dayAccent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : (
            <Text maxFontSizeMultiplier={1.15} style={[styles.mono, { color: grey, fontSize: 8, lineHeight: 10, letterSpacing: 1.2 }]}>{stub.top}</Text>
          )}
          <Text maxFontSizeMultiplier={1.15} style={{ marginTop: 2, color: '#1F1B16', fontFamily: FONT.serif, fontSize: 20, lineHeight: 22 }}>{stub.big}</Text>
          <Text maxFontSizeMultiplier={1.15} style={[styles.mono, { color: grey, fontSize: 8, lineHeight: 10, letterSpacing: 1.2 }]}>{stub.small}</Text>
        </View>
      </View>
    </View>
  );
}

export function SongPage({ paper, quote, listen, song, width, stub, name }: {
  paper: Paper; quote?: string; listen?: string; song: Song; width: number; name: string;
  stub: { big: string; small: string; top?: string; alarm: boolean };
}) {
  return (
    <>
      {quote && (
        <>
          <Hand paper={paper}>sounds like</Hand>
          <Text style={{ marginTop: 4, color: paper.ink, fontFamily: FONT.hand, fontSize: 36, lineHeight: 38 }}>{`“${quote}”`}</Text>
          <Svg width={150} height={10} viewBox="0 0 150 10" style={{ marginTop: 2 }}>
            <Path d="M2 6 C 30 2, 60 9, 95 5 S 135 3, 148 6" fill="none" stroke={paper.accent} strokeWidth={3} strokeLinecap="round" />
          </Svg>
        </>
      )}
      {listen && <Text style={[P(paper), { marginTop: quote ? 14 : 0 }]}>{listen}</Text>}
      <Ticket song={song} paper={paper} width={width} stub={stub} name={name} />
    </>
  );
}

/* ---------- location ---------- */

const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

function MonthDots({ months, paper, label }: { months: string; paper: Paper; label: string }) {
  const now = new Date().getMonth();
  return (
    <View style={{ marginTop: 10, flexDirection: 'row', gap: 2 }} accessible accessibilityLabel={label}>
      {MONTH_LETTERS.map((l, i) => {
        const lvl = months[i];
        return (
          <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 1.5,
                borderStyle: lvl === '0' ? 'dashed' : 'solid',
                borderColor: lvl === '0' ? paper.ink2 : paper.accent,
                backgroundColor: lvl === '2' ? paper.accent : lvl === '1' ? paper.soft : 'transparent',
              }}
            />
            <Text maxFontSizeMultiplier={1.15} style={{ color: i === now ? paper.ink : paper.ink2, fontFamily: FONT.sans, fontSize: 11, lineHeight: 14 }}>{l}</Text>
          </View>
        );
      })}
    </View>
  );
}

// Typical length in cm for each size class, and the three reference birds.
const SIZE_CM: Record<string, number> = {
  'Smaller than a sparrow': 12, 'About the size of a sparrow': 15, 'Between a sparrow and a robin': 20,
  'About the size of a robin': 25, 'Between a robin and a crow': 33, 'About the size of a crow': 45,
  // Loons, cranes and turkeys are far bigger; drawn just bigger than the crow so the row still fits.
  'Bigger than a crow': 58,
};
const REFERENCES = [{ name: 'Sparrow', cm: 15 }, { name: 'Robin', cm: 25 }, { name: 'Crow', cm: 45 }];

/** Circles sized by body length: sparrow, robin and crow outlines, with this bird's photo slotted in. */
function SizeScale({ size, source, focus, paper }: { size: string; source?: number; focus?: Focus; paper: Paper }) {
  const cm = SIZE_CM[size];
  if (!cm) return null;
  const px = (n: number) => n * 1.9;
  const items = [
    ...REFERENCES.filter((r) => r.cm !== cm).map((r) => ({ ...r, self: false })),
    { name: 'This bird', cm: cm + 0.1, self: true },
  ].sort((a, b) => a.cm - b.cm);
  return (
    <View style={styles.scale} accessibilityLabel={size}>
      {items.map((it) => (
        <View key={it.name} style={{ alignItems: 'center', gap: 6 }}>
          {it.self ? (
            <View style={{ width: px(it.cm) + 4, height: px(it.cm) + 4, borderRadius: px(it.cm), borderWidth: 2, borderColor: paper.accent, overflow: 'hidden' }}>
              {source && <Image source={source} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(focus)} />}
            </View>
          ) : (
            <View style={{ width: px(it.cm), height: px(it.cm), borderRadius: px(it.cm), borderWidth: 1.5, borderStyle: 'dashed', borderColor: paper.ink2 }} />
          )}
          <Text maxFontSizeMultiplier={1.15} style={{ color: it.self ? paper.ink : paper.ink2, fontFamily: FONT.mono, fontSize: 9, letterSpacing: 1 }}>{it.name.toUpperCase()}</Text>
        </View>
      ))}
    </View>
  );
}

export function LocationPage({ paper, folderBg, birdId, name, habitat, months, monthsLabel, season, size, photo, focus, postmark, stampDay, stampMonth }: {
  paper: Paper; folderBg: string; birdId: string; name: string; habitat?: string; months?: string; monthsLabel: string; season?: string;
  size?: string; photo?: number; focus?: Focus; postmark: string; stampDay: string; stampMonth: string;
}) {
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 22 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Hand paper={paper}>where</Hand>
          <Text style={[P(paper), { marginTop: 4 }]}>{habitat ?? 'Look and listen for it close to home, early in the morning.'}</Text>
        </View>
        {/* A postage stamp of the bird, franked with where and when you can find it. */}
        <View style={{ width: 84, height: 112, marginTop: 6, marginRight: 2 }}>
          <View
            style={{
              width: 84,
              height: 104,
              paddingTop: 4,
              paddingHorizontal: 4,
              borderWidth: 4,
              borderStyle: 'dotted',
              borderColor: folderBg,
              backgroundColor: paper.dark ? '#E2DDD3' : TICKET_CREAM,
              boxShadow: `0 2px 3px ${paper.shadowStrong}`,
              transform: [{ rotate: '4deg' }],
            }}>
            <View style={{ height: 66, backgroundColor: '#D9D1C0', overflow: 'hidden' }}>
              {photo && <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(focus)} />}
            </View>
            <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={[styles.mono, { marginTop: 4, color: '#27221C', fontSize: 6.5, lineHeight: 8, letterSpacing: 0.6, textAlign: 'center' }]}>
              {name.toUpperCase()}
            </Text>
          </View>
          <Postmark ring={postmark} day={stampDay} month={stampMonth} color={paper.accent} fill={paper.dark ? paper.accent : 'none'} ink={paper.dark ? paper.onAccent : paper.accent}
            style={{ position: 'absolute', left: -36, top: 54, opacity: 0.85, transform: [{ rotate: '-8deg' }] }} />
        </View>
      </View>
      <RangeMap birdId={birdId} name={name} paper={paper} bg={folderBg} />
      {months && (
        <>
          <Hand paper={paper} style={{ marginTop: 22 }}>when</Hand>
          <MonthDots months={months} paper={paper} label={monthsLabel} />
          {season && <Text style={{ marginTop: 12, color: paper.ink2, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22 }}>{season}</Text>}
        </>
      )}
      {size && (
        <>
          <Hand paper={paper} style={{ marginTop: 22 }}>how big</Hand>
          <Text style={{ marginTop: 4, color: paper.ink, fontFamily: FONT.serif, fontSize: 19, lineHeight: 26 }}>{size}</Text>
          <SizeScale size={size} source={photo} focus={focus} paper={paper} />
        </>
      )}
    </>
  );
}

/* ---------- visual ---------- */

function Snapshot({ source, focus, name, paper, onPress }: { source?: number; focus?: Focus; name: string; paper: Paper; onPress?: () => void }) {
  const body = (
    <>
      <View style={{ aspectRatio: 1, padding: 4, backgroundColor: paper.dark ? '#E2DDD3' : '#FFFFFF', boxShadow: `0 1px 3px ${paper.shadowStrong}` }}>
        <View style={{ flex: 1, backgroundColor: '#D9D1C0', overflow: 'hidden' }}>
          {source && <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(focus)} transition={300} />}
        </View>
      </View>
      <Text numberOfLines={2} style={{ marginTop: 6, color: paper.ink, fontFamily: FONT.sans, fontSize: 12, lineHeight: 16, textAlign: 'center', textDecorationLine: onPress ? 'underline' : 'none' }}>
        {name}
      </Text>
    </>
  );
  return onPress ? (
    <Press onPress={onPress} accessibilityRole="link" accessibilityLabel={`Open the ${name}`} style={{ flex: 1 }}>{body}</Press>
  ) : (
    <View style={{ flex: 1 }}>{body}</View>
  );
}

export interface Lookalike {
  name: string;
  tell: string;
  photo?: number;
  focus?: Focus;
  open?: () => void;
}

export interface Mate {
  id: string;
  name: string;
  photo?: number;
  focus?: Focus;
  open: () => void;
}

export function VisualPage({ paper, name, marks, plumage, photo, focus, lookalikes, family, mates, nameNote, onTree }: {
  paper: Paper; name: string; marks?: string[]; plumage?: string; photo?: number; focus?: Focus;
  lookalikes: Lookalike[]; family?: string; mates: Mate[]; nameNote?: string;
  /** Shows this bird and its lookalikes on the family tree. */
  onTree: () => void;
}) {
  return (
    <>
      {marks && marks.length > 0 && (
        <>
          <Hand paper={paper}>look for</Hand>
          {marks.map((m) => (
            <View key={m}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
                <Svg width={20} height={20} viewBox="0 0 20 20">
                  <Path d="M3 10 H 16 M 11 5 L 16 10 L 11 15" fill="none" stroke={paper.accent} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
                <Text style={{ flex: 1, color: paper.ink, fontFamily: FONT.sans, fontSize: 16, lineHeight: 22 }}>{m}</Text>
              </View>
              <DashedRule color={paper.dash} />
            </View>
          ))}
        </>
      )}
      {plumage && (
        <>
          <Hand paper={paper} style={{ marginTop: 22 }}>male, female and young</Hand>
          <Text style={[P(paper), { marginTop: 4 }]}>{plumage}</Text>
        </>
      )}
      {lookalikes.map((l, i) => (
        <View
          key={l.name}
          style={{
            marginTop: 34,
            marginHorizontal: 6,
            paddingTop: 18,
            paddingHorizontal: 16,
            paddingBottom: 16,
            backgroundColor: paper.card,
            boxShadow: `0 4px 12px ${paper.shadow}`,
            transform: [{ rotate: i % 2 ? '0.8deg' : '-1.2deg' }],
          }}>
          <MaskingTape color={paper.tape} width={76} tilt="-3deg" style={{ top: -11, left: '50%', marginLeft: -38 }} />
          {i === 0 && (
            <RubberStamp lines={['LOOK', 'ALIKE']} color={paper.accent} style={{ position: 'absolute', right: -6, top: -24, backgroundColor: paper.dark ? paper.card : 'transparent', transform: [{ rotate: '14deg' }] }} />
          )}
          <Hand paper={paper}>{"don't mix it up with"}</Hand>
          <Text style={{ marginTop: 4, color: paper.ink, fontFamily: FONT.serif, fontSize: 20, lineHeight: 26 }}>{l.name}</Text>
          <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Snapshot source={photo} focus={focus} name={name} paper={paper} />
            <Text style={{ color: paper.ink2, fontFamily: FONT.hand, fontSize: 20 }}>vs</Text>
            <Snapshot source={l.photo} focus={l.focus} name={l.name} paper={paper} onPress={l.open} />
          </View>
          <Text style={{ marginTop: 12, color: paper.ink, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22 }}>{l.tell}</Text>
        </View>
      ))}
      <View style={{ marginTop: 28, alignItems: 'center' }}>
        <LabelTape
          color={paper.dayAccent}
          ink="#FFFFFF"
          height={36}
          size={12}
          tilt="-1deg"
          label={lookalikes.length ? 'SEE THEM ON THE FAMILY TREE' : 'SEE IT ON THE FAMILY TREE'}
          onPress={onTree}
        />
      </View>
      {family && (
        <>
          <Hand paper={paper} style={{ marginTop: 30 }}>family</Hand>
          <Text style={{ marginTop: 4, color: paper.ink, fontFamily: FONT.serif, fontSize: 19, lineHeight: 26 }}>{family}</Text>
          {mates.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -12 }} contentContainerStyle={{ paddingHorizontal: 12, gap: 12 }}>
              {mates.map((m) => (
                <Press key={m.id} onPress={m.open} accessibilityRole="link" accessibilityLabel={`Open the ${m.name}`} style={{ width: 68, alignItems: 'center' }}>
                  <View style={{ width: 56, height: 56, borderRadius: 28, overflow: 'hidden', backgroundColor: '#D9D1C0', borderWidth: 2, borderColor: paper.card }}>
                    {m.photo && <Image source={m.photo} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(m.focus)} transition={300} />}
                  </View>
                  <Text numberOfLines={2} style={{ marginTop: 6, color: paper.ink, fontFamily: FONT.sans, fontSize: 12, lineHeight: 15, textAlign: 'center' }}>{m.name}</Text>
                </Press>
              ))}
            </ScrollView>
          )}
        </>
      )}
      {nameNote && (
        <>
          <Hand paper={paper} style={{ marginTop: 26 }}>the name</Hand>
          <Text style={[P(paper), { marginTop: 4 }]}>{nameNote}</Text>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  lip: { position: 'absolute', top: LIP_TOP },
  tab: { position: 'absolute', top: 0, height: 42 },
  tabInner: { alignItems: 'center', justifyContent: 'center' },
  mono: { fontFamily: FONT.mono },
  ticketMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 12 },
  ticketPlay: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  track: { marginTop: 9, height: 3, borderRadius: 2, backgroundColor: '#E3D9CB' },
  stub: { width: 70, alignItems: 'center', justifyContent: 'center' },
  scale: { marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingVertical: 8 },
});
