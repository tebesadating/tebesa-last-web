package app.sway

import android.content.Context
import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import app.sway.data.LanguageStore
import app.sway.ui.SwayApp
import java.util.Locale

class MainActivity : ComponentActivity() {
    /**
     * Apply the saved language to the whole Activity, so every window (screens, dialogs,
     * bottom sheets, menus) uses the translated resources and the right layout direction.
     */
    override fun attachBaseContext(newBase: Context) {
        val lang = LanguageStore(newBase).load()
        if (lang == null) { super.attachBaseContext(newBase); return }
        val locale = Locale.forLanguageTag(lang.code)
        Locale.setDefault(locale)
        val config = Configuration(newBase.resources.configuration).apply { setLocale(locale); setLayoutDirection(locale) }
        super.attachBaseContext(newBase.createConfigurationContext(config))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { SwayApp(onLanguageChanged = { recreate() }) }
    }
}
