package expo.modules.dawnalarm

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import java.io.File
import kotlin.math.max
import kotlin.math.min

/**
 * Draws the widgets as pictures, so they can use the app's own handwriting, paper and tape, which
 * Android's widget views can't. Three looks: the photo filling the square (like the iPhone widget),
 * a print taped to paper, and a postage stamp stuck straight onto the home screen.
 */
internal object BirdArt {
  enum class Look { PHOTO, PRINT, STAMP }

  private val night = Color.parseColor("#0B1026")
  private val cream = Color.parseColor("#F7EDDB")
  private val paper = Color.parseColor("#F6F1E9")
  private val kraft = Color.parseColor("#E9DCC6")
  private val ink = Color.parseColor("#1F1B16")
  private val stampCream = Color.parseColor("#FBF6EA")

  /** The app's fonts are in the download already, filed as raw resources. */
  private fun font(context: Context, name: String): Typeface = runCatching {
    val id = context.resources.getIdentifier("node_modules_expogooglefonts_${name}_$name", "raw", context.packageName)
    val file = File(context.cacheDir, "widget-$name.ttf")
    if (!file.exists()) context.resources.openRawResource(id).use { from -> file.outputStream().use { from.copyTo(it) } }
    Typeface.createFromFile(file)
  }.getOrDefault(Typeface.SERIF)

  private fun hand(context: Context) = font(context, "caveat_600semibold")
  private fun serif(context: Context) = font(context, "fraunces_400regular")

  /** The bird's photo, shrunk to about `size` pixels on its short side. */
  fun photo(context: Context, birdId: String, size: Int): Bitmap? {
    val id = BirdAssets.photo(context, birdId) ?: return null
    val options = BitmapFactory.Options().apply {
      inScaled = false
      inJustDecodeBounds = true
    }
    BitmapFactory.decodeResource(context.resources, id, options)
    options.inSampleSize = max(1, min(options.outWidth, options.outHeight) / max(1, size))
    options.inJustDecodeBounds = false
    return BitmapFactory.decodeResource(context.resources, id, options)
  }

  /** Fills `into` with the photo, keeping the bird's head in view the way the app does. */
  private fun cover(canvas: Canvas, photo: Bitmap, into: RectF, focusX: Float, focusY: Float, paint: Paint) {
    val scale = max(into.width() / photo.width, into.height() / photo.height)
    val width = into.width() / scale
    val height = into.height() / scale
    // The bird's head goes centred across and a bit above the middle, as near as the photo allows
    // (the same rule as cropPosition in app/src/data/birds.ts).
    val left = (focusX * photo.width - 0.5f * width).coerceIn(0f, max(0f, photo.width - width))
    val top = (focusY * photo.height - 0.38f * height).coerceIn(0f, max(0f, photo.height - height))
    val from = Rect(left.toInt(), top.toInt(), (left + width).toInt(), (top + height).toInt())
    canvas.drawBitmap(photo, from, into, paint)
  }

  fun cropped(photo: Bitmap, width: Int, height: Int, focusX: Float, focusY: Float): Bitmap {
    val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    cover(Canvas(out), photo, RectF(0f, 0f, width.toFloat(), height.toFloat()), focusX, focusY, smooth())
    return out
  }

  private fun smooth() = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

  private fun fill(color: Int) = smooth().apply { this.color = color }

