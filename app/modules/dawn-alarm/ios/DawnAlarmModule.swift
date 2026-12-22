// Warble Awake alarm module: a thin wrapper over AlarmKit (iOS 26+).
//
// The app's shared TypeScript queue decides which alarms should exist. Each time it changes,
// JS calls replaceAll() with the full list, and this module cancels every alarm the app has
// with AlarmKit and schedules the list again. That keeps AlarmKit and the app's saved state
// from drifting apart, at the cost of re-scheduling ~28 alarms, which is cheap.
//
// Alarm ids from JS are strings like "main:2026-11-18". AlarmKit wants UUIDs, so each string
// is hashed into a stable UUID.
//
// Snooze: when snoozeMinutes > 0 the alarm can be snoozed, counting down and then ringing again.
// What each button does is in DawnSnooze.swift. The countdown is drawn by the Live Activity in
// targets/alarm-widget (AlarmKit requires one for countdowns).

import ActivityKit
import AlarmKit
import CryptoKit
import ExpoModulesCore

/// Must match the struct of the same name in targets/alarm-widget/AlarmLiveActivity.swift,
/// so the widget can read it.
struct DawnAlarmMetadata: AlarmMetadata {
  var birdName: String = ""
  /// The bird's id, which is also the name of its photo in the widget's assets.
  var birdId: String = ""
  /// "timer" for a timer; empty for a morning alarm.
  var kind: String = ""
  /// A timer's name, e.g. "Pasta".
  var label: String = ""
  /// Which Lock Screen layout a timer uses (1, 2 or 3).
  var look: Int = 1
}

struct AlarmRequest: Record {
  @Field var id: String = ""
  /// The date and time on the phone's clock (month 1-12, hour 0-23). The alarm is set from these,
  /// in the phone's own time zone, never from a timestamp worked out elsewhere.
  @Field var year: Int = 0
  @Field var month: Int = 0
  @Field var day: Int = 0
  @Field var hour: Int = 0
  @Field var minute: Int = 0
  /// Title shown on the Lock Screen and in the Dynamic Island.
  @Field var title: String = "Good morning"
  /// Exact filename of a sound in the app bundle, e.g. "american-robin.caf". Nil = system sound.
  @Field var sound: String? = nil
  /// The bird dealt to this morning, shown on the Live Activity while snoozing.
  @Field var birdName: String = ""
  @Field var birdId: String = ""
  /// Minutes Snooze waits before ringing again. 0 = no Snooze button.
  @Field var snoozeMinutes: Double = 0
  /// Whether Stop and the side button snooze, leaving "I'm up" to turn the alarm off.
  @Field var stopSnoozes: Bool = false
}

struct TimerRequest: Record {
  @Field var id: String = ""
  @Field var seconds: Double = 0
  @Field var label: String = ""
  @Field var birdName: String = ""
  @Field var birdId: String = ""
  @Field var sound: String? = nil
  @Field var look: Int = 1
}

/// Some alarms were set and some weren't. The message says how many, and why the first one failed.
final class AlarmsNotAllSetException: GenericException<String> {
  override var reason: String { param }
}

final class AlarmKitDeniedException: Exception {
  override var reason: String {
    "Alarms aren't allowed. Turn them on in Settings > Apps > Warble Awake."
  }
}

