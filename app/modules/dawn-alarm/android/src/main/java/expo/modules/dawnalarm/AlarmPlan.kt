package expo.modules.dawnalarm

import android.content.Context
import org.json.JSONObject

/** Everything needed to ring one alarm, and to set it again when it's snoozed. */
data class AlarmPlan(
  /** The id the app gave this morning's alarm, e.g. "main:2026-11-18". */
  val morning: String,
  /** Epoch milliseconds. */
  val fireAt: Long,
  val title: String,
  /** The iPhone sound's filename, e.g. "american-robin.caf". Android plays the same bird's .m4a. */
  val sound: String?,
  val birdName: String,
  val birdId: String,
  /** 0 = no Snooze button. */
  val snoozeMinutes: Int,
  /** Whether the volume buttons snooze and "I'm up" is how you turn it off. */
  val stopSnoozes: Boolean,
  val isSnooze: Boolean = false,
  /** A timer, not a morning: re-setting alarms leaves it alone, and it has no snooze. */
  val isTimer: Boolean = false,
) {
  /** A snooze is kept apart from the morning it came from, so re-setting alarms leaves it alone. */
  val key: String get() = if (isSnooze) snoozeKey(morning) else morning

  fun toJson(): JSONObject = JSONObject()
    .put("morning", morning)
    .put("fireAt", fireAt)
    .put("title", title)
    .put("sound", sound ?: "")
    .put("birdName", birdName)
    .put("birdId", birdId)
    .put("snoozeMinutes", snoozeMinutes)
    .put("stopSnoozes", stopSnoozes)
    .put("isSnooze", isSnooze)
    .put("isTimer", isTimer)

  companion object {
    fun snoozeKey(morning: String) = "$morning#snooze"

    fun fromJson(o: JSONObject) = AlarmPlan(
      morning = o.getString("morning"),
      fireAt = o.getLong("fireAt"),
      title = o.optString("title", "Good morning"),
      sound = o.optString("sound").ifEmpty { null },
      birdName = o.optString("birdName"),
      birdId = o.optString("birdId"),
      snoozeMinutes = o.optInt("snoozeMinutes"),
      stopSnoozes = o.optBoolean("stopSnoozes"),
      isSnooze = o.optBoolean("isSnooze"),
      isTimer = o.optBoolean("isTimer"),
    )
  }
}

/**
 * What's scheduled, and how often the latest morning was snoozed. It lives in "device protected"
 * storage so it can be read after a restart, before anyone has unlocked the phone.
 */
object AlarmStore {
  private fun prefs(context: Context, name: String) =
    context.createDeviceProtectedStorageContext().getSharedPreferences(name, Context.MODE_PRIVATE)

  private fun alarms(context: Context) = prefs(context, "dawn.alarms")
  private fun state(context: Context) = prefs(context, "dawn.state")

  fun all(context: Context): List<AlarmPlan> =
    alarms(context).all.values.mapNotNull { parse(it as? String) }

  fun get(context: Context, key: String): AlarmPlan? = parse(alarms(context).getString(key, null))

  fun put(context: Context, plan: AlarmPlan) {
    alarms(context).edit().putString(plan.key, plan.toJson().toString()).commit()
  }

  fun remove(context: Context, key: String) {
    alarms(context).edit().remove(key).commit()
  }

  private fun parse(text: String?): AlarmPlan? =
    text?.let { runCatching { AlarmPlan.fromJson(JSONObject(it)) }.getOrNull() }

  fun snoozedMorning(context: Context): String = state(context).getString("snooze.morning", "") ?: ""

  fun snoozeCount(context: Context): Int = state(context).getInt("snooze.count", 0)

  fun snoozesFor(context: Context, morning: String): Int =
    if (snoozedMorning(context) == morning) snoozeCount(context) else 0

  fun addSnooze(context: Context, morning: String) {
    val next = snoozesFor(context, morning) + 1
    state(context).edit().putString("snooze.morning", morning).putInt("snooze.count", next).commit()
  }

  /** Whether we've already shown the "allow notifications?" question. */
  fun askedForNotifications(context: Context): Boolean = state(context).getBoolean("asked", false)

  fun setAskedForNotifications(context: Context) {
    state(context).edit().putBoolean("asked", true).apply()
  }
}
