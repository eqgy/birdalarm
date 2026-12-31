/**
 * First open, full screen: an intro, then one page each for when, snooze, reading and where, a
 * check that the alarm can show itself (Android), and the next alarm. Every page starts filled in,
 * so you can go straight through. Nothing is set on the phone, or asked of you, until Start, apart
 * from the Android permission page, which asks when you tap it.
 *
 * Three looks to compare, picked with ?setup=1|2|3 in the web preview (3 is the default; 0 is the older flow in
 * first-open.tsx). They share the pages and differ in the progress bar, the intro and the layout:
 *   1 Trail: the sparrow walking to sunrise, made to fit; centred handwriting.
 *   2 Stamps: a row of postage stamps inked as you go; left-aligned serif headings.
 *   3 Tape: a strip of masking tape that grows; each page is one taped card mid-screen.
 *
 * Spacing: 24 pt margins, the page's content centred in the height left between the progress bar
 * and the buttons, and one thing per page that leads.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, BackHandler, Easing, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import type { AlarmRule } from '@shared/types';

import { NEIGHBOURS, pad, twelveHour } from '@/components/first-open';
import { DayCircles, NextTicket, SNOOZE_OPTIONS, Stepper } from '@/components/journal/alarm-bits';
import { BirdFigure, figureSize, SPARROW } from '@/components/journal/bird-shapes';
import { Dots, LabelTape, MaskingTape } from '@/components/journal/bits';
import { NameCollage } from '@/components/journal/collage';
import { FocusImage } from '@/components/journal/focus-image';
import { useReduceMotion } from '@/components/journal/motion';
import { FONT, type Paper } from '@/components/journal/paper';
import { SideButtonChoice } from '@/components/journal/side-button';
import { previewRing, RingWarning } from '@/components/journal/ring-warning';
import { previewVariant } from '@/components/journal/preview-variant';
import { useScreen } from '@/components/journal/screen';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { photoFor, REGION_NAMES } from '@/data/birds';
import { missingChecks, ringChecksAvailable, useRingChecks } from '@/state/ring-checks';
import { useStore } from '@/state/store';

export type SetupLook = 1 | 2 | 3;

const MARGIN = 24;
type Step = 'intro' | 'when' | 'snooze' | 'reading' | 'where' | 'alerts' | 'done';
/** The steps the progress bar counts, with the word it shows for each. */
const NAMED: Partial<Record<Step, string>> = { when: 'when', snooze: 'snooze', reading: 'reading', where: 'where', alerts: 'alerts' };

