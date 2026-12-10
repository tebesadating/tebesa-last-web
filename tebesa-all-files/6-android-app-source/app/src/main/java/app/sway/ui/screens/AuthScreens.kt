package app.sway.ui.screens

import androidx.compose.ui.res.stringResource
import app.sway.R
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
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
import android.util.Patterns
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.AlternateEmail
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.ui.components.GradientButton
import app.sway.ui.components.OutlinePillButton
import app.sway.ui.components.ProfileArt
import app.sway.ui.components.SwayMark
import app.sway.ui.components.TopBar
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun SplashScreen(onDone: () -> Unit) {
    val scale = remember { Animatable(0.6f) }
    val alpha = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        launch { alpha.animateTo(1f, tween(450)) }
        scale.animateTo(1f, tween(650, easing = FastOutSlowInEasing))
        delay(500)
        onDone()
    }
    Box(Modifier.fillMaxSize().background(SwayColors.BrandGradient), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.scale(scale.value).alpha(alpha.value)) {
            SwayMark(84.dp)
            Spacer(Modifier.height(14.dp))
            Text("sway", color = Color.White, fontSize = 44.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = (-1).sp)
        }
    }
}

@Composable
fun WelcomeScreen(onCreate: () -> Unit, onSignIn: () -> Unit) {
    Box(Modifier.fillMaxSize()) {
        // Collage of generated portraits behind a gradient veil
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.weight(1f)) {
                ProfileArt(11, 1, Modifier.weight(1f).fillMaxSize())
                ProfileArt(37, 2, Modifier.weight(1f).fillMaxSize())
            }
            Row(Modifier.weight(1f)) {
                ProfileArt(67, 0, Modifier.weight(1f).fillMaxSize())
                ProfileArt(83, 1, Modifier.weight(1f).fillMaxSize())
            }
        }
        Box(Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Brush.verticalGradient(
            0f to SwayColors.Indigo.copy(alpha = 0.55f), 0.45f to SwayColors.Indigo.copy(alpha = 0.75f), 1f to Color(0xFF120E3A))))
        Column(
            Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(horizontal = 28.dp, vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.weight(1f))
            SwayMark(64.dp)
            Spacer(Modifier.height(10.dp))
            Text("sway", color = Color.White, fontSize = 48.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = (-1).sp)
            Spacer(Modifier.height(8.dp))
            Text(stringResource(R.string.welcome_tagline), color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center)
            Spacer(Modifier.weight(1f))
            Text(
                stringResource(R.string.welcome_terms),
                color = Color.White.copy(alpha = 0.75f), style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(20.dp))
            GradientButton(stringResource(R.string.create_account), onCreate)
            Spacer(Modifier.height(12.dp))
            OutlinePillButton(stringResource(R.string.sign_in), onSignIn, color = Color.White)
            Spacer(Modifier.height(8.dp))
            TextButton(onClick = onSignIn) { Text(stringResource(R.string.trouble_signing_in), color = Color.White, fontWeight = FontWeight.SemiBold) }
        }
    }
}

private val TelegramBlue = Color(0xFF2AABEE)

