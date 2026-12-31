/**
 * Timers: countdowns that end with today's bird singing. Reached from the Alarms page. A running
 * timer is set on the phone too, so it counts down on the Lock Screen (a Live Activity on iPhone,
 * a notification on Android) and rings with the app closed.
 *
 * Three looks to compare with ?tlook=1|2|3 in the web preview (3 is the default):
 *   1 Tickets: a taped card for each timer, with its time large and its buttons under it.
 *   2 Dial: one timer large on a ring that empties as it runs; the others as chips under it.
 *   3 List: one card with a row per timer, a play button each and a strip of tape for progress.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Stepper } from '@/components/journal/alarm-bits';
import { Dots, Hand, LabelTape, MaskingTape } from '@/components/journal/bits';
import { Page } from '@/components/journal/page';
import { FONT, type Paper } from '@/components/journal/paper';
import { previewVariant } from '@/components/journal/preview-variant';
import { useScreen } from '@/components/journal/screen';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { type TimerItem } from '@/state/store';
import { fmtClock, secondsLeft, timerState, useNow, useTimers, type TimerState } from '@/state/timers';

const MARGIN = 24;

export default function TimersScreen() {
  const paper = useDayPaper();
  const { width } = useScreen();
  const look = previewVariant('tlook', 3);
  const t = useTimers();
  const running = t.timers.some((x) => x.endsAt !== undefined);
  const now = useNow(running);
  const inner = Math.min(width, 560) - 2 * MARGIN;

  const controls = (x: TimerItem, state: TimerState, big?: boolean) => (
    <View style={[styles.row, { justifyContent: 'center', gap: 12 }]}>
      {state === 'running' ? (
        <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1deg" height={big ? 44 : 36} size={13} minWidth={110} label="PAUSE" onPress={() => t.pause(x, now)} />
      ) : state === 'done' ? (
        <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1deg" height={big ? 44 : 36} size={13} minWidth={110} label="AGAIN" onPress={() => t.start({ ...x, endsAt: undefined, left: undefined })} />
      ) : (
        <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1deg" height={big ? 44 : 36} size={13} minWidth={110} label={state === 'paused' ? 'RESUME' : 'START'} onPress={() => t.start(x)} />
      )}
      {state !== 'ready' && <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="1deg" height={big ? 44 : 36} size={13} label="RESET" onPress={() => t.reset(x)} />}
    </View>
  );
  const status = (state: TimerState) => (state === 'done' ? 'done, it’s singing' : state === 'paused' ? 'paused' : state === 'running' ? 'counting down' : '');

  return (
    <Page paper={paper} title="Timers" current="alarms">
      <View style={styles.body}>
        <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 22 }]}>
          <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="-1deg" height={30} size={12} label="← ALARMS" onPress={() => router.navigate('/alarms')} />
          <Text style={[styles.lead, { color: paper.ink2 }]} numberOfLines={2}>
            {`the ${t.bird.commonName.toLowerCase()} sings when one's done`}
          </Text>
        </View>

        {look === 1 && t.timers.map((x, i) => {
          const state = timerState(x, now);
          return (
            <View key={x.id} style={[styles.card, { backgroundColor: paper.card, boxShadow: `0 4px 14px ${paper.shadow}`, transform: [{ rotate: i % 2 ? '0.7deg' : '-0.7deg' }] }]}>
              <Dots color={paper.dot} />
              <MaskingTape color={paper.tape} tilt={i % 2 ? '3deg' : '-3deg'} style={styles.cardTape} />
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Hand paper={paper} style={{ fontSize: 26, lineHeight: 28 }}>{x.label.toLowerCase()}</Hand>
                <Text style={[styles.mono, { color: state === 'done' ? paper.accent : paper.ink2 }]}>{status(state).toUpperCase()}</Text>
              </View>
              {state === 'ready' ? (
                <View style={[styles.row, { justifyContent: 'center', marginVertical: 6 }]}>
                  <Stepper paper={paper} label={`${x.label} minutes`} value={String(Math.round(x.seconds / 60))} onStep={(d) => t.resize(x, x.seconds + d * 60 * (x.seconds >= 600 ? 5 : 1))} />
                  <Text style={[styles.unit, { color: paper.ink2 }]}>min</Text>
                </View>
              ) : (
                <Text maxFontSizeMultiplier={1.3} style={[styles.clock, { color: state === 'done' ? paper.accent : paper.ink }]}>{fmtClock(secondsLeft(x, now))}</Text>
              )}
              {controls(x, state)}
              {state === 'ready' && (
                <Press onPress={() => t.remove(x)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Delete ${x.label} timer`} style={{ alignSelf: 'flex-end', marginTop: 10 }}>
                  <Text style={[styles.mono, { color: paper.ink2 }]}>✕ DELETE</Text>
                </Press>
              )}
            </View>
          );
        })}

        {look === 2 && <DialLook paper={paper} timers={t.timers} now={now} size={Math.min(inner, 300)} controls={controls} status={status} onRemove={t.remove} onResize={t.resize} />}

        {look === 3 && (
          <View style={[styles.card, { backgroundColor: paper.card, boxShadow: `0 4px 14px ${paper.shadow}`, paddingHorizontal: 0, paddingBottom: 6 }]}>
            <Dots color={paper.dot} />
            <MaskingTape color={paper.tape} tilt="-3deg" style={styles.cardTape} />
            {t.timers.map((x, i) => {
              const state = timerState(x, now);
              const left = secondsLeft(x, now);
              const playing = state === 'running';
              return (
                <View key={x.id} style={[styles.listRow, i > 0 && { borderTopWidth: 1, borderTopColor: paper.line, borderStyle: 'dashed' }]}>
                  <View style={[styles.row, { gap: 14 }]}>
                    <View style={{ flex: 1 }}>
                      <Hand paper={paper} style={{ fontSize: 24, lineHeight: 26 }}>{x.label.toLowerCase()}</Hand>
                      <Text style={[styles.mono, { color: state === 'done' ? paper.accent : paper.ink2, marginTop: 2 }]}>{status(state).toUpperCase() || `${Math.round(x.seconds / 60)} MIN`}</Text>
                    </View>
                    <Text maxFontSizeMultiplier={1.3} style={[styles.listClock, { color: state === 'done' ? paper.accent : paper.ink }]}>{fmtClock(left)}</Text>
                    <Press
                      onPress={() => (playing ? t.pause(x, now) : state === 'done' ? t.reset(x) : t.start(x))}
                      accessibilityRole="button"
                      accessibilityLabel={playing ? `Pause ${x.label}` : state === 'done' ? `Reset ${x.label}` : `Start ${x.label}`}
                      style={[styles.round, { backgroundColor: playing ? paper.paper : paper.dayAccent, borderColor: paper.dayAccent }]}>
                      <Svg width={18} height={18} viewBox="0 0 24 24">
                        {playing ? (
                          <Path d="M8 5v14M16 5v14" stroke={paper.dayAccent} strokeWidth={3} strokeLinecap="round" />
                        ) : state === 'done' ? (
                          <Path d="M6 6l12 12M18 6L6 18" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
                        ) : (
                          <Path d="M8 5l11 7-11 7z" fill="#FFFFFF" />
                        )}
                      </Svg>
                    </Press>
                  </View>
                  {state !== 'ready' && (
                    <View style={[styles.strip, { backgroundColor: paper.line }]}>
                      <View style={{ width: `${Math.round((1 - left / x.seconds) * 100)}%`, height: '100%', backgroundColor: paper.tape }} />
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <NewTimer paper={paper} onAdd={t.add} />
      </View>
    </Page>
  );
}

/** Look 2: the timer you picked large, on a ring that empties as it counts down. */
function DialLook({ paper, timers, now, size, controls, status, onRemove, onResize }: {
  paper: Paper;
  timers: TimerItem[];
  now: number;
  size: number;
  controls: (x: TimerItem, state: TimerState, big?: boolean) => React.ReactNode;
  status: (state: TimerState) => string;
  onRemove: (x: TimerItem) => void;
  onResize: (x: TimerItem, seconds: number) => void;
}) {
  const [picked, setPicked] = useState<string>();
  const shown = timers.find((x) => x.id === picked) ?? timers.find((x) => x.endsAt !== undefined) ?? timers[0];
  if (!shown) return null;
  const state = timerState(shown, now);
  const left = secondsLeft(shown, now);
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Circle cx={size / 2} cy={size / 2} r={r} fill={paper.card} stroke={paper.line} strokeWidth={10} />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={paper.dayAccent}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={`${c * (left / shown.seconds)} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <Hand paper={paper} style={{ fontSize: 26, lineHeight: 28 }}>{shown.label.toLowerCase()}</Hand>
        {state === 'ready' ? (
          <Stepper paper={paper} label={`${shown.label} minutes`} value={String(Math.round(shown.seconds / 60))} onStep={(d) => onResize(shown, shown.seconds + d * 60 * (shown.seconds >= 600 ? 5 : 1))} />
        ) : (
          <Text maxFontSizeMultiplier={1.3} style={[styles.clock, { color: state === 'done' ? paper.accent : paper.ink }]}>{fmtClock(left)}</Text>
        )}
        <Text style={[styles.mono, { color: paper.ink2 }]}>{state === 'ready' ? 'MINUTES' : status(state).toUpperCase()}</Text>
      </View>
      <View style={{ marginTop: 22 }}>{controls(shown, state, true)}</View>
      <View style={[styles.row, { flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 28 }]}>
        {timers.map((x) => {
          const on = x.id === shown.id;
          const s = timerState(x, now);
          return (
            <LabelTape
              key={x.id}
              color={on ? paper.tapeB : paper.dash}
              ink={on ? paper.tapeBInk : paper.ink}
              light
              height={34}
              size={12}
              selected={on}
              label={`${x.label.toUpperCase()} ${s === 'ready' ? Math.round(x.seconds / 60) + 'M' : fmtClock(secondsLeft(x, now))}`}
              onPress={() => setPicked(x.id)}
            />
          );
        })}
      </View>
      {state === 'ready' && timers.length > 1 && (
        <Press onPress={() => onRemove(shown)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Delete ${shown.label} timer`} style={{ marginTop: 14 }}>
          <Text style={[styles.mono, { color: paper.ink2 }]}>✕ DELETE {shown.label.toUpperCase()}</Text>
        </Press>
      )}
    </View>
  );
}

