/**
 * The label-maker bar across the top of every page: your next alarm, Birds and Settings,
 * plus a way back to Today from anywhere else. The tape for the page you're on is in colour.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { alarmsBroken } from '@/state/alarm-sync';
import { useStore } from '@/state/store';

import { LabelTape } from './bits';
import { ICONS, type Paper } from './paper';
import { PaperTexture } from './texture';

/** Height of the bar's tape row, below the status bar. */
export const BAR_ROW = 52;
/** Space at the sides of every page. */
export const MARGIN = 28;
/** Folders run past both sides of the screen, so there is no strip of page beside them. */
export const FOLD = -16;

export type Section = 'today' | 'alarms' | 'birds' | 'settings';

/** Red enough to notice, and still readable with white lettering. */
const WARNING = '#A6362B';

const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export function TopBar({ paper, current }: { paper: Paper; current: Section }) {
  const insets = useSafeAreaInsets();
  const { queue, alarmSync } = useStore();
  const broken = alarmsBroken(alarmSync);
  const [now] = useState(() => Date.now());
  const next = queue.upcoming.find((a) => a.fireAt > now);
  const alarm = next ? fmtTime(next.fireAt) : undefined;
  const onToday = current === 'today';
  const tape = (on: boolean) => ({
    color: on ? paper.dayAccent : paper.tapeB,
    ink: on ? '#FFFFFF' : paper.tapeBInk,
    light: !on,
  });
  return (
    <View style={[styles.bar, { height: insets.top + BAR_ROW, backgroundColor: paper.paper }]}>
      <PaperTexture paper={paper} />
      <View style={[styles.row, { top: insets.top + 8 }]}>
        {onToday ? (
          <LabelTape
            color={broken ? WARNING : paper.dayAccent}
            ink="#FFFFFF"
            tilt="-1.5deg"
            height={36}
            icon={ICONS.alarm}
            label={broken ? 'NOT SET' : alarm ? alarm.toUpperCase() : 'SET ALARM'}
            onPress={() => router.navigate('/alarms')}
            accessibilityLabel={
              broken ? 'Your alarms are not all set on this phone. Find out why' : alarm ? `Next alarm ${alarm}. Change it` : 'No alarm set. Set one'
            }
          />
        ) : (
          <LabelTape {...tape(false)} tilt="-1.5deg" height={32} size={14} label="← TODAY" accessibilityLabel="Back to Today" onPress={() => router.navigate('/')} />
        )}
        <View style={{ flex: 1 }} />
        {!onToday && (
          <LabelTape {...tape(current === 'alarms')} tilt="-1deg" height={32} icon={ICONS.alarm} onPress={() => router.navigate('/alarms')} accessibilityLabel="Alarms" />
        )}
        <LabelTape {...tape(current === 'birds')} tilt="1.2deg" height={32} size={14} label="BIRDS" onPress={() => router.navigate('/library')} />
        <LabelTape {...tape(current === 'settings')} tilt="-2deg" height={32} icon={ICONS.sliders} onPress={() => router.navigate('/settings')} accessibilityLabel="Settings" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { position: 'absolute', left: MARGIN, right: MARGIN, flexDirection: 'row', alignItems: 'center', gap: 10 },
});
