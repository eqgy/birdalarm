package expo.modules.dawnalarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build

object AlarmScheduler {
  const val EXTRA_KEY = "expo.modules.dawnalarm.KEY"

  private fun manager(context: Context) = context.getSystemService(AlarmManager::class.java)

  fun canScheduleExact(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager(context).canScheduleExactAlarms()

  /**
   * setAlarmClock is the one kind of alarm Android never delays to save battery. It also puts
   * the little clock icon in the status bar.
   */
  fun schedule(context: Context, plan: AlarmPlan) {
    AlarmStore.put(context, plan)
    manager(context).setAlarmClock(AlarmManager.AlarmClockInfo(plan.fireAt, openApp(context)), fire(context, plan.key))
  }

  fun cancel(context: Context, key: String) {
    manager(context).cancel(fire(context, key))
    AlarmStore.remove(context, key)
  }

  /** The key goes in the data URI too, which is what makes Android see each alarm as separate. */
  private fun fire(context: Context, key: String): PendingIntent = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, AlarmReceiver::class.java)
      .setData(Uri.parse("aubade-alarm:" + Uri.encode(key)))
      .putExtra(EXTRA_KEY, key),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
  )

  fun appIntent(context: Context): Intent =
    (context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent().setPackage(context.packageName))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

  fun openApp(context: Context): PendingIntent =
    PendingIntent.getActivity(context, 0, appIntent(context), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
}
