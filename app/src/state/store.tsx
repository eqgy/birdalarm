import type React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { dailyBird, isNightHour } from '@shared/daily';
import { emptyQueue, lastFired, planTopUp, type QueueState } from '@shared/queue';
import type { Morning, Score } from '@shared/quiz';
import type { AlarmRule, ScheduledAlarm } from '@shared/types';

import { birdById, birdsFor, detectRegion, isNightBird, localDateKey, type LibraryBird } from '@/data/birds';

import { useAlarmSync, type AlarmSyncStatus } from './alarm-sync';
import { useWidgetSync } from './widget-sync';

const KEY = 'dawn-chorus/v1';

export interface Settings {
  /** Your alarms, e.g. weekdays 6:45 and weekends 8:30. */
  rules: AlarmRule[];
  /** Minutes the Snooze button waits before ringing again. 0 = no Snooze button. */
  snoozeMinutes: number;
  /** Whether Stop and the side button snooze, leaving "I'm up" to turn the alarm off. */
  stopSnoozes: boolean;
  worldwide: boolean;
  /** 'auto' follows the phone's region setting; otherwise a region tag you picked. */
  region: string;
  blocked: string[];
  /** Whether you've confirmed the region on first launch. */
  regionConfirmed: boolean;
  /** Birds you've marked as favourites. */
  favourites: string[];
  /** Birds whose alarm has gone off for you. The Birds page fills them in. */
  met: string[];
  /** Each morning a bird woke you, oldest first. The weekly recap reads it. */
  mornings: Morning[];
  /** Right quiz answers for each bird, which is what earns it a star. */
  scores: Record<string, Score>;
  /** The Sunday whose recap you've finished. */
  recapDone?: string;
  /** Hide the morning's bird until you've guessed who it was. */
  guessMode: boolean;
  /** The id of the last alarm whose bird you've seen revealed. */
  revealed?: string;
  /** How the Birds page is ordered: by name, met ones first, or grouped by family. */
  birdSort: 'name' | 'met' | 'family';
  /** Where you tapped on a range map to say you live: a map and a square on it. Never leaves the phone. */
  home?: { grid: string; at: number };
  /** How things are lettered: as designed, with one-colour cut-out letters, or easy to read. */
  reading: 'journal' | 'calm' | 'easy';
  /** Whether the share message says how often you snoozed. On until you turn it off. */
  shareSnoozes?: boolean;
  /** Your timers, running or not. Missing until you first open Timers. */
  timers?: TimerItem[];
}

/** A countdown that ends with today's bird singing. */
export interface TimerItem {
  id: string;
  label: string;
  /** Its full length. */
  seconds: number;
  /** When it rings, while it runs (epoch ms). */
  endsAt?: number;
  /** Seconds left, while it's paused. */
  left?: number;
}

const DEFAULT_SETTINGS: Settings = {
  rules: [{ id: 'main', hour: 6, minute: 45, days: [1, 2, 3, 4, 5], skipDates: [], enabled: true }],
  snoozeMinutes: 9,
  stopSnoozes: true,
  worldwide: false,
  region: 'auto',
  blocked: [],
  regionConfirmed: false,
  favourites: [],
  met: [],
  mornings: [],
  scores: {},
  guessMode: false,
  birdSort: 'name',
  reading: 'journal',
};

interface Store {
  ready: boolean;
  settings: Settings;
  queue: QueueState;
  region: string | undefined;
  /** What the phone's region setting maps to, whatever you picked. */
  detectedRegion: string | undefined;
  library: LibraryBird[];
  /** In guess mode: this morning's alarm, while you haven't guessed or been shown its bird. */
  mystery: ScheduledAlarm | undefined;
  update: (patch: Partial<Settings>) => void;
  updateRule: (id: string, patch: Partial<AlarmRule>) => void;
  /** Adds an alarm and returns its id. */
  addRule: () => string;
  removeRule: (id: string) => void;
  toggleBlocked: (id: string) => void;
  /** Whether the phone's real alarms match the queue. */
  alarmSync: AlarmSyncStatus;
  retryAlarmSync: () => void;
}

// Kept on globalThis so that if the bundler ever loads this file twice (the web dev server's
// lazy route bundles can), every copy shares one context instead of throwing "StoreProvider missing".
const g = globalThis as { __dawnChorusStore?: React.Context<Store | null> };
const Ctx = (g.__dawnChorusStore ??= createContext<Store | null>(null));

function timeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** You've met a bird once its alarm has gone off, and the morning goes in your journal. */
function record(settings: Settings, rang: ScheduledAlarm[]): Settings {
  if (!rang.length) return settings;
  const mornings = [...settings.mornings];
  for (const a of rang) {
    if (!mornings.some((m) => m.date === a.localDate && m.birdId === a.birdId)) mornings.push({ date: a.localDate, birdId: a.birdId });
  }
  return { ...settings, met: [...new Set([...settings.met, ...rang.map((a) => a.birdId)])], mornings: mornings.slice(-400) };
}