export function SetupFlow({ look, onDone }: { look: SetupLook; onDone?: () => void }) {
  const { update } = useStore();
  const paper = useDayPaper();
  const insets = useSafeAreaInsets();
  const screen = useScreen();
  const width = Math.min(screen.width, 460) - 2 * MARGIN;
  // Android needs notifications and full-screen alerts to show a ringing alarm and its Stop button.
  const alerts = ringChecksAvailable || !!previewRing();
  const steps: Step[] = ['intro', 'when', 'snooze', 'reading', 'where', ...(alerts ? (['alerts'] as const) : []), 'done'];
  const counted = steps.filter((s) => NAMED[s]);
  // ?step=N in the web preview opens on page N.
  const [at, setAt] = useState(() => Math.min(previewVariant('step', 0), steps.length - 1));
  const step = steps[at]!;
  const nav = useRef<() => void>(() => {});

  // Android's back button goes back a page instead of leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!at) return false;
      nav.current();
      return true;
    });
    return () => sub.remove();
  }, [at]);

  const progress = NAMED[step] ? { index: counted.indexOf(step), count: counted.length, names: counted.map((s) => NAMED[s]!) } : undefined;
  const finish = () => {
    update({ regionConfirmed: true });
    onDone?.();
  };

  // The page on screen lags `at` while one card slides out and the next slides in.
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(at);
  const [fade] = useState(() => new Animated.Value(1));
  const [shift] = useState(() => new Animated.Value(0));
  const moving = useRef(false);
  const native = Platform.OS !== 'web';
  const go = (to: number) => {
    if (moving.current || to === at || to < 0 || to >= steps.length) return;
    const dir = to > at ? 1 : -1;
    setAt(to);
    if (reduce) {
      setShown(to);
      return;
    }
    moving.current = true;
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: native }),
      Animated.timing(shift, { toValue: -24 * dir, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]).start(() => {
      shift.setValue(32 * dir);
      setShown(to);
    });
  };
  // The new card slides in once it's on screen: started any earlier, the animation would move the
  // card that just left and the new one would stay invisible.
  useEffect(() => {
    if (!moving.current) return;
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      Animated.timing(shift, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ]).start(() => (moving.current = false));
  }, [shown, fade, shift, native]);
  const next = () => go(at + 1);
  const back = () => go(at - 1);
  useEffect(() => {
    nav.current = back;
  });

  const page = steps[shown]!;
  const label = page === 'intro' ? 'BEGIN' : page === 'done' ? 'START' : page === 'where' ? undefined : 'NEXT';
  const button = label && (
    <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="-1deg" height={50} size={15} minWidth={180} label={label} onPress={page === 'done' ? finish : next} />
  );
  // Where NEXT sits (?next=): 1 just under the card, 2 in a raised bar that never moves (the default),
  // 3 taped over the card's bottom edge.
  const place = previewVariant('next', 2);
  const carded = look === 3 && page !== 'intro';
  // Every card's top edge sits at the same height, so headings don't jump between pages.
  const pinTop = Math.round(Math.max(12, (screen.height - insets.top - 74) * 0.06));

  const body = (
    <>
      {page === 'intro' && <Intro look={look} paper={paper} width={width} />}
      {page === 'when' && <When look={look} paper={paper} />}
      {page === 'snooze' && <Snooze look={look} paper={paper} width={width} />}
      {page === 'reading' && <Reading look={look} paper={paper} />}
      {page === 'where' && <Where look={look} paper={paper} onChosen={next} />}
      {page === 'alerts' && <Alerts look={look} paper={paper} />}
      {page === 'done' && <Done look={look} paper={paper} width={width} />}
    </>
  );

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: paper.paper }]} accessibilityViewIsModal>
      <Dots color={paper.dot} />
      {/* Always the same height, so pages don't jump when the bar comes and goes. */}
      <View style={{ height: insets.top + 74, paddingTop: insets.top + 14, paddingHorizontal: MARGIN, alignItems: 'center' }}>
        {progress && (
          <View style={{ width }}>
            {look === 1 && <Trail {...progress} width={width} paper={paper} />}
            {look === 2 && <Stamps {...progress} paper={paper} />}
            {look === 3 && <TapeBar {...progress} width={width} paper={paper} />}
          </View>
        )}
      </View>
      {/* Keyed by page, so each one starts at its top. The intro is centred; the rest share a top edge. */}
      <ScrollView
        key={page}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={page === 'intro' ? styles.centred : { paddingTop: look === 3 ? pinTop + 12 : pinTop, paddingBottom: 24 }}>
        <Animated.View style={{ width, alignSelf: 'center', opacity: fade, transform: [{ translateX: shift }] }}>
          {carded ? <BigCard paper={paper} roomBelow={!!button && place === 3}>{body}</BigCard> : body}
          {button && place !== 2 && (
            <View style={{ alignItems: 'center', marginTop: carded && place === 3 ? -25 : 36, zIndex: 2 }}>{button}</View>
          )}
        </Animated.View>
      </ScrollView>
      <View style={[styles.foot, { width, paddingBottom: insets.bottom + (place === 2 ? Math.round(screen.height * 0.1) : 20) }]}>
        <View style={{ minWidth: 64 }}>
          {at > 0 && (
            <Press onPress={back} hitSlop={14} accessibilityRole="button" accessibilityLabel="Back">
              <Text style={[styles.back, { color: paper.ink2 }]}>back</Text>
            </Press>
          )}
        </View>
        {place === 2 && <View style={{ height: 50, justifyContent: 'center' }}>{button}</View>}
        <View style={{ minWidth: 64 }} />
      </View>
    </View>
  );
}

/* ---------- progress bars ---------- */

type ProgressProps = { index: number; count: number; names: string[] };