/** A name and a length, then "+ timer". */
function NewTimer({ paper, onAdd }: { paper: Paper; onAdd: (label: string, seconds: number) => void }) {
  const [label, setLabel] = useState('');
  const [minutes, setMinutes] = useState(10);
  return (
    <View style={[styles.newTimer, { borderColor: paper.dash }]}>
      <Hand paper={paper}>new timer</Hand>
      <View style={[styles.row, { gap: 12, marginTop: 10 }]}>
        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="name it"
          placeholderTextColor={paper.ink2}
          maxLength={24}
          accessibilityLabel="Timer name"
          style={[styles.input, { color: paper.ink, borderColor: paper.dash }]}
        />
        <Stepper paper={paper} label="Minutes" value={String(minutes)} onStep={(d) => setMinutes(Math.max(1, Math.min(180, minutes + d * (minutes >= 10 ? 5 : 1))))} />
        <Text style={[styles.unit, { color: paper.ink2 }]}>min</Text>
      </View>
      <View style={{ alignItems: 'center', marginTop: 14 }}>
        <LabelTape
          color={paper.tapeB}
          ink={paper.tapeBInk}
          light
          tilt="1deg"
          height={36}
          size={13}
          label="+ ADD TIMER"
          onPress={() => {
            onAdd(label, minutes * 60);
            setLabel('');
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: MARGIN, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center' },
  lead: { flex: 1, marginLeft: 14, textAlign: 'right', fontFamily: FONT.hand, fontSize: 19, lineHeight: 21 },
  card: { paddingHorizontal: 18, paddingTop: 22, paddingBottom: 18, marginBottom: 26 },
  cardTape: { top: -11, left: '50%', marginLeft: -40 },
  clock: { fontFamily: FONT.serif, fontSize: 56, lineHeight: 68, textAlign: 'center', fontVariant: ['tabular-nums'], marginVertical: 4 },
  unit: { fontFamily: FONT.mono, fontSize: 12, lineHeight: 16, letterSpacing: 1 },
  mono: { fontFamily: FONT.mono, fontSize: 10, lineHeight: 13, letterSpacing: 1.4 },
  listRow: { paddingHorizontal: 18, paddingVertical: 14 },
  listClock: { fontFamily: FONT.serif, fontSize: 30, lineHeight: 36, fontVariant: ['tabular-nums'] },
  round: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  strip: { height: 6, marginTop: 10, overflow: 'hidden' },
  newTimer: { marginTop: 10, padding: 18, borderWidth: 1.5, borderStyle: 'dashed' },
  input: { flex: 1, minWidth: 0, height: 44, paddingHorizontal: 12, borderWidth: 1.5, borderStyle: 'dashed', fontFamily: FONT.hand, fontSize: 20 },
});
