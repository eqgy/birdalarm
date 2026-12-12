/** Alarms: each one is a card taped into the journal, with a ticket for the next time it'll ring. */
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { isNightHour } from '@shared/daily';
import { coverageEnds } from '@shared/queue';
import type { AlarmRule } from '@shared/types';

import { Signature } from '@/components/journal/aubade';
import { Choice, Dots, Hand, LabelTape, MaskingTape, TICKET_CREAM, TicketShape } from '@/components/journal/bits';
import { Folder } from '@/components/journal/folders';
import { Page } from '@/components/journal/page';
import { FONT, ICONS, type Paper } from '@/components/journal/paper';
import { MARGIN } from '@/components/journal/top-bar';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press, Toggle } from '@/components/ui';
import { birdById, type LibraryBird } from '@/data/birds';
import { alarmsBroken } from '@/state/alarm-sync';
import { useStore } from '@/state/store';
import { Text } from '@/components/journal/text';
import { useScreen } from '@/components/journal/screen';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SNOOZE_OPTIONS = [0, 5, 9, 15];
/** What you can hit without looking, which is different on each kind of phone. */
const STOPPERS = Platform.OS === 'android' ? 'The volume buttons' : 'Stop and the side button';

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** "Today", "Tomorrow", "Friday" within the week, otherwise "Thursday 3 December". */
function whenDay(ms: number) {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(new Date(ms)) - startOf(new Date())) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return new Date(ms).toLocaleDateString(undefined, { weekday: 'long' });
  return fmtDate(ms);
}

/** "Weekdays", "Weekends", "Every day", or "Mon, Wed, Fri". */
function daysLabel(days: number[]) {
  const set = [...days].sort().join();
  if (set === '0,1,2,3,4,5,6') return 'Every day';
  if (set === '1,2,3,4,5') return 'Weekdays';
  if (set === '0,6') return 'Weekends';
  if (!days.length) return 'No days picked';
  return [...days].sort().map((d) => DAY_NAMES[d]!.slice(0, 3)).join(', ');
}

