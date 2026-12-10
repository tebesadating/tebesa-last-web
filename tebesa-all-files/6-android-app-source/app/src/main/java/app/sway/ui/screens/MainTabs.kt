package app.sway.ui.screens

import androidx.compose.ui.res.stringResource
import app.sway.R
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChatBubble
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Style
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.data.Profile
import app.sway.data.SampleData
import app.sway.ui.UiState
import app.sway.ui.components.Avatar
import app.sway.ui.components.BouncingDots
import app.sway.ui.components.CountBadge
import app.sway.ui.components.EmptyState
import app.sway.ui.components.GradientButton
import app.sway.ui.components.ProfileArt
import app.sway.ui.components.SwayMark
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import kotlinx.coroutines.launch

enum class Tab(val labelRes: Int, val icon: ImageVector) {
    Home(R.string.tab_home, Icons.Rounded.Home),
    Discover(R.string.tab_discover, Icons.Rounded.Style),
    Likes(R.string.tab_likes, Icons.Rounded.Favorite),
    Chats(R.string.tab_chats, Icons.Rounded.ChatBubble),
    Me(R.string.tab_profile, Icons.Rounded.Person),
}

@Composable
fun SwayBottomBar(current: Tab, onSelect: (Tab) -> Unit, likes: Int, unreadChats: Int) {
    Column(Modifier.background(MaterialTheme.colorScheme.surface).navigationBarsPadding()) {
        Box(Modifier.fillMaxWidth().height(1.dp).background(LocalSwayExtras.current.line))
        Row(Modifier.fillMaxWidth().height(60.dp), verticalAlignment = Alignment.CenterVertically) {
            Tab.entries.forEach { t ->
                val selected = t == current
                val scale = remember { Animatable(1f) }
                LaunchedEffect(selected) { if (selected) { scale.snapTo(0.8f); scale.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy)) } }
                Column(
                    Modifier.weight(1f).fillMaxSize().clickable(indication = null, interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }) { onSelect(t) },
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                ) {
                    Box {
                        Icon(t.icon, stringResource(t.labelRes), Modifier.size(26.dp).scale(scale.value),
                            tint = if (selected) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.muted.copy(alpha = 0.7f))
                        val badge = when (t) { Tab.Likes -> likes; Tab.Chats -> unreadChats; else -> 0 }
                        CountBadge(badge, Modifier.align(Alignment.TopEnd).offset(x = 9.dp, y = (-5).dp))
                    }
                    Spacer(Modifier.height(3.dp))
                    Text(stringResource(t.labelRes), fontSize = 10.sp, fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                        color = if (selected) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.muted)
                }
            }
        }
    }
}

/* ------------------------------------------ Likes ------------------------------------------ */

@Composable
fun LikesScreen(state: UiState, onUpgrade: () -> Unit, onOpenProfile: (String) -> Unit) {
    Column(Modifier.fillMaxSize()) {
        Column(Modifier.padding(horizontal = 16.dp, vertical = 8.dp)) {
            Text(stringResource(R.string.likes_count, state.likesYou.size), style = MaterialTheme.typography.headlineMedium)
            Text(if (state.premium) stringResource(R.string.likes_sub_plus) else stringResource(R.string.likes_sub_free),
                style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
        }
        if (state.likesYou.isEmpty()) {
            EmptyState(Icons.Rounded.Favorite, stringResource(R.string.likes_empty_title), stringResource(R.string.likes_empty_body))
            return
        }
        Box(Modifier.weight(1f)) {
            LazyVerticalGrid(GridCells.Fixed(2), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 100.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(state.likesYou) { p ->
                    Box(Modifier.aspectRatio(0.72f).clip(RoundedCornerShape(16.dp)).clickable { if (state.premium) onOpenProfile(p.id) else onUpgrade() }) {
                        ProfileArt(p.seed, 0, Modifier.fillMaxSize().then(if (state.premium) Modifier else Modifier.blur(22.dp)))
                        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.55f)))))
                        Text(if (state.premium) "${p.name}, ${p.age}" else "•••••, ${p.age}", color = Color.White, style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.align(Alignment.BottomStart).padding(12.dp))
                        if (!state.premium) Icon(Icons.Rounded.Lock, null, tint = Color.White, modifier = Modifier.align(Alignment.Center).size(28.dp))
                    }
                }
            }
            if (!state.premium) Box(Modifier.align(Alignment.BottomCenter).padding(24.dp)) {
                GradientButton(stringResource(R.string.see_who_likes_you), onUpgrade, brush = SwayColors.PremiumGradient)
            }
        }
    }
}

