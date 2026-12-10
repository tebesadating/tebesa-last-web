package app.sway.ui.screens

import androidx.compose.ui.res.stringResource
import app.sway.R
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.ChatBubble
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Height
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.Replay
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material.icons.rounded.Work
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.data.AppNotification
import app.sway.data.DiscoverySettings
import app.sway.data.Plan
import app.sway.data.Profile
import app.sway.data.SampleData
import app.sway.data.ShowMe
import app.sway.data.SwipeAction
import app.sway.ui.UiState
import app.sway.ui.components.Avatar
import app.sway.ui.components.EmptyState
import app.sway.ui.components.GradientButton
import app.sway.ui.components.ProfileArt
import app.sway.ui.components.RoundAction
import app.sway.ui.components.SectionLabel
import app.sway.ui.components.SwayMark
import app.sway.ui.components.TagChip
import app.sway.ui.components.TopBar
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import kotlinx.coroutines.delay

/* ------------------------------------- Profile detail -------------------------------------- */

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileDetailScreen(profile: Profile, canAct: Boolean, onBack: () -> Unit, onAction: (SwipeAction) -> Unit, onMessage: (() -> Unit)? = null) {
    val pager = rememberPagerState { profile.photoCount }
    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
            Box(Modifier.fillMaxWidth().aspectRatio(0.8f)) {
                HorizontalPager(pager, Modifier.fillMaxSize()) { i -> ProfileArt(profile.seed, i, Modifier.fillMaxSize()) }
                Row(Modifier.fillMaxWidth().statusBarsPadding().padding(8.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    repeat(profile.photoCount) { i ->
                        Box(Modifier.weight(1f).height(4.dp).clip(RoundedCornerShape(2.dp)).background(if (i == pager.currentPage) Color.White else Color.White.copy(alpha = 0.35f)))
                    }
                }
                Box(Modifier.align(Alignment.BottomEnd).offset(y = 28.dp).padding(end = 20.dp).size(56.dp).clip(CircleShape).background(SwayColors.BrandGradient).clickable(onClick = onBack),
                    contentAlignment = Alignment.Center) { Icon(Icons.Rounded.KeyboardArrowDown, stringResource(R.string.close), tint = Color.White, modifier = Modifier.size(32.dp)) }
            }
            Column(Modifier.padding(horizontal = 20.dp, vertical = 16.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(profile.name, style = MaterialTheme.typography.headlineMedium)
                    Spacer(Modifier.width(8.dp))
                    Text("${profile.age}", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Normal)
                    if (profile.verified) { Spacer(Modifier.width(6.dp)); Icon(Icons.Rounded.Verified, stringResource(R.string.verified), tint = Color(0xFF38BDF8)) }
                }
                profile.pronouns?.let { Text(it, color = LocalSwayExtras.current.muted, style = MaterialTheme.typography.bodyMedium) }
                Spacer(Modifier.height(10.dp))
                Fact(Icons.Rounded.Work, profile.job)
                profile.school?.let { Fact(Icons.Rounded.School, it) }
                Fact(Icons.Rounded.LocationOn, stringResource(R.string.km_away, profile.distanceKm))
                profile.heightCm?.let { Fact(Icons.Rounded.Height, stringResource(R.string.height_cm, it)) }
                Fact(Icons.Rounded.Search, profile.lookingFor)
                HorizontalDivider(Modifier.padding(vertical = 18.dp), color = LocalSwayExtras.current.line)
                Text(stringResource(R.string.about), style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(6.dp))
                Text(profile.bio, style = MaterialTheme.typography.bodyLarge)
                Spacer(Modifier.height(18.dp))
                profile.prompts.forEach { (q, a) ->
                    Column(Modifier.fillMaxWidth().padding(bottom = 12.dp).clip(RoundedCornerShape(16.dp)).background(LocalSwayExtras.current.chipSurface).padding(16.dp)) {
                        Text(q, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                        Spacer(Modifier.height(4.dp))
                        Text(a, style = MaterialTheme.typography.titleMedium)
                    }
                }
                Text(stringResource(R.string.interests), style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    profile.interests.forEach { TagChip(app.sway.ui.interestLabel(it), selected = it in SampleData.me.interests) }
                }
                HorizontalDivider(Modifier.padding(vertical = 18.dp), color = LocalSwayExtras.current.line)
                Text(stringResource(R.string.share_profile, profile.name).uppercase(), style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
                Spacer(Modifier.height(14.dp))
                Text(stringResource(R.string.report_name, profile.name).uppercase(), style = MaterialTheme.typography.labelLarge, color = LocalSwayExtras.current.muted, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
                Spacer(Modifier.height(if (canAct || onMessage != null) 120.dp else 40.dp))
            }
        }
        if (canAct) Row(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth()
                .background(Brush.verticalGradient(listOf(Color.Transparent, MaterialTheme.colorScheme.background)))
                .navigationBarsPadding().padding(vertical = 18.dp),
            horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.CenterVertically,
        ) {
            RoundAction(Icons.Rounded.Close, SwayColors.Slate, 62.dp, { onAction(SwipeAction.Pass) }, contentDescription = stringResource(R.string.pass))
            if (onMessage != null) RoundAction(Icons.Rounded.ChatBubble, SwayColors.Amber, 50.dp, onMessage, contentDescription = stringResource(R.string.message))
            RoundAction(Icons.Rounded.Star, SwayColors.Indigo, 50.dp, { onAction(SwipeAction.Star) }, contentDescription = stringResource(R.string.super_like))
            RoundAction(Icons.Rounded.Favorite, SwayColors.Teal, 62.dp, { onAction(SwipeAction.Like) }, contentDescription = stringResource(R.string.like))
        } else if (onMessage != null) Box(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth()
                .background(Brush.verticalGradient(listOf(Color.Transparent, MaterialTheme.colorScheme.background)))
                .navigationBarsPadding().padding(24.dp),
        ) { GradientButton(stringResource(R.string.message), onMessage) }
    }
}

@Composable
private fun Fact(icon: ImageVector, text: String) {
    Row(Modifier.padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(icon, null, tint = LocalSwayExtras.current.muted, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(10.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
    }
}

/* ---------------------------------------- Settings ---------------------------------------- */

@Composable
fun SettingsScreen(state: UiState, onBack: () -> Unit, onUpdate: ((DiscoverySettings) -> DiscoverySettings) -> Unit,
                   onNotifPrefs: ((app.sway.data.NotificationPrefs) -> app.sway.data.NotificationPrefs) -> Unit,
                   onOffline: (Boolean) -> Unit, onDark: (Boolean?) -> Unit, onPremium: () -> Unit, onLanguage: () -> Unit,
                   onPrivacy: () -> Unit, onBlocked: () -> Unit, onLinkEmail: () -> Unit, onLogout: () -> Unit, onDelete: () -> Unit) {
    val s = state.settings
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding()) {
        TopBar(stringResource(R.string.settings), onBack)
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            if (!state.premium) Box(Modifier.padding(16.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(SwayColors.PremiumGradient).clickable(onClick = onPremium).padding(18.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    SwayMark(28.dp); Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text("tebesa plus", color = Color.White, style = MaterialTheme.typography.titleMedium)
                        Text(stringResource(R.string.plus_settings_body), color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodySmall)
                    }
                    Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Color.White)
                }
            }
            SectionLabel(stringResource(R.string.set_account_prefs))
            Card {
                ValueRow(stringResource(R.string.language), (state.language ?: app.sway.data.AppLanguage.English).nativeName, onLanguage)
                HorizontalDivider(color = LocalSwayExtras.current.line)
                Column(Modifier.padding(16.dp)) {
                    Text(stringResource(R.string.appearance), style = MaterialTheme.typography.bodyLarge)
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(R.string.theme_system to null, R.string.theme_light to false, R.string.theme_dark to true).forEach { (l, v) -> TagChip(stringResource(l), state.darkMode == v, { onDark(v) }) }
                    }
                }
            }
            SectionLabel(stringResource(R.string.set_subscription))
            Card { ValueRow(stringResource(R.string.set_your_plan), if (state.premium) "Tebesa Plus" else stringResource(R.string.plan_free), onPremium) }
            DiscoveryControls(s, onUpdate)
            SectionLabel(stringResource(R.string.notifications))
            Card {
                ToggleRow(stringResource(R.string.new_matches), state.notificationPrefs.matches) { v -> onNotifPrefs { it.copy(matches = v) } }
                ToggleRow(stringResource(R.string.messages), state.notificationPrefs.messages) { v -> onNotifPrefs { it.copy(messages = v) } }
                ToggleRow(stringResource(R.string.tab_likes), state.notificationPrefs.likes) { v -> onNotifPrefs { it.copy(likes = v) } }
                ToggleRow(stringResource(R.string.tips_offers), state.notificationPrefs.tips) { v -> onNotifPrefs { it.copy(tips = v) } }
            }
            SectionLabel(stringResource(R.string.set_safety))
            Card {
                ValueRow(stringResource(R.string.privacy_settings), if (state.ghostMode) stringResource(R.string.ghost_mode) else "", onPrivacy)
                HorizontalDivider(color = LocalSwayExtras.current.line)
                ValueRow(stringResource(R.string.blocked_title), if (state.blocked.isEmpty()) "" else state.blocked.size.toString(), onBlocked)
            }
            SectionLabel(stringResource(R.string.set_account))
            Card {
                ValueRow(stringResource(R.string.login_email), state.linkedEmail ?: stringResource(R.string.not_added), onLinkEmail)
                HorizontalDivider(color = LocalSwayExtras.current.line)
                ValueRow(stringResource(R.string.log_out), "", onLogout)
            }
            SectionLabel(stringResource(R.string.developer))
            Card { ToggleRow(stringResource(R.string.simulate_offline), state.simulateOffline, onOffline) }
            SectionLabel(stringResource(R.string.legal))
            Card {
                LinkRow(stringResource(R.string.privacy)) {}
                LinkRow(stringResource(R.string.terms)) {}
                LinkRow(stringResource(R.string.oss)) {}
            }
            Spacer(Modifier.height(20.dp))
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                SwayMark(32.dp, MaterialTheme.colorScheme.primary)
                Text(stringResource(R.string.version), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
            }
            Spacer(Modifier.height(16.dp))
            Card { Text(stringResource(R.string.delete_account), Modifier.fillMaxWidth().clickable(onClick = onDelete).padding(18.dp), textAlign = TextAlign.Center, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.error) }
            Spacer(Modifier.height(32.dp))
        }
    }
}

