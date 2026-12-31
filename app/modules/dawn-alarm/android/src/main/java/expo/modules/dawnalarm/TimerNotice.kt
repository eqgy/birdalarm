package expo.modules.dawnalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * A timer counting down: an ongoing notification whose clock runs down to zero by itself, with a
 * Cancel button. Android's nearest thing to a Live Activity. It goes away when the timer rings or
 * is cancelled.
 */
object TimerNotice {
  private const val CHANNEL = "timers"

  private fun id(key: String) = 1000 + (key.hashCode() and 0xFFFF)

  fun show(context: Context, plan: AlarmPlan) {
    val manager = RingingService.notifications(context)
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL, "Timers counting down", NotificationManager.IMPORTANCE_LOW).apply {
        setSound(null, null)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      },
    )
    val cancel = PendingIntent.getBroadcast(
      context,
      id(plan.key),
      Intent(context, TimerCancelReceiver::class.java).putExtra(AlarmScheduler.EXTRA_KEY, plan.key),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val name = plan.title.removeSuffix(" is done")
    val notice = Notification.Builder(context, CHANNEL)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(name)
      .setContentText(if (plan.birdName.isNotEmpty()) "The ${plan.birdName} sings when it's done" else "A bird sings when it's done")
      .setWhen(plan.fireAt)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(Notification.CATEGORY_STOPWATCH)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setContentIntent(AlarmScheduler.openApp(context))
      .addAction(Notification.Action.Builder(null, "Cancel", cancel).build())
      .build()
    manager.notify(id(plan.key), notice)
  }

  fun hide(context: Context, key: String) = RingingService.notifications(context).cancel(id(key))

  /** Cancels the timer, whether it's still counting down or already ringing. */
  fun stop(context: Context, key: String) {
    AlarmScheduler.cancel(context, key)
    hide(context, key)
    if (RingingService.ringing?.key == key) {
      context.startService(RingingService.intent(context, RingingService.ACTION_TURN_OFF))
    }
  }
}

/** The Cancel button on a timer's notification. */
class TimerCancelReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val key = intent.getStringExtra(AlarmScheduler.EXTRA_KEY) ?: return
    TimerNotice.stop(context, key)
  }
}
