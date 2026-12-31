/** Alarms: each one is a card taped into the journal, with a ticket for the next time it'll ring. */
import { router } from 'expo-router';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { isNightHour } from '@shared/daily';
import { coverageEnds } from '@shared/queue';
import type { AlarmRule } from '@shared/types';

import { Signature } from '@/components/journal/app-name';
import { DAY_NAMES, DayCircles, EmptyTicket, fmtDate, fmtTime, NextTicket, SNOOZE_OPTIONS, Stepper, whenDay } from '@/components/journal/alarm-bits';
import { Choice, Dots, Hand, LabelTape, MaskingTape } from '@/components/journal/bits';
import { Folder } from '@/components/journal/folders';
import { Page } from '@/components/journal/page';
import { FONT, type Paper } from '@/components/journal/paper';
import { MARGIN } from '@/components/journal/top-bar';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press, Toggle } from '@/components/ui';
import { birdById, type LibraryBird } from '@/data/birds';
import { alarmsBroken } from '@/state/alarm-sync';
import { useStore } from '@/state/store';
import { previewRing, RingWarning } from '@/components/journal/ring-warning';
import { SideButtonChoice } from '@/components/journal/side-button';
import { previewVariant } from '@/components/journal/preview-variant';
import { useRingChecks } from '@/state/ring-checks';
import { Text } from '@/components/journal/text';
import { useScreen } from '@/components/journal/screen';
import { ALARM_LINE, ALARM_LINES, isBedtime, useVisitLine } from '@/data/footer-lines';

/** "Weekdays", "Weekends", "Every day", or "Mon, Wed, Fri". */
function daysLabel(days: number[]) {
  const set = [...days].sort().join();
  if (set === '0,1,2,3,4,5,6') return 'Every day';
  if (set === '1,2,3,4,5') return 'Weekdays';
  if (set === '0,6') return 'Weekends';
  if (!days.length) return 'No days picked';
  return [...days].sort().map((d) => DAY_NAMES[d]!.slice(0, 3)).join(', ');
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

      <DayCircles days={rule.days} onToggle={toggleDay} paper={paper} style={faded} />

      <BirdPick rule={rule} paper={paper} />

      <Press onPress={() => removeRule(rule.id)} hitSlop={10} accessibilityRole="button" style={styles.remove}>
        <Text style={[styles.mono, { color: paper.ink2 }]}>✕ DELETE</Text>
      </Press>
    </View>
  );
}

export default function AlarmsScreen() {
  const { settings, queue, addRule, update, updateRule, alarmSync, retryAlarmSync } = useStore();
  const dayLine = useVisitLine('alarms', ALARM_LINES.length);
  const paper = useDayPaper();
  const { width } = useScreen();
  // ?empty=N in the web preview shows the empty state, look N.
  const emptyLook = previewVariant('empty', 0);
  const next = emptyLook ? undefined : queue.upcoming[0];
  const ends = coverageEnds(queue);
  const first = settings.rules[0];
  const fix = first && {
    label: `TURN ON ${first.days.length ? daysLabel(first.days).toUpperCase() : 'WEEKDAYS'} AT ${fmtTime(new Date(2000, 0, 1, first.hour, first.minute).getTime())}`,
    onPress: () => updateRule(first.id, { enabled: true, ...(first.days.length ? {} : { days: [1, 2, 3, 4, 5] }) }),
  };
  const note = [styles.note, { color: paper.ink2 }];
  const ring = useRingChecks();
  const preview = previewRing();
  const checks = preview?.checks ?? ring.checks;

  return (
    <Page paper={paper} title="Alarms" current="alarms">
      <View style={styles.body}>
        {/* Android: if the phone won't show a ringing alarm or its Stop button, that comes first. */}
        {checks && <RingWarning paper={paper} checks={checks} open={ring.open} look={preview?.look} />}
        {settings.rules.map((rule, i) => (
          <AlarmCard key={rule.id} rule={rule} index={i} paper={paper} />
        ))}

        <View style={styles.center}>
          <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="1deg" height={36} size={13} label="+ ANOTHER ALARM" accessibilityLabel="Add another alarm" onPress={addRule} />
            <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="-1.5deg" height={36} size={13} label="TIMERS" accessibilityLabel="Timers" onPress={() => router.navigate('/timers')} />
          </View>
        </View>

        {next ? (
          <>
            <NextTicket fireAt={next.fireAt} bird={birdById(settings.rules.find((r) => r.id === next.ruleId)?.birdId)?.commonName} paper={paper} width={Math.min(width, 560) - 2 * MARGIN} />
            {ends !== undefined && (
              <Text style={note}>Your alarms are set through {fmtDate(ends)}. Opening the app now and then keeps them going.</Text>
            )}
          </>
        ) : (
          <EmptyTicket paper={paper} width={Math.min(width, 560) - 2 * MARGIN} look={emptyLook || 3} fix={fix} />
        )}

        <Text style={note}>
          {alarmSync.kind === 'unavailable' &&
            (Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient
              ? "This copy of the app can't ring. It was built without its alarm code (modules/dawn-alarm)."
              : "This is a preview, so it won't ring. The installed app will.")}
          {next && alarmSync.kind === 'syncing' && 'Setting your alarms…'}
          {next && alarmSync.kind === 'ok' &&
            (alarmsBroken(alarmSync)
              ? `The app set ${alarmSync.count} alarms, but the phone only has ${alarmSync.held}.`
              : 'All set on this phone.')}
          {alarmSync.kind === 'denied' &&
            'Alarms are turned off for Warble Awake. You can turn them on in Settings › Apps › Warble Awake.'}
          {alarmSync.kind === 'error' && `Something went wrong setting your alarms (${alarmSync.message}).`}
        </Text>
        {next && alarmSync.kind === 'ok' && alarmSync.held !== undefined && alarmSync.first !== undefined && (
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
          <SideButtonChoice paper={paper} snoozes={settings.stopSnoozes} onChange={(stopSnoozes) => update({ stopSnoozes })} width={Math.min(width, 560) - 2 * MARGIN - 40} />
        )}
        <Signature paper={paper} line={isBedtime(new Date(), queue.upcoming[0]?.fireAt) ? ALARM_LINE : ALARM_LINES[dayLine]} />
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
  colon: { fontFamily: FONT.serif, fontSize: 44, lineHeight: 56 },
  remove: { alignSelf: 'flex-end', marginTop: 16 },
  pick: { marginTop: 18, paddingTop: 14, borderTopWidth: 1.5, borderStyle: 'dashed' },
  pickHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pickName: { marginTop: 3, fontFamily: FONT.serif, fontSize: 19, lineHeight: 24 },
  pickChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  pickAsk: { marginTop: 14 },
  pickHint: { marginTop: 10, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20 },
  mono: { fontFamily: FONT.mono, fontSize: 10, lineHeight: 13, letterSpacing: 1.4 },
  center: { alignItems: 'center', marginTop: 2 },
  note: { marginTop: 18, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  snoozeRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, columnGap: 4 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24 },
  stopNote: { marginTop: 4, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22 },
  snoozeNote: { marginTop: 18, fontFamily: FONT.handLight, fontSize: 22, lineHeight: 25 },
});