@Composable
private fun ValueRow(label: String, value: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
        if (value.isNotEmpty()) Text(value, color = LocalSwayExtras.current.muted, style = MaterialTheme.typography.bodyLarge, maxLines = 1,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis, modifier = Modifier.padding(start = 12.dp).weight(1f, fill = false))
        Spacer(Modifier.width(6.dp))
        Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = LocalSwayExtras.current.muted)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun DiscoveryControls(s: DiscoverySettings, onUpdate: ((DiscoverySettings) -> DiscoverySettings) -> Unit) {
    val sliderColors = SliderDefaults.colors(thumbColor = SwayColors.Indigo, activeTrackColor = SwayColors.Indigo, inactiveTrackColor = LocalSwayExtras.current.line)
    var regionSheet by remember { mutableStateOf(false) }
    SectionLabel(stringResource(R.string.discovery))
    Card {
        // Location reach: Ethiopia (with optional region) or Worldwide
        Column(Modifier.padding(16.dp)) {
            Text(stringResource(R.string.reach), style = MaterialTheme.typography.titleSmall)
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                TagChip("🇪🇹 " + stringResource(R.string.reach_ethiopia), !s.global, { onUpdate { it.copy(global = false) } })
                TagChip("🌍 " + stringResource(R.string.reach_worldwide), s.global, { onUpdate { it.copy(global = true, region = null) } })
            }
            if (!s.global) {
                Spacer(Modifier.height(14.dp))
                SelectField(
                    value = app.sway.data.EthiopiaRegion.fromCode(s.region)?.let { stringResource(it.labelRes) } ?: stringResource(R.string.all_regions),
                    placeholder = stringResource(R.string.all_regions),
                    leading = { Icon(Icons.Rounded.Place, null, tint = MaterialTheme.colorScheme.primary) },
                    onClick = { regionSheet = true },
                )
            }
        }
        HorizontalDivider(color = LocalSwayExtras.current.line)
        Column(Modifier.padding(16.dp)) {
            Row { Text(stringResource(R.string.max_distance), Modifier.weight(1f), style = MaterialTheme.typography.titleSmall); Text(if (s.global) stringResource(R.string.global) else stringResource(R.string.km, s.maxDistanceKm.toInt()), color = LocalSwayExtras.current.muted) }
            Slider(s.maxDistanceKm, { v -> onUpdate { it.copy(maxDistanceKm = v) } }, valueRange = 1f..160f, enabled = !s.global, colors = sliderColors)
        }
        HorizontalDivider(color = LocalSwayExtras.current.line)
        Column(Modifier.padding(16.dp)) {
            Row { Text(stringResource(R.string.age_range), Modifier.weight(1f), style = MaterialTheme.typography.titleSmall); Text("${s.ageMin.toInt()} – ${s.ageMax.toInt()}${if (s.ageMax >= 60f) "+" else ""}", color = LocalSwayExtras.current.muted) }
            RangeSlider(s.ageMin..s.ageMax, { r -> onUpdate { it.copy(ageMin = r.start, ageMax = r.endInclusive) } }, valueRange = 18f..60f, colors = sliderColors)
        }
        HorizontalDivider(color = LocalSwayExtras.current.line)
        Column(Modifier.padding(16.dp)) {
            Text(stringResource(R.string.show_me), style = MaterialTheme.typography.titleSmall)
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { ShowMe.entries.forEach { sm -> TagChip(stringResource(sm.labelRes), s.showMe == sm, { onUpdate { it.copy(showMe = sm) } }) } }
        }
        HorizontalDivider(color = LocalSwayExtras.current.line)
        Column(Modifier.padding(16.dp)) {
            Text(stringResource(R.string.cp_religion), style = MaterialTheme.typography.titleSmall)
            Text(stringResource(R.string.religion_filter_hint), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
            Spacer(Modifier.height(10.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                app.sway.data.Religion.entries.forEach { r ->
                    val on = r.code in s.religions
                    TagChip(stringResource(r.labelRes), on, { onUpdate { it.copy(religions = if (on) it.religions - r.code else it.religions + r.code) } })
                }
            }
        }
        HorizontalDivider(color = LocalSwayExtras.current.line)
        ToggleRow(stringResource(R.string.verified_only), s.onlyVerified) { v -> onUpdate { it.copy(onlyVerified = v) } }
    }
    if (regionSheet) {
        val labels = app.sway.data.EthiopiaRegion.entries.associate { it.code to stringResource(it.labelRes) } + ("" to stringResource(R.string.all_regions))
        PickerSheet(
            title = stringResource(R.string.cp_choose_region),
            items = listOf("") + app.sway.data.EthiopiaRegion.entries.map { it.code },
            label = { labels.getValue(it) },
            leading = { Icon(Icons.Rounded.Place, null, tint = LocalSwayExtras.current.muted) },
            selected = s.region ?: "",
            searchable = false,
            dividerAfterFirst = true,
            onPick = { code -> onUpdate { it.copy(region = code.ifEmpty { null }) }; regionSheet = false },
            onDismiss = { regionSheet = false },
        )
    }
}

@Composable
private fun Card(content: @Composable () -> Unit) {
    Column(Modifier.padding(horizontal = 16.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface)) { content() }
}

@Composable
private fun ToggleRow(label: String, value: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().clickable { onChange(!value) }.padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
        Switch(value, onChange, colors = SwitchDefaults.colors(checkedTrackColor = SwayColors.Indigo))
    }
}

