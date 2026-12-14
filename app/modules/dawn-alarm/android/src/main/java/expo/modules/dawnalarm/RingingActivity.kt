package expo.modules.dawnalarm

import android.app.Activity
import android.app.KeyguardManager
import android.content.Intent
import android.graphics.Color
import android.graphics.Outline
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.os.SystemClock
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewOutlineProvider
import android.view.WindowManager
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextClock
import android.widget.TextView

/** The screen shown while an alarm rings, over the lock screen: the bird, the time and two buttons. */
class RingingActivity : Activity() {
  private val paper = Color.parseColor("#1D1B18")
  private val ink = Color.parseColor("#F2EBE0")
  private val accent = Color.parseColor("#E59E7E")

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    showOverLockScreen()
    handle(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handle(intent)
  }

  private fun handle(intent: Intent) {
    when (intent.action) {
      ACTION_IM_UP -> turnOff(intent.getStringExtra(EXTRA_MORNING), openApp = true)
      ACTION_OFF -> turnOff(intent.getStringExtra(EXTRA_MORNING), openApp = false)
      else -> {
        val plan = RingingService.ringing
        if (plan == null) finish() else setContentView(screen(plan))
      }
    }
  }

  override fun onStart() {
    super.onStart()
    RingingService.changed = {
      runOnUiThread { if (RingingService.ringing == null && !isFinishing) finish() }
    }
  }

  override fun onDestroy() {
    RingingService.changed = null
    super.onDestroy()
  }

  /** Stops the ringing, drops any snooze still waiting for this morning, and maybe opens the app. */
  private fun turnOff(morning: String?, openApp: Boolean) {
    val id = morning ?: RingingService.ringing?.morning
    // Ringing, or waiting out a snooze: either way this is the bird to say goodbye to.
    val plan = RingingService.ringing ?: id?.let { AlarmStore.get(this, AlarmPlan.snoozeKey(it)) }
    if (id != null) AlarmScheduler.cancel(this, AlarmPlan.snoozeKey(id))
    RingingService.notifications(this).cancel(RingingService.SNOOZE_NOTIFICATION)
    if (RingingService.ringing != null) startService(RingingService.intent(this, RingingService.ACTION_STOP))
    if (openApp) {
      // The app can't be seen behind the lock screen, so ask to unlock.
      getSystemService(KeyguardManager::class.java).requestDismissKeyguard(this, null)
      startActivity(AlarmScheduler.appIntent(this))
    }
    if (plan != null) AfterStop.show(this, plan)
    finish()
  }

  private fun snooze() {
    startService(RingingService.intent(this, RingingService.ACTION_SNOOZE))
    finish()
  }

  /** Either volume button turns the alarm off, so it can be stopped without looking. */
  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    val plan = RingingService.ringing
    val volume = event.keyCode == KeyEvent.KEYCODE_VOLUME_UP || event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN
    if (volume && plan != null) {
      if (event.action == KeyEvent.ACTION_UP) turnOff(plan.morning, openApp = false)
      return true
    }
    return super.dispatchKeyEvent(event)
  }

  /**
   * When the screen was on and showing this page. The page keeps the screen on, so if it goes dark
   * after that, someone pressed the power button. Waking up can pause the page once while the
   * screen is still dark; that pause doesn't count, because the screen was never on.
   */
  private var awakeSince = 0L

  override fun onResume() {
    super.onResume()
    awakeSince = if (getSystemService(PowerManager::class.java).isInteractive) SystemClock.elapsedRealtime() else 0L
  }

  /** The power button turns the alarm off too. */
  override fun onPause() {
    super.onPause()
    val plan = RingingService.ringing
    val screenOff = !getSystemService(PowerManager::class.java).isInteractive
    val settled = awakeSince > 0 && SystemClock.elapsedRealtime() - awakeSince > 1_000
    awakeSince = 0L
    if (plan != null && screenOff && settled && !isFinishing) turnOff(plan.morning, openApp = false)
  }

  /** Swiping back shouldn't hide a ringing alarm. */
  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
  }

  @Suppress("DEPRECATION")
  private fun showOverLockScreen() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
      )
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
  }

  private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

  private fun screen(plan: AlarmPlan): View {
    val column = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setBackgroundColor(paper)
      setPadding(dp(28), dp(48), dp(28), dp(36))
      // Leave room for the status bar and the gesture bar on top of our own margins.
      setOnApplyWindowInsetsListener { view, insets ->
        @Suppress("DEPRECATION")
        view.setPadding(dp(28), dp(24) + insets.systemWindowInsetTop, dp(28), dp(24) + insets.systemWindowInsetBottom)
        insets
      }
    }

    column.addView(TextClock(this).apply {
      format12Hour = "h:mm"
      format24Hour = "HH:mm"
      textSize = 72f
      setTextColor(ink)
      typeface = Typeface.SERIF
      gravity = Gravity.CENTER
    })

    // The photo takes whatever room is left, as a circle.
    val middle = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
    }
    BirdAssets.photo(this, plan.birdId)?.let { id ->
      middle.addView(
        ImageView(this).apply {
          setImageResource(id)
          scaleType = ImageView.ScaleType.CENTER_CROP
          contentDescription = plan.birdName
          clipToOutline = true
          outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, outline: Outline) = outline.setOval(0, 0, view.width, view.height)
          }
        },
        LinearLayout.LayoutParams(dp(240), dp(240)),
      )
    }
    middle.addView(TextView(this).apply {
      text = plan.title
      textSize = 30f
      typeface = Typeface.SERIF
      setTextColor(ink)
      gravity = Gravity.CENTER
      setPadding(0, dp(24), 0, 0)
    })
    column.addView(middle, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

    if (plan.snoozeMinutes > 0) {
      column.addView(button("Snooze ${plan.snoozeMinutes} min", filled = true) { snooze() }, wide(0))
      val off = if (plan.stopSnoozes) "I'm up" else "Stop"
      column.addView(button(off, filled = false) { turnOff(plan.morning, openApp = plan.stopSnoozes) }, wide(14))
    } else {
      column.addView(button("Stop", filled = true) { turnOff(plan.morning, openApp = false) }, wide(0))
    }
    return column
  }

  private fun wide(top: Int) = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(64)).apply { topMargin = dp(top) }

  private fun button(label: String, filled: Boolean, press: () -> Unit) = Button(this).apply {
    text = label
    textSize = 20f
    isAllCaps = false
    stateListAnimator = null
    setTextColor(if (filled) paper else ink)
    background = GradientDrawable().apply {
      cornerRadius = dp(32).toFloat()
      if (filled) setColor(accent) else setStroke(dp(2), accent)
    }
    setOnClickListener { press() }
  }

  companion object {
    const val ACTION_IM_UP = "expo.modules.dawnalarm.IM_UP"
    const val ACTION_OFF = "expo.modules.dawnalarm.OFF"
    const val EXTRA_MORNING = "expo.modules.dawnalarm.MORNING"
  }
}
