// What happens when someone presses a button on a ringing alarm.
//
// By default every way of switching it off snoozes it: AlarmKit treats the iPhone's side button
// exactly like the Stop button, so the only way to make the side button snooze is to make Stop
// snooze too. "I'm up" is the button that really turns it off.
//
// Snoozing stops after three hours, so a phone left at home doesn't ring all day. It's decided
// when each ring is set: the last one's button says Stop (see DawnScheduler), so a button that
// says Snooze always snoozes.
//
// These are App Intents, which iOS runs inside the app even when it isn't open. They can live in
// this pod because Xcode 26 collects App Intents from static libraries.

import AlarmKit
import AppIntents
import Foundation

/// Everything needed to set an alarm again when it's snoozed. Passed along inside the intents.
struct AlarmPlan: Codable {
  /// The id the app gave this morning's alarm, e.g. "main:2026-11-18".
  var morning: String
  var title: String
  var sound: String?
  var birdName: String
  var birdId: String
  var snoozeSeconds: Double
  /// Whether Stop (and the side button) snooze instead of stopping.
  var stopSnoozes: Bool
  /// When this morning's alarm first rang, in seconds since 1970. Optional so that an alarm set
  /// by an older version of the app can still be read.
  var firstRing: Double?

  /// How long after the first ring you can keep snoozing.
  static let snoozeWindow: Double = 3 * 60 * 60

  var json: String {
    (try? JSONEncoder().encode(self)).flatMap { String(data: $0, encoding: .utf8) } ?? ""
  }

  static func from(json: String) -> AlarmPlan? {
    try? JSONDecoder().decode(AlarmPlan.self, from: Data(json.utf8))
  }
}

/// How many times the latest morning was snoozed, for the app's share message.
enum SnoozeCount {
  private static let morningKey = "dawn.snooze.morning"
  private static let countKey = "dawn.snooze.count"

  static var morning: String { UserDefaults.standard.string(forKey: morningKey) ?? "" }
  static var count: Int { UserDefaults.standard.integer(forKey: countKey) }

  static func count(for id: String) -> Int { morning == id ? count : 0 }

  static func add(to id: String) {
    let next = count(for: id) + 1
    UserDefaults.standard.set(id, forKey: morningKey)
    UserDefaults.standard.set(next, forKey: countKey)
  }
}

/// Marks an alarm as switched off on purpose, in case stopping it from code also runs the
/// stop intent. targets/alarm-widget/_shared/StopAlarmIntent.swift writes the same key.
enum ImUp {
  private static func key(_ alarmID: String) -> String { "dawn.up." + alarmID }

  static func mark(_ alarmID: String) {
    UserDefaults.standard.set(true, forKey: key(alarmID))
  }

  /// True once for an alarm that was marked.
  static func take(_ alarmID: String) -> Bool {
    let marked = UserDefaults.standard.bool(forKey: key(alarmID))
    if marked { UserDefaults.standard.removeObject(forKey: key(alarmID)) }
    return marked
  }
}

/// Runs when the alarm is stopped by the Stop button or the side button: sets it to ring again.
public struct SnoozeOnStopIntent: LiveActivityIntent {
  public static let title: LocalizedStringResource = "Snooze alarm"
  public static let isDiscoverable: Bool = false

  @Parameter(title: "Alarm ID")
  public var alarmID: String

  @Parameter(title: "Alarm")
  public var plan: String

  public init() {}

  public init(alarmID: String, plan: String) {
    self.alarmID = alarmID
    self.plan = plan
  }

  public func perform() async throws -> some IntentResult {
    if ImUp.take(alarmID) { return .result() }
    guard let details = AlarmPlan.from(json: plan) else { return .result() }
    // The stopped alarm is already gone by now, so the snooze is a new one.
    try await DawnScheduler.schedule(id: UUID(), plan: details, at: nil)
    SnoozeCount.add(to: details.morning)
    return .result()
  }
}

/// The "I'm up" button: turns the alarm off for good and opens the app to today's bird.
public struct ImUpIntent: LiveActivityIntent {
  public static let title: LocalizedStringResource = "I'm up"
  public static let isDiscoverable: Bool = false
  public static let openAppWhenRun: Bool = true

  @Parameter(title: "Alarm ID")
  public var alarmID: String

  public init() {}

  public init(alarmID: String) {
    self.alarmID = alarmID
  }

  public func perform() async throws -> some IntentResult {
    ImUp.mark(alarmID)
    if let id = UUID(uuidString: alarmID) {
      try? AlarmManager.shared.stop(id: id)
    }
    return .result()
  }
}

/// The Snooze button, for when Stop is left to just stop.
public struct SnoozeButtonIntent: LiveActivityIntent {
  public static let title: LocalizedStringResource = "Snooze alarm"
  public static let isDiscoverable: Bool = false

  @Parameter(title: "Alarm ID")
  public var alarmID: String

  @Parameter(title: "Morning")
  public var morning: String

  public init() {}

  public init(alarmID: String, morning: String) {
    self.alarmID = alarmID
    self.morning = morning
  }

  public func perform() async throws -> some IntentResult {
    if let id = UUID(uuidString: alarmID) {
      try AlarmManager.shared.countdown(id: id)
      SnoozeCount.add(to: morning)
    }
    return .result()
  }
}
