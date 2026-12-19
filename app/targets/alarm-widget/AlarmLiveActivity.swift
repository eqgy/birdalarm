// Warble Awake Live Activity: what you see on the Lock Screen and in the Dynamic Island
// while an alarm is ringing or snoozed.
//
// - Ringing: "Good morning", and a hint to open the app to see who's singing. (iOS also shows
//   its own full alarm alert with the Stop and Snooze buttons.)
// - Snoozed: the bird's name, a big countdown to the next ring, and a Stop button.
// - A timer: its name and a countdown, in one of three layouts (metadata.look), then "done".

import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import WidgetKit

/// Must match the struct of the same name in modules/dawn-alarm/ios/DawnAlarmModule.swift.
struct DawnAlarmMetadata: AlarmMetadata {
  var birdName: String = ""
  var birdId: String = ""
  var kind: String = ""
  var label: String = ""
  var look: Int = 1
}

private let night = Color(red: 0.043, green: 0.063, blue: 0.149)
private let ember = Color(red: 0.79, green: 0.47, blue: 0.37)
private let cream = Color(red: 0.97, green: 0.93, blue: 0.86)

@main
struct DawnChorusWidgets: WidgetBundle {
  var body: some Widget {
    AlarmLiveActivity()
    BirdWidget()
  }
}

struct AlarmLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: AlarmAttributes<DawnAlarmMetadata>.self) { context in
      Group {
        if let meta = context.attributes.metadata, meta.kind == "timer" {
          TimerLockScreen(state: context.state, meta: meta)
        } else {
          LockScreenView(state: context.state, birdName: context.attributes.metadata?.birdName ?? "",
                         birdId: context.attributes.metadata?.birdId ?? "")
        }
      }
        .activityBackgroundTint(night)
        .activitySystemActionForegroundColor(cream)
    } dynamicIsland: { context in
      let bird = context.attributes.metadata?.birdName ?? ""
      let birdId = context.attributes.metadata?.birdId ?? ""
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          BirdBadge(size: 44, birdId: birdId)
        }
        DynamicIslandExpandedRegion(.trailing) {
          CountdownText(state: context.state)
            .font(.system(size: 32, weight: .light, design: .serif))
            .foregroundStyle(cream)
        }
        DynamicIslandExpandedRegion(.bottom) {
          HStack {
            if let meta = context.attributes.metadata, meta.kind == "timer" {
              TimerHeadline(state: context.state, meta: meta)
            } else {
              Headline(state: context.state, birdName: bird)
            }
            Spacer()
            StopButton(state: context.state)
          }
        }
      } compactLeading: {
        Image(systemName: context.attributes.metadata?.kind == "timer" ? "timer" : "bird.fill").foregroundStyle(ember)
      } compactTrailing: {
        CountdownText(state: context.state)
          .font(.system(size: 14, weight: .medium).monospacedDigit())
          .foregroundStyle(cream)
          .frame(maxWidth: 52)
      } minimal: {
        Image(systemName: "bird.fill").foregroundStyle(ember)
      }
      .keylineTint(ember)
    }
  }
}

private struct LockScreenView: View {
  let state: AlarmPresentationState
  let birdName: String
  let birdId: String

  var body: some View {
    HStack(spacing: 14) {
      BirdBadge(size: 52, birdId: birdId)
      VStack(alignment: .leading, spacing: 4) {
        Headline(state: state, birdName: birdName)
        CountdownText(state: state)
          .font(.system(size: 34, weight: .light, design: .serif))
          .foregroundStyle(cream)
      }
      Spacer(minLength: 8)
      StopButton(state: state)
    }
    .padding(18)
  }
}

/// The bird's photo in a circle, or a warm sunrise disc with a bird in it if there's no photo.
private struct BirdBadge: View {
  let size: CGFloat
  var birdId: String = ""
  var body: some View {
    if !birdId.isEmpty, let photo = UIImage(named: birdId) {
      Image(uiImage: photo)
        .resizable()
        .scaledToFill()
        .frame(width: size, height: size)
        .clipShape(Circle())
    } else {
      disc
    }
  }

  private var disc: some View {
    ZStack {
      Circle().fill(LinearGradient(colors: [ember, Color(red: 0.98, green: 0.78, blue: 0.55)],
                                   startPoint: .bottom, endPoint: .top))
      Image(systemName: "bird.fill")
        .font(.system(size: size * 0.45))
        .foregroundStyle(night)
    }
    .frame(width: size, height: size)
  }
}

