/**
 * The first time you open the app: four journal pages (when, snooze, reading, where) and a last
 * one with your next alarm, with a sparrow walking towards sunrise to show how far along you are.
 * Every page starts filled in, so you can go straight through. Nothing is set on the phone, or
 * asked of you, until the last one.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { Animated, BackHandler, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';

import type { AlarmRule } from '@shared/types';

import { DayCircles, NextTicket, SIDE_BUTTONS_STOP, SNOOZE_OPTIONS, Stepper, STOPPERS } from '@/components/journal/alarm-bits';
import { BirdFigure, figureSize, SPARROW } from '@/components/journal/bird-shapes';
import { Choice, Dots, Hand, LabelTape, MaskingTape } from '@/components/journal/bits';
import { NameCollage } from '@/components/journal/collage';
import { useReduceMotion } from '@/components/journal/motion';
import { FONT, type Paper } from '@/components/journal/paper';
import { useScreen } from '@/components/journal/screen';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press, Toggle } from '@/components/ui';
import { birdById, photoFor, REGION_NAMES } from '@/data/birds';
import { useStore } from '@/state/store';
import { FocusImage } from '@/components/journal/focus-image';
import { previewRing, RingWarning } from '@/components/journal/ring-warning';
import { missingChecks, useRingChecks } from '@/state/ring-checks';
import { previewVariant } from '@/components/journal/preview-variant';
import { SetupFlow, type SetupLook } from '@/components/setup-flow';

const STEPS = ['when', 'snooze', 'reading', 'where'];
/** The page after the four steps. */
const DONE = STEPS.length;

export function FirstOpen() {
  const { ready, settings } = useStore();
  const [finished, setFinished] = useState(false);
  // On web, ?setup=N shows the pages again whatever's saved, to compare looks.
  const look = previewVariant('setup', 1);
  const forced = previewVariant('setup', -1) >= 0;
  if (!ready || finished || (settings.regionConfirmed && !forced)) return null;
  return look === 0 ? <Pages /> : <SetupFlow look={look as SetupLook} onDone={() => setFinished(true)} />;
}

function Pages() {
  const { update } = useStore();
  const paper = useDayPaper();
  const insets = useSafeAreaInsets();
  const screen = useScreen();
  const [step, setStep] = useState(0);
  const width = Math.min(screen.width, 440) - 48;

  // Android's back button goes back a page instead of leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!step) return false;
      setStep(step - 1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: paper.paper }]} accessibilityViewIsModal>
      <Dots color={paper.dot} />
      <View style={[styles.column, { paddingTop: insets.top + 12 }]}>{step < DONE && <Trail step={step} width={width} paper={paper} />}</View>
      {/* Keyed by page, so each one starts at its top. */}
      <ScrollView key={step} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.column, { width }]}>
          {step === 0 && <When paper={paper} />}
          {step === 1 && <Snooze paper={paper} />}
          {step === 2 && <Reading paper={paper} />}
          {step === 3 && <Where paper={paper} onChosen={() => setStep(DONE)} />}
          {step === DONE && <AllSet paper={paper} width={width} />}
        </View>
      </ScrollView>
      <View style={[styles.column, styles.foot, { width, paddingBottom: insets.bottom + 16 }]}>
        {step > 0 && (
          <Press onPress={() => setStep(step - 1)} hitSlop={14} accessibilityRole="button" style={styles.back}>
            <Text style={[styles.backText, { color: paper.ink2 }]}>back</Text>
          </Press>
        )}
        {step < 3 && <Big paper={paper} label="NEXT" onPress={() => setStep(step + 1)} />}
        {step === DONE && <Big paper={paper} label="START" onPress={() => update({ regionConfirmed: true })} />}
      </View>
    </View>
  );
}

function Big({ paper, label, onPress }: { paper: Paper; label: string; onPress: () => void }) {
  return <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="-1deg" height={46} size={15} minWidth={170} label={label} onPress={onPress} />;
}

