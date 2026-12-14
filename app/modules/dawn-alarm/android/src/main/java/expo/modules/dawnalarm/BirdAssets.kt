package expo.modules.dawnalarm

import android.content.Context

/**
 * The bird songs and photos the app already ships. A release build files each one as an Android
 * resource named after its path: assets/audio/american-robin.m4a becomes raw/assets_audio_americanrobin.
 * Using those means the alarm adds no second copy of anything to the download.
 */
object BirdAssets {
  private fun find(context: Context, folder: String, name: String, type: String): Int? {
    val resource = "assets_${folder}_" + name.lowercase().filter { it in 'a'..'z' || it in '0'..'9' || it == '_' }
    return context.resources.getIdentifier(resource, type, context.packageName).takeIf { it != 0 }
  }

  /** `sound` is the iPhone file's name, "american-robin.caf". Null if the song isn't in this build. */
  fun song(context: Context, sound: String?): Int? =
    sound?.let { find(context, "audio", it.substringBeforeLast('.'), "raw") }

  fun photo(context: Context, birdId: String): Int? =
    if (birdId.isEmpty()) null else find(context, "birds", birdId, "drawable")
}