/* ------------------------------------------ Chats ------------------------------------------ */

@Composable
fun ChatsScreen(state: UiState, onOpenChat: (String) -> Unit, onLikes: () -> Unit) {
    var query by remember { mutableStateOf("") }
    val newMatches = state.matches.filter { state.conversations[it.profile.id].isNullOrEmpty() }
    val convos = state.matches.filter { !state.conversations[it.profile.id].isNullOrEmpty() && it.profile.name.contains(query, ignoreCase = true) }
    // Chats started before matching (Tebesa Plus)
    val preMatch = state.conversations.keys.filter { k -> !state.isMatched(k) && state.blocked.none { it.id == k } }
        .mapNotNull { k -> SampleData.profiles.firstOrNull { it.id == k } }.filter { it.name.contains(query, ignoreCase = true) }
    LazyColumn(Modifier.fillMaxSize()) {
        item {
            OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), singleLine = true,
                placeholder = { Text(stringResource(R.string.search_matches, state.matches.size)) }, leadingIcon = { Icon(Icons.Rounded.Search, null) },
                shape = RoundedCornerShape(26.dp), colors = fieldColors())
            Text(stringResource(R.string.new_matches), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(start = 16.dp, top = 8.dp, bottom = 10.dp))
            LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                item {
                    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(76.dp).clickable(onClick = onLikes)) {
                        Box(Modifier.size(76.dp, 100.dp).clip(RoundedCornerShape(14.dp)).background(SwayColors.PremiumGradient), contentAlignment = Alignment.Center) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(Icons.Rounded.Favorite, null, tint = Color.White)
                                Text("${state.likesYou.size}", color = Color.White, fontWeight = FontWeight.Bold)
                            }
                        }
                        Spacer(Modifier.height(6.dp))
                        Text(stringResource(R.string.tab_likes), style = MaterialTheme.typography.labelMedium)
                    }
                }
                items(newMatches, key = { it.profile.id }) { m ->
                    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(76.dp).clickable { onOpenChat(m.profile.id) }) {
                        Box {
                            Box(Modifier.size(76.dp, 100.dp).clip(RoundedCornerShape(14.dp))) { ProfileArt(m.profile.seed, 0, Modifier.fillMaxSize()) }
                            if (m.isNew) Box(Modifier.align(Alignment.BottomCenter).offset(y = 6.dp).size(14.dp).clip(CircleShape)
                                .background(MaterialTheme.colorScheme.background).padding(2.dp).clip(CircleShape).background(SwayColors.Teal))
                        }
                        Spacer(Modifier.height(6.dp))
                        Text(m.profile.name, style = MaterialTheme.typography.labelMedium, maxLines = 1)
                    }
                }
            }
            Text(stringResource(R.string.messages), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(start = 16.dp, top = 22.dp, bottom = 4.dp))
        }
        if (preMatch.isNotEmpty()) {
            item {
                Text(stringResource(R.string.sent_before_match), style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.padding(start = 16.dp, top = 6.dp, bottom = 4.dp))
            }
            items(preMatch, key = { "pre_" + it.id }) { p ->
                val last = state.conversations[p.id].orEmpty().lastOrNull()
                Row(Modifier.fillMaxWidth().clickable { onOpenChat(p.id) }.padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box {
                        Avatar(p.seed, 64.dp)
                        Box(Modifier.align(Alignment.BottomEnd).size(22.dp).clip(CircleShape).background(MaterialTheme.colorScheme.background).padding(2.dp)
                            .clip(CircleShape).background(SwayColors.Amber), contentAlignment = Alignment.Center) {
                            Icon(Icons.Rounded.Bolt, null, tint = Color.White, modifier = Modifier.size(12.dp))
                        }
                    }
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(p.name, style = MaterialTheme.typography.titleMedium)
                        Text(last?.text.orEmpty(), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted, maxLines = 1,
                            overflow = TextOverflow.Ellipsis)
                    }
                }
            }
        }
        if (convos.isEmpty() && preMatch.isEmpty()) item {
            Box(Modifier.fillMaxWidth().height(280.dp)) {
                EmptyState(Icons.Rounded.ChatBubble, stringResource(R.string.no_messages_title), stringResource(R.string.no_messages_body))
            }
        }
        items(convos, key = { it.profile.id }) { m ->
            val msgs = state.conversations[m.profile.id].orEmpty()
            val last = msgs.last()
            val unread = msgs.any { !it.read && !it.fromMe }
            val typing = m.profile.id in state.typing
            Row(Modifier.fillMaxWidth().clickable { onOpenChat(m.profile.id) }.padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Avatar(m.profile.seed, 64.dp)
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(m.profile.name, style = MaterialTheme.typography.titleMedium)
                        if (m.profile.verified) { Spacer(Modifier.width(4.dp)); Icon(Icons.Rounded.Verified, null, tint = Color(0xFF38BDF8), modifier = Modifier.size(16.dp)) }
                        if (last.fromMe) { Spacer(Modifier.width(8.dp)); Text(stringResource(R.string.your_turn), style = MaterialTheme.typography.labelSmall, color = LocalSwayExtras.current.muted) }
                    }
                    Spacer(Modifier.height(2.dp))
                    if (typing) BouncingDots() else
                        Text(if (last.fromMe) stringResource(R.string.you_prefix, last.text) else last.text, maxLines = 1, overflow = TextOverflow.Ellipsis,
                            style = MaterialTheme.typography.bodyMedium, fontWeight = if (unread) FontWeight.SemiBold else FontWeight.Normal,
                            color = if (unread) MaterialTheme.colorScheme.onBackground else LocalSwayExtras.current.muted)
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(last.timeLabel, style = MaterialTheme.typography.labelSmall, color = LocalSwayExtras.current.muted)
                    if (unread) { Spacer(Modifier.height(6.dp)); Box(Modifier.size(10.dp).clip(CircleShape).background(SwayColors.Indigo)) }
                }
            }
        }
    }
}

