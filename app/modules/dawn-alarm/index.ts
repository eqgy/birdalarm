/**
 * JS side of the Warble Awake alarm module. On an iPhone build it talks to AlarmKit (ios/), on an
 * Android build to AlarmManager (android/). In Expo Go and on the web the native module is missing
 * and `DawnAlarm` is null, so callers must check `alarmsAvailable` first.
 */
import { requireOptionalNativeModule } from 'expo';

export type AlarmAuthorization = 'notDetermined' | 'authorized' | 'denied';

export interface AlarmRequest {
  id: string;
  /** Epoch milliseconds. Android schedules from this. */
  fireAt: number;
  /** The date and time on the phone's clock (month 1-12, hour 0-23). iPhone schedules from these. */
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  title: string;
  /** The bird dealt to this morning, for the Live Activity. */
  birdName?: string;
  /** The bird's id; the Live Activity uses it to find the bird's photo. */
  birdId?: string;
  /** Minutes Snooze waits; 0 or missing = no Snooze button. */
  snoozeMinutes?: number;
  /** Stop and the side button (volume buttons on Android) snooze, and "I'm up" turns it off. */
  stopSnoozes?: boolean;
  /** Exact bundled sound filename, or omit for the system alarm sound. */
  sound?: string;
}

/** A countdown that ends with a bird singing. */
export interface TimerRequest {
  /** The app's id for it; starting the same id again replaces it. */
  id: string;
  /** How long from now it rings. */
  seconds: number;
  /** What it's for, e.g. "Pasta", shown on the Lock Screen and in the notification. */
  label: string;
  birdName?: string;
  birdId?: string;
  /** Exact bundled sound filename, or omit for the system alarm sound. */
  sound?: string;
  /** Which Lock Screen layout to use while it counts down (1, 2 or 3). */
  look?: number;
}

interface DawnAlarmNative {
  authorizationStatus(): Promise<AlarmAuthorization>;
  requestAuthorization(): Promise<AlarmAuthorization>;
  replaceAll(alarms: AlarmRequest[]): Promise<number>;
  listAlarms(): Promise<{ uuid: string; fireAt?: number }[]>;
  cancelAll(): Promise<void>;
  /** Starts a timer: it counts down on the Lock Screen and rings like an alarm when it ends. */
  startTimer?(timer: TimerRequest): Promise<void>;
  /** Cancels a timer, counting down or ringing. */
  cancelTimer?(id: string): Promise<void>;
  /** The latest morning that was snoozed (its alarm id), and how many times. */
  snoozes(): Promise<{ alarmId: string; count: number }>;
  /** Android only: what the home screen widgets show (see src/state/widget-sync.ts). */
  setWidget?(json: string): Promise<void>;
  /** Android only: whether a ringing alarm can be seen and stopped. */
  ringChecks?(): Promise<RingChecks>;
  /** Android only: opens the phone's settings page for one check. */
  openRingSettings?(which: keyof RingChecks): Promise<void>;
}

/** What a ringing alarm needs on Android to show itself and its Stop button. */
export interface RingChecks {
  /** Notifications on, including the "Ringing alarm" channel: the Stop button lives there. */
  notifications: boolean;
  /** Full-screen alerts allowed: the ringing screen takes over the lock screen. */
  fullScreen: boolean;
  /** Alarms & reminders allowed: it rings at the exact minute. */
  exactAlarms: boolean;
}

export const DawnAlarm = requireOptionalNativeModule<DawnAlarmNative>('DawnAlarm');
export const alarmsAvailable = DawnAlarm !== null;
