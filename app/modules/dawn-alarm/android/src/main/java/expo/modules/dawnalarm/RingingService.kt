package expo.modules.dawnalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import java.text.DateFormat
import java.util.Date

/**
 * A ringing alarm: plays the bird on the alarm volume, quietly at first, vibrates, and shows the
 * ringing screen. It runs as a foreground service so Android doesn't stop it while the phone sleeps.
 */
class RingingService : Service() {
  private var player: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private val handler = Handler(Looper.getMainLooper())
  private var startedAt = 0L

  /** Starts at 15% and reaches full volume after 20 seconds, like on iPhone. */
  private val louder = object : Runnable {
    override fun run() {
      val progress = ((System.currentTimeMillis() - startedAt) / 20_000f).coerceAtMost(1f)
      val volume = 0.15f + 0.85f * progress
      player?.setVolume(volume, volume)
      if (progress < 1f) handler.postDelayed(this, 250)
    }
  }

  /** Nobody answered: snooze if that's on, otherwise give up. */
  private val unanswered = Runnable {
    val plan = ringing
    if (plan != null && plan.snoozeMinutes > 0 && AlarmStore.snoozesFor(this, plan.morning) < AlarmStore.SNOOZE_LIMIT) {
      snooze()
    } else {
      finish()
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_RING -> {
        val key = intent.getStringExtra(AlarmScheduler.EXTRA_KEY)
        val plan = key?.let { AlarmStore.get(this, it) }
        if (plan != null) ring(plan) else if (ringing == null) stopSelf()
      }
      ACTION_SNOOZE -> snooze()
      ACTION_STOP -> finish()
      else -> if (ringing == null) stopSelf()
    }
    return START_NOT_STICKY
  }

  private fun ring(plan: AlarmPlan) {
    silence()
    // It has fired, so it's no longer waiting.
    AlarmStore.remove(this, plan.key)
    ringing = plan
    notifications(this).cancel(SNOOZE_NOTIFICATION)

    val notification = ringingNotification(plan)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(RINGING_NOTIFICATION, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(RINGING_NOTIFICATION, notification)
    }

    wakeLock = getSystemService(PowerManager::class.java)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "aubade:ringing")
      .apply { acquire(GIVE_UP_AFTER + 60_000) }