@Composable
private fun LinkRow(label: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
        Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = LocalSwayExtras.current.muted)
    }
}

/** Quick discovery filters from the Discover tab. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FiltersSheet(s: DiscoverySettings, onUpdate: ((DiscoverySettings) -> DiscoverySettings) -> Unit, onDismiss: () -> Unit, onApply: () -> Unit) {
    val sheetState = androidx.compose.material3.rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = sheetState, containerColor = MaterialTheme.colorScheme.background) {
        Column(Modifier.navigationBarsPadding().verticalScroll(rememberScrollState()).padding(bottom = 16.dp)) {
            Text(stringResource(R.string.discovery_filters), style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(horizontal = 20.dp))
            DiscoveryControls(s, onUpdate)
            Box(Modifier.padding(20.dp)) { GradientButton(stringResource(R.string.apply), onApply) }
        }
    }
}

/* ----------------------------------------- Premium ----------------------------------------- */

@Composable
fun PremiumScreen(premium: Boolean, onClose: () -> Unit, onContinue: (Plan) -> Unit, paymentPending: Boolean = false) {
    var selected by remember { mutableStateOf(SampleData.plans[1]) } // Weekly preselected
    // icon, title, optional short description
    val perks = listOf(
        Triple(Icons.Rounded.Visibility, R.string.perk_likes, null),
        Triple(Icons.Rounded.Favorite, R.string.perk_unlimited_likes, null),
        Triple(Icons.Rounded.Replay, R.string.perk_rewind, null),
        Triple(Icons.Rounded.ChatBubble, R.string.perk_messages, null),
        Triple(Icons.Rounded.VisibilityOff, R.string.ghost_mode, R.string.perk_ghost_body),
    )
    Column(Modifier.fillMaxSize().background(SwayColors.PremiumGradient).statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(8.dp)) {
            Spacer(Modifier.weight(1f))
            IconButton(onClick = onClose) { Icon(Icons.Rounded.Close, stringResource(R.string.close), tint = Color.White) }
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            SwayMark(56.dp)
            Spacer(Modifier.height(8.dp))
            Text("tebesa plus", color = Color.White, fontSize = 34.sp, fontWeight = FontWeight.ExtraBold)
            Text(if (premium) stringResource(R.string.plus_member) else stringResource(R.string.plus_pitch), color = Color.White.copy(alpha = 0.85f))
            Spacer(Modifier.height(24.dp))
            perks.forEach { (icon, label, desc) ->
                Row(Modifier.fillMaxWidth().padding(vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(36.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) { Icon(icon, null, tint = Color.White, modifier = Modifier.size(20.dp)) }
                    Spacer(Modifier.width(14.dp))
                    Column {
                        Text(stringResource(label), color = Color.White, style = MaterialTheme.typography.titleMedium)
                        if (desc != null) Text(stringResource(desc), color = Color.White.copy(alpha = 0.75f), style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
            if (!premium && paymentPending) Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color.White.copy(alpha = 0.15f)).padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Rounded.Replay, null, tint = SwayColors.Amber)
                Spacer(Modifier.width(12.dp))
                Column {
                    Text(stringResource(R.string.receipt_sent_title), color = Color.White, style = MaterialTheme.typography.titleSmall)
                    Text(stringResource(R.string.pay_pending), color = Color.White.copy(alpha = 0.8f), style = MaterialTheme.typography.bodySmall)
                }
            }
            if (!premium && !paymentPending) Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SampleData.plans.forEach { p ->
                    val sel = p == selected
                    Column(
                        Modifier.weight(1f).clip(RoundedCornerShape(16.dp)).background(if (sel) Color.White else Color.White.copy(alpha = 0.1f))
                            .border(2.dp, if (sel) SwayColors.Teal else Color.Transparent, RoundedCornerShape(16.dp))
                            .clickable { selected = p }.padding(vertical = 14.dp, horizontal = 6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        val fg = if (sel) SwayColors.Ink else Color.White
                        Text(p.badgeRes?.let { stringResource(it).uppercase() } ?: " ", fontSize = 9.sp, fontWeight = FontWeight.Bold, maxLines = 1,
                            color = if (sel) SwayColors.Teal else Color.White.copy(alpha = 0.7f))
                        Text("1", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = fg)
                        Text(stringResource(p.unitRes), color = fg, style = MaterialTheme.typography.bodySmall)
                        Spacer(Modifier.height(6.dp))
                        Text(stringResource(R.string.birr_amount, p.priceBirr), color = fg, style = MaterialTheme.typography.titleSmall, maxLines = 1)
                        Text(p.priceUsd, color = fg.copy(alpha = 0.75f), style = MaterialTheme.typography.bodySmall, maxLines = 1)
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
        }
        if (!premium && !paymentPending) Column(Modifier.padding(24.dp)) {
            Box(Modifier.fillMaxWidth().height(54.dp).clip(RoundedCornerShape(27.dp)).background(Color.White).clickable { onContinue(selected) }, contentAlignment = Alignment.Center) {
                Text(stringResource(R.string.continue_price, stringResource(R.string.birr_amount, selected.priceBirr) + " · " + selected.priceUsd).uppercase(),
                    color = SwayColors.Indigo, style = MaterialTheme.typography.labelLarge, maxLines = 1)
            }
            Spacer(Modifier.height(10.dp))
            Text(stringResource(R.string.recurring), color = Color.White.copy(alpha = 0.7f), style = MaterialTheme.typography.bodySmall, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
        }
    }
}

/* -------------------------------------- Notifications -------------------------------------- */

@Composable
fun NotificationsScreen(items: List<AppNotification>, onBack: () -> Unit, onSeen: () -> Unit) {
    LaunchedEffect(Unit) { delay(1200); onSeen() }
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding()) {
        TopBar(stringResource(R.string.notifications), onBack)
        if (items.isEmpty()) { EmptyState(Icons.Rounded.Notifications, stringResource(R.string.all_caught_up), stringResource(R.string.all_caught_up_body)); return@Column }
        LazyColumn {
            items(items, key = { it.id }) { n ->
                Row(Modifier.fillMaxWidth().background(if (n.unread) MaterialTheme.colorScheme.primary.copy(alpha = 0.06f) else Color.Transparent).padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    val (icon, tint) = when (n.kind) {
                        AppNotification.Kind.Match -> Icons.Rounded.Favorite to SwayColors.Teal
                        AppNotification.Kind.Like -> Icons.Rounded.Star to SwayColors.Indigo
                        AppNotification.Kind.Message -> Icons.Rounded.Notifications to SwayColors.Amber
                        AppNotification.Kind.System -> Icons.Rounded.Notifications to SwayColors.Slate
                    }
                    Box(Modifier.size(44.dp).clip(CircleShape).background(tint.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) { Icon(icon, null, tint = tint) }
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(if (n.titleArg != null) stringResource(n.titleRes, n.titleArg) else stringResource(n.titleRes), style = MaterialTheme.typography.titleSmall)
                        Text(if (n.bodyArg != null) stringResource(n.bodyRes, n.bodyArg) else stringResource(n.bodyRes), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
                    }
                    Text(n.timeLabel, style = MaterialTheme.typography.labelSmall, color = LocalSwayExtras.current.muted)
                }
            }
        }
    }
}