/** Sign-up / sign-in choice: email or Telegram. [signUp] picks the title and the switch link. */
@Composable
fun AuthChoiceScreen(signUp: Boolean, onBack: () -> Unit, onEmail: () -> Unit, onTelegram: () -> Unit, onSwitchMode: () -> Unit) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding()) {
        TopBar("", onBack)
        Column(Modifier.padding(horizontal = 28.dp).weight(1f)) {
            Text(stringResource(if (signUp) R.string.auth_signup_title else R.string.auth_signin_title), style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(8.dp))
            Text(stringResource(R.string.auth_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
            Spacer(Modifier.height(32.dp))
            AuthOptionButton(stringResource(R.string.continue_email), onEmail) {
                Box(Modifier.size(36.dp).clip(CircleShape).background(SwayColors.BrandGradient), contentAlignment = Alignment.Center) {
                    Icon(Icons.Rounded.Email, null, tint = Color.White, modifier = Modifier.size(20.dp))
                }
            }
            Spacer(Modifier.height(14.dp))
            AuthOptionButton(stringResource(R.string.continue_telegram), onTelegram) {
                Box(Modifier.size(36.dp).clip(CircleShape).background(TelegramBlue), contentAlignment = Alignment.Center) {
                    Icon(Icons.AutoMirrored.Rounded.Send, null, tint = Color.White, modifier = Modifier.size(18.dp))
                }
            }
        }
        TextButton(onClick = onSwitchMode, modifier = Modifier.fillMaxWidth().padding(16.dp)) {
            Text(stringResource(if (signUp) R.string.have_account else R.string.no_account),
                color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
        }
    }
}

@Composable
private fun AuthOptionButton(label: String, onClick: () -> Unit, icon: @Composable () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(60.dp).clip(RoundedCornerShape(30.dp))
            .border(1.5.dp, LocalSwayExtras.current.line, RoundedCornerShape(30.dp))
            .clickable(onClick = onClick).padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        icon()
        Text(label, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center,
            modifier = Modifier.weight(1f).padding(end = 36.dp))
    }
}

/** Email + password. Sign-up goes on to a 6-digit email code; sign-in finishes straight away. */
@Composable
fun EmailAuthScreen(signUp: Boolean, onBack: () -> Unit, submit: suspend (String, String) -> Boolean, onDone: (String) -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var emailError by remember { mutableStateOf(false) }
    var passwordError by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().imePadding()) {
        TopBar("", onBack)
        Column(Modifier.padding(horizontal = 28.dp).weight(1f)) {
            Text(stringResource(if (signUp) R.string.email_signup_title else R.string.email_signin_title), style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(28.dp))
            OutlinedTextField(email, { email = it.trim().take(80); emailError = false }, Modifier.fillMaxWidth(),
                singleLine = true, label = { Text(stringResource(R.string.email_label)) }, isError = emailError,
                placeholder = { Text("name@example.com") }, leadingIcon = { Icon(Icons.Rounded.Email, null) },
                supportingText = if (emailError) { { Text(stringResource(R.string.email_error)) } } else null,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
                shape = RoundedCornerShape(14.dp), colors = fieldColors())
            Spacer(Modifier.height(12.dp))
            OutlinedTextField(password, { password = it.take(64); passwordError = false }, Modifier.fillMaxWidth(),
                singleLine = true, label = { Text(stringResource(R.string.password_label)) }, isError = passwordError,
                leadingIcon = { Icon(Icons.Rounded.Lock, null) },
                trailingIcon = {
                    IconButton(onClick = { showPassword = !showPassword }) {
                        Icon(if (showPassword) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                            stringResource(if (showPassword) R.string.hide_password else R.string.show_password))
                    }
                },
                supportingText = { Text(stringResource(if (passwordError) R.string.password_error else R.string.password_hint)) },
                visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
                shape = RoundedCornerShape(14.dp), colors = fieldColors())
        }
        Box(Modifier.padding(24.dp)) {
            GradientButton(stringResource(R.string.continue_btn), enabled = email.isNotEmpty() && password.isNotEmpty(), loading = loading, onClick = {
                emailError = !Patterns.EMAIL_ADDRESS.matcher(email).matches()
                passwordError = password.length < 6
                if (emailError || passwordError) return@GradientButton
                loading = true
                scope.launch {
                    val ok = submit(email, password)
                    loading = false
                    if (ok) onDone(email) else passwordError = true
                }
            })
        }
    }
}

/** Telegram username; a login code is then "sent" to the user's Telegram (demo). */
@Composable
fun TelegramAuthScreen(onBack: () -> Unit, request: suspend (String) -> Boolean, onCodeSent: (String) -> Unit) {
    var username by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val valid = Regex("[A-Za-z0-9_]{5,32}")
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().imePadding()) {
        TopBar("", onBack)
        Column(Modifier.padding(horizontal = 28.dp).weight(1f)) {
            Box(Modifier.size(56.dp).clip(CircleShape).background(TelegramBlue), contentAlignment = Alignment.Center) {
                Icon(Icons.AutoMirrored.Rounded.Send, null, tint = Color.White, modifier = Modifier.size(28.dp))
            }
            Spacer(Modifier.height(18.dp))
            Text(stringResource(R.string.continue_telegram), style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(8.dp))
            Text(stringResource(R.string.telegram_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
            Spacer(Modifier.height(28.dp))
            OutlinedTextField(username, { username = it.removePrefix("@").filter { c -> c.isLetterOrDigit() || c == '_' }.take(32); error = false },
                Modifier.fillMaxWidth(), singleLine = true, label = { Text(stringResource(R.string.telegram_label)) }, isError = error,
                leadingIcon = { Icon(Icons.Rounded.AlternateEmail, null) },
                supportingText = if (error) { { Text(stringResource(R.string.telegram_error)) } } else null,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Ascii, imeAction = ImeAction.Done),
                shape = RoundedCornerShape(14.dp), colors = fieldColors())
        }
        Box(Modifier.padding(24.dp)) {
            GradientButton(stringResource(R.string.continue_btn), enabled = username.isNotEmpty(), loading = loading, onClick = {
                error = !valid.matches(username)
                if (error) return@GradientButton
                loading = true
                scope.launch {
                    val ok = request("@$username")
                    loading = false
                    if (ok) onCodeSent("@$username") else error = true
                }
            })
        }
    }
}

