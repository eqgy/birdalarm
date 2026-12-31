package expo.modules.dawnalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.media.VolumeProvider
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import java.text.DateFormat
import java.util.Date
import kotlin.math.pow

/**
 * A ringing alarm: plays the bird on the alarm volume, quietly at first, vibrates, and shows the
 * ringing screen. It runs as a foreground service so Android doesn't stop it while the phone sleeps.
 *
 * Safety: the alarm must always be stoppable, even when Android never shows the ringing screen
 * (full-screen alerts turned off, notifications blocked, or the phone was in use and got a banner).
 * So the service itself listens for the volume and power buttons, the notification always has a
 * Stop button that talks to the service directly, and it stops on its own after a few minutes.
 */
class RingingService : Service() {
  private var player: MediaPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var screenLock: PowerManager.WakeLock? = null
  private var session: MediaSession? = null
  private var buttons: BroadcastReceiver? = null
  private val handler = Handler(Looper.getMainLooper())
  private var startedAt = 0L

  /** When the screen last came on while ringing (elapsedRealtime), or 0 while it's off. */
  private var screenOnSince = 0L

  /**
   * Starts very quietly and rises to full alarm volume over [RAMP]. The steps are even in decibels,
   * which is how loudness is heard, so it doesn't sit near silent and then jump at the end.
   */
  private val louder = object : Runnable {
    override fun run() {
      val volume = rampVolume(System.currentTimeMillis() - startedAt)
      player?.setVolume(volume, volume)
      if (volume < 1f) handler.postDelayed(this, 250)
    }
  }

  /** Nobody has touched it, so the phone has probably been left somewhere: stop. */
  private val unanswered = Runnable {
    Log.i(TAG, "Nobody stopped the alarm in ${GIVE_UP_AFTER / 60_000} minutes; stopping it")
    ringing?.let { stoppedItself(it) }
    finish()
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
      ACTION_TURN_OFF -> turnOff()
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
    if (plan.isTimer) TimerNotice.hide(this, plan.key)

    val notification = ringingNotification(plan)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(RINGING_NOTIFICATION, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(RINGING_NOTIFICATION, notification)
    }

    val power = getSystemService(PowerManager::class.java)
    wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "warbleawake:ringing")
      .apply { acquire(GIVE_UP_AFTER + 60_000) }
    // Turn the screen on and keep it on while ringing, even if Android won't show the ringing
    // screen. With the screen held on, it only goes dark when someone presses the power button.
    @Suppress("DEPRECATION")
    screenLock = power.newWakeLock(
      PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
      "warbleawake:ringing-screen",
    ).apply { acquire(GIVE_UP_AFTER + 60_000) }