function topUp(queue: QueueState, settings: Settings, library: LibraryBird[]): QueueState {
  const ids = library.map((b) => b.id);
  // Never let "everything is skipped" leave you with no alarm.
  const blockedAll = ids.every((id) => settings.blocked.includes(id));
  const blocked = new Set(blockedAll ? [] : settings.blocked);
  const nightIds = library.filter(isNightBird).map((b) => b.id);
  // Keep the total number of alarms on the phone around 30 however many alarms you set:
  // each alarm gets its share of the dealt mornings and of the backups.
  const active = Math.max(1, settings.rules.filter((r) => r.enabled && r.days.length).length);
  const share = Math.max(5, Math.round(14 / active));
  // The full list is handed to the native module by useAlarmSync, which replaces what's on the phone.
  return planTopUp(queue, settings.rules, {
    queueSize: share,
    backupCount: share,
    now: Date.now(),
    timeZone: timeZone(),
    libraryIds: ids,
    blocked,
    rng: Math.random,
    backupBirdId: ids[0],
    // Everyone hears the same bird on the same date (shared/src/daily.ts), unless you've given
    // an alarm a bird of its own. Alarms set at night share a night bird the same way.
    birdForDate: (date, ruleId) => {
      const rule = settings.rules.find((r) => r.id === ruleId);
      if (rule?.birdId && birdById(rule.birdId)) return rule.birdId;
      const night = rule && isNightHour(rule.hour) ? dailyBird(date, nightIds, blocked) : undefined;
      return night ?? dailyBird(date, ids, blocked);
    },
  }).state;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [queue, setQueue] = useState<QueueState>(emptyQueue);
  const detected = useMemo(() => detectRegion(), []);
  const region = settings.region === 'auto' ? detected : settings.region;
  const library = useMemo(() => birdsFor(region, settings.worldwide), [region, settings.worldwide]);

  const latest = useRef({ settings, queue });

  const commit = useCallback(
    (changed: Settings) => {
      const nextSettings = record(changed, latest.current.queue.upcoming.filter((a) => a.fireAt <= Date.now()));
      const lib = birdsFor(nextSettings.region === 'auto' ? detected : nextSettings.region, nextSettings.worldwide);
      const nextQueue = topUp(latest.current.queue, nextSettings, lib);
      latest.current = { settings: nextSettings, queue: nextQueue };
      setSettings(nextSettings);
      setQueue(nextQueue);
      AsyncStorage.setItem(KEY, JSON.stringify(latest.current)).catch(() => {});
    },
    [detected],
  );

  useEffect(() => {
    (async () => {
      let saved: { settings?: Partial<Settings>; queue?: QueueState } = {};
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) saved = JSON.parse(raw);
      } catch {}
      latest.current.queue = saved.queue ?? emptyQueue();
      // Older saves had a single `rule`; turn it into the first alarm in the list.
      const old = (saved.settings as { rule?: AlarmRule } | undefined)?.rule;
      const rules = saved.settings?.rules ?? (old ? [{ ...DEFAULT_SETTINGS.rules[0]!, ...old }] : DEFAULT_SETTINGS.rules);
      const { rule: _drop, ...rest } = (saved.settings ?? {}) as Partial<Settings> & { rule?: AlarmRule };
      commit({ ...DEFAULT_SETTINGS, ...rest, rules });
      setReady(true);
    })();
  }, [commit]);

  // Top the queue back up whenever the app comes to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') commit(latest.current.settings);
    });
    return () => sub.remove();
  }, [commit]);

  // Nothing is set on the phone, or asked of you, until the first-open pages are done.
  const sync = useAlarmSync(queue.upcoming, ready && settings.regionConfirmed, settings.snoozeMinutes, settings.stopSnoozes, settings.guessMode);
  useWidgetSync(queue, library, settings.blocked, region, ready, settings.guessMode, settings.revealed, settings.timers);

  const rang = lastFired(queue);
  const mystery =
    settings.guessMode && rang && rang.localDate === localDateKey() && rang.id !== settings.revealed && birdById(rang.birdId) ? rang : undefined;

  // The actions never change identity, so a screen that only uses them doesn't redraw for them.
  const update = useCallback((patch: Partial<Settings>) => commit({ ...latest.current.settings, ...patch }), [commit]);
  const updateRule = useCallback(
    (id: string, patch: Partial<AlarmRule>) => {
      const s = latest.current.settings;
      commit({ ...s, rules: s.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
    },
    [commit],
  );
  const addRule = useCallback(() => {
    const s = latest.current.settings;
    const id = `alarm-${Date.now().toString(36)}`;
    const rule: AlarmRule = { id, hour: 8, minute: 30, days: [0, 6], skipDates: [], enabled: true };
    commit({ ...s, rules: [...s.rules, rule] });
    return id;
  }, [commit]);
  const removeRule = useCallback(
    (id: string) => {
      const s = latest.current.settings;
      commit({ ...s, rules: s.rules.filter((r) => r.id !== id) });
    },
    [commit],
  );
  const toggleBlocked = useCallback(
    (id: string) => {
      const s = latest.current.settings;
      const blocked = s.blocked.includes(id) ? s.blocked.filter((b) => b !== id) : [...s.blocked, id];
      commit({ ...s, blocked });
    },
    [commit],
  );

  const store = useMemo<Store>(
    () => ({
      ready,
      settings,
      queue,
      region,
      detectedRegion: detected,
      library,
      mystery,
      update,
      updateRule,
      addRule,
      removeRule,
      toggleBlocked,
      alarmSync: sync.status,
      retryAlarmSync: sync.retry,
    }),
    [ready, settings, queue, region, detected, library, mystery, update, updateRule, addRule, removeRule, toggleBlocked, sync.status, sync.retry],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}