/* ------------------------------------------- Me -------------------------------------------- */

@Composable
fun MeScreen(state: UiState, onEdit: () -> Unit, onSettings: () -> Unit, onPremium: () -> Unit, onPreview: () -> Unit, onPrivacy: () -> Unit) {
    val me = state.me
    val completeness = listOf(me.bio.isNotBlank(), me.interests.size >= 3, me.photoCount >= 4, me.verified, me.prompts.isNotEmpty(), me.school != null)
        .count { it } * 100 / 6
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        Column(Modifier.fillMaxWidth().padding(top = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Box {
                androidx.compose.foundation.Canvas(Modifier.size(150.dp)) {
                    drawArc(Color(0x22000000), -90f, 360f, false, style = androidx.compose.ui.graphics.drawscope.Stroke(10f))
                    drawArc(SwayColors.BrandGradient, -90f, 360f * completeness / 100f, false,
                        style = androidx.compose.ui.graphics.drawscope.Stroke(10f, cap = androidx.compose.ui.graphics.StrokeCap.Round))
                }
                Avatar(me.seed, 130.dp, Modifier.align(Alignment.Center).clickable(onClick = onPreview))
                Text(stringResource(R.string.profile_complete, completeness), color = Color.White, style = MaterialTheme.typography.labelSmall,
                    modifier = Modifier.align(Alignment.BottomCenter).offset(y = 10.dp).clip(RoundedCornerShape(10.dp)).background(SwayColors.Indigo).padding(horizontal = 10.dp, vertical = 4.dp))
            }
            Spacer(Modifier.height(22.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${me.name}, ${me.age}", style = MaterialTheme.typography.headlineSmall)
                Spacer(Modifier.width(6.dp))
                Icon(Icons.Rounded.Verified, stringResource(if (me.verified) R.string.verified else R.string.not_verified), tint = if (me.verified) Color(0xFF38BDF8) else LocalSwayExtras.current.line)
            }
            val locale = androidx.compose.ui.platform.LocalConfiguration.current.locales[0]
            val place = listOfNotNull(
                app.sway.data.EthiopiaRegion.fromCode(me.region)?.let { stringResource(it.labelRes) },
                me.countryCode?.let { app.sway.data.Countries.name(it, locale) },
            ).joinToString(", ")
            Text(
                if (place.isNotEmpty()) (me.countryCode?.let { app.sway.data.Countries.flag(it) + " " } ?: "") + place else me.job,
                style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted,
            )
            Text(
                me.bio.ifBlank { stringResource(R.string.add_bio) },
                style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis,
                color = if (me.bio.isBlank()) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.padding(horizontal = 40.dp, vertical = 6.dp).then(if (me.bio.isBlank()) Modifier.clickable(onClick = onEdit) else Modifier),
            )
            Spacer(Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(36.dp)) {
                MeAction(Icons.Rounded.Settings, stringResource(R.string.settings), onSettings)
                MeAction(Icons.Rounded.Edit, stringResource(R.string.edit_profile), onEdit, primary = true)
                MeAction(Icons.Rounded.Security, stringResource(R.string.safety), onPrivacy)
            }
        }
        Spacer(Modifier.height(28.dp))
        // Premium card
        Box(Modifier.padding(horizontal = 16.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(SwayColors.PremiumGradient).clickable(onClick = onPremium).padding(20.dp)) {
            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    SwayMark(22.dp); Spacer(Modifier.width(8.dp))
                    Text(if (state.premium) "tebesa plus · " + stringResource(R.string.plus_active) else "tebesa plus", color = Color.White, style = MaterialTheme.typography.titleLarge)
                }
                Spacer(Modifier.height(6.dp))
                Text(stringResource(R.string.plus_card_body), color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodyMedium)
                Spacer(Modifier.height(14.dp))
                Text(if (state.premium) stringResource(R.string.manage) else stringResource(R.string.get_plus), color = SwayColors.Indigo, style = MaterialTheme.typography.labelLarge,
                    modifier = Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White).padding(horizontal = 18.dp, vertical = 10.dp))
            }
        }
        Spacer(Modifier.height(14.dp))
        Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            MiniCard(Icons.Rounded.Star, stringResource(R.string.super_likes_count, state.stars.toString()), SwayColors.Indigo, Modifier.weight(1f), onPremium)
            MiniCard(Icons.Rounded.ChatBubble, stringResource(R.string.perk_messages), SwayColors.Amber, Modifier.weight(1f), onPremium)
        }
        Spacer(Modifier.height(24.dp))
    }
}