/** The progress bar: a dotted trail with a stop for each page, ending at the rising sun. */
function Trail({ step, width, paper }: { step: number; width: number; paper: Paper }) {
  const s = width / 342;
  const xs = [28, 108, 188, 268].map((x) => x * s);
  const ys = [31, 34, 30, 30];
  const sun = width - 22;
  const length = 46;
  const bird = figureSize(SPARROW, length);
  const reduce = useReduceMotion();
  const [x] = useState(() => new Animated.Value(xs[step]! - bird.width / 2));
  useEffect(() => {
    const to = xs[step]! - bird.width / 2;
    if (reduce) x.setValue(to);
    else Animated.timing(x, { toValue: to, duration: 450, useNativeDriver: Platform.OS !== 'web' }).start();
    // The stops only move when the width does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, width, reduce]);
  return (
    <View
      style={{ width, height: 66 }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step + 1} of ${STEPS.length}, ${STEPS[step]}`}>
      <Svg width={width} height={60}>
        <Path
          d={`M${8 * s} 34 C ${60 * s} 22, ${90 * s} 44, ${140 * s} 32 S ${240 * s} 22, ${sun - 26} 34`}
          fill="none"
          stroke={paper.ink2}
          strokeWidth={2}
          strokeDasharray="2 7"
          strokeLinecap="round"
        />
        {xs.map((cx, k) =>
          k === step ? null : (
            <Circle key={k} cx={cx} cy={ys[k]} r={6} fill={k < step ? paper.accent : paper.paper} stroke={k < step ? paper.accent : paper.ink2} strokeWidth={1.6} />
          ),
        )}
        <G stroke="#C98A1E" strokeWidth={2} strokeLinecap="round">
          {Array.from({ length: 7 }, (_, n) => {
            const a = Math.PI * (1 + n / 6);
            return <Line key={n} x1={sun + 15 * Math.cos(a)} y1={34 + 15 * Math.sin(a)} x2={sun + 21 * Math.cos(a)} y2={34 + 21 * Math.sin(a)} />;
          })}
          <Path d={`M${sun - 11} 34a11 11 0 0 1 22 0z`} fill="#E8B64A" />
          <Path d={`M${sun - 22} 34h44`} />
        </G>
      </Svg>
      <Animated.View style={{ position: 'absolute', left: 0, top: 34 - bird.height, transform: [{ translateX: x }] }}>
        <BirdFigure shape={SPARROW} length={length} color={paper.ink} />
      </Animated.View>
      {STEPS.map((name, k) => (
        <Text
          key={name}
          maxFontSizeMultiplier={1.15}
          style={[styles.stop, { left: xs[k]! - 40, color: k === step ? paper.ink : paper.ink2, fontSize: k === step ? 20 : 17 }]}>
          {name}
        </Text>
      ))}
    </View>
  );
}

function Question({ paper, children, sub }: { paper: Paper; children: string; sub?: string }) {
  return (
    <>
      <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={[styles.question, { color: paper.ink }]}>{children}</Text>
      {sub && <Text style={[styles.sub, { color: paper.ink2 }]}>{sub}</Text>}
    </>
  );
}

function Card({ paper, children }: { paper: Paper; children: ReactNode }) {
  return (
    <View style={[styles.card, { backgroundColor: paper.card, boxShadow: `0 4px 14px ${paper.shadow}` }]}>
      <MaskingTape color={paper.tape} tilt="-3deg" style={styles.tape} />
      {children}
    </View>
  );
}

/** Whether this phone tells the time with AM and PM. */
export const twelveHour = () => !new Date(2000, 0, 1, 13).toLocaleTimeString(undefined, { hour: 'numeric' }).includes('13');
export const pad = (n: number) => String(n).padStart(2, '0');

function useMainAlarm() {
  const { settings, updateRule } = useStore();
  const rule = settings.rules[0];
  return [rule, (patch: Partial<AlarmRule>) => rule && updateRule(rule.id, patch)] as const;
}

function When({ paper }: { paper: Paper }) {
  const [rule, set] = useMainAlarm();
  // A small phone has no room for the aside, and can do without it.
  const small = useScreen().height < 700;
  if (!rule) return null;
  const short = twelveHour();
  const weekend = rule.days.includes(0) && rule.days.includes(6);
  const toggleDay = (d: number) => set({ days: rule.days.includes(d) ? rule.days.filter((x) => x !== d) : [...rule.days, d].sort() });
  return (
    <>
      <Text style={[styles.welcome, { color: paper.accent }]}>welcome to warble awake</Text>
      <Text style={[styles.say, { color: paper.ink2 }]}>a different bird wakes you each morning</Text>
      <Question paper={paper}>{'when should the\nbirds wake you?'}</Question>
      <Card paper={paper}>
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
      </Card>
      {(!rule.days.length || (!weekend && !small)) && (
        <Text style={[styles.aside, { color: paper.ink2 }]}>
          {rule.days.length ? 'weekends can have their own alarm later' : 'no days picked, so nothing will ring'}
        </Text>
      )}
    </>
  );
}

function Snooze({ paper }: { paper: Paper }) {
  const { settings, update } = useStore();
  const [rule] = useMainAlarm();
  const minutes = settings.snoozeMinutes;
  const short = twelveHour();
  const small = useScreen().height < 700;
  const at = (n: number) => {
    const total = ((rule?.hour ?? 6) * 60 + (rule?.minute ?? 45) + n * minutes) % 1440;
    const h = Math.floor(total / 60);
    return `${short ? h % 12 || 12 : pad(h)}:${pad(total % 60)}`;
  };
  const rings = minutes ? ['sings', 'again', 'and again'] : ['sings once'];
  return (
    <>
      <Question paper={paper}>{'how long is\na snooze?'}</Question>
      <Card paper={paper}>
        <View style={styles.snoozeRow}>
          {SNOOZE_OPTIONS.map((m, i) => (
            <Choice key={m} paper={paper} tight tilt={i % 2 ? '1.5deg' : '-1.5deg'} label={m ? `${m} MIN` : 'OFF'} selected={minutes === m} onPress={() => update({ snoozeMinutes: m })} />
          ))}
        </View>
        {/* What your morning sounds like with that choice. */}
        <View style={styles.rings}>
          {rings.map((note, i) => (
            <View key={note} style={styles.ringPair}>
              {i > 0 && <View style={[styles.gap, { borderColor: paper.dash }]} />}
              <View style={[styles.ring, { opacity: 1 - i * 0.2 }]}>
                <Svg width={30} height={30} fill="none" stroke={paper.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M10 22V8l12-3v13" />
                  <Circle cx={7} cy={22} r={3.4} />
                  <Circle cx={19} cy={19} r={3.4} />
                </Svg>
                <Text maxFontSizeMultiplier={1.15} style={[styles.ringTime, { color: paper.ink }]}>{at(i)}</Text>
                <Text maxFontSizeMultiplier={1.15} style={[styles.ringNote, { color: paper.ink2 }]}>{note}</Text>
              </View>
            </View>
          ))}
        </View>
      </Card>
      {minutes > 0 && !small && <Text style={[styles.aside, { color: paper.accent }]}>snooze as often as you like</Text>}
      {SIDE_BUTTONS_STOP ? (
        <View style={styles.stopRow}>
          <View style={{ flex: 1 }}>
            <Hand paper={paper}>side buttons</Hand>
            <Text style={[styles.stopNote, { color: paper.ink }]}>Press volume or power to turn the alarm off.</Text>
          </View>
        </View>
      ) : minutes > 0 && (
        <View style={styles.stopRow}>
          <View style={{ flex: 1 }}>
            <Hand paper={paper}>stop snoozes too</Hand>
            <Text style={[styles.stopNote, { color: paper.ink }]}>
              {settings.stopSnoozes
                ? `${STOPPERS} snooze. Tap “I’m up” to turn the alarm off.`
                : `${STOPPERS} turn the alarm off.`}
            </Text>
          </View>
          <Toggle paper={paper} label="Stop snoozes too" value={settings.stopSnoozes} onChange={(stopSnoozes) => update({ stopSnoozes })} />
        </View>
      )}
    </>
  );
}

const READING = [
  { id: 'journal', label: 'JOURNAL', note: 'cut-out letters, handwriting' },
  { id: 'calm', label: 'ONE COLOR', note: 'same letters, black on cream' },
  { id: 'easy', label: 'EASY READ', note: 'one clear font' },
] as const;

function Reading({ paper }: { paper: Paper }) {
  const { settings, update } = useStore();
  return (
    <>
      <Question paper={paper}>how should it read?</Question>
      <View style={styles.readings}>
        {READING.map((opt, i) => {
          const on = settings.reading === opt.id;
          return (
            <Press
              key={opt.id}
              onPress={() => update({ reading: opt.id })}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${opt.label.toLowerCase()}: ${opt.note}`}
              style={[
                styles.reading,
                { backgroundColor: paper.card, borderColor: on ? paper.accent : 'transparent', boxShadow: `0 3px 9px ${paper.shadow}`, transform: [{ rotate: ['-0.8deg', '0.7deg', '-0.5deg'][i]! }] },
              ]}>
              <View style={styles.readingTop}>
                <View pointerEvents="none" style={styles.sample}>
                  <NameCollage as={opt.id} name="Blue Jay" seed="blue-jay" accent={paper.dayAccent} soft={paper.daySoft} width={136} dark={paper.dark} />
                </View>
                <LabelTape color={on ? paper.dayAccent : paper.dash} ink={on ? '#FFFFFF' : paper.ink} light={!on} tilt="1deg" height={32} size={11} label={opt.label} />
              </View>
              <Text style={[styles.readingNote, { color: paper.ink2 }]}>{opt.note}</Text>
            </Press>
          );
        })}
      </View>
      <Text style={[styles.sub, { color: paper.ink2 }]}>Text also grows with your phone’s text size.</Text>
    </>
  );
}

