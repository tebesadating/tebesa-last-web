package app.sway.ui.screens

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import app.sway.R
import app.sway.data.AppLanguage
import app.sway.ui.Localized
import app.sway.ui.components.GradientButton
import app.sway.ui.components.SwayMark
import app.sway.ui.components.TopBar
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors

/**
 * Language picker shown after the splash screen (and from Settings).
 * Text on this page previews the highlighted language live.
 */
@Composable
fun LanguageScreen(current: AppLanguage?, onBack: (() -> Unit)?, onChosen: (AppLanguage) -> Unit) {
    var selected by remember { mutableStateOf(current ?: AppLanguage.English) }
    Localized(selected) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding()) {
            if (onBack != null) TopBar("", onBack) else Spacer(Modifier.height(32.dp))
            Column(Modifier.padding(horizontal = 28.dp)) {
                Box(Modifier.size(56.dp).clip(RoundedCornerShape(18.dp)).background(SwayColors.BrandGradient), contentAlignment = Alignment.Center) {
                    SwayMark(32.dp)
                }
                Spacer(Modifier.height(20.dp))
                Text(stringResource(R.string.choose_language), style = MaterialTheme.typography.headlineMedium)
                Spacer(Modifier.height(8.dp))
                Text(stringResource(R.string.choose_language_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
            }
            Spacer(Modifier.height(20.dp))
            LazyColumn(
                Modifier.weight(1f).fillMaxWidth(),
                contentPadding = PaddingValues(horizontal = 24.dp, vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(AppLanguage.entries, key = { it.code }) { lang ->
                    LanguageRow(lang, lang == selected) { selected = lang }
                }
            }
            Box(Modifier.padding(24.dp)) { GradientButton(stringResource(R.string.continue_btn), { onChosen(selected) }) }
        }
    }
}

@Composable
private fun LanguageRow(lang: AppLanguage, selected: Boolean, onClick: () -> Unit) {
    val primary = MaterialTheme.colorScheme.primary
    val border by animateColorAsState(if (selected) primary else LocalSwayExtras.current.line, label = "langBorder")
    Row(
        Modifier.fillMaxWidth().height(72.dp).clip(RoundedCornerShape(16.dp))
            .background(if (selected) primary.copy(alpha = 0.08f) else MaterialTheme.colorScheme.surface)
            .border(1.5.dp, border, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 18.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(lang.nativeName, style = MaterialTheme.typography.titleMedium, color = if (selected) primary else MaterialTheme.colorScheme.onSurface)
            if (lang.nativeName != lang.englishName)
                Text(lang.englishName, style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
        }
        Spacer(Modifier.width(12.dp))
        Box(
            Modifier.size(26.dp).clip(CircleShape)
                .background(if (selected) primary else Color.Transparent)
                .border(2.dp, if (selected) primary else LocalSwayExtras.current.line, CircleShape),
            contentAlignment = Alignment.Center,
        ) { if (selected) Icon(Icons.Rounded.Check, null, tint = Color.White, modifier = Modifier.size(16.dp)) }
    }
}