    play(plan)
    vibrate()
    handler.postDelayed(unanswered, GIVE_UP_AFTER)
    changed?.invoke()
  }

  private fun play(plan: AlarmPlan) {
    val alarmSound = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
      .build()

    fun start(setSource: (MediaPlayer) -> Unit): MediaPlayer? {
      val next = MediaPlayer()
      return try {
        next.setAudioAttributes(alarmSound)
        setSource(next)
        next.isLooping = true
        next.prepare()
        next.setVolume(0.15f, 0.15f)
        next.start()
        next
      } catch (e: Exception) {
        Log.w(TAG, "Couldn't play a sound", e)
        next.release()
        null
      }
    }

    val song = BirdAssets.song(this, plan.sound)
    player = song?.let { id ->
      start { p -> resources.openRawResourceFd(id).use { p.setDataSource(it.fileDescriptor, it.startOffset, it.length) } }
    }
    if (player == null) {
      // Better the phone's own alarm tone than silence.
      Log.w(TAG, "No song for ${plan.sound}; using the phone's alarm sound")
      val fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      player = start { it.setDataSource(this, fallback) }
    } else {
      Log.i(TAG, "Singing ${plan.sound} for ${plan.key}")
    }
    startedAt = System.currentTimeMillis()
    handler.post(louder)
  }

  @Suppress("DEPRECATION")
  private fun vibrate() {
    val vibrator = getSystemService(Vibrator::class.java) ?: return
    val pattern = longArrayOf(0, 400, 1600)
    val alarm = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
    vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0), alarm)
  }

  private fun snooze() {
    val plan = ringing
    if (plan == null || plan.snoozeMinutes <= 0) return finish()
    val again = plan.copy(fireAt = System.currentTimeMillis() + plan.snoozeMinutes * 60_000L, isSnooze = true)
    AlarmScheduler.schedule(this, again)
    AlarmStore.addSnooze(this, plan.morning)
    Log.i(TAG, "Snoozed ${plan.morning} until ${again.fireAt}")
    notifications(this).notify(SNOOZE_NOTIFICATION, snoozingNotification(again))
    finish()
  }

  private fun silence() {
    handler.removeCallbacks(louder)
    handler.removeCallbacks(unanswered)
    player?.release()
    player = null
    getSystemService(Vibrator::class.java)?.cancel()
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
  }

  private fun finish() {
    silence()
    ringing = null
    changed?.invoke()
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  override fun onDestroy() {
    silence()
    ringing = null
    changed?.invoke()
    super.onDestroy()
  }

  private fun ringingNotification(plan: AlarmPlan): Notification {
    val screen = PendingIntent.getActivity(
      this,
      1,
      Intent(this, RingingActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      FLAGS,
    )
    val builder = Notification.Builder(this, channel(this, RINGING_CHANNEL, "Ringing alarm", NotificationManager.IMPORTANCE_HIGH))
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(plan.title)
      .setContentText("Good morning")
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setContentIntent(screen)
      .setFullScreenIntent(screen, true)
    if (plan.snoozeMinutes > 0) {
      builder.addAction(action("Snooze", PendingIntent.getService(this, 2, intent(this, ACTION_SNOOZE), FLAGS)))
      builder.addAction(action(if (plan.stopSnoozes) "I'm up" else "Stop", imUp(this, plan.morning, plan.stopSnoozes)))
    } else {
      builder.addAction(action("Stop", imUp(this, plan.morning, false)))
    }
    return builder.build()
  }

  private fun snoozingNotification(plan: AlarmPlan): Notification =
    Notification.Builder(this, channel(this, SNOOZE_CHANNEL, "Snoozing", NotificationManager.IMPORTANCE_LOW))
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle("Snoozing until " + DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(plan.fireAt)))
      .setContentText(plan.title)
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setContentIntent(AlarmScheduler.openApp(this))
      .addAction(action("I'm up", imUp(this, plan.morning, true)))
      .build()

  private fun action(label: String, intent: PendingIntent) =
    Notification.Action.Builder(null, label, intent).build()

  companion object {
    const val ACTION_RING = "expo.modules.dawnalarm.RING"
    const val ACTION_SNOOZE = "expo.modules.dawnalarm.SNOOZE"
    const val ACTION_STOP = "expo.modules.dawnalarm.STOP"

    private const val TAG = "DawnAlarm"
    private const val RINGING_CHANNEL = "ringing"
    private const val SNOOZE_CHANNEL = "snoozing"
    private const val RINGING_NOTIFICATION = 1
    const val SNOOZE_NOTIFICATION = 2
    private const val GIVE_UP_AFTER = 10 * 60_000L
    private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    /** The alarm ringing right now, if one is. */
    @Volatile
    var ringing: AlarmPlan? = null
      private set

    /** Lets the ringing screen know when to close. */
    var changed: (() -> Unit)? = null

    fun intent(context: Context, action: String) = Intent(context, RingingService::class.java).setAction(action)

    fun notifications(context: Context): NotificationManager = context.getSystemService(NotificationManager::class.java)

    private fun channel(context: Context, id: String, name: String, importance: Int): String {
      val channel = NotificationChannel(id, name, importance).apply {
        // The service plays the bird itself.
        setSound(null, null)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
      notifications(context).createNotificationChannel(channel)
      return id
    }

    /** A button that turns the alarm off through the ringing screen, which can then open the app. */
    private fun imUp(context: Context, morning: String, openApp: Boolean): PendingIntent = PendingIntent.getActivity(
      context,
      if (openApp) 3 else 4,
      Intent(context, RingingActivity::class.java)
        .setAction(if (openApp) RingingActivity.ACTION_IM_UP else RingingActivity.ACTION_OFF)
        .putExtra(RingingActivity.EXTRA_MORNING, morning)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      FLAGS,
    )
  }
}
