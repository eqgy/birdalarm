/**
 * Shares what the widgets show (targets/alarm-widget/BirdWidget.swift on iPhone, BirdWidgets.kt in
 * modules/dawn-alarm on Android). For today and the next
 * 7 days: the date's bird (id for its photo, and name), the evening clue, the sunset time and
 * the first alarm. Also the date you last opened the app. The widget then shows:
 *   - today's bird once that morning's alarm has gone off ("Woke you up"), or, on a day with
 *     no alarm, once you've opened the app that day ("Today's bird")
 *   - from sunset: a clue to tomorrow's bird, until its alarm goes off
 * Written as JSON every time the app opens or the alarms change: to the shared App Group on
 * iPhone, and to the alarm module on Android. In Expo Go and on the web neither does anything.
 */
import { ExtensionStorage } from '@bacons/apple-targets';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { dayNumber } from '@shared/daily';
import type { QueueState } from '@shared/queue';

import type { TimerItem } from './store';

import { birdOfDay, localDateKey, photoFor, type LibraryBird } from '@/data/birds';
import { sunsetMs } from '@/data/sun';
import { clueFor } from '@/data/teasers';
import { paperFor } from '@/components/journal/paper';

import { DawnAlarm } from '../../modules/dawn-alarm';

export const APP_GROUP = 'group.io.github.dawnchorus.app';
const storage = new ExtensionStorage(APP_GROUP);

function write(queue: QueueState, library: LibraryBird[], blocked: string[], region: string | undefined, guess: boolean, revealed: string | undefined, timers: TimerItem[] = []) {
  const alarms = [...queue.fired.slice(-5), ...queue.upcoming];
  const days = Array.from({ length: 8 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const key = localDateKey(date);
    const bird = birdOfDay(key, library, blocked);
    const first = alarms.filter((a) => a.localDate === key).map((a) => a.fireAt).sort((x, y) => x - y)[0];
    const sunset = sunsetMs(date.getFullYear(), date.getMonth() + 1, date.getDate(), region);
    // In guess mode the widget keeps quiet until you've guessed, or else until sunset: it's told
    // the bird "arrives" then instead of when the alarm rings.
    const guessed = alarms.some((a) => a.localDate === key && a.id === revealed);
    const arrives = guess && !guessed ? sunset : first;
    return {
      day: key,
      id: bird.id,
      name: bird.commonName,
      clue: clueFor(dayNumber(key), bird),
      sunset: Math.round(sunset / 1000),
      alarm: arrives ? Math.round(arrives / 1000) : 0,
      // For the Android widgets, which draw themselves: where to aim the crop, and the bird's color.
      focusX: photoFor(bird.id)?.credit.focusX,
      focusY: photoFor(bird.id)?.credit.focusY,
      accent: paperFor(bird.id, false).accent,
    };
  });
  const json = JSON.stringify({
    v: 2,
    opened: localDateKey(),
    days,
    alarms: queue.upcoming.slice(0, 20).map((a) => Math.round(a.fireAt / 1000)),
    // The timer that ends soonest, while one runs: the iPhone widget counts it down.
    timer: running(timers),
  });
  try {
    storage.set('widget', json);
    ExtensionStorage.reloadWidget();
  } catch {}
  // Only the Android module has this.
  DawnAlarm?.setWidget?.(json).catch(() => {});
}

function running(timers: TimerItem[]) {
  const now = Date.now();
  const next = timers.filter((t) => t.endsAt && t.endsAt > now).sort((a, b) => a.endsAt! - b.endsAt!)[0];
  return next ? { label: next.label, ends: Math.round(next.endsAt! / 1000) } : undefined;
}

export function useWidgetSync(
  queue: QueueState,
  library: LibraryBird[],
  blocked: string[],
  region: string | undefined,
  ready: boolean,
  guess: boolean,
  revealed: string | undefined,
  timers: TimerItem[] = [],
) {
  const sig = `${guess}|${revealed}|${library.length}|${blocked.join(',')}|${region}|${queue.upcoming.map((a) => `${a.localDate}@${a.fireAt}`).join(',')}|${queue.fired.length}|${timers.map((t) => `${t.label}@${t.endsAt ?? ''}`).join(',')}`;

  // Whenever the alarms or settings change...
  useEffect(() => {
    if (ready && library.length) write(queue, library, blocked, region, guess, revealed, timers);
    // `sig` captures everything the payload depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, ready]);

  // ...and every time the app comes to the front, so "opened today" and the days stay fresh.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && ready && library.length) write(queue, library, blocked, region, guess, revealed, timers);
    });
    return () => sub.remove();
  }, [queue, library, blocked, region, ready, guess, revealed, timers]);
}
