package app.sway.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteForever
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Circle
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.sway.R
import app.sway.data.Profile
import app.sway.ui.UiState
import app.sway.ui.components.Avatar
import app.sway.ui.components.GradientButton
import app.sway.ui.components.OutlinePillButton
import app.sway.ui.components.SwayMark
import app.sway.ui.components.TopBar
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import kotlinx.coroutines.launch

/* ------------------------------------- shared pieces ------------------------------------- */

@Composable
private fun Page(title: String, onBack: () -> Unit, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().imePadding()) {
        TopBar(title, onBack)
        content()
    }
}

@Composable
private fun IconBubble(icon: ImageVector, tint: Color, size: Int = 44) {
    Box(Modifier.size(size.dp).clip(CircleShape).background(tint.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) {
        Icon(icon, null, tint = tint, modifier = Modifier.size((size * 0.5f).dp))
    }
}

/** Big icon + title + body, centred: used by log-out, delete and success pages. */
@Composable
private fun Hero(icon: ImageVector, tint: Color, title: String, body: String) {
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(112.dp).clip(RoundedCornerShape(36.dp)).background(tint.copy(alpha = 0.12f)), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = tint, modifier = Modifier.size(52.dp))
        }
        Spacer(Modifier.height(24.dp))
        Text(title, style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
        Spacer(Modifier.height(10.dp))
        Text(body, style = MaterialTheme.typography.bodyLarge, color = LocalSwayExtras.current.muted, textAlign = TextAlign.Center)
    }
}

/* ---------------------------------------- Privacy ---------------------------------------- */

@Composable
fun PrivacyScreen(state: UiState, onBack: () -> Unit, onGhost: (Boolean) -> Boolean, onReadReceipts: (Boolean) -> Unit,
                  onOnline: (Boolean) -> Unit, onPremium: () -> Unit) {
    var upsell by remember { mutableStateOf(false) }
    Page(stringResource(R.string.privacy_title), onBack) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 16.dp)) {
            // Ghost Mode card
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surface)
                    .border(1.5.dp, if (state.ghostMode) MaterialTheme.colorScheme.primary else Color.Transparent, RoundedCornerShape(20.dp)).padding(18.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconBubble(Icons.Rounded.VisibilityOff, SwayColors.Indigo)
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(stringResource(R.string.ghost_mode), style = MaterialTheme.typography.titleMedium)
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(stringResource(R.string.ghost_sub), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
                            if (!state.premium) {
                                Spacer(Modifier.width(6.dp))
                                Text("PLUS", color = Color.White, style = MaterialTheme.typography.labelSmall,
                                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(SwayColors.PremiumGradient).padding(horizontal = 6.dp, vertical = 2.dp))
                            }
                        }
                    }
                    Switch(state.ghostMode, { if (!onGhost(it)) upsell = true }, colors = SwitchDefaults.colors(checkedTrackColor = SwayColors.Indigo))
                }
                Spacer(Modifier.height(12.dp))
                Text(stringResource(R.string.ghost_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
            }
            Spacer(Modifier.height(14.dp))
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surface)) {
                PrivacyToggle(Icons.Rounded.DoneAll, SwayColors.Teal, stringResource(R.string.read_receipts), stringResource(R.string.read_receipts_body), state.readReceipts, onReadReceipts)
                Box(Modifier.padding(start = 74.dp).fillMaxWidth().height(1.dp).background(LocalSwayExtras.current.line))
                PrivacyToggle(Icons.Rounded.Circle, SwayColors.Teal, stringResource(R.string.online_status), stringResource(R.string.online_status_body), state.onlineStatus, onOnline)
            }
            Spacer(Modifier.height(24.dp))
        }
    }
    if (upsell) AlertDialog(
        onDismissRequest = { upsell = false },
        icon = { SwayMark(36.dp, MaterialTheme.colorScheme.primary) },
        title = { Text(stringResource(R.string.ghost_plus_title), textAlign = TextAlign.Center) },
        text = { Text(stringResource(R.string.ghost_plus_body), textAlign = TextAlign.Center) },
        confirmButton = { TextButton({ upsell = false; onPremium() }) { Text(stringResource(R.string.get_plus).uppercase(), fontWeight = FontWeight.Bold) } },
        dismissButton = { TextButton({ upsell = false }) { Text(stringResource(R.string.maybe_later).uppercase(), color = LocalSwayExtras.current.muted) } },
    )
}

@Composable
private fun PrivacyToggle(icon: ImageVector, tint: Color, title: String, body: String, value: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().clickable { onChange(!value) }.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
        IconBubble(icon, tint, 42)
        Spacer(Modifier.width(16.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall)
            Text(body, style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
        }
        Spacer(Modifier.width(8.dp))
        Switch(value, onChange, colors = SwitchDefaults.colors(checkedTrackColor = SwayColors.Indigo))
    }
}

