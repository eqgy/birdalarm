/**
 * Keeps the phone's real alarms (AlarmKit) in step with the queue in the app's saved state.
 * Whenever the list of upcoming alarms changes, the whole list is handed to the native module,
 * which replaces everything it had. In Expo Go and on the web there is no native module, so
 * this reports 'unavailable' and does nothing.
 */
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { inOrder } from '@shared/in-order';
import { wallClock } from '@shared/queue';
import type { ScheduledAlarm } from '@shared/types';

import { birdById, recordingFor } from '@/data/birds';

import { DawnAlarm, type AlarmAuthorization, type AlarmRequest } from '../../modules/dawn-alarm';

// One at a time: two overlapping runs could leave an alarm from the older list on the phone.
const replaceAll = inOrder((alarms: AlarmRequest[]) => DawnAlarm!.replaceAll(alarms));

export type AlarmSyncStatus =
  | { kind: 'unavailable' }
  | { kind: 'syncing' }
  | { kind: 'ok'; count: number; held?: number; first?: number }
  | { kind: 'denied' }
  | { kind: 'error'; message: string };

/** Whether the phone is missing alarms, or was never allowed to ring them. */
export const alarmsBroken = (s: AlarmSyncStatus) =>
  s.kind === 'denied' || s.kind === 'error' || (s.kind === 'ok' && s.held !== undefined && s.held < s.count);

const signature = (alarms: ScheduledAlarm[], snooze: number, stopSnoozes: boolean, guess: boolean) =>
  `${snooze}${stopSnoozes ? 's' : ''}${guess ? 'g' : ''}#` + alarms.map((a) => `${a.id}@${a.fireAt}@${a.birdId}`).join('|');

export function useAlarmSync(upcoming: ScheduledAlarm[], ready: boolean, snoozeMinutes: number, stopSnoozes: boolean, guess: boolean) {
  const [status, setStatus] = useState<AlarmSyncStatus>(DawnAlarm ? { kind: 'syncing' } : { kind: 'unavailable' });
  const [auth, setAuth] = useState<AlarmAuthorization | 'unavailable'>(DawnAlarm ? 'notDetermined' : 'unavailable');
  const [attempt, setAttempt] = useState(0);
  const last = useRef<string>('');

  const sig = signature(upcoming, snoozeMinutes, stopSnoozes, guess);

  useEffect(() => {
    if (!DawnAlarm || !ready) return;
    if (sig === last.current && attempt === 0) return;
    let cancelled = false;
    setStatus({ kind: 'syncing' });
    replaceAll(
      upcoming.map((a) => ({
        id: a.id,
        fireAt: a.fireAt,
        ...wallClock(a),
        // The alarm's title is the bird's name, so you see who's singing when it rings. In guess
        // mode it gives nothing away: no name, and no id to find a photo with.
        title: guess ? 'Who is this?' : (birdById(a.birdId)?.commonName ?? 'Good morning'),
        birdName: guess ? 'Mystery bird' : (birdById(a.birdId)?.commonName ?? 'Your bird'),
        birdId: guess ? '' : a.birdId,
        snoozeMinutes,
        // On Android the volume and power buttons turn the alarm off, so Stop just stops.
        stopSnoozes: stopSnoozes && Platform.OS !== 'android',
        // The bird's own song; birds without a recording use the system alarm sound.
        sound: recordingFor(a.birdId)?.alarmFile,
      })),
    )
      .then(async (count) => {
        if (cancelled) return;
        // Ask the phone what it really has, so the Alarms page can show it and warn if it's short.
        const held = await DawnAlarm!.listAlarms().catch(() => undefined);
        if (cancelled) return;
        const times = held?.flatMap((a) => (a.fireAt ? [a.fireAt] : [])) ?? [];
        last.current = sig;
        setStatus({ kind: 'ok', count, held: held?.length, first: times.length ? Math.min(...times) : undefined });
        setAuth('authorized');
      })
      .catch(async (e: unknown) => {
        if (cancelled) return;
        const state = await DawnAlarm!.authorizationStatus().catch(() => 'notDetermined' as const);
        setAuth(state);
        setStatus(state === 'denied' ? { kind: 'denied' } : { kind: 'error', message: String((e as Error)?.message ?? e) });
      });
    return () => {
      cancelled = true;
    };
    // `upcoming` is captured through `sig`, which changes whenever the list does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, ready, attempt]);

  return { status, auth, retry: () => setAttempt((n) => n + 1) };
}
