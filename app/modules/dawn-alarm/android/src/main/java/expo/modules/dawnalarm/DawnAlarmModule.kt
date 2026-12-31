// Warble Awake alarm module for Android, with the same functions as the iPhone one.
//
// The app's shared TypeScript queue decides which alarms should exist. Each time it changes, JS
// calls replaceAll() with the full list, and this cancels the ones still waiting and sets the list
// again with AlarmManager. When one goes off, AlarmReceiver starts RingingService, which plays the
// bird and shows RingingActivity. BootReceiver sets them all again after a restart.

package expo.modules.dawnalarm

import android.Manifest
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class AlarmRequest : Record {
  @Field var id: String = ""
  /** Epoch milliseconds. */
  @Field var fireAt: Double = 0.0
  @Field var title: String = "Good morning"
  @Field var sound: String? = null
  @Field var birdName: String = ""
  @Field var birdId: String = ""
  @Field var snoozeMinutes: Double = 0.0
  @Field var stopSnoozes: Boolean = false
}

class TimerRequest : Record {
  @Field var id: String = ""
  @Field var seconds: Double = 0.0
  @Field var label: String = ""
  @Field var birdName: String = ""
  @Field var birdId: String = ""
  @Field var sound: String? = null
}

private class AlarmsDeniedException :
  CodedException("Alarms aren't allowed. Turn them on in Settings > Apps > Warble Awake > Notifications.")

class DawnAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("DawnAlarm")

    // "notDetermined" | "authorized" | "denied"
    AsyncFunction("authorizationStatus") { ->
      status()
    }

    AsyncFunction("requestAuthorization") { promise: Promise ->
      ask { promise.resolve(status()) }
    }

    // Cancel every alarm still waiting for its time, then set `alarms`. One that's ringing or
    // snoozing is left alone. Returns how many were set.
    AsyncFunction("replaceAll") { alarms: List<AlarmRequest>, promise: Promise ->
      val replace = {
        try {
          if (status() != "authorized") throw AlarmsDeniedException()
          AlarmStore.all(context).filter { !it.isSnooze && !it.isTimer }.forEach { AlarmScheduler.cancel(context, it.key) }
          val now = System.currentTimeMillis()
          val coming = alarms.filter { it.fireAt > now }
          for (request in coming) AlarmScheduler.schedule(context, request.toPlan())
          promise.resolve(coming.size)
        } catch (e: CodedException) {
          promise.reject(e)
        } catch (e: Exception) {
          promise.reject(CodedException(e.message ?: "Couldn't set the alarms", e))
        }
      }
      if (status() == "notDetermined") ask(replace) else replace()
    }

    // The latest morning that was snoozed, and how many times.
    AsyncFunction("snoozes") { ->
      mapOf("alarmId" to AlarmStore.snoozedMorning(context), "count" to AlarmStore.snoozeCount(context))
    }

    // A timer rings like an alarm when it ends; until then a notification counts down.
    AsyncFunction("startTimer") { timer: TimerRequest ->
      val label = timer.label.ifEmpty { "Timer" }
      val plan = AlarmPlan(
        morning = "timer:" + timer.id,
        fireAt = System.currentTimeMillis() + (timer.seconds * 1000).toLong().coerceAtLeast(1000),
        title = "$label is done",
        sound = timer.sound,
        birdName = timer.birdName,
        birdId = timer.birdId,
        snoozeMinutes = 0,
        stopSnoozes = false,
        isTimer = true,
      )
      AlarmScheduler.schedule(context, plan)
      TimerNotice.show(context, plan)
    }

    AsyncFunction("cancelTimer") { id: String ->
      TimerNotice.stop(context, "timer:$id")
    }

    // What the home screen widgets show.
    AsyncFunction("setWidget") { json: String ->
      WidgetData.save(context, json)
      BirdWidgets.update(context)
    }

    // Everything waiting to ring, for debugging.
    AsyncFunction("listAlarms") { ->
      AlarmStore.all(context).sortedBy { it.fireAt }.map { mapOf("uuid" to it.key, "fireAt" to it.fireAt.toDouble()) }
    }

    AsyncFunction("cancelAll") { ->
      AlarmStore.all(context).forEach { AlarmScheduler.cancel(context, it.key) }
    }

    // Whether a ringing alarm can be seen and stopped: notifications on (so the Stop button shows)
    // and full-screen alerts allowed (so the ringing screen takes over the lock screen).
    AsyncFunction("ringChecks") { ->
      ringChecks()
    }

    // Opens the phone's own settings page for one of the checks above.
    AsyncFunction("openRingSettings") { which: String ->
      val pkg = context.packageName
      val intent = when {
        which == "fullScreen" && Build.VERSION.SDK_INT >= 34 ->
          Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$pkg"))
        which == "fullScreen" ->
          Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
            .putExtra(Settings.EXTRA_CHANNEL_ID, RingingService.RINGING_CHANNEL)
        else -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
      }
      try {
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      } catch (e: Exception) {
        // Some phones lack the exact page; the app's own settings page always exists.
        context.startActivity(
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$pkg")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
      }
    }
  }

  private fun ringChecks(): Map<String, Boolean> {
    val manager = context.getSystemService(NotificationManager::class.java)
    // Make the channel now, so turning it down in settings is something we can see.
    RingingService.ringingChannel(context)
    val channel = manager.getNotificationChannel(RingingService.RINGING_CHANNEL)
    val channelOn = channel == null || channel.importance != NotificationManager.IMPORTANCE_NONE
    // Below "high", Android shows the alarm as a quiet line in the shade instead of the ringing screen.
    val channelLoud = channel == null || channel.importance >= NotificationManager.IMPORTANCE_HIGH
    val notifications = mayNotify() && manager.areNotificationsEnabled() && channelOn
    val fullScreen = (Build.VERSION.SDK_INT < 34 || manager.canUseFullScreenIntent()) && channelLoud
    return mapOf(
      "notifications" to notifications,
      "fullScreen" to fullScreen,
      "exactAlarms" to AlarmScheduler.canScheduleExact(context),
    )
  }

  private fun AlarmRequest.toPlan() = AlarmPlan(
    morning = id,
    fireAt = fireAt.toLong(),
    title = title,
    sound = sound,
    birdName = birdName,
    birdId = birdId,
    snoozeMinutes = snoozeMinutes.toInt().coerceAtLeast(0),
    stopSnoozes = stopSnoozes,
  )

  private fun mayNotify(): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
      context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

  private fun status(): String = when {
    !AlarmScheduler.canScheduleExact(context) -> "denied"
    !mayNotify() -> if (AlarmStore.askedForNotifications(context)) "denied" else "notDetermined"
    !context.getSystemService(NotificationManager::class.java).areNotificationsEnabled() -> "denied"
    else -> "authorized"
  }

  /** Android 13 and later ask before an app may show notifications, which the alarm needs. */
  private fun ask(then: () -> Unit) {
    val permissions = appContext.permissions
    if (mayNotify() || permissions == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return then()
    permissions.askForPermissions(
      {
        AlarmStore.setAskedForNotifications(context)
        then()
      },
      Manifest.permission.POST_NOTIFICATIONS,
    )
  }
}
