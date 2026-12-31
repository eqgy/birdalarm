/**
 * Timers: countdowns that end with today's bird singing. They're kept with your settings, and each
 * running one is also set on the phone (AlarmKit on iPhone, AlarmManager on Android), so it rings
 * and counts down on the Lock Screen even with the app closed. Pausing cancels it on the phone and
 * keeps what's left; starting again sets it afresh.
 */
import { useEffect, useState } from 'react';

import { birdById, birdOfDay, localDateKey, recordingFor } from '@/data/birds';
import { previewVariant } from '@/components/journal/preview-variant';

import { DawnAlarm } from '../../modules/dawn-alarm';
import { useStore, type TimerItem } from './store';

export const TIMER_PRESETS: TimerItem[] = [
  { id: 'tea', label: 'Tea', seconds: 4 * 60 },
  { id: 'nap', label: 'Nap', seconds: 20 * 60 },
  { id: 'focus', label: 'Focus', seconds: 25 * 60 },
];

/** Which Lock Screen layout a running timer uses; see AlarmLiveActivity.swift. */
export const TIMER_LIVE_LOOK = 2;

export type TimerState = 'ready' | 'running' | 'paused' | 'done';

export function timerState(t: TimerItem, now: number): TimerState {
  if (t.endsAt !== undefined) return t.endsAt > now ? 'running' : 'done';
  return t.left !== undefined && t.left < t.seconds ? 'paused' : 'ready';
}

/** Seconds left to show. */
export function secondsLeft(t: TimerItem, now: number): number {
  if (t.endsAt !== undefined) return Math.max(0, Math.ceil((t.endsAt - now) / 1000));
  return t.left ?? t.seconds;
}

export const fmtClock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};

/** The time now, ticking every second while `on`. */
export function useNow(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on]);
  return now;
}

export function useTimers() {
  const { settings, update, library } = useStore();
  const timers = settings.timers ?? TIMER_PRESETS;
  const set = (next: TimerItem[]) => update({ timers: next });
  const patch = (id: string, p: Partial<TimerItem>) => set(timers.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const bird = birdOfDay(localDateKey(), library, settings.blocked);
  const guess = settings.guessMode;

  const start = (t: TimerItem) => {
    const seconds = t.left ?? t.seconds;
    patch(t.id, { endsAt: Date.now() + seconds * 1000, left: undefined });
    DawnAlarm?.startTimer?.({
      id: t.id,
      seconds,
      label: t.label,
      birdName: guess ? '' : (birdById(bird.id)?.commonName ?? ''),
      birdId: guess ? '' : bird.id,
      sound: recordingFor(bird.id)?.alarmFile,
      look: previewVariant('live', TIMER_LIVE_LOOK),
    }).catch(() => {});
  };
  const pause = (t: TimerItem, now: number) => {
    patch(t.id, { endsAt: undefined, left: secondsLeft(t, now) });
    DawnAlarm?.cancelTimer?.(t.id).catch(() => {});
  };
  const reset = (t: TimerItem) => {
    patch(t.id, { endsAt: undefined, left: undefined });
    DawnAlarm?.cancelTimer?.(t.id).catch(() => {});
  };
  const add = (label: string, seconds: number) => set([...timers, { id: `t${Date.now().toString(36)}`, label: label.trim() || 'Timer', seconds }]);
  const remove = (t: TimerItem) => {
    DawnAlarm?.cancelTimer?.(t.id).catch(() => {});
    set(timers.filter((x) => x.id !== t.id));
  };
  const resize = (t: TimerItem, seconds: number) => patch(t.id, { seconds: Math.max(60, seconds), left: undefined });
  return { timers, start, pause, reset, add, remove, resize, bird };
}