/** 1. The sparrow walks a dotted trail toward the rising sun, all inside the margins. */
function Trail({ index, count, names, width, paper }: ProgressProps & { width: number; paper: Paper }) {
  const sunR = 10;
  const sun = width - sunR - 12;
  const first = 10;
  const last = sun - 34;
  const xs = names.map((_, k) => first + ((last - first) * k) / Math.max(1, count - 1));
  const bird = figureSize(SPARROW, 36);
  const reduce = useReduceMotion();
  const [x] = useState(() => new Animated.Value(xs[index]! - bird.width / 2));
  useEffect(() => {
    const to = xs[index]! - bird.width / 2;
    if (reduce) x.setValue(to);
    else Animated.timing(x, { toValue: to, duration: 450, useNativeDriver: Platform.OS !== 'web' }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, width, reduce]);
  const y = 30;
  return (
    <View style={{ width, height: 56 }} accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${index + 1} of ${count}, ${names[index]}`}>
      <Svg width={width} height={44}>
        <Path d={`M${first} ${y} H${sun - sunR - 6}`} stroke={paper.ink2} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" />
        {xs.map((cx, k) => (k === index ? null : <Circle key={k} cx={cx} cy={y} r={5} fill={k < index ? paper.accent : paper.paper} stroke={k < index ? paper.accent : paper.ink2} strokeWidth={1.6} />))}
        <G stroke="#C98A1E" strokeWidth={2} strokeLinecap="round">
          {Array.from({ length: 5 }, (_, n) => {
            const a = Math.PI * (1 + (n + 1) / 6);
            return <Line key={n} x1={sun + (sunR + 3) * Math.cos(a)} y1={y + (sunR + 3) * Math.sin(a)} x2={sun + (sunR + 8) * Math.cos(a)} y2={y + (sunR + 8) * Math.sin(a)} />;
          })}
          <Path d={`M${sun - sunR} ${y}a${sunR} ${sunR} 0 0 1 ${2 * sunR} 0z`} fill="#E8B64A" />
        </G>
      </Svg>
      <Animated.View style={{ position: 'absolute', left: 0, top: y - bird.height + 1, transform: [{ translateX: x }] }}>
        <BirdFigure shape={SPARROW} length={36} color={paper.ink} />
      </Animated.View>
      {/* Only the page you're on is named, under its stop. */}
      <Text maxFontSizeMultiplier={1.15} style={[styles.trailName, { left: Math.min(Math.max(xs[index]! - 50, 0), width - 100), color: paper.ink }]}>
        {names[index]}
      </Text>
    </View>
  );
}

/** 2. A row of postage stamps: inked once done, outlined for the page you're on. */
function Stamps({ index, count, names, paper }: ProgressProps & { paper: Paper }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${index + 1} of ${count}, ${names[index]}`}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {names.map((n, k) => {
          const done = k < index;
          const here = k === index;
          return (
            <Svg key={n} width={26} height={30}>
              <Rect x={1.5} y={1.5} width={23} height={27} fill={done ? paper.accent : 'none'} stroke={done || here ? paper.accent : paper.dash} strokeWidth={here ? 2.4 : 1.6} strokeDasharray={done ? undefined : '2.5 2.5'} />
              {done && <Path d="M8 15.5l3.5 3.5 7-8" stroke={paper.onAccent} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            </Svg>
          );
        })}
      </View>
      <Text maxFontSizeMultiplier={1.15} style={[styles.stampLine, { color: paper.ink2 }]}>
        {`${index + 1} OF ${count} · ${names[index]!.toUpperCase()}`}
      </Text>
    </View>
  );
}

/** 3. A strip of masking tape across a faint ruled line, longer with each page. */
function TapeBar({ index, count, names, width, paper }: ProgressProps & { width: number; paper: Paper }) {
  const filled = Math.max(36, (width * (index + 1)) / count);
  const reduce = useReduceMotion();
  const [grow] = useState(() => new Animated.Value(filled));
  useEffect(() => {
    if (reduce) grow.setValue(filled);
    else Animated.timing(grow, { toValue: filled, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [filled, reduce, grow]);
  return (
    <View style={{ width, height: 52 }} accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${index + 1} of ${count}, ${names[index]}`}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 14, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: paper.dash }} />
      <Animated.View style={{ position: 'absolute', left: -4, top: 4, width: Animated.add(grow, 4), height: 22, backgroundColor: paper.tape, transform: [{ rotate: '-0.6deg' }] }} />
      <View style={styles.tapeLabels}>
        <Text maxFontSizeMultiplier={1.15} style={[styles.tapeStep, { color: paper.ink2 }]}>{`STEP ${index + 1} OF ${count}`}</Text>
        <Text maxFontSizeMultiplier={1.15} style={[styles.tapeName, { color: paper.ink }]}>{names[index]}</Text>
      </View>
    </View>
  );
}

/* ---------- shared bits ---------- */

/** The page's question. Looks 1 and 3: centred handwriting. Look 2: a left-aligned serif. */
function Heading({ look, paper, children, sub }: { look: SetupLook; paper: Paper; children: string; sub?: string }) {
  const left = look === 2;
  return (
    <View style={{ marginBottom: 28 }}>
      <Text
        maxFontSizeMultiplier={1.3}
        accessibilityRole="header"
        style={[left ? styles.serifHead : styles.handHead, { color: paper.ink, textAlign: left ? 'left' : 'center' }]}>
        {children}
      </Text>
      {sub && <Text style={[styles.sub, { color: paper.ink2, textAlign: left ? 'left' : 'center' }]}>{sub}</Text>}
    </View>
  );
}

/** Look 3: the page is one taped card. */
function BigCard({ paper, children, roomBelow }: { paper: Paper; children: ReactNode; roomBelow?: boolean }) {
  return (
    <View style={[styles.bigCard, roomBelow && { paddingBottom: 52 }, { backgroundColor: paper.card, boxShadow: `0 6px 20px ${paper.shadow}` }]}>
      <Dots color={paper.dot} />
      <MaskingTape color={paper.tape} tilt="-3deg" style={styles.cardTape} />
      {children}
    </View>
  );
}

/** Looks 1 and 2 put the controls on a small taped card; look 3 is already on one. */
function Panel({ look, paper, children }: { look: SetupLook; paper: Paper; children: ReactNode }) {
  if (look === 3) return <View>{children}</View>;
  return (
    <View style={[styles.panel, { backgroundColor: paper.card, boxShadow: `0 4px 14px ${paper.shadow}` }]}>
      <MaskingTape color={paper.tape} tilt="-3deg" style={styles.cardTape} />
      {children}
    </View>
  );
}

function useMainAlarm() {
  const { settings, updateRule } = useStore();
  const rule = settings.rules[0];
  return [rule, (patch: Partial<AlarmRule>) => rule && updateRule(rule.id, patch)] as const;
}

/* ---------- pages ---------- */

function Intro({ look, paper, width }: { look: SetupLook; paper: Paper; width: number }) {
  const cardinal = photoFor('northern-cardinal');
  if (look === 2) {
    return (
      <View>
        <View style={[styles.introStamp, { backgroundColor: paper.dark ? '#E2DDD3' : '#FBF6EA', boxShadow: `0 6px 18px ${paper.shadowStrong}` }]}>
          <View style={[styles.introStampPhoto, { borderColor: paper.dash }]}>
            {cardinal && <FocusImage source={cardinal.source} focus={cardinal.credit} style={StyleSheet.absoluteFill} />}
          </View>
          <Text style={styles.introStampName}>NORTHERN CARDINAL</Text>
        </View>
        <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={[styles.serifHead, { color: paper.ink, marginTop: 40 }]}>
          Wake up to a different bird every morning.
        </Text>
        <Text style={[styles.sub, { color: paper.ink2 }]}>Everyone nearby hears the same one. Setting up takes a minute.</Text>
      </View>
    );
  }
  if (look === 3) {
    return (
      <View style={{ alignItems: 'center' }}>
        <View accessible accessibilityRole="header" accessibilityLabel="Warble Awake">
          <NameCollage name="Warble Awake" seed="warble-awake" accent={paper.dayAccent} soft={paper.daySoft} width={Math.min(width, 320)} dark={paper.dark} />
        </View>
        <Text style={[styles.introLine, { color: paper.ink }]}>{'a different bird\nwakes you each morning'}</Text>
        <Text style={[styles.sub, { color: paper.ink2, textAlign: 'center' }]}>everyone nearby hears the same one</Text>
      </View>
    );
  }
  return (
    <View style={{ alignItems: 'center' }}>
      <BirdFigure shape={SPARROW} length={170} color={paper.ink} />
      <View style={[styles.wire, { backgroundColor: paper.ink2 }]} />
      <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={[styles.introTitle, { color: paper.ink }]}>warble awake</Text>
      <Text style={[styles.sub, { color: paper.ink2, textAlign: 'center' }]}>A different bird wakes you each morning,{'\n'}the same one for everyone nearby.</Text>
    </View>
  );
}

function When({ look, paper }: { look: SetupLook; paper: Paper }) {
  const [rule, set] = useMainAlarm();
  if (!rule) return null;
  const short = twelveHour();
  const toggleDay = (d: number) => set({ days: rule.days.includes(d) ? rule.days.filter((x) => x !== d) : [...rule.days, d].sort() });
  return (
    <>
      <Heading look={look} paper={paper} sub={rule.days.length ? 'You can add more alarms later.' : 'No days picked, so nothing will ring.'}>
        {look === 2 ? 'When should the birds wake you?' : 'when should the\nbirds wake you?'}
      </Heading>
      <Panel look={look} paper={paper}>
        <View style={styles.time}>
          <Stepper paper={paper} label="Hour" value={short ? String(rule.hour % 12 || 12) : pad(rule.hour)} onStep={(d) => set({ hour: (rule.hour + d + 24) % 24 })} />
          <Text maxFontSizeMultiplier={1.15} style={[styles.colon, { color: paper.ink2 }]}>:</Text>
          <Stepper paper={paper} label="Minute" value={pad(rule.minute)} onStep={(d) => set({ minute: (rule.minute + d * 5 + 60) % 60 })} />
          {short && (
            <Press
              onPress={() => set({ hour: (rule.hour + 12) % 24 })}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={rule.hour < 12 ? 'AM. Change to PM' : 'PM. Change to AM'}
              style={[styles.half, { borderColor: paper.dash }]}>
              <Text maxFontSizeMultiplier={1.15} style={[styles.halfText, { color: paper.ink }]}>{rule.hour < 12 ? 'AM' : 'PM'}</Text>
            </Press>
          )}
        </View>
        <DayCircles days={rule.days} onToggle={toggleDay} paper={paper} />
      </Panel>
    </>
  );
}

/** Snooze is about length only; there's no limit on how often. */
function Snooze({ look, paper, width }: { look: SetupLook; paper: Paper; width: number }) {
  const { settings, update } = useStore();
  const minutes = settings.snoozeMinutes;
  // Two by two, with room around each, so they never crowd the edges.
  const inner = look === 3 ? width - 48 : width - 40;
  const chip = Math.floor((inner - 16) / 2);
  return (
    <>
      <Heading look={look} paper={paper}>{look === 2 ? 'How long is a snooze?' : 'how long is\na snooze?'}</Heading>
      <Panel look={look} paper={paper}>
        <View style={styles.snoozeGrid}>
          {SNOOZE_OPTIONS.map((m) => {
            const on = minutes === m;
            return (
              <View key={m} style={{ width: chip, alignItems: 'center' }}>
                <LabelTape
                  color={on ? paper.dayAccent : paper.dash}
                  ink={on ? '#FFFFFF' : paper.ink}
                  light={!on}
                  height={46}
                  size={14}
                  minWidth={chip - 8}
                  label={m ? `${m} MIN` : 'NO SNOOZE'}
                  selected={on}
                  onPress={() => update({ snoozeMinutes: m })}
                />
              </View>
            );
          })}
        </View>
      </Panel>
      <Text style={[styles.note, { color: paper.ink2, textAlign: look === 2 ? 'left' : 'center' }]}>
        {minutes ? `The same bird sings again after ${minutes} minutes,\nas often as you like.` : 'Stop is the only button.'}
      </Text>
      {minutes > 0 && <SideButtonChoice paper={paper} snoozes={settings.stopSnoozes} onChange={(stopSnoozes) => update({ stopSnoozes })} width={inner} />}
    </>
  );
}

const READING = [
  { id: 'journal', label: 'JOURNAL', note: 'cut-out letters, handwriting' },
  { id: 'calm', label: 'ONE COLOR', note: 'same letters, black on cream' },
  { id: 'easy', label: 'EASY READ', note: 'one clear font' },
] as const;

/** Accessibility: how things are lettered. Text size and motion follow the phone's own settings. */
function Reading({ look, paper }: { look: SetupLook; paper: Paper }) {
  const { settings, update } = useStore();
  return (
    <>
      <Heading look={look} paper={paper}>{look === 2 ? 'How should it read?' : 'how should it read?'}</Heading>
      <View style={{ gap: 14 }}>
        {READING.map((opt) => {
          const on = settings.reading === opt.id;
          return (
            <Press
              key={opt.id}
              onPress={() => update({ reading: opt.id })}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${opt.label.toLowerCase()}: ${opt.note}`}
              style={[styles.reading, { backgroundColor: look === 3 ? paper.paper : paper.card, borderColor: on ? paper.accent : paper.line }]}>
              <View pointerEvents="none" style={{ flex: 1 }}>
                <NameCollage as={opt.id} name="Blue Jay" seed="blue-jay" accent={paper.dayAccent} soft={paper.daySoft} width={128} dark={paper.dark} />
                <Text style={[styles.readingNote, { color: paper.ink2 }]}>{opt.note}</Text>
              </View>
              <View style={[styles.radio, { borderColor: on ? paper.accent : paper.ink2 }]}>{on && <View style={[styles.radioDot, { backgroundColor: paper.accent }]} />}</View>
            </Press>
          );
        })}
      </View>
      <Text style={[styles.note, { color: paper.ink2, textAlign: look === 2 ? 'left' : 'center' }]}>
        Text follows your phone’s text size,{'\n'}and Reduce Motion stills the animations.
      </Text>
    </>
  );
}

