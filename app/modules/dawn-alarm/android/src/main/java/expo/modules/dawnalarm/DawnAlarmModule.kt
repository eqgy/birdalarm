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
import android.content.pm.PackageManager
import android.os.Build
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
          AlarmStore.all(context).filter { !it.isSnooze }.forEach { AlarmScheduler.cancel(context, it.key) }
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
