/**
 * Android: can a ringing alarm be seen and stopped? Checks notifications (the Stop button lives
 * there), full-screen alerts (the ringing screen) and exact alarms, and checks again whenever the
 * app comes back to the front, which is what happens after someone flips a switch in Settings.
 *
 * iPhone, Expo Go and the web have nothing to check, so `checks` stays undefined there.
 */
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { DawnAlarm, type RingChecks } from '../../modules/dawn-alarm';

export type RingCheck = keyof RingChecks;

/** What each check is called in the app, and what goes wrong without it. */
export const RING_CHECK_TEXT: Record<RingCheck, { name: string; why: string }> = {
  notifications: { name: 'Notifications', why: 'Without them there’s no Stop button while it rings.' },
  fullScreen: { name: 'Full-screen alerts', why: 'Without them the bird can’t take over your lock screen.' },
  exactAlarms: { name: 'Alarms & reminders', why: 'Without it the alarm can’t ring on time.' },
};

export const RING_CHECK_ORDER: RingCheck[] = ['notifications', 'fullScreen', 'exactAlarms'];

export const ringChecksAvailable = !!DawnAlarm?.ringChecks;

export function missingChecks(checks?: RingChecks): RingCheck[] {
  return checks ? RING_CHECK_ORDER.filter((k) => !checks[k]) : [];
}

export function useRingChecks() {
  const [checks, setChecks] = useState<RingChecks>();
  const refresh = useCallback(() => {
    DawnAlarm?.ringChecks?.().then(setChecks).catch(() => undefined);
  }, []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);
  /** Notifications get Android's own "Allow?" prompt the first time; after that, Settings. */
  const open = async (which: RingCheck) => {
    if (!DawnAlarm) return;
    if (which === 'notifications' && (await DawnAlarm.authorizationStatus().catch(() => 'denied')) === 'notDetermined') {
      await DawnAlarm.requestAuthorization().catch(() => undefined);
      return refresh();
    }
    await DawnAlarm.openRingSettings?.(which).catch(() => undefined);
  };
  return { checks, missing: missingChecks(checks), refresh, open };
}
