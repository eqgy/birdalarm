package expo.modules.dawnalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

/** An alarm's time has come. Hand it to the service, which does the singing. */
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val key = intent.getStringExtra(AlarmScheduler.EXTRA_KEY) ?: return
    if (AlarmStore.get(context, key) == null) return
    context.startForegroundService(RingingService.intent(context, RingingService.ACTION_RING).putExtra(AlarmScheduler.EXTRA_KEY, key))
  }
}

/**
 * Android throws every alarm away when the phone restarts, and moving the clock or time zone can
 * leave them wrong, so this sets them all again from what was saved.
 */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    BirdWidgets.update(context)
    if (!AlarmScheduler.canScheduleExact(context)) return
    val now = System.currentTimeMillis()
    for (plan in AlarmStore.all(context)) {
      try {
        when {
          plan.fireAt > now -> {
            AlarmScheduler.schedule(context, plan)
            if (plan.isTimer) TimerNotice.show(context, plan)
          }
          // The phone was off at wake-up time but only just: ring now rather than not at all.
          now - plan.fireAt < LATE -> AlarmScheduler.schedule(context, plan.copy(fireAt = now + 5_000))
          else -> AlarmStore.remove(context, plan.key)
        }
      } catch (e: SecurityException) {
        Log.w("DawnAlarm", "Couldn't set ${plan.key} again", e)
      }
    }
  }

  private companion object {
    const val LATE = 15 * 60_000L
  }
}