@Composable
fun VerifyScreen(sentTo: String, onBack: () -> Unit, onVerified: () -> Unit, verify: suspend (String) -> Boolean) {
    var code by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var seconds by remember { mutableStateOf(30) }
    val focus = remember { FocusRequester() }
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { focus.requestFocus() }
    LaunchedEffect(seconds) { if (seconds > 0) { delay(1000); seconds-- } }
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().imePadding()) {
        TopBar("", onBack)
        Column(Modifier.padding(horizontal = 28.dp).weight(1f)) {
            Text(stringResource(R.string.code_title), style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(8.dp))
            Text(stringResource(R.string.code_sent_to, sentTo), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
            Spacer(Modifier.height(28.dp))
            BasicTextField(
                value = code,
                onValueChange = { code = it.filter(Char::isDigit).take(6) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                modifier = Modifier.focusRequester(focus),
                textStyle = TextStyle(color = Color.Transparent),
                decorationBox = {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        repeat(6) { i ->
                            val active = i == code.length
                            Box(
                                Modifier.weight(1f).height(58.dp).clip(RoundedCornerShape(14.dp))
                                    .background(LocalSwayExtras.current.chipSurface)
                                    .border(if (active) 2.dp else 0.dp, if (active) MaterialTheme.colorScheme.primary else Color.Transparent, RoundedCornerShape(14.dp)),
                                contentAlignment = Alignment.Center,
                            ) { Text(code.getOrNull(i)?.toString() ?: "", style = MaterialTheme.typography.headlineSmall) }
                        }
                    }
                },
            )
            Spacer(Modifier.height(18.dp))
            Text(
                if (seconds > 0) stringResource(R.string.resend_in, seconds.toString().padStart(2, '0')) else stringResource(R.string.resend),
                color = if (seconds > 0) LocalSwayExtras.current.muted else MaterialTheme.colorScheme.primary,
                style = MaterialTheme.typography.titleSmall,
                modifier = if (seconds == 0) Modifier.clickable { seconds = 30 } else Modifier,
            )
            Spacer(Modifier.height(6.dp))
            Text(stringResource(R.string.demo_code_hint), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
        }
        Box(Modifier.padding(24.dp)) {
            GradientButton(stringResource(R.string.continue_btn), enabled = code.length == 6, loading = loading, onClick = {
                loading = true
                scope.launch { if (verify(code)) onVerified(); loading = false }
            })
        }
    }
}

@Composable
fun PermissionScreen(kind: String, onAllow: () -> Unit, onSkip: () -> Unit) {
    val isLocation = kind == "location"
    Column(
        Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().padding(28.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Spacer(Modifier.weight(1f))
        Box(Modifier.size(140.dp).clip(RoundedCornerShape(44.dp)).background(SwayColors.BrandGradient), contentAlignment = Alignment.Center) {
            Icon(if (isLocation) Icons.Rounded.LocationOn else Icons.Rounded.Notifications, null, tint = Color.White, modifier = Modifier.size(64.dp))
        }
        Spacer(Modifier.height(32.dp))
        Text(if (isLocation) stringResource(R.string.perm_location_title) else stringResource(R.string.perm_notif_title), style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
        Spacer(Modifier.height(10.dp))
        Text(
            if (isLocation) stringResource(R.string.perm_location_body) else stringResource(R.string.perm_notif_body),
            style = MaterialTheme.typography.bodyLarge, color = LocalSwayExtras.current.muted, textAlign = TextAlign.Center,
        )
        Spacer(Modifier.weight(1.3f))
        GradientButton(if (isLocation) stringResource(R.string.allow_location) else stringResource(R.string.allow_notifications), onAllow)
        Spacer(Modifier.height(6.dp))
        TextButton(onClick = onSkip, modifier = Modifier.fillMaxWidth()) { Text(stringResource(R.string.not_now), color = LocalSwayExtras.current.muted, fontWeight = FontWeight.SemiBold) }
    }
}

@Composable
fun fieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = MaterialTheme.colorScheme.primary,
    unfocusedBorderColor = LocalSwayExtras.current.line,
)