@Composable
private fun MeAction(icon: ImageVector, label: String, onClick: () -> Unit, primary: Boolean = false) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable(onClick = onClick)) {
        Box(
            Modifier.size(if (primary) 64.dp else 54.dp).clip(CircleShape)
                .background(if (primary) SwayColors.BrandGradient else Brush.linearGradient(listOf(MaterialTheme.colorScheme.surface, MaterialTheme.colorScheme.surface))),
            contentAlignment = Alignment.Center,
        ) { Icon(icon, label, tint = if (primary) Color.White else LocalSwayExtras.current.muted) }
        Spacer(Modifier.height(6.dp))
        Text(label.uppercase(), style = MaterialTheme.typography.labelSmall, color = LocalSwayExtras.current.muted)
    }
}

@Composable
private fun MiniCard(icon: ImageVector, label: String, tint: Color, modifier: Modifier, onClick: () -> Unit) {
    Column(modifier.clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface).clickable(onClick = onClick).padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally) {
        Icon(icon, null, tint = tint, modifier = Modifier.size(28.dp))
        Spacer(Modifier.height(6.dp))
        Text(label, style = MaterialTheme.typography.titleSmall, textAlign = TextAlign.Center)
    }
}

/* ------------------------------------- Match overlay -------------------------------------- */