function Stepper({ value, onStep, label, paper }: { value: string; onStep: (d: number) => void; label: string; paper: Paper }) {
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

/** Which bird this alarm plays: the bird of the day, or one of your favorites. */
function BirdPick({ rule, paper }: { rule: AlarmRule; paper: Paper }) {
  const { settings, updateRule } = useStore();
  const [open, setOpen] = useState(false);
  // A favourite you've tapped but not yet agreed to.
  const [asking, setAsking] = useState<LibraryBird>();
  const own = birdById(rule.birdId);
  const usual = isNightHour(rule.hour) ? 'tonight’s night bird' : 'the bird of the day';
  // The alarm's bird stays in the list even if you've since un-favourited it.
  const ids = own && !settings.favourites.includes(own.id) ? [own.id, ...settings.favourites] : settings.favourites;
  const choices = ids.flatMap((id) => birdById(id) ?? []);
  const close = () => {
    setOpen(false);
    setAsking(undefined);
  };
  const choose = (bird?: LibraryBird) => {
    updateRule(rule.id, { birdId: bird?.id });
    close();
  };

  return (
    <View style={[styles.pick, { borderColor: paper.dash }]}>
      <Press
        onPress={() => (open ? close() : setOpen(true))}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Wakes you with ${own ? `the ${own.commonName}` : usual}. Change`}
        style={styles.pickHead}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.mono, { color: paper.ink2 }]}>WAKES YOU WITH</Text>
          <Text style={[styles.pickName, { color: paper.ink }]}>{own?.commonName ?? usual.charAt(0).toUpperCase() + usual.slice(1)}</Text>
        </View>
        <Text style={[styles.mono, { color: paper.accent }]}>{open ? 'CLOSE' : 'CHANGE'}</Text>
      </Press>
      {open && asking && (
        <>
          <Hand paper={paper} style={styles.pickAsk}>your family will hear a different bird on these mornings</Hand>
          <View style={styles.pickChoices}>
            <Choice paper={paper} label={`USE ${asking.commonName.toUpperCase()}`} selected onPress={() => choose(asking)} />
            <Choice paper={paper} label="NEVER MIND" selected={false} onPress={() => setAsking(undefined)} />
          </View>
        </>
      )}
      {open && !asking && (
        <>
          <View style={styles.pickChoices}>
            <Choice paper={paper} label={isNightHour(rule.hour) ? 'NIGHT BIRD' : 'BIRD OF THE DAY'} selected={!own} onPress={() => choose(undefined)} />
            {choices.map((b) => (
              <Choice key={b.id} paper={paper} label={b.commonName.toUpperCase()} selected={own?.id === b.id} onPress={() => (own?.id === b.id ? close() : setAsking(b))} />
            ))}
          </View>
          {!choices.length && (
            // \uFE0E keeps the heart as plain ink; without it iPhones draw an emoji.
            <Text style={[styles.pickHint, { color: paper.ink2 }]}>{'Tap \u2661\uFE0E favorite on a bird\u2019s page and you can pick it here.'}</Text>
          )}
        </>
      )}
    </View>
  );
}

function AlarmCard({ rule, index, paper }: { rule: AlarmRule; index: number; paper: Paper }) {
  const { updateRule, removeRule } = useStore();
  const set = (patch: Partial<AlarmRule>) => updateRule(rule.id, patch);
  const toggleDay = (d: number) =>
    set({ days: rule.days.includes(d) ? rule.days.filter((x) => x !== d) : [...rule.days, d].sort() });
  const faded = !rule.enabled && { opacity: 0.4 };

  return (
    <View style={[styles.card, { backgroundColor: paper.card, boxShadow: `0 4px 14px ${paper.shadow}`, transform: [{ rotate: index % 2 ? '0.8deg' : '-0.8deg' }] }]}>
      <Dots color={paper.dot} />
      <MaskingTape color={paper.tape} tilt={index % 2 ? '3deg' : '-3deg'} style={styles.cardTape} />
      <View style={styles.cardHead}>
        <Text style={[styles.cardDays, { color: rule.enabled ? paper.accent : paper.ink2 }]}>{daysLabel(rule.days).toLowerCase()}</Text>
        <Toggle paper={paper} label={`${daysLabel(rule.days)} alarm ${index + 1} on`} value={rule.enabled} onChange={(enabled) => set({ enabled })} />
      </View>

      <View style={[styles.time, faded]}>
        <Stepper paper={paper} label="Hour" value={String(rule.hour).padStart(2, '0')} onStep={(d) => set({ hour: (rule.hour + d + 24) % 24 })} />
        <Text maxFontSizeMultiplier={1.15} style={[styles.colon, { color: paper.ink2 }]}>:</Text>
        <Stepper paper={paper} label="Minute" value={String(rule.minute).padStart(2, '0')} onStep={(d) => set({ minute: (rule.minute + d * 5 + 60) % 60 })} />
      </View>

      <View style={[styles.days, faded]}>
        {DAYS.map((letter, d) => {
          const on = rule.days.includes(d);
          return (
            <Press
              key={d}
              onPress={() => toggleDay(d)}
              accessibilityLabel={DAY_NAMES[d]}
              accessibilityState={{ selected: on }}
              style={[styles.day, { backgroundColor: on ? paper.accent : 'transparent', borderColor: on ? paper.accent : paper.dash, borderStyle: on ? 'solid' : 'dashed' }]}>
              <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: FONT.monoBold, fontSize: 13, color: on ? paper.onAccent : paper.ink2 }}>{letter}</Text>
            </Press>
          );
        })}
      </View>

      <BirdPick rule={rule} paper={paper} />

      <Press onPress={() => removeRule(rule.id)} hitSlop={10} accessibilityRole="button" style={styles.remove}>
        <Text style={[styles.mono, { color: paper.ink2 }]}>✕ DELETE</Text>
      </Press>
    </View>
  );
}

/** The next time you'll be woken, as a ticket. Its paper stays cream in the dark. */
function NextTicket({ fireAt, bird, paper, width }: { fireAt: number; bird?: string; paper: Paper; width: number }) {
  const grey = '#655D52';
  const [clock, half] = fmtTime(fireAt).split(/\s+/);
  return (
    <View style={styles.ticket} accessible accessibilityLabel={`Next alarm: ${whenDay(fireAt)} at ${fmtTime(fireAt)}`}>
      <TicketShape width={width} height={92} stub={96} shadow={paper.shadowStrong} cream={paper.dark ? '#E2DDD3' : TICKET_CREAM} />
      <View style={styles.ticketRow}>
        <View style={styles.ticketMain}>
          <Text maxFontSizeMultiplier={1.15} style={[styles.mono, { color: grey }]}>NEXT AUBADE</Text>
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

export default function AlarmsScreen() {
  const { settings, queue, addRule, update, alarmSync, retryAlarmSync } = useStore();
  const paper = useDayPaper();
  const { width } = useScreen();
  const next = queue.upcoming[0];
  const ends = coverageEnds(queue);
  const note = [styles.note, { color: paper.ink2 }];

  return (
    <Page paper={paper} title="Alarms" current="alarms">
      <View style={styles.body}>
        {settings.rules.map((rule, i) => (
          <AlarmCard key={rule.id} rule={rule} index={i} paper={paper} />
        ))}

        <View style={styles.center}>
          <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="1deg" height={36} size={13} label="+ ANOTHER ALARM" accessibilityLabel="Add another alarm" onPress={addRule} />
        </View>

        {next ? (
          <>
            <NextTicket fireAt={next.fireAt} bird={birdById(settings.rules.find((r) => r.id === next.ruleId)?.birdId)?.commonName} paper={paper} width={Math.min(width, 560) - 2 * MARGIN} />
            {ends !== undefined && (
              <Text style={note}>Your alarms are set through {fmtDate(ends)}. Opening the app now and then keeps them going.</Text>
            )}
          </>
        ) : (
          <Text style={[note, { marginTop: 26 }]}>Nothing set yet. Turn an alarm on and pick at least one day.</Text>
        )}

        <Text style={note}>
          {alarmSync.kind === 'unavailable' &&
            (Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient
              ? "This copy of the app can't ring. It was built without its alarm code (modules/dawn-alarm)."
              : "This is a preview, so it won't ring. The installed app will.")}
          {alarmSync.kind === 'syncing' && 'Setting your alarms…'}
          {alarmSync.kind === 'ok' &&
            (alarmsBroken(alarmSync)
              ? `The app set ${alarmSync.count} alarms, but the phone only has ${alarmSync.held}.`
              : 'All set on this phone.')}
          {alarmSync.kind === 'denied' &&
            'Alarms are turned off for Aubade. You can turn them on in Settings › Apps › Aubade.'}
          {alarmSync.kind === 'error' && `Something went wrong setting your alarms (${alarmSync.message}).`}
        </Text>
        {alarmSync.kind === 'ok' && alarmSync.held !== undefined && alarmSync.first !== undefined && (
          <Text style={[note, { marginTop: 6 }]}>
            On the phone: {alarmSync.held} {alarmSync.held === 1 ? 'alarm' : 'alarms'}. The first is {whenDay(alarmSync.first)} at {fmtTime(alarmSync.first)}.
          </Text>
        )}
        {alarmsBroken(alarmSync) && (
          <View style={[styles.center, { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 12 }]}>
            <LabelTape color={paper.dayAccent} ink="#FFFFFF" height={34} size={13} label="TRY AGAIN" onPress={retryAlarmSync} />
            {alarmSync.kind === 'denied' && (
              <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light height={34} size={13} label="OPEN SETTINGS" onPress={() => Linking.openSettings()} />
            )}
          </View>
        )}
      </View>

      <Folder index={0} last label="snooze" bg={paper.kraft} paper={paper}>
        <View style={styles.snoozeRow}>
          {SNOOZE_OPTIONS.map((m, i) => (
            <Choice key={m} paper={paper} tilt={i % 2 ? '1.5deg' : '-1.5deg'} label={m ? `${m} MIN` : 'OFF'} selected={settings.snoozeMinutes === m} onPress={() => update({ snoozeMinutes: m })} />
          ))}
        </View>
        <Text style={[styles.snoozeNote, { color: paper.ink }]}>
          {settings.snoozeMinutes
            ? `Snooze gives you ${settings.snoozeMinutes} more minutes, then the same bird sings again.`
            : 'No snooze. Stop is the only button.'}
        </Text>
        {settings.snoozeMinutes > 0 && (
          <View style={styles.stopRow}>
            <View style={{ flex: 1 }}>
              <Hand paper={paper}>stop snoozes too</Hand>
              <Text style={[styles.stopNote, { color: paper.ink }]}>
                {settings.stopSnoozes
                  ? `${STOPPERS} snooze. Tap “I’m up” to turn the alarm off.`
                  : Platform.OS === 'android'
                    ? 'The volume buttons just change the volume. Tap “Stop” to turn the alarm off.'
                    : `${STOPPERS} turn the alarm off.`}
              </Text>
            </View>
            <Toggle paper={paper} label="Stop snoozes too" value={settings.stopSnoozes} onChange={(stopSnoozes) => update({ stopSnoozes })} />
          </View>
        )}
        <Signature paper={paper} />
      </Folder>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: MARGIN, paddingBottom: 30 },
  card: { paddingHorizontal: 18, paddingTop: 22, paddingBottom: 16, marginBottom: 28 },
  cardTape: { top: -11, left: '50%', marginLeft: -40 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  cardDays: { flex: 1, fontFamily: FONT.hand, fontSize: 28, lineHeight: 30 },
  time: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginVertical: 10 },
  stepper: { alignItems: 'center' },
  stepBtn: { width: 44, height: 30, borderRadius: 15, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  stepGlyph: { fontFamily: FONT.sans, fontSize: 22, lineHeight: 25 },
  digits: { fontFamily: FONT.serif, fontSize: 58, lineHeight: 70, minWidth: 90, textAlign: 'center', fontVariant: ['tabular-nums'] },
  colon: { fontFamily: FONT.serif, fontSize: 44, lineHeight: 56 },
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  day: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  remove: { alignSelf: 'flex-end', marginTop: 16 },
  pick: { marginTop: 18, paddingTop: 14, borderTopWidth: 1.5, borderStyle: 'dashed' },
  pickHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pickName: { marginTop: 3, fontFamily: FONT.serif, fontSize: 19, lineHeight: 24 },
  pickChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  pickAsk: { marginTop: 14 },
  pickHint: { marginTop: 10, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20 },
  mono: { fontFamily: FONT.mono, fontSize: 10, lineHeight: 13, letterSpacing: 1.4 },
  center: { alignItems: 'center', marginTop: 2 },
  ticket: { marginTop: 32, height: 92, transform: [{ rotate: '-1.4deg' }] },
  ticketRow: { flexDirection: 'row', height: 92 },
  ticketMain: { flex: 1, minWidth: 0, justifyContent: 'center', paddingLeft: 22, paddingRight: 10 },
  ticketDay: { marginTop: 2, color: '#1F1B16', fontFamily: FONT.serif, fontSize: 24, lineHeight: 29 },
  ticketNote: { fontFamily: FONT.hand, fontSize: 18, lineHeight: 20 },
  stub: { width: 96, alignItems: 'center', justifyContent: 'center' },
  stubTime: { marginTop: 2, color: '#1F1B16', fontFamily: FONT.serif, fontSize: 24, lineHeight: 28 },
  note: { marginTop: 18, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  snoozeRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, columnGap: 4 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24 },
  stopNote: { marginTop: 4, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22 },
  snoozeNote: { marginTop: 18, fontFamily: FONT.handLight, fontSize: 22, lineHeight: 25 },
});
