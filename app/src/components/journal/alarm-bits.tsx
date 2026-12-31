/** Alarm controls the Alarms page and the first-open pages share: time, days and the next ticket. */
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Press } from '@/components/ui';

import { LabelTape, TICKET_CREAM, TicketShape } from './bits';
import { FONT, ICONS, type Paper } from './paper';
import { Text } from './text';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SNOOZE_OPTIONS = [0, 5, 9, 15];
/** What you can hit without looking on iPhone. Whether they snooze or stop is a setting there. */
/** On Android the buttons on the side always turn the alarm off, so there's no setting for it. */
export const SIDE_BUTTONS_STOP = Platform.OS === 'android';

export const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
export const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** "Today", "Tomorrow", "Friday" within the week, otherwise "Thursday 3 December". */
export function whenDay(ms: number) {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(new Date(ms)) - startOf(new Date())) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return new Date(ms).toLocaleDateString(undefined, { weekday: 'long' });
  return fmtDate(ms);
}

export function Stepper({ value, onStep, label, paper }: { value: string; onStep: (d: number) => void; label: string; paper: Paper }) {
  const button = (d: number) => (
    <Press onPress={() => onStep(d)} hitSlop={8} accessibilityLabel={`${label} ${d > 0 ? 'up' : 'down'}`} style={[styles.stepBtn, { borderColor: paper.dash }]}>
      <Text maxFontSizeMultiplier={1.15} style={[styles.stepGlyph, { color: paper.accent }]}>{d > 0 ? '+' : '−'}</Text>
    </Press>
  );
  return (
    <View style={styles.stepper}>
      {button(1)}
      <Text maxFontSizeMultiplier={1.15} style={[styles.digits, { color: paper.ink }]}>{value}</Text>
      {button(-1)}
    </View>
  );
}

/** A circle for each day of the week, filled in on the days the alarm rings. */
export function DayCircles({ days, onToggle, paper, style }: {
  days: number[]; onToggle: (day: number) => void; paper: Paper; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.days, style]}>
      {DAYS.map((letter, d) => {
        const on = days.includes(d);
        return (
          <Press
            key={d}
            onPress={() => onToggle(d)}
            accessibilityLabel={DAY_NAMES[d]}
            accessibilityState={{ selected: on }}
            style={[styles.day, { backgroundColor: on ? paper.accent : 'transparent', borderColor: on ? paper.accent : paper.dash, borderStyle: on ? 'solid' : 'dashed' }]}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: FONT.monoBold, fontSize: 13, color: on ? paper.onAccent : paper.ink2 }}>{letter}</Text>
          </Press>
        );
      })}
    </View>
  );
}

/** The next time you'll be woken, as a ticket. Its paper stays cream in the dark. */
export function NextTicket({ fireAt, bird, paper, width }: { fireAt: number; bird?: string; paper: Paper; width: number }) {
  const grey = '#655D52';
  const [clock, half] = fmtTime(fireAt).split(/\s+/);
  return (
    <View style={styles.ticket} accessible accessibilityLabel={`Next alarm: ${whenDay(fireAt)} at ${fmtTime(fireAt)}`}>
      <TicketShape width={width} height={92} stub={96} shadow={paper.shadowStrong} cream={paper.dark ? '#E2DDD3' : TICKET_CREAM} />
      <View style={styles.ticketRow}>
        <View style={styles.ticketMain}>
          <Text maxFontSizeMultiplier={1.15} style={[styles.mono, { color: grey }]}>NEXT WARBLE</Text>
          <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={styles.ticketDay}>{whenDay(fireAt)}</Text>
          <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={[styles.ticketNote, { color: paper.dayAccent }]}>
            {bird ? `your pick: ${bird}` : 'which bird? wait and hear'}
          </Text>
        </View>
        <View style={styles.stub}>
          <Svg width={17} height={17} viewBox="0 0 24 24">
            <Path d={ICONS.alarm} fill="none" stroke={paper.dayAccent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          <Text maxFontSizeMultiplier={1.15} style={styles.stubTime}>{clock}</Text>
          {half ? <Text maxFontSizeMultiplier={1.15} style={[styles.mono, { color: grey }]}>{half}</Text> : null}
        </View>
      </View>
    </View>
  );
}

/**
 * In place of the ticket when no alarm will ring. Three looks to compare with ?empty=1|2|3 (3 is the default):
 *   1 Just a handwritten line.
 *   2 A faded ticket with no day or time on it.
 *   3 The faded ticket, with a button that turns your first alarm on.
 */
export function EmptyTicket({ paper, width, look, fix }: {
  paper: Paper;
  width: number;
  look: number;
  /** Turns the first alarm on, with weekdays if it has no days. Shown in look 3. */
  fix?: { label: string; onPress: () => void };
}) {
  const grey = '#655D52';
  const line = 'No alarm will ring. Turn one on and pick at least one day.';
  if (look === 1) return <Text style={[styles.emptyLine, { color: paper.ink2 }]}>{line.toLowerCase()}</Text>;
  return (
    <>
      <View style={[styles.ticket, { opacity: 0.6 }]} accessible accessibilityLabel={line}>
        <TicketShape width={width} height={92} stub={96} shadow="transparent" cream={paper.dark ? '#E2DDD3' : TICKET_CREAM} />
        <View style={styles.ticketRow}>
          <View style={styles.ticketMain}>
            <Text maxFontSizeMultiplier={1.15} style={[styles.mono, { color: grey }]}>NEXT WARBLE</Text>
            <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={[styles.ticketDay, { color: grey }]}>none set</Text>
            <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit style={[styles.ticketNote, { color: grey }]}>
              turn an alarm on, pick a day
            </Text>
          </View>
          <View style={styles.stub}>
            <Text maxFontSizeMultiplier={1.15} style={[styles.stubTime, { color: grey }]}>– : –</Text>
          </View>
        </View>
      </View>
      {look === 3 && fix && (
        <View style={{ alignItems: 'center', marginTop: 20 }}>
          <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1deg" height={38} size={13} label={fix.label} onPress={fix.onPress} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  stepper: { alignItems: 'center' },
  stepBtn: { width: 44, height: 30, borderRadius: 15, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  stepGlyph: { fontFamily: FONT.sans, fontSize: 22, lineHeight: 25 },
  digits: { fontFamily: FONT.serif, fontSize: 58, lineHeight: 70, minWidth: 90, textAlign: 'center', fontVariant: ['tabular-nums'] },
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  day: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  ticket: { marginTop: 32, height: 92, transform: [{ rotate: '-1.4deg' }] },
  ticketRow: { flexDirection: 'row', height: 92 },
  ticketMain: { flex: 1, minWidth: 0, justifyContent: 'center', paddingLeft: 22, paddingRight: 10 },
  ticketDay: { marginTop: 2, color: '#1F1B16', fontFamily: FONT.serif, fontSize: 24, lineHeight: 29 },
  ticketNote: { fontFamily: FONT.hand, fontSize: 18, lineHeight: 20 },
  stub: { width: 96, alignItems: 'center', justifyContent: 'center' },
  stubTime: { marginTop: 2, color: '#1F1B16', fontFamily: FONT.serif, fontSize: 24, lineHeight: 28 },
  mono: { fontFamily: FONT.mono, fontSize: 10, lineHeight: 13, letterSpacing: 1.4 },
  emptyLine: { marginTop: 26, fontFamily: FONT.hand, fontSize: 22, lineHeight: 25, textAlign: 'center' },
});