  private fun words(text: String, face: Typeface, size: Float, color: Int, width: Float, lines: Int, centred: Boolean): StaticLayout {
    val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      typeface = face
      textSize = size
      this.color = color
    }
    // A long name gets a little smaller before it's allowed to wrap or be cut off.
    while (lines <= 2 && paint.measureText(text) > width * 1.02f && paint.textSize > size * 0.78f) paint.textSize *= 0.95f
    val room = max(1, width.toInt())
    return StaticLayout.Builder.obtain(text, 0, text.length, paint, room)
      .setAlignment(if (centred) Layout.Alignment.ALIGN_CENTER else Layout.Alignment.ALIGN_NORMAL)
      .setMaxLines(lines)
      .setEllipsize(TextUtils.TruncateAt.END)
      .setLineSpacing(0f, 0.92f)
      .setIncludePad(false)
      .build()
  }

  private fun StaticLayout.at(canvas: Canvas, x: Float, y: Float) {
    canvas.save()
    canvas.translate(x, y)
    draw(canvas)
    canvas.restore()
  }

  /**
   * One widget, `width` by `height` pixels. `u` is how many of those pixels make one density point.
   * With nothing from the app yet, `shown` is null.
   */
  fun widget(context: Context, look: Look, shown: Shown?, width: Int, height: Int, u: Float): Bitmap {
    val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    val photo = shown?.let { photo(context, it.day.id, max(width, height)) }
    // A bird still to be guessed is only a smear of its colors.
    val picture = if (photo != null && shown?.revealed == false) {
      val tiny = Bitmap.createScaledBitmap(photo, 14, max(1, 14 * photo.height / photo.width), true)
      Bitmap.createScaledBitmap(tiny, 56, max(1, 56 * photo.height / photo.width), true)
    } else {
      photo
    }
    when (look) {
      Look.PHOTO -> fullPhoto(context, canvas, shown, picture, width.toFloat(), height.toFloat(), u)
      Look.PRINT -> print(context, canvas, shown, picture, width.toFloat(), height.toFloat(), u)
      Look.STAMP -> stamp(context, canvas, shown, picture, width.toFloat(), height.toFloat(), u)
    }
    return out
  }

  private fun label(shown: Shown) = when {
    shown.revealed -> if (shown.wokeYou) "woke you up" else "today's bird"
    else -> if (shown.tomorrow) "tomorrow's bird" else "today's bird"
  }

  private fun fullPhoto(context: Context, canvas: Canvas, shown: Shown?, photo: Bitmap?, w: Float, h: Float, u: Float) {
    canvas.clipPath(Path().apply { addRoundRect(0f, 0f, w, h, 22 * u, 22 * u, Path.Direction.CW) })
    canvas.drawColor(night)
    val revealed = shown?.revealed == true
    if (shown != null && photo != null) {
      cover(canvas, photo, RectF(0f, 0f, w, h), shown.day.focusX, shown.day.focusY, smooth().apply { alpha = if (revealed) 255 else 140 })
    }
    canvas.drawRect(0f, 0f, w, h, Paint().apply {
      shader = LinearGradient(0f, h * 0.4f, 0f, h, 0x000B1026, if (revealed) 0xE60B1026.toInt() else 0x990B1026.toInt(), Shader.TileMode.CLAMP)
    })
    val pad = 14 * u
    val room = w - 2 * pad
    val face = serif(context)
    val (first, second) = when {
      shown == null -> words("Warble Awake", face, 19 * u, cream, room, 1, false) to words("Open the app", Typeface.DEFAULT, 12 * u, cream, room, 1, false)
      revealed -> words(shown.day.name, face, 19 * u, cream, room, 2, false) to words(label(shown), Typeface.DEFAULT, 12 * u, 0xC0F7EDDB.toInt(), room, 1, false)
      else -> words(if (shown.tomorrow) "Tomorrow" else "Today", face, 19 * u, cream, room, 1, false) to
        words(shown.day.clue, Typeface.DEFAULT, 12 * u, 0xD0F7EDDB.toInt(), room, 3, false)
    }
    val top = h - pad - first.height - 2 * u - second.height
    first.at(canvas, pad, top)
    second.at(canvas, pad, top + first.height + 2 * u)
  }

  private fun print(context: Context, canvas: Canvas, shown: Shown?, photo: Bitmap?, w: Float, h: Float, u: Float) {
    canvas.drawRoundRect(0f, 0f, w, h, 22 * u, 22 * u, fill(paper))
    val face = hand(context)
    val accent = shown?.day?.accent ?: ink
    val pad = 10 * u
    val room = w - 2 * pad
    val revealed = shown?.revealed == true
    val caption = when {
      shown == null -> words("open Warble Awake", face, 21 * u, ink, room, 1, true)
      revealed -> words(shown.day.name, face, 22 * u, ink, room, 2, true)
      else -> words(shown.day.clue, face, 16 * u, ink, room, 3, true)
    }
    val note = shown?.let { words(label(it), face, 15 * u, accent, room, 1, true) }
    val words = caption.height + (note?.height ?: 0)
    val card = RectF(15 * u, 15 * u, w - 15 * u, max(15 * u + 40 * u, h - words - 14 * u))

    canvas.save()
    canvas.rotate(-2.5f, card.centerX(), card.centerY())
    canvas.drawRect(card, fill(Color.WHITE).apply { setShadowLayer(5 * u, 0f, 2 * u, 0x553B2A1A) })
    val inside = RectF(card.left + 5 * u, card.top + 5 * u, card.right - 5 * u, card.bottom - 5 * u)
    if (shown != null && photo != null && revealed) {
      cover(canvas, photo, inside, shown.day.focusX, shown.day.focusY, smooth())
    } else {
      canvas.drawRect(inside, fill(kraft))
      val mark = words("?", face, min(64 * u, inside.height() * 0.85f), accent, inside.width(), 1, true)
      mark.at(canvas, inside.left, inside.centerY() - mark.height / 2f)
    }
    canvas.restore()

    // Masking tape, tinted with the bird's color.
    canvas.save()
    canvas.rotate(5f, w / 2, card.top)
    val tape = Color.argb(150, (Color.red(accent) + 2 * 233) / 3, (Color.green(accent) + 2 * 220) / 3, (Color.blue(accent) + 2 * 198) / 3)
    canvas.drawRect(w / 2 - 24 * u, card.top - 8 * u, w / 2 + 24 * u, card.top + 8 * u, fill(tape))
    canvas.restore()

    var y = h - words - 6 * u
    caption.at(canvas, pad, y)
    y += caption.height
    note?.at(canvas, pad, y)
  }

  private fun stamp(context: Context, canvas: Canvas, shown: Shown?, photo: Bitmap?, w: Float, h: Float, u: Float) {
    val face = hand(context)
    val accent = shown?.day?.accent ?: ink
    val edge = RectF(9 * u, 9 * u, w - 9 * u, h - 9 * u)
    val revealed = shown?.revealed == true

    canvas.save()
    canvas.rotate(-2.5f, w / 2, h / 2)
    // The paper on its own layer, so the perforations can be bitten out of it.
    val layer = canvas.saveLayer(null, null)
    canvas.drawRect(edge, fill(stampCream))
    val bite = smooth().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR) }
    val across = max(1, (edge.width() / (11 * u)).toInt())
    for (i in 0..across) {
      val x = edge.left + edge.width() * i / across
      canvas.drawCircle(x, edge.top, 3.4f * u, bite)
      canvas.drawCircle(x, edge.bottom, 3.4f * u, bite)
    }
    val down = max(1, (edge.height() / (11 * u)).toInt())
    for (i in 0..down) {
      val y = edge.top + edge.height() * i / down
      canvas.drawCircle(edge.left, y, 3.4f * u, bite)
      canvas.drawCircle(edge.right, y, 3.4f * u, bite)
    }
    canvas.restoreToCount(layer)

    val room = edge.width() - 14 * u
    val name = when {
      shown == null -> words("open Warble Awake", face, 19 * u, ink, room, 1, true)
      revealed -> words(shown.day.name, face, 20 * u, ink, room, 2, true)
      else -> words(label(shown), face, 19 * u, ink, room, 1, true)
    }
    val window = RectF(edge.left + 8 * u, edge.top + 8 * u, edge.right - 8 * u, edge.bottom - name.height - 9 * u)
    if (shown != null && photo != null && revealed) {
      cover(canvas, photo, window, shown.day.focusX, shown.day.focusY, smooth())
    } else {
      canvas.drawRect(window, fill(kraft))
      if (shown == null) {
        val mark = words("?", face, min(64 * u, window.height() * 0.85f), ink, window.width(), 1, true)
        mark.at(canvas, window.left, window.centerY() - mark.height / 2f)
      } else {
        val clue = words(shown.day.clue, face, 17 * u, ink, window.width() - 10 * u, 4, true)
        clue.at(canvas, window.left + 5 * u, window.centerY() - clue.height / 2f)
      }
    }
    name.at(canvas, edge.left + 7 * u, window.bottom + 3 * u)
    canvas.restore()

    // A rubber stamp over the corner on a morning it woke you.
    if (shown?.revealed == true && shown.wokeYou) {
      val x = w - 34 * u
      val y = 34 * u
      canvas.drawCircle(x, y, 23 * u, fill(0xE6FBF6EA.toInt()))
      val ring = smooth().apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.6f * u
        color = accent
      }
      canvas.drawCircle(x, y, 23 * u, ring)
      canvas.drawCircle(x, y, 19.5f * u, ring)
      canvas.save()
      canvas.rotate(-8f, x, y)
      val woke = words("woke\nyou", face, 15 * u, accent, 40 * u, 2, true)
      woke.at(canvas, x - 20 * u, y - woke.height / 2f)
      canvas.restore()
    }
  }
}