@Composable
fun MatchOverlay(me: Profile, other: Profile?, onSend: (String) -> Unit, onKeepSwiping: () -> Unit) {
    AnimatedVisibility(other != null, enter = fadeIn(tween(250)), exit = fadeOut(tween(200))) {
        val p = other ?: return@AnimatedVisibility
        var text by remember { mutableStateOf("") }
        val left = remember { Animatable(-400f) }
        val right = remember { Animatable(400f) }
        val title = remember { Animatable(0.3f) }
        LaunchedEffect(p.id) {
            kotlinx.coroutines.coroutineScope {
                launch { left.animateTo(0f, spring(dampingRatio = 0.55f, stiffness = 180f)) }
                launch { right.animateTo(0f, spring(dampingRatio = 0.55f, stiffness = 180f)) }
                launch { title.animateTo(1f, spring(dampingRatio = 0.4f, stiffness = 200f)) }
            }
        }
        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0xF21B1446), Color(0xF2312394), Color(0xF20F766E)))).clickable(enabled = false) {}) {
            Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().imePadding().padding(28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Spacer(Modifier.weight(1f))
                Text(stringResource(R.string.match_title), color = Color.White, fontSize = 52.sp, fontWeight = FontWeight.Black, letterSpacing = (-1).sp,
                    modifier = Modifier.scale(title.value).rotate(-4f))
                Spacer(Modifier.height(6.dp))
                Text(stringResource(R.string.match_body, p.name), color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodyLarge)
                Spacer(Modifier.height(36.dp))
                Row(horizontalArrangement = Arrangement.spacedBy((-24).dp)) {
                    Box(Modifier.offset(x = left.value.dp).rotate(-8f)) { Avatar(me.seed, 130.dp, ring = Brush.linearGradient(listOf(Color.White, Color.White))) }
                    Box(Modifier.offset(x = right.value.dp).rotate(8f)) { Avatar(p.seed, 130.dp, ring = Brush.linearGradient(listOf(Color.White, Color.White))) }
                }
                Spacer(Modifier.weight(1f))
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(28.dp)).background(Color.White).padding(start = 18.dp), verticalAlignment = Alignment.CenterVertically) {
                    androidx.compose.foundation.text.BasicTextField(text, { text = it }, Modifier.weight(1f).padding(vertical = 16.dp), singleLine = true,
                        textStyle = MaterialTheme.typography.bodyLarge.copy(color = SwayColors.Ink),
                        decorationBox = { inner -> if (text.isEmpty()) Text(stringResource(R.string.say_something), color = SwayColors.Muted); inner() })
                    val hey = stringResource(R.string.hey_name, p.name)
                    TextButton(onClick = { onSend(text.ifBlank { hey }) }) { Text(stringResource(R.string.send).uppercase(), color = SwayColors.Indigo, fontWeight = FontWeight.Bold) }
                }
                Spacer(Modifier.height(16.dp))
                TextButton(onClick = onKeepSwiping) { Text(stringResource(R.string.keep_swiping).uppercase(), color = Color.White, style = MaterialTheme.typography.labelLarge) }
            }
        }
    }
}
