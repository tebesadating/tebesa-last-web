package app.sway.ui

import android.content.Context
import android.content.ContextWrapper
import android.content.res.Configuration
import android.content.res.Resources
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.LayoutDirection
import app.sway.data.AppLanguage
import app.sway.data.interestRes
import java.util.Locale

/**
 * Live preview used on the language page only (the app-wide language is applied in MainActivity).
 * Applies [language] to everything inside: string resources resolve from res/values-<code>,
 * and Arabic switches the layout to right-to-left. Theme, fonts and design are untouched.
 */
@Composable
fun Localized(language: AppLanguage, content: @Composable () -> Unit) {
    val base = LocalContext.current
    val baseConfig = LocalConfiguration.current
    val (ctx, config) = remember(language, baseConfig) {
        val locale = Locale.forLanguageTag(language.code)
        val c = Configuration(baseConfig).apply { setLocale(locale); setLayoutDirection(locale) }
        val localizedResources = base.createConfigurationContext(c).resources
        // Wrap (not replace) the Activity context: permission launchers and back handling look up the
        // Activity through this chain, so only the resources are swapped.
        val wrapped: Context = object : ContextWrapper(base) {
            override fun getResources(): Resources = localizedResources
        }
        wrapped to c
    }
    CompositionLocalProvider(
        LocalContext provides ctx,
        LocalConfiguration provides config,
        LocalLayoutDirection provides if (language.rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
        content = content,
    )
}

/** Translated label for an interest stored in English. */
@Composable
fun interestLabel(name: String): String = interestRes(name)?.let { stringResource(it) } ?: name
