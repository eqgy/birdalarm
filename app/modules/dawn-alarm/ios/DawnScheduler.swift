// Turns one AlarmPlan into an AlarmKit alarm, with the right buttons.

import ActivityKit
import AlarmKit
import AppIntents
import Foundation
import SwiftUI

enum DawnScheduler {
  /// With a date, the alarm rings then. Without one it's a snooze, ringing after the plan's
  /// snooze time, with a countdown on the Lock Screen until it does.
  static func schedule(id: UUID, plan: AlarmPlan, at date: Date?) async throws {
    let title = LocalizedStringResource(stringLiteral: plan.title)
    let canSnooze = plan.snoozeSeconds > 0
    // Whether a snooze from this ring would still be inside the three hours. If not, this is the
    // last ring and its button says Stop.
    let ringsAt = (date ?? Date().addingTimeInterval(plan.snoozeSeconds)).timeIntervalSince1970
    var plan = plan
    plan.firstRing = plan.firstRing ?? ringsAt
    let oneMore = canSnooze && ringsAt + plan.snoozeSeconds <= (plan.firstRing ?? ringsAt) + AlarmPlan.snoozeWindow
    let stopSnoozes = oneMore && plan.stopSnoozes

    // iOS 26.1 and later show their own "slide to stop" in place of this button.
    let stopButton = AlarmButton(
      text: LocalizedStringResource(stringLiteral: stopSnoozes ? "Snooze" : "Stop"),
      textColor: .white,
      systemImageName: stopSnoozes ? "zzz" : "stop.circle")

    var stopIntent: (any LiveActivityIntent)? = nil
    var secondaryIntent: (any LiveActivityIntent)? = nil
    var secondButton: AlarmButton? = nil

    // With Stop set to snooze, "I'm up" is there on every ring, the last one too.
    if canSnooze && plan.stopSnoozes {
      secondButton = AlarmButton(text: LocalizedStringResource(stringLiteral: "I'm up"), textColor: .white, systemImageName: "sun.max.fill")
      secondaryIntent = ImUpIntent(alarmID: id.uuidString)
      if stopSnoozes {
        stopIntent = SnoozeOnStopIntent(alarmID: id.uuidString, plan: plan.json)
      }
    } else if oneMore {
      secondButton = AlarmButton(text: LocalizedStringResource(stringLiteral: "Snooze"), textColor: .white, systemImageName: "zzz")
      secondaryIntent = SnoozeButtonIntent(alarmID: id.uuidString, morning: plan.morning)
    }

    let alert: AlarmPresentation.Alert
    if let secondButton {
      alert = AlarmPresentation.Alert(title: title, stopButton: stopButton, secondaryButton: secondButton, secondaryButtonBehavior: .custom)
    } else {
      alert = AlarmPresentation.Alert(title: title, stopButton: stopButton)
    }

    // preAlert counts down before the first ring (only a snooze has one, and it needs it even
    // when it's the last); postAlert is how long the Snooze button waits.
    let preAlert: TimeInterval? = canSnooze && date == nil ? plan.snoozeSeconds : nil
    let postAlert: TimeInterval? = oneMore ? plan.snoozeSeconds : nil
    var countdown: Alarm.CountdownDuration? = nil
    let presentation: AlarmPresentation
    if preAlert != nil || postAlert != nil {
      countdown = Alarm.CountdownDuration(preAlert: preAlert, postAlert: postAlert)
      let snoozing = AlarmPresentation.Countdown(
        title: LocalizedStringResource(stringLiteral: "Snoozing"),
        pauseButton: nil)
      presentation = AlarmPresentation(alert: alert, countdown: snoozing, paused: nil)
    } else {
      presentation = AlarmPresentation(alert: alert)
    }

    let attributes = AlarmAttributes<DawnAlarmMetadata>(
      presentation: presentation,
      metadata: DawnAlarmMetadata(birdName: plan.birdName, birdId: plan.birdId),
      tintColor: Color(red: 0.79, green: 0.47, blue: 0.37))

    let sound: AlertConfiguration.AlertSound
    if let name = plan.sound, !name.isEmpty {
      sound = .named(name)
    } else {
      sound = .default
    }

    let configuration = AlarmManager.AlarmConfiguration<DawnAlarmMetadata>(
      countdownDuration: countdown,
      schedule: date.map { Alarm.Schedule.fixed($0) },
      attributes: attributes,
      stopIntent: stopIntent,
      secondaryIntent: secondaryIntent,
      sound: sound)

    _ = try await AlarmManager.shared.schedule(id: id, configuration: configuration)
  }
}
