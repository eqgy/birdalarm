package expo.modules.dawnalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.graphics.Color
import android.widget.RemoteViews

/**
 * Once an alarm is turned off, the bird that sang stays on the lock screen for a couple of minutes, as
 * a print taped to paper. It makes no sound. In guess mode the alarm carries no bird, so nothing is
 * shown.
 */
internal object AfterStop {
  private const val CHANNEL = "bird"
  private const val ID = 3
  private const val STAYS = 2 * 60_000L

  /** It never throws: a photo mustn't get in the way of turning an alarm off. */
  fun show(context: Context, plan: AlarmPlan) {
    runCatching {
      val photo = BirdArt.photo(context, plan.birdId, 600) ?: return
      val day = WidgetData.load(context)?.days?.firstOrNull { it.id == plan.birdId }
      val x = day?.focusX ?: 0.5f
      val y = day?.focusY ?: 0.5f
      val manager = context.getSystemService(NotificationManager::class.java)
      // "Default" rather than "low", or the lock screen hides it. The sound is what's turned off.
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL, "The bird that woke you", NotificationManager.IMPORTANCE_DEFAULT).apply {
          setSound(null, null)
          enableVibration(false)
        },
      )
      val accent = day?.accent ?: Color.parseColor("#A9583A")
      val bird = WidgetDay("", plan.birdId, plan.birdName, "", 0, 0, x, y, accent)
      val u = context.resources.displayMetrics.density
      // A notification's picture can be no more than 256 points tall.
      val side = (220 * u).toInt()
      val card = BirdArt.widget(context, BirdArt.Look.PRINT, Shown(bird, revealed = true, wokeYou = true, tomorrow = false), side, side, u)
      val picture = RemoteViews(context.packageName, R.layout.bird_widget).apply {
        setImageViewBitmap(R.id.bird_widget_picture, card)
        setContentDescription(R.id.bird_widget_picture, plan.birdName)
      }
      val folded = RemoteViews(context.packageName, R.layout.bird_after_folded).apply {
        setTextViewText(R.id.bird_after_name, plan.birdName)
        setImageViewBitmap(R.id.bird_after_photo, BirdArt.cropped(photo, 160, 160, x, y))
      }
      manager.notify(
        ID,
        Notification.Builder(context, CHANNEL)
          .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
          .setContentTitle(plan.birdName)
          .setContentText("Woke you up")
          .setStyle(Notification.DecoratedCustomViewStyle())
          // Folded up it's the name and a small photo; opened out it's the print.
          .setCustomContentView(folded)
          .setCustomBigContentView(picture)
          .setContentIntent(AlarmScheduler.openApp(context))
          .setVisibility(Notification.VISIBILITY_PUBLIC)
          .setAutoCancel(true)
          .setTimeoutAfter(STAYS)
          .build(),
      )
    }
  }
}
