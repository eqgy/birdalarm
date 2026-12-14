package expo.modules.dawnalarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.util.Log
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.max
import kotlin.math.min

/**
 * The home screen widgets. Same rules as the iPhone widget (targets/alarm-widget/BirdWidget.swift):
 * today's bird appears once that morning's alarm has gone off, or, on a day with no alarm, once
 * you've opened the app; from sunset it's a clue to tomorrow's. The app says what each day holds
 * (src/state/widget-sync.ts).
 */
internal class WidgetDay(
  /** "YYYY-MM-DD", local time. */
  val day: String,
  val id: String,
  val name: String,
  val clue: String,
  /** Epoch milliseconds. */
  val sunset: Long,
  /** When the bird may be shown; 0 = no alarm that day. */
  val alarm: Long,
  val focusX: Float,
  val focusY: Float,
  val accent: Int,
)

/** What a widget is showing at one moment. */
internal class Shown(val day: WidgetDay, val revealed: Boolean, val wokeYou: Boolean, val tomorrow: Boolean)

internal class WidgetData(private val opened: String, val days: List<WidgetDay>) {
  fun shown(now: Long): Shown? {
    val today = days.firstOrNull { it.day == key(now) } ?: return null
    if (today.sunset > 0 && now >= today.sunset) {
      val next = Calendar.getInstance().apply { timeInMillis = now; add(Calendar.DAY_OF_YEAR, 1) }.timeInMillis
      days.firstOrNull { it.day == key(next) }?.let { return Shown(it, revealed = false, wokeYou = false, tomorrow = true) }
    }
    // A second's grace: the alarm's time is rounded to whole seconds.
    if (today.alarm > 0) return Shown(today, revealed = now >= today.alarm - 1000, wokeYou = true, tomorrow = false)
    return Shown(today, revealed = opened == today.day, wokeYou = false, tomorrow = false)
  }

  /** The next moment a widget would look different: an alarm, a sunset or midnight. */
  fun nextChange(now: Long): Long {
    val midnight = Calendar.getInstance().apply {
      timeInMillis = now
      add(Calendar.DAY_OF_YEAR, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    return (days.flatMap { listOf(it.sunset, it.alarm) } + midnight).filter { it > now }.min()
  }

  companion object {
    private fun key(time: Long) = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(time))

    private fun prefs(context: Context) =
      context.createDeviceProtectedStorageContext().getSharedPreferences("dawn.widget", Context.MODE_PRIVATE)

    fun save(context: Context, json: String) {
      prefs(context).edit().putString("json", json).commit()
    }

    fun load(context: Context): WidgetData? = runCatching {
      val all = JSONObject(prefs(context).getString("json", null)!!)
      val days = all.getJSONArray("days")
      WidgetData(
        all.optString("opened"),
        (0 until days.length()).map { i ->
          val d = days.getJSONObject(i)
          WidgetDay(
            day = d.getString("day"),
            id = d.optString("id"),
            name = d.optString("name", "Warble Awake"),
            clue = d.optString("clue"),
            sunset = d.optLong("sunset") * 1000,
            alarm = d.optLong("alarm") * 1000,
            focusX = d.optDouble("focusX", 0.5).toFloat(),
            focusY = d.optDouble("focusY", 0.5).toFloat(),
            accent = runCatching { Color.parseColor(d.getString("accent")) }.getOrDefault(Color.parseColor("#A9583A")),
          )
        },
      )
    }.getOrNull()
  }
}

internal object BirdWidgets {
  const val ACTION_TICK = "expo.modules.dawnalarm.WIDGET_TICK"

  private val kinds = listOf(
    PhotoWidget::class.java to BirdArt.Look.PHOTO,
    PrintWidget::class.java to BirdArt.Look.PRINT,
    StampWidget::class.java to BirdArt.Look.STAMP,
  )

  /** Redraws every widget on the home screen. It never throws: a widget mustn't cost anyone an alarm. */
  fun update(context: Context) {
    runCatching {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val data = WidgetData.load(context)
      val now = System.currentTimeMillis()
      var any = false
      for ((provider, look) in kinds) {
        for (id in manager.getAppWidgetIds(ComponentName(context, provider))) {
          any = true
          manager.updateAppWidget(id, views(context, look, data?.shown(now), manager.getAppWidgetOptions(id)))
        }
      }
      if (any && data != null) wakeAt(context, data.nextChange(now))
    }.onFailure { Log.w("DawnAlarm", "Couldn't draw the widgets", it) }
  }

  private fun views(context: Context, look: BirdArt.Look, shown: Shown?, options: Bundle): RemoteViews {
    // In portrait a widget is its minimum width and its maximum height.
    val wide = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH).takeIf { it > 0 } ?: 160
    val tall = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT).takeIf { it > 0 } ?: 160
    val density = context.resources.displayMetrics.density
    // Big enough to be sharp, small enough for Android to accept.
    val u = min(density, 720f / max(wide, tall))
    val picture = BirdArt.widget(context, look, shown, (wide * u).toInt(), (tall * u).toInt(), u)
    return RemoteViews(context.packageName, R.layout.bird_widget).apply {
      setImageViewBitmap(R.id.bird_widget_picture, picture)
      setContentDescription(
        R.id.bird_widget_picture,
        when {
          shown == null -> "Open Warble Awake"
          shown.revealed -> shown.day.name
          else -> "A clue: ${shown.day.clue}"
        },
      )
      setOnClickPendingIntent(R.id.bird_widget_picture, AlarmScheduler.openApp(context))
    }
  }

  private fun wakeAt(context: Context, time: Long) {
    val tick = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, PhotoWidget::class.java).setAction(ACTION_TICK),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val alarms = context.getSystemService(AlarmManager::class.java)
    // Not a waking alarm: a sleeping phone's widget can wait until the screen comes on.
    if (AlarmScheduler.canScheduleExact(context)) alarms.setExact(AlarmManager.RTC, time, tick) else alarms.set(AlarmManager.RTC, time, tick)
  }
}

abstract class BirdWidgetProvider : AppWidgetProvider() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == BirdWidgets.ACTION_TICK) BirdWidgets.update(context) else super.onReceive(context, intent)
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = BirdWidgets.update(context)

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) =
    BirdWidgets.update(context)
}

class PhotoWidget : BirdWidgetProvider()

class PrintWidget : BirdWidgetProvider()

class StampWidget : BirdWidgetProvider()
