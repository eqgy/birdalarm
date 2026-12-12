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
    let stopSnoozes = canSnooze && plan.stopSnoozes

    // iOS 26.1 and later show their own "slide to stop" in place of this button.
    let stopButton = AlarmButton(
      text: LocalizedStringResource(stringLiteral: stopSnoozes ? "Snooze" : "Stop"),
      textColor: .white,
      systemImageName: stopSnoozes ? "zzz" : "stop.circle")

    let presentation: AlarmPresentation
    var countdown: Alarm.CountdownDuration? = nil
    var stopIntent: (any LiveActivityIntent)? = nil
    var secondaryIntent: (any LiveActivityIntent)? = nil

    if canSnooze {
      let secondButton = AlarmButton(
        text: LocalizedStringResource(stringLiteral: stopSnoozes ? "I'm up" : "Snooze"),
        textColor: .white,
        systemImageName: stopSnoozes ? "sun.max.fill" : "zzz")
      let alert = AlarmPresentation.Alert(
        title: title,
        stopButton: stopButton,
        secondaryButton: secondButton,
        secondaryButtonBehavior: .custom)
      let snoozing = AlarmPresentation.Countdown(
        title: LocalizedStringResource(stringLiteral: "Snoozing"),
        pauseButton: nil)
      presentation = AlarmPresentation(alert: alert, countdown: snoozing, paused: nil)
      // preAlert counts down before the first ring (only a snooze has one);
      // postAlert is how long the Snooze button waits.
      countdown = Alarm.CountdownDuration(
        preAlert: date == nil ? plan.snoozeSeconds : nil,
        postAlert: plan.snoozeSeconds)

      if stopSnoozes {
        stopIntent = SnoozeOnStopIntent(alarmID: id.uuidString, plan: plan.json)
        secondaryIntent = ImUpIntent(alarmID: id.uuidString)
      } else {
        secondaryIntent = SnoozeButtonIntent(alarmID: id.uuidString, morning: plan.morning)
      }
    } else {
      presentation = AlarmPresentation(alert: AlarmPresentation.Alert(title: title, stopButton: stopButton))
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
