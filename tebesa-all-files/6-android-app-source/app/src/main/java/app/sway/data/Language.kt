package app.sway.data

import android.content.Context
import androidx.annotation.StringRes
import app.sway.R

/** Languages offered on the language picker, in the order they are shown. */
enum class AppLanguage(val code: String, val nativeName: String, val englishName: String, val rtl: Boolean = false) {
    Amharic("am", "አማርኛ", "Amharic"),
    English("en", "English", "English"),
    Arabic("ar", "العربية", "Arabic", rtl = true),
    Tigrinya("ti", "ትግርኛ", "Tigrinya"),
    Oromo("om", "Afaan Oromoo", "Oromo"),
    Somali("so", "Soomaali", "Somali");

    companion object {
        fun fromCode(code: String?) = entries.firstOrNull { it.code == code }
    }
}

/** Remembers the chosen language between launches. */
class LanguageStore(context: Context) {
    private val prefs = context.getSharedPreferences("sway_prefs", Context.MODE_PRIVATE)
    fun load(): AppLanguage? = AppLanguage.fromCode(prefs.getString("language", null))
    fun save(lang: AppLanguage) = prefs.edit().putString("language", lang.code).apply()
}

/** Interest names are stored in English (they are data); this maps them to translated labels. */
@StringRes
fun interestRes(name: String): Int? = when (name) {
    "Hiking" -> R.string.int_hiking; "Coffee" -> R.string.int_coffee; "Live music" -> R.string.int_live_music
    "Climbing" -> R.string.int_climbing; "Cooking" -> R.string.int_cooking; "Film photography" -> R.string.int_film_photography
    "Board games" -> R.string.int_board_games; "Yoga" -> R.string.int_yoga; "Cycling" -> R.string.int_cycling
    "Travel" -> R.string.int_travel; "Jazz" -> R.string.int_jazz; "Running" -> R.string.int_running
    "Museums" -> R.string.int_museums; "Gardening" -> R.string.int_gardening; "Pottery" -> R.string.int_pottery
    "Sci-fi" -> R.string.int_sci_fi; "Dogs" -> R.string.int_dogs; "Cats" -> R.string.int_cats
    "Karaoke" -> R.string.int_karaoke; "Swimming" -> R.string.int_swimming; "Baking" -> R.string.int_baking
    "Podcasts" -> R.string.int_podcasts; "Poetry" -> R.string.int_poetry; "Surfing" -> R.string.int_surfing
    else -> null
}