private struct Headline: View {
  let state: AlarmPresentationState
  let birdName: String

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      switch state.mode {
      case .countdown:
        Text("SNOOZING")
          .font(.system(size: 11, weight: .semibold)).tracking(1.4)
          .foregroundStyle(ember)
        Text(birdName.isEmpty ? "Your bird sings again in" : "The \(birdName) sings again in")
          .font(.system(size: 14, design: .serif)).italic()
          .foregroundStyle(cream.opacity(0.85))
      case .paused:
        Text("PAUSED")
          .font(.system(size: 11, weight: .semibold)).tracking(1.4)
          .foregroundStyle(ember)
      default:
        Text("GOOD MORNING")
          .font(.system(size: 11, weight: .semibold)).tracking(1.4)
          .foregroundStyle(ember)
        Text(birdName.isEmpty ? "Open Warble Awake to see who's singing" : "This is the \(birdName)")
          .font(.system(size: 14, design: .serif)).italic()
          .foregroundStyle(cream.opacity(0.85))
      }
    }
  }
}

/// Counts down to the next ring while snoozed; otherwise shows the time now.
private struct CountdownText: View {
  let state: AlarmPresentationState

  var body: some View {
    switch state.mode {
    case .countdown(let countdown):
      // A range whose end is in the past would crash, so never let it end before now.
      Text(timerInterval: Date.now...max(countdown.fireDate, Date.now), countsDown: true)
        .monospacedDigit()
        .multilineTextAlignment(.leading)
    default:
      Text(Date.now, style: .time)
    }
  }
}

private struct StopButton: View {
  let state: AlarmPresentationState

  var body: some View {
    if case .countdown = state.mode {
      Button(intent: StopAlarmIntent(alarmID: state.alarmID.uuidString)) {
        Image(systemName: "xmark")
          .font(.system(size: 16, weight: .semibold))
          .foregroundStyle(night)
          .frame(width: 40, height: 40)
          .background(Circle().fill(cream))
      }
      .buttonStyle(.plain)
      .accessibilityLabel("Stop alarm")
    }
  }
}

// MARK: Timers

/// A running timer on the Lock Screen, in one of three layouts:
///   1 like a snooze: the bird's badge, the name, a big countdown and a stop button
///   2 a big countdown across the middle with a bar under it that fills up
///   3 the bird's photo large on the left, the name and countdown beside it
private struct TimerLockScreen: View {
  let state: AlarmPresentationState
  let meta: DawnAlarmMetadata

  var body: some View {
    switch meta.look {
    case 2:
      VStack(alignment: .leading, spacing: 8) {
        HStack {
          TimerHeadline(state: state, meta: meta)
          Spacer()
          StopButton(state: state)
        }
        CountdownText(state: state)
          .font(.system(size: 46, weight: .light, design: .serif))
          .foregroundStyle(cream)
        if case .countdown(let countdown) = state.mode {
          ProgressView(timerInterval: countdown.startDate...max(countdown.fireDate, countdown.startDate.addingTimeInterval(1)), countsDown: false) {
            EmptyView()
          } currentValueLabel: {
            EmptyView()
          }
          .tint(ember)
        }
      }
      .padding(18)
    case 3:
      HStack(spacing: 16) {
        BirdBadge(size: 84, birdId: meta.birdId)
        VStack(alignment: .leading, spacing: 4) {
          TimerHeadline(state: state, meta: meta)
          CountdownText(state: state)
            .font(.system(size: 36, weight: .light, design: .serif))
            .foregroundStyle(cream)
        }
        Spacer(minLength: 4)
        StopButton(state: state)
      }
      .padding(16)
    default:
      HStack(spacing: 14) {
        BirdBadge(size: 52, birdId: meta.birdId)
        VStack(alignment: .leading, spacing: 4) {
          TimerHeadline(state: state, meta: meta)
          CountdownText(state: state)
            .font(.system(size: 34, weight: .light, design: .serif))
            .foregroundStyle(cream)
        }
        Spacer(minLength: 8)
        StopButton(state: state)
      }
      .padding(18)
    }
  }
}

private struct TimerHeadline: View {
  let state: AlarmPresentationState
  let meta: DawnAlarmMetadata

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      switch state.mode {
      case .countdown:
        Text(meta.label.uppercased())
          .font(.system(size: 11, weight: .semibold)).tracking(1.4)
          .foregroundStyle(ember)
        Text(meta.birdName.isEmpty ? "A bird sings when it's done" : "The \(meta.birdName) sings when it's done")
          .font(.system(size: 14, design: .serif)).italic()
          .foregroundStyle(cream.opacity(0.85))
      default:
        Text("TIME'S UP")
          .font(.system(size: 11, weight: .semibold)).tracking(1.4)
          .foregroundStyle(ember)
        Text(meta.label.isEmpty ? "Your timer is done" : "\(meta.label) is done")
          .font(.system(size: 14, design: .serif)).italic()
          .foregroundStyle(cream.opacity(0.85))
      }
    }
  }
}