function Where({ look, paper, onChosen }: { look: SetupLook; paper: Paper; onChosen: () => void }) {
  const { detectedRegion, update } = useStore();
  const here = detectedRegion ? REGION_NAMES[detectedRegion] : undefined;
  const neighbours = (detectedRegion && NEIGHBOURS[detectedRegion]) || [];
  const others = Object.entries(REGION_NAMES).filter(([id]) => id !== detectedRegion);
  const choose = (region: string) => {
    update({ region });
    onChosen();
  };
  const head = here ? (look === 2 ? `Are you in ${here}?` : `are you in\n${here}?`) : look === 2 ? 'Where do you wake up?' : 'where do you\nwake up?';
  return (
    <>
      <Heading look={look} paper={paper} sub="It decides which birds wake you.">{head}</Heading>
      {neighbours.length > 0 && (
        <View style={[styles.snaps, look === 2 && { justifyContent: 'flex-start' }]} accessible accessibilityLabel={`Birds near you: ${neighbours.map((n) => n.name).join(', ')}`}>
          {neighbours.map((n, i) => {
            const photo = photoFor(n.id);
            return (
              <View key={n.id} style={[styles.snap, { boxShadow: `0 4px 10px ${paper.shadowStrong}`, transform: [{ translateY: [6, -4, 6][i]! }, { rotate: ['-5deg', '2deg', '5deg'][i]! }] }]}>
                <View style={styles.snapPhoto}>{photo && <FocusImage source={photo.source} focus={photo.credit} style={StyleSheet.absoluteFill} />}</View>
                <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={styles.snapName}>{n.name}</Text>
              </View>
            );
          })}
        </View>
      )}
      <View style={[styles.regions, look === 2 && { alignItems: 'flex-start' }]}>
        {detectedRegion && <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1.5deg" height={50} size={15} minWidth={200} label={`YES, ${here!.toUpperCase()}`} onPress={() => choose('auto')} />}
        {others.map(([id, name]) => (
          <Press key={id} onPress={() => choose(id)} accessibilityRole="button" hitSlop={10}>
            <Text style={[styles.other, { color: paper.ink2 }]}>{detectedRegion ? `no, ${name}` : name}</Text>
          </Press>
        ))}
      </View>
    </>
  );
}

/** Android: the alarm needs these to show itself and its Stop button. Each row opens its setting. */
function Alerts({ look, paper }: { look: SetupLook; paper: Paper }) {
  const ring = useRingChecks();
  const checks = previewRing()?.checks ?? ring.checks;
  const missing = missingChecks(checks);
  return (
    <>
      <Heading look={look} paper={paper} sub="Volume or power turns it off.">
        {missing.length ? (look === 2 ? 'Check you can stop it' : 'make sure\nyou can stop it') : look === 2 ? 'You can stop it anytime' : 'you can stop\nit anytime'}
      </Heading>
      {checks && <RingWarning paper={paper} checks={checks} open={ring.open} look={3} />}
    </>
  );
}

function Done({ look, paper, width }: { look: SetupLook; paper: Paper; width: number }) {
  const { queue } = useStore();
  const next = queue.upcoming[0];
  return (
    <View>
      <Heading look={look} paper={paper}>{look === 2 ? 'You’re all set.' : 'you’re all set'}</Heading>
      {next ? (
        <>
          <NextTicket fireAt={next.fireAt} paper={paper} width={look === 3 ? width - 48 : width} />
          <Text style={[styles.note, { color: paper.ink2, textAlign: look === 2 ? 'left' : 'center' }]}>
            {Platform.OS === 'android' ? 'Tap Start to set it.' : 'Tap Start, then say yes\nwhen your phone asks.'}
          </Text>
        </>
      ) : (
        <Text style={[styles.note, { color: paper.ink2 }]}>No alarm yet. You can add one on the Alarms page.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  centred: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  foot: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  back: { fontFamily: FONT.hand, fontSize: 22, lineHeight: 26 },
  trailName: { position: 'absolute', top: 36, width: 100, textAlign: 'center', fontFamily: FONT.hand, fontSize: 19, lineHeight: 22 },
  stampLine: { marginTop: 10, fontFamily: FONT.mono, fontSize: 11, lineHeight: 14, letterSpacing: 1.4 },
  tapeLabels: { position: 'absolute', left: 0, right: 0, top: 30, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  tapeStep: { fontFamily: FONT.mono, fontSize: 10, lineHeight: 14, letterSpacing: 1.4 },
  tapeName: { fontFamily: FONT.hand, fontSize: 20, lineHeight: 22 },
  handHead: { fontFamily: FONT.hand, fontSize: 38, lineHeight: 41 },
  serifHead: { fontFamily: FONT.serif, fontSize: 30, lineHeight: 37 },
  sub: { marginTop: 10, fontFamily: FONT.sans, fontSize: 16, lineHeight: 23 },
  note: { marginTop: 24, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22 },
  bigCard: { paddingHorizontal: 24, paddingTop: 36, paddingBottom: 28, transform: [{ rotate: '-0.5deg' }] },
  panel: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 22, transform: [{ rotate: '-0.5deg' }] },
  cardTape: { top: -11, left: '50%', marginLeft: -40 },
  introTitle: { marginTop: 30, fontFamily: FONT.hand, fontSize: 52, lineHeight: 56 },
  introLine: { marginTop: 28, fontFamily: FONT.hand, fontSize: 28, lineHeight: 31, textAlign: 'center' },
  wire: { width: 240, height: 2, marginTop: -3 },
  introStamp: { width: 168, padding: 9, paddingBottom: 8, transform: [{ rotate: '-3deg' }] },
  introStampPhoto: { width: 150, height: 170, overflow: 'hidden', borderWidth: 1 },
  introStampName: { marginTop: 7, color: '#1F1B16', fontFamily: FONT.mono, fontSize: 9, lineHeight: 12, letterSpacing: 1.2, textAlign: 'center' },
  time: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 22 },
  colon: { fontFamily: FONT.serif, fontSize: 44, lineHeight: 56 },
  half: { minWidth: 48, height: 36, paddingHorizontal: 8, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  halfText: { fontFamily: FONT.mono, fontSize: 14, lineHeight: 18, letterSpacing: 1 },
  snoozeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18 },
  reading: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 2 },
  readingNote: { marginTop: 6, fontFamily: FONT.sans, fontSize: 14, lineHeight: 19 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6 },
  snaps: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 32 },
  snap: { padding: 5, paddingBottom: 4, backgroundColor: '#FFFFFF' },
  snapPhoto: { width: 84, height: 84, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  snapName: { width: 84, color: '#1F1B16', fontFamily: FONT.hand, fontSize: 18, lineHeight: 22, textAlign: 'center' },
  regions: { alignItems: 'center', gap: 16 },
  other: { fontFamily: FONT.hand, fontSize: 22, lineHeight: 26, textDecorationLine: 'underline' },
});