public class DawnAlarmModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DawnAlarm")

    // The first launch of a new build clears whatever an older build left on the phone.
    OnCreate {
      Self.cancelAlarmsFromOtherBuilds()
    }

    /// "notDetermined" | "authorized" | "denied"
    AsyncFunction("authorizationStatus") { () -> String in
      Self.stateName(AlarmManager.shared.authorizationState)
    }

    AsyncFunction("requestAuthorization") { () async throws -> String in
      let state = try await AlarmManager.shared.requestAuthorization()
      return Self.stateName(state)
    }

    /// Cancel every alarm that isn't ringing or snoozing, then schedule `alarms`. One that's
    /// ringing or snoozing is left alone: pressing a button on it can open the app in the
    /// background, which lands here. An alarm that can't be set doesn't stop the others; if any
    /// failed, this throws once they've all been tried.
    /// Returns how many were scheduled.
    AsyncFunction("replaceAll") { (alarms: [AlarmRequest]) async throws -> Int in
      var state = AlarmManager.shared.authorizationState
      if state == .notDetermined {
        state = try await AlarmManager.shared.requestAuthorization()
      }
      guard state == .authorized else { throw AlarmKitDeniedException() }

      for existing in try AlarmManager.shared.alarms where existing.state != .alerting && existing.state != .countdown {
        try? AlarmManager.shared.cancel(id: existing.id)
      }

      let now = Date()
      var scheduled = 0
      var failed = 0
      var firstFailure = ""
      for request in alarms {
        guard let date = Self.localDate(request) else {
          failed += 1
          continue
        }
        guard date > now else { continue }
        do {
          try await Self.schedule(request, at: date)
          scheduled += 1
        } catch {
          failed += 1
          if firstFailure.isEmpty { firstFailure = error.localizedDescription }
        }
      }
      if failed > 0 {
        throw AlarmsNotAllSetException("Only \(scheduled) of \(scheduled + failed) alarms were set. \(firstFailure)")
      }
      return scheduled
    }

    /// The latest morning that was snoozed, and how many times.
    AsyncFunction("snoozes") { () -> [String: Any] in
      ["alarmId": SnoozeCount.morning, "count": SnoozeCount.count]
    }

    /// Ids (UUID strings) and fire dates of everything currently scheduled, for debugging.
    AsyncFunction("listAlarms") { () throws -> [[String: Any]] in
      try AlarmManager.shared.alarms.map { alarm in
        var entry: [String: Any] = ["uuid": alarm.id.uuidString]
        if case .fixed(let date)? = alarm.schedule {
          entry["fireAt"] = date.timeIntervalSince1970 * 1000
        }
        return entry
      }
    }

    /// A timer is an AlarmKit countdown, like a snooze: replaceAll() leaves it alone while it runs.
    AsyncFunction("startTimer") { (timer: TimerRequest) async throws in
      var state = AlarmManager.shared.authorizationState
      if state == .notDetermined {
        state = try await AlarmManager.shared.requestAuthorization()
      }
      guard state == .authorized else { throw AlarmKitDeniedException() }
      let id = uuid(for: "timer:" + timer.id)
      try? AlarmManager.shared.cancel(id: id)
      try await DawnScheduler.scheduleTimer(id: id, request: timer)
      let timers = UserDefaults.standard.stringArray(forKey: Self.timersKey) ?? []
      UserDefaults.standard.set(Array(Set(timers + [id.uuidString])), forKey: Self.timersKey)
    }

    AsyncFunction("cancelTimer") { (id: String) in
      try? AlarmManager.shared.cancel(id: uuid(for: "timer:" + id))
    }

    AsyncFunction("cancelAll") { () throws in
      for existing in try AlarmManager.shared.alarms {
        try? AlarmManager.shared.cancel(id: existing.id)
      }
    }
  }

  private static let buildKey = "dawnAlarmBuild"
  private static let timersKey = "dawnAlarmTimers"

  /// iOS keeps alarms across app updates, so an older build's alarms would still ring. When the
  /// version or build number changes, cancel them all. One that's ringing right now is left to be
  /// stopped by hand, and so is a running timer. The app then sets its alarms afresh.
  private static func cancelAlarmsFromOtherBuilds() {
    let info = Bundle.main.infoDictionary
    let build = "\(info?["CFBundleShortVersionString"] ?? "")-\(info?["CFBundleVersion"] ?? "")"
    guard UserDefaults.standard.string(forKey: buildKey) != build else { return }
    let timers = Set(UserDefaults.standard.stringArray(forKey: timersKey) ?? [])
    do {
      for alarm in try AlarmManager.shared.alarms
      where alarm.state != .alerting && !timers.contains(alarm.id.uuidString) {
        try AlarmManager.shared.cancel(id: alarm.id)
      }
      UserDefaults.standard.set(build, forKey: buildKey)
    } catch {
      // Left unmarked, so the next launch tries again.
    }
  }

  /// When the phone's clock next reads this date and time. A time skipped by spring-forward comes
  /// out an hour later; one that happens twice in the autumn is the first.
  private static func localDate(_ request: AlarmRequest) -> Date? {
    guard request.year > 0 else { return nil }
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    return calendar.date(from: DateComponents(
      year: request.year, month: request.month, day: request.day,
      hour: request.hour, minute: request.minute))
  }

  private static func schedule(_ request: AlarmRequest, at date: Date) async throws {
    let plan = AlarmPlan(
      morning: request.id,
      title: request.title,
      sound: request.sound,
      birdName: request.birdName,
      birdId: request.birdId,
      snoozeSeconds: max(0, request.snoozeMinutes) * 60,
      stopSnoozes: request.stopSnoozes)
    try await DawnScheduler.schedule(id: uuid(for: request.id), plan: plan, at: date)
  }

  /// A stable UUID for a string id, so the same alarm always maps to the same AlarmKit id.
  static func uuid(for id: String) -> UUID {
    var bytes = Array(Insecure.MD5.hash(data: Data(id.utf8)))
    bytes[6] = (bytes[6] & 0x0F) | 0x30 // version 3 (name-based, MD5)
    bytes[8] = (bytes[8] & 0x3F) | 0x80 // RFC 4122 variant
    return UUID(uuid: (bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5], bytes[6], bytes[7],
                       bytes[8], bytes[9], bytes[10], bytes[11], bytes[12], bytes[13], bytes[14], bytes[15]))
  }

  private static func stateName(_ state: AlarmManager.AuthorizationState) -> String {
    switch state {
    case .authorized: return "authorized"
    case .denied: return "denied"
    case .notDetermined: return "notDetermined"
    @unknown default: return "notDetermined"
    }
  }
}