/* ------------------------------------- Blocked people ------------------------------------- */

@Composable
fun BlockedListScreen(blocked: List<Profile>, onBack: () -> Unit, onUnblock: (String) -> Unit) {
    var confirm by remember { mutableStateOf<Profile?>(null) }
    Page(stringResource(R.string.blocked_title), onBack) {
        Text(stringResource(R.string.blocked_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted,
            modifier = Modifier.padding(horizontal = 20.dp))
        Spacer(Modifier.height(16.dp))
        if (blocked.isEmpty()) {
            Column(Modifier.fillMaxWidth().padding(top = 80.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                IconBubble(Icons.Rounded.Block, SwayColors.Slate, 88)
                Spacer(Modifier.height(16.dp))
                Text(stringResource(R.string.blocked_empty), style = MaterialTheme.typography.titleMedium, color = LocalSwayExtras.current.muted)
            }
        } else LazyColumn(Modifier.weight(1f)) {
            items(blocked, key = { it.id }) { p ->
                Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Avatar(p.seed, 52.dp)
                    Spacer(Modifier.width(14.dp))
                    Text("${p.name}, ${p.age}", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                    Text(stringResource(R.string.unblock).uppercase(), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.clip(RoundedCornerShape(16.dp)).border(1.5.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(16.dp))
                            .clickable { confirm = p }.padding(horizontal = 14.dp, vertical = 8.dp))
                }
            }
        }
    }
    confirm?.let { p ->
        AlertDialog(
            onDismissRequest = { confirm = null },
            title = { Text(stringResource(R.string.unblock_title, p.name)) },
            text = { Text(stringResource(R.string.unblock_body)) },
            confirmButton = { TextButton({ confirm = null; onUnblock(p.id) }) { Text(stringResource(R.string.unblock).uppercase(), fontWeight = FontWeight.Bold) } },
            dismissButton = { TextButton({ confirm = null }) { Text(stringResource(R.string.cancel).uppercase()) } },
        )
    }
}

/* ------------------------------------- Login with email ------------------------------------- */

@Composable
fun LinkEmailScreen(linked: String?, onBack: () -> Unit, sendCode: suspend (String) -> Boolean, confirm: suspend (String, String) -> Boolean) {
    var email by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var stage by remember { mutableStateOf(if (linked != null) 2 else 0) } // 0 email, 1 code, 2 done
    var loading by remember { mutableStateOf(false) }
    var emailError by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    Page(stringResource(R.string.login_email), onBack) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 28.dp)) {
            if (stage == 2) {
                Spacer(Modifier.height(40.dp))
                Hero(Icons.Rounded.CheckCircle, SwayColors.Teal, stringResource(R.string.email_linked), stringResource(R.string.email_linked_body, linked ?: email))
            } else {
                IconBubble(Icons.Rounded.Email, MaterialTheme.colorScheme.primary, 56)
                Spacer(Modifier.height(18.dp))
                Text(stringResource(R.string.email_link_title), style = MaterialTheme.typography.headlineMedium)
                Spacer(Modifier.height(8.dp))
                Text(stringResource(R.string.email_link_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
                Spacer(Modifier.height(28.dp))
                OutlinedTextField(email, { email = it.trim().take(80); emailError = false; if (stage == 1) { stage = 0; code = "" } }, Modifier.fillMaxWidth(),
                    singleLine = true, label = { Text(stringResource(R.string.email_label)) }, isError = emailError,
                    placeholder = { Text("name@example.com") }, leadingIcon = { Icon(Icons.Rounded.Email, null) },
                    supportingText = if (emailError) { { Text(stringResource(R.string.email_error)) } } else null,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Done),
                    shape = RoundedCornerShape(14.dp), colors = fieldColors())
                if (stage == 1) {
                    Spacer(Modifier.height(12.dp))
                    OutlinedTextField(code, { code = it.filter(Char::isDigit).take(6) }, Modifier.fillMaxWidth(),
                        singleLine = true, label = { Text(stringResource(R.string.code_label)) }, leadingIcon = { Icon(Icons.Rounded.Lock, null) },
                        supportingText = { Text(stringResource(R.string.code_sent_to, email)) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done),
                        shape = RoundedCornerShape(14.dp), colors = fieldColors())
                    Text(stringResource(R.string.demo_code_hint), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
                }
            }
        }
        Box(Modifier.padding(24.dp)) {
            when (stage) {
                2 -> OutlinePillButton(stringResource(R.string.change_email), { stage = 0; email = ""; code = "" })
                1 -> GradientButton(stringResource(R.string.confirm), enabled = code.length == 6, loading = loading, onClick = {
                    loading = true
                    scope.launch { if (confirm(email, code)) stage = 2; loading = false }
                })
                else -> GradientButton(stringResource(R.string.send_code), enabled = email.isNotEmpty(), loading = loading, onClick = {
                    emailError = !android.util.Patterns.EMAIL_ADDRESS.matcher(email).matches()
                    if (emailError) return@GradientButton
                    loading = true
                    scope.launch { if (sendCode(email)) stage = 1; loading = false }
                })
            }
        }
    }
}

/* ------------------------------------------ Log out ------------------------------------------ */

@Composable
fun LogoutScreen(onBack: () -> Unit, onConfirm: () -> Unit) {
    Page("", onBack) {
        Column(Modifier.weight(1f).padding(horizontal = 28.dp), verticalArrangement = Arrangement.Center) {
            Hero(Icons.AutoMirrored.Rounded.Logout, MaterialTheme.colorScheme.primary, stringResource(R.string.logout_page_title), stringResource(R.string.logout_page_body))
        }
        Column(Modifier.padding(24.dp)) {
            GradientButton(stringResource(R.string.logout_yes), onConfirm)
            Spacer(Modifier.height(10.dp))
            OutlinePillButton(stringResource(R.string.cancel), onBack)
        }
    }
}

/* -------------------------------------- Delete account -------------------------------------- */

private val DeleteReasons = listOf(
    "found_on_sway" to R.string.reason_found_here, "found_elsewhere" to R.string.reason_found_else,
    "fake_profiles" to R.string.reason_fake, "fresh_start" to R.string.reason_fresh,
    "technical" to R.string.reason_tech, "other" to R.string.reason_other,
)

/** Reason → final confirmation → "Account deleted". */
@Composable
fun DeleteAccountScreen(onBack: () -> Unit, onDelete: (reason: String?) -> Unit, onFinished: () -> Unit) {
    var reason by remember { mutableStateOf<String?>(null) }
    var confirm by remember { mutableStateOf(false) }
    var deleted by remember { mutableStateOf(false) }
    AnimatedContent(deleted, label = "delete") { done ->
        if (done) {
            Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().padding(28.dp)) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.Center) {
                    Hero(Icons.Rounded.CheckCircle, SwayColors.Teal, stringResource(R.string.deleted_title), stringResource(R.string.deleted_body))
                }
                GradientButton(stringResource(R.string.return_home), onFinished)
            }
        } else Page(stringResource(R.string.delete_account), onBack) {
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)) {
                Spacer(Modifier.height(8.dp))
                Hero(Icons.Rounded.DeleteForever, MaterialTheme.colorScheme.error, stringResource(R.string.delete_page_title), stringResource(R.string.delete_page_body))
                Spacer(Modifier.height(28.dp))
                Text(stringResource(R.string.delete_reason_title).uppercase(), style = MaterialTheme.typography.labelMedium, color = LocalSwayExtras.current.muted,
                    modifier = Modifier.padding(bottom = 8.dp))
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surface)) {
                    DeleteReasons.forEach { (code, label) ->
                        Row(Modifier.fillMaxWidth().clickable { reason = code }.padding(horizontal = 8.dp, vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(reason == code, { reason = code }, colors = RadioButtonDefaults.colors(selectedColor = MaterialTheme.colorScheme.primary))
                            Text(stringResource(label), style = MaterialTheme.typography.bodyLarge)
                        }
                    }
                }
                Spacer(Modifier.height(16.dp))
            }
            Column(Modifier.padding(24.dp)) {
                Box(
                    Modifier.fillMaxWidth().height(54.dp).clip(RoundedCornerShape(27.dp))
                        .background(if (reason != null) MaterialTheme.colorScheme.error else LocalSwayExtras.current.line)
                        .clickable(enabled = reason != null) { confirm = true },
                    contentAlignment = Alignment.Center,
                ) {
                    Text(stringResource(R.string.delete_my_account).uppercase(), style = MaterialTheme.typography.labelLarge,
                        color = if (reason != null) Color.White else LocalSwayExtras.current.muted)
                }
                Spacer(Modifier.height(10.dp))
                OutlinePillButton(stringResource(R.string.stay), onBack)
            }
        }
    }
    if (confirm) AlertDialog(
        onDismissRequest = { confirm = false },
        icon = { Icon(Icons.Rounded.DeleteForever, null, tint = MaterialTheme.colorScheme.error) },
        title = { Text(stringResource(R.string.final_title), textAlign = TextAlign.Center) },
        text = { Text(stringResource(R.string.final_body), textAlign = TextAlign.Center) },
        confirmButton = { TextButton({ confirm = false; onDelete(reason); deleted = true }) {
            Text(stringResource(R.string.delete_forever).uppercase(), color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.Bold) } },
        dismissButton = { TextButton({ confirm = false }) { Text(stringResource(R.string.cancel).uppercase()) } },
    )
}