/** Birds you're likely to have heard, to show what "your region" means. */
export const NEIGHBOURS: Record<string, { id: string; name: string }[]> = {
  'north-america': [
    { id: 'northern-cardinal', name: 'cardinal' },
    { id: 'american-robin', name: 'robin' },
    { id: 'blue-jay', name: 'blue jay' },
  ],
  europe: [
    { id: 'european-robin', name: 'robin' },
    { id: 'common-blackbird', name: 'blackbird' },
    { id: 'eurasian-blue-tit', name: 'blue tit' },
  ],
};

function Where({ paper, onChosen }: { paper: Paper; onChosen: () => void }) {
  const { detectedRegion, update } = useStore();
  const here = detectedRegion ? REGION_NAMES[detectedRegion] : undefined;
  const neighbours = (detectedRegion && NEIGHBOURS[detectedRegion]) || [];
  const others = Object.entries(REGION_NAMES).filter(([id]) => id !== detectedRegion);
  const choose = (region: string) => {
    update({ region });
    onChosen();
  };
  return (
    <>
      <Question paper={paper} sub="Your region decides which birds wake you.">{here ? `are you in\n${here}?` : 'where do you\nwake up?'}</Question>
      {neighbours.length > 0 && (
        <>
          <View style={styles.snaps}>
            {neighbours.map((n, i) => {
              const photo = photoFor(n.id);
              return (
                <View
                  key={n.id}
                  accessible
                  accessibilityLabel={birdById(n.id)?.commonName}
                  style={[styles.snap, { backgroundColor: paper.dark ? '#E2DDD3' : '#FFFFFF', boxShadow: `0 4px 10px ${paper.shadowStrong}`, transform: [{ translateY: [8, -4, 8][i]! }, { rotate: ['-6deg', '2deg', '6deg'][i]! }] }]}>
                  <View style={styles.snapPhoto}>
                    {photo && <FocusImage source={photo.source} style={StyleSheet.absoluteFill} focus={photo.credit} />}
                  </View>
                  <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={styles.snapName}>{n.name}</Text>
                </View>
              );
            })}
          </View>
          <Text style={[styles.neighbours, { color: paper.ink2 }]}>some of your neighbors</Text>
        </>
      )}
      <View style={styles.regions}>
        {detectedRegion && (
          <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1.5deg" height={48} size={15} label={`YES, ${here!.toUpperCase()}`} onPress={() => choose('auto')} />
        )}
        {others.map(([id, name], i) => (
          <LabelTape
            key={id}
            color={paper.tapeB}
            ink={paper.tapeBInk}
            light
            tilt={i % 2 ? '-1deg' : '1.2deg'}
            height={40}
            size={13}
            label={(detectedRegion ? `No, ${name}` : name).toUpperCase()}
            onPress={() => choose(id)}
          />
        ))}
      </View>
      <Text style={[styles.aside, { color: paper.ink2 }]}>you can change all of this later</Text>
    </>
  );
}

