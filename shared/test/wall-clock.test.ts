import { afterAll, describe, expect, it } from "vitest";
import { emptyQueue, planTopUp, wallClock } from "../src/queue";
import { localToUtc } from "../src/schedule";
import { ALL_DAYS, birds, mulberry32, rule } from "./helpers";

// Node provides it; the app's type check has no Node types.
declare const process: { env: Record<string, string | undefined> };

const originalTz = process.env.TZ;
afterAll(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

const TIMES = [
  ["7:30 AM", 7, 30],
  ["7:30 PM", 19, 30],
  ["12:00 AM", 0, 0],
  ["12:00 PM", 12, 0],
] as const;

// The UTC time each should be on 21 December, when New York is UTC-5, London 0 and Tokyo +9.
const EXPECTED_UTC: Record<string, Record<string, string>> = {
  "America/New_York": { "7:30 AM": "12:30", "7:30 PM": "00:30", "12:00 AM": "05:00", "12:00 PM": "17:00" },
  "Europe/London": { "7:30 AM": "07:30", "7:30 PM": "19:30", "12:00 AM": "00:00", "12:00 PM": "12:00" },
  "Asia/Tokyo": { "7:30 AM": "22:30", "7:30 PM": "10:30", "12:00 AM": "15:00", "12:00 PM": "03:00" },
};

describe.each(Object.keys(EXPECTED_UTC))("alarms in %s", (zone) => {
  it.each(TIMES)("%s rings at that time on the phone's clock", (label, hour, minute) => {
    // The phone is in this zone, so Date's local-time constructor stands in for iOS's Calendar.
    process.env.TZ = zone;
    const now = localToUtc({ y: 2026, m: 12, d: 20, h: 13, mi: 0 }, zone);
    const { state } = planTopUp(emptyQueue(), [rule({ hour, minute, days: ALL_DAYS })], {
      now,
      timeZone: zone,
      libraryIds: birds(3),
      blocked: new Set(),
      rng: mulberry32(1),
    });
    const alarm = state.upcoming.find((a) => a.localDate === "2026-12-21")!;
    const w = wallClock(alarm);
    expect(w).toEqual({ year: 2026, month: 12, day: 21, hour, minute });

    // What the iPhone builds from those numbers, and what the app shows and Android schedules.
    const phone = new Date(w.year, w.month - 1, w.day, w.hour, w.minute);
    expect(phone.toISOString().slice(11, 16)).toBe(EXPECTED_UTC[zone]![label]);
    expect(alarm.fireAt).toBe(phone.getTime());
  });
});
