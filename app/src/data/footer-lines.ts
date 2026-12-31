/**
 * The handwritten line under the logo at the bottom of each tab. Today and Settings take turns
 * through theirs, a new one each visit; Birds changes with how many birds you've met.
 * The same copy is in the Warble Awake folder's lines.md.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export const todayLines = (scientificName: string) => [
  'screenshot this before the gc wakes up',
  'you can drop this at brunch now',
  `say ${scientificName} 3x fast`,
  'bird of the day: done. everything else can wait',
  "it's giving early bird (derogatory)",
  "tomorrow's bird is a secret. even from us",
];

/** The Alarms page by day, a new one each visit. */
export const ALARM_LINES = ['your old alarm could never', 'the bird has been briefed', "go touch grass, a bird's got tomorrow"];

/** The Alarms page at night. */
export const ALARM_LINE = "go to sleep, a bird's got this";

/**
 * Whether it's bedtime: from 8 PM until the next alarm rings, or until 5 AM when there's no alarm
 * by then.
 */
export function isBedtime(now: Date, nextAlarm?: number) {
  if (now.getHours() >= 20) return true;
  // Afternoon and evening before 8 is day, whenever the alarm is.
  if (now.getHours() >= 12) return false;
  const five = new Date(now);
  five.setHours(5, 0, 0, 0);
  const until = nextAlarm && nextAlarm > now.getTime() && nextAlarm - now.getTime() < 12 * 3600_000 ? nextAlarm : five.getTime();
  return now.getTime() < until;
}

/** Birds met, and the line from then on. */
const MILESTONES: [number, string][] = [
  [100, 'triple digits. legally a birder'],
  [50, "50 birds. you're the bird friend now"],
  [25, "ok you're a birder. no lowkey about it"],
  [10, 'lowkey a birder now'],
  [5, '5 birds in and already insufferable about it'],
  [1, "first bird. we're so back"],
];

/** Nothing before the first bird: there's nothing to say yet. */
export const birdsLine = (met: number) => MILESTONES.find(([n]) => met >= n)?.[1];

export const SETTINGS_LINES = [
  'no ads were harmed in the making of this app',
  "you scrolled past the credits. that's love",
  'settings: adjusted. vibes: immaculate',
  "your data never leaves this phone. it's a homebody",
  "no premium tier. the birds work for free and they're not thrilled",
  "the birds don't know they're in an app. don't tell them",
  'this app will never text you "we miss you"',
  "tell the group chat about us. or don't, we're chill",
  'no streaks to protect, no guilt trips. just birds',
  "the version number is for us. you're doing great",
];

const PREFIX = 'warble-awake/footer-line/';
/** The line each page showed last, so a visit never repeats the one before, even after a restart. */
const shown = new Map<string, number>();

/** Which of `count` lines to show: the next one each time the page comes into view. */
export function useVisitLine(page: string, count: number) {
  const [index, setIndex] = useState(() => shown.get(page) ?? 0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const step = (last: number) => {
        const next = (last + 1) % count;
        shown.set(page, next);
        if (live) setIndex(next);
        AsyncStorage.setItem(PREFIX + page, String(next)).catch(() => {});
      };
      const last = shown.get(page);
      if (last !== undefined) step(last);
      else
        AsyncStorage.getItem(PREFIX + page)
          .then((v) => step(v === null ? -1 : Number(v) || 0))
          .catch(() => step(-1));
      return () => {
        live = false;
      };
    }, [page, count]),
  );
  return index % count;
}