function AllSet({ paper, width }: { paper: Paper; width: number }) {
  const { queue } = useStore();
  const next = queue.upcoming[0];
  const ring = useRingChecks();
  const checks = previewRing()?.checks ?? ring.checks;
  return (
    <>
      <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={[styles.allSet, { color: paper.ink }]}>{missingChecks(checks).length ? 'almost set' : 'you’re all set'}</Text>
      <View style={styles.perch}>
        <BirdFigure shape={SPARROW} length={190} color={paper.ink} />
        <View style={[styles.wire, { backgroundColor: paper.ink2 }]} />
      </View>
      {next ? (
        <>
          <NextTicket fireAt={next.fireAt} paper={paper} width={width} />
          {checks && missingChecks(checks).length > 0 ? (
            // Android: make sure the alarm will be able to show itself and its Stop button.
            <View style={{ marginTop: 24 }}>
              <RingWarning paper={paper} checks={checks} open={ring.open} look={3} />
            </View>
          ) : (
            <Text style={[styles.aside, { color: paper.ink2 }]}>
              {Platform.OS === 'android' ? 'say yes if your phone asks to send notifications' : 'your phone will ask to allow alarms'}
            </Text>
          )}
        </>
      ) : (
        <Text style={[styles.aside, { color: paper.ink2 }]}>no alarm yet. you can add one on the Alarms page.</Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'center' },
  scroll: { flexGrow: 1, paddingTop: 10, paddingBottom: 16 },
  foot: { minHeight: 70, paddingTop: 8, alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: 4, top: 18 },
  backText: { fontFamily: FONT.hand, fontSize: 22, lineHeight: 26 },
  stop: { position: 'absolute', top: 39, width: 80, textAlign: 'center', fontFamily: FONT.hand, lineHeight: 24 },
  welcome: { marginTop: 4, fontFamily: FONT.hand, fontSize: 26, lineHeight: 29, textAlign: 'center' },
  say: { marginTop: 2, fontFamily: FONT.sans, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  question: { marginTop: 18, fontFamily: FONT.hand, fontSize: 36, lineHeight: 39, textAlign: 'center' },
  sub: { marginTop: 8, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  card: { marginTop: 30, paddingTop: 26, paddingBottom: 20, paddingHorizontal: 14, transform: [{ rotate: '-0.7deg' }] },
  tape: { top: -11, left: '50%', marginLeft: -40 },
  time: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 20 },
  colon: { fontFamily: FONT.serif, fontSize: 44, lineHeight: 56 },
  half: { minWidth: 44, height: 32, paddingHorizontal: 8, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  halfText: { fontFamily: FONT.mono, fontSize: 14, lineHeight: 18, letterSpacing: 1 },
  aside: { marginTop: 26, fontFamily: FONT.hand, fontSize: 23, lineHeight: 26, textAlign: 'center' },
  snoozeRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, columnGap: 2, marginHorizontal: -8 },
  rings: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  ringPair: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  gap: { width: 28, borderTopWidth: 2, borderStyle: 'dashed', marginBottom: 18 },
  ring: { width: 76, alignItems: 'center' },
  ringTime: { fontFamily: FONT.serif, fontSize: 22, lineHeight: 28 },
  ringNote: { fontFamily: FONT.hand, fontSize: 18, lineHeight: 21 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 28, paddingHorizontal: 6 },
  stopNote: { marginTop: 4, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20 },
  readings: { marginTop: 22, gap: 14 },
  reading: { paddingHorizontal: 14, paddingVertical: 10, borderWidth: 2 },
  readingTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sample: { flexDirection: 'row', justifyContent: 'flex-start' },
  readingNote: { marginTop: 4, fontFamily: FONT.sans, fontSize: 13, lineHeight: 19 },
  snaps: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 34 },
  snap: { padding: 5, paddingBottom: 4 },
  snapPhoto: { width: 88, height: 88, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  snapName: { width: 88, color: '#1F1B16', fontFamily: FONT.hand, fontSize: 19, lineHeight: 24, textAlign: 'center' },
  neighbours: { marginTop: 18, fontFamily: FONT.hand, fontSize: 21, lineHeight: 24, textAlign: 'center' },
  regions: { alignItems: 'center', gap: 18, marginTop: 28 },
  allSet: { marginTop: 56, fontFamily: FONT.hand, fontSize: 46, lineHeight: 50, textAlign: 'center' },
  perch: { alignItems: 'center', marginTop: 34 },
  wire: { width: 270, height: 2, marginTop: -3 },
});
