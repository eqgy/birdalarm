/**
 * JS side of the Warble Awake alarm module. On an iPhone build it talks to AlarmKit (ios/), on an
 * Android build to AlarmManager (android/). In Expo Go and on the web the native module is missing
 * and `DawnAlarm` is null, so callers must check `alarmsAvailable` first.
 */
import { requireOptionalNativeModule } from 'expo';

export type AlarmAuthorization = 'notDetermined' | 'authorized' | 'denied';

export interface AlarmRequest {
  id: string;
  /** Epoch milliseconds. */
  fireAt: number;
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

interface DawnAlarmNative {
  authorizationStatus(): Promise<AlarmAuthorization>;
  requestAuthorization(): Promise<AlarmAuthorization>;
  replaceAll(alarms: AlarmRequest[]): Promise<number>;
  listAlarms(): Promise<{ uuid: string; fireAt?: number }[]>;
  cancelAll(): Promise<void>;
  /** The latest morning that was snoozed (its alarm id), and how many times. */
  snoozes(): Promise<{ alarmId: string; count: number }>;
  /** Android only: what the home screen widgets show (see src/state/widget-sync.ts). */
  setWidget?(json: string): Promise<void>;
}

export const DawnAlarm = requireOptionalNativeModule<DawnAlarmNative>('DawnAlarm');
export const alarmsAvailable = DawnAlarm !== null;