    play(plan)
    vibrate()
    listenForButtons()
    handler.postDelayed(unanswered, GIVE_UP_AFTER)
    changed?.invoke()
    // The widgets may show this morning's bird now.
    BirdWidgets.update(this)
  }

  private fun play(plan: AlarmPlan) {
    val alarmSound = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
      .build()
    val first = rampVolume(0)

    fun start(setSource: (MediaPlayer) -> Unit): MediaPlayer? {
      val next = MediaPlayer()
      return try {
        next.setAudioAttributes(alarmSound)
        setSource(next)
        next.isLooping = true
        next.prepare()
        // Quiet before the first sound comes out, never loud and then turned down.
        next.setVolume(first, first)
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

  /**
   * The volume and power buttons turn the alarm off whether or not the ringing screen is showing.
   *
   * - Volume: an active media session with its own volume control gets the volume buttons, even
   *   with the screen off. As a backup, a change to the alarm volume also counts.
   * - Power: the screen is held on while ringing, so if it goes dark after being on for a second,
   *   someone pressed power. The second skips the flicker some phones make while waking up.
   */
  private fun listenForButtons() {
    session = MediaSession(this, "WarbleAwakeAlarm").apply {
      setPlaybackToRemote(object : VolumeProvider(VOLUME_CONTROL_RELATIVE, 10, 5) {
        override fun onAdjustVolume(direction: Int) {
          if (direction != 0) handler.post { turnOff() }
        }
      })
      setCallback(object : MediaSession.Callback() {
        override fun onStop() = turnOff()
        override fun onPause() = turnOff()
      })
      setPlaybackState(
        PlaybackState.Builder()
          .setState(PlaybackState.STATE_PLAYING, 0, 1f)
          .setActions(PlaybackState.ACTION_STOP or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE)
          .build(),
      )
      isActive = true
    }

    val power = getSystemService(PowerManager::class.java)
    screenOnSince = if (power.isInteractive) SystemClock.elapsedRealtime() else 0L
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        if (ringing == null) return
        when (intent.action) {
          Intent.ACTION_SCREEN_ON -> screenOnSince = SystemClock.elapsedRealtime()
          Intent.ACTION_SCREEN_OFF -> {
            val settled = screenOnSince > 0 && SystemClock.elapsedRealtime() - screenOnSince > 1_000
            screenOnSince = 0L
            if (settled) turnOff()
          }
          VOLUME_CHANGED -> {
            val stream = intent.getIntExtra(EXTRA_VOLUME_STREAM, -1)
            // Ignore anything in the first moment, while the alarm is still getting going.
            if (stream == AudioManager.STREAM_ALARM && System.currentTimeMillis() - startedAt > 500) turnOff()
          }
        }
      }
    }
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(VOLUME_CHANGED)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      registerReceiver(receiver, filter)
    }
    buttons = receiver
  }

  /**
   * A button turned the alarm off: stop, drop any snooze still waiting for this morning, and show
   * the bird that woke you. The same as Stop on the ringing screen, without needing that screen.
   */
  private fun turnOff() {
    val plan = ringing ?: return
    Log.i(TAG, "Turned off ${plan.morning}")
    AlarmScheduler.cancel(this, AlarmPlan.snoozeKey(plan.morning))
    notifications(this).cancel(SNOOZE_NOTIFICATION)
    finish()
    // A timer didn't wake anyone, so there's no "woke you up".
    if (!plan.isTimer) AfterStop.show(this, plan)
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
    buttons?.let { runCatching { unregisterReceiver(it) } }
    buttons = null
    session?.run {
      isActive = false
      release()
    }
    session = null
    screenOnSince = 0L
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
    screenLock?.let { if (it.isHeld) it.release() }
    screenLock = null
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

  /** A quiet note so someone who slept through it knows the alarm went off and stopped itself. */
  private fun stoppedItself(plan: AlarmPlan) {
    val time = DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(startedAt))
    notifications(this).notify(
      MISSED_NOTIFICATION,
      Notification.Builder(this, channel(this, MISSED_CHANNEL, "Alarm stopped by itself", NotificationManager.IMPORTANCE_LOW))
        .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
        .setContentTitle("Your $time alarm stopped by itself")
        .setContentText("Nobody turned it off for ${GIVE_UP_AFTER / 60_000} minutes. ${plan.title} sang.")
        .setCategory(Notification.CATEGORY_ALARM)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setContentIntent(AlarmScheduler.openApp(this))
        .setAutoCancel(true)
        .build(),
    )
  }

  private fun ringingNotification(plan: AlarmPlan): Notification {
    val screen = PendingIntent.getActivity(
      this,
      1,
      Intent(this, RingingActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      FLAGS,
    )
    // Stop goes straight to this service, so it works even if the ringing screen can't open.
    val stop = PendingIntent.getService(this, 5, intent(this, ACTION_TURN_OFF), FLAGS)
    val builder = Notification.Builder(this, ringingChannel(this))
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(plan.title)
      .setContentText("Press volume or power to stop")
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setContentIntent(screen)
      .setFullScreenIntent(screen, true)
      // Swiping it away (where the phone allows that) also turns the alarm off, rather than
      // leaving a song playing with nothing on screen to stop it.
      .setDeleteIntent(stop)
    if (plan.snoozeMinutes > 0) {
      builder.addAction(action("Snooze", PendingIntent.getService(this, 2, intent(this, ACTION_SNOOZE), FLAGS)))
    }
    builder.addAction(action("Stop", stop))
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
    /** Stop from a button or the notification: also drops this morning's snooze and shows the bird. */
    const val ACTION_TURN_OFF = "expo.modules.dawnalarm.TURN_OFF"

    private const val TAG = "DawnAlarm"
    const val RINGING_CHANNEL = "ringing"
    private const val SNOOZE_CHANNEL = "snoozing"
    private const val MISSED_CHANNEL = "stopped-itself"
    private const val RINGING_NOTIFICATION = 1
    const val SNOOZE_NOTIFICATION = 2
    private const val MISSED_NOTIFICATION = 3

    /** Safety net: an alarm nobody answers stops after this long. */
    const val GIVE_UP_AFTER = 5 * 60_000L

    /** How long the volume takes to rise from [QUIETEST_DB] to full. */
    const val RAMP = 45_000L
    private const val QUIETEST_DB = -36f

    private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    // Android sends this when any volume changes. It isn't in the public API but has been sent
    // the same way since Android 4, and many alarm apps use it.
    private const val VOLUME_CHANGED = "android.media.VOLUME_CHANGED_ACTION"
    private const val EXTRA_VOLUME_STREAM = "android.media.EXTRA_VOLUME_STREAM_TYPE"

    /**
     * The player's volume, 0 to 1, this long after the alarm started: -36 dB (about 2%) at first,
     * then evenly louder in decibels until full volume at [RAMP].
     */
    fun rampVolume(elapsedMs: Long): Float {
      val progress = (elapsedMs.toFloat() / RAMP).coerceIn(0f, 1f)
      if (progress >= 1f) return 1f
      val db = QUIETEST_DB * (1f - progress)
      return 10f.pow(db / 20f)
    }

    /** The alarm ringing right now, if one is. */
    @Volatile
    var ringing: AlarmPlan? = null
      private set

    /** Lets the ringing screen know when to close. */
    var changed: (() -> Unit)? = null

    fun intent(context: Context, action: String) = Intent(context, RingingService::class.java).setAction(action)

    fun notifications(context: Context): NotificationManager = context.getSystemService(NotificationManager::class.java)

    /**
     * The channel the ringing alarm uses. It's created early (see DawnAlarmModule) so the app can
     * check it hasn't been turned down or off before an alarm needs it.
     */
    fun ringingChannel(context: Context) = channel(context, RINGING_CHANNEL, "Ringing alarm", NotificationManager.IMPORTANCE_HIGH)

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
