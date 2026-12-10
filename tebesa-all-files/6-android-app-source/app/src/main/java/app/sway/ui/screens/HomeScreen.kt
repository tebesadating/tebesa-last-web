package app.sway.ui.screens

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
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.ChatBubble
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.MarkChatUnread
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.R
import app.sway.data.AppNotification
import app.sway.data.Profile
import app.sway.data.SampleData
import app.sway.ui.DeckState
import app.sway.ui.UiState
import app.sway.ui.components.Avatar
import app.sway.ui.components.ProfileArt
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import java.util.Calendar

/** Home tab: greeting, a way into Discover, counters, top picks, messages, Tebesa Plus and recent activity. */
@Composable
fun HomeScreen(
    state: UiState,
    unread: Int,
    onDiscover: () -> Unit,
    onLikes: () -> Unit,
    onChats: () -> Unit,
    onPremium: () -> Unit,
    onNotifications: () -> Unit,
    onOpenProfile: (String) -> Unit,
    onMe: () -> Unit,
) {
    val picks = ((state.deck as? DeckState.Ready)?.cards ?: SampleData.profiles).take(8)
    val nearby = (state.deck as? DeckState.Ready)?.cards?.size ?: SampleData.profiles.size
    val greeting = when (Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) {
        in 5..11 -> R.string.home_morning
        in 12..17 -> R.string.home_afternoon
        else -> R.string.home_evening
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = 24.dp)) {
        // Header
        Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.clickable(onClick = onMe).clip(CircleShape)) { Avatar(state.me.seed, 48.dp, ring = SwayColors.BrandGradient) }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(stringResource(greeting) + " ✨", style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
                Text(state.me.name, style = MaterialTheme.typography.headlineSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            IconButton(onClick = onNotifications) {
                Box {
                    Icon(Icons.Rounded.Notifications, stringResource(R.string.notifications), tint = MaterialTheme.colorScheme.onBackground)
                    if (state.notifications.any { it.unread }) Box(Modifier.align(Alignment.TopEnd).size(9.dp).clip(CircleShape)
                        .background(MaterialTheme.colorScheme.background).padding(1.5.dp).clip(CircleShape).background(SwayColors.Rose))
                }
            }
        }

        // Hero: into Discover
        Box(
            Modifier.padding(horizontal = 20.dp, vertical = 16.dp).fillMaxWidth().height(176.dp)
                .clip(RoundedCornerShape(24.dp)).background(SwayColors.BrandGradient).clickable(onClick = onDiscover),
        ) {
            Box(Modifier.align(Alignment.CenterEnd).padding(end = 18.dp)) {
                picks.getOrNull(1)?.let { Avatar(it.seed, 64.dp, Modifier.offset(x = (-34).dp, y = 22.dp).border(3.dp, Color.White, CircleShape)) }
                picks.getOrNull(0)?.let { Avatar(it.seed, 72.dp, Modifier.offset(y = (-18).dp).border(3.dp, Color.White, CircleShape)) }
            }
            Column(Modifier.align(Alignment.CenterStart).padding(20.dp).fillMaxWidth(0.58f)) {
                Text(stringResource(R.string.home_hero_title), color = Color.White, style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(4.dp))
                Text(stringResource(R.string.home_hero_body, nearby), color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodySmall)
                Spacer(Modifier.height(14.dp))
                Box(Modifier.clip(RoundedCornerShape(20.dp)).background(Color.White).padding(horizontal = 16.dp, vertical = 9.dp)) {
                    Text(stringResource(R.string.start_swiping).uppercase(), color = SwayColors.Indigo, style = MaterialTheme.typography.labelMedium, letterSpacing = 0.8.sp)
                }
            }
        }

        // Counters
        Row(Modifier.padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatCard(Icons.Rounded.Favorite, SwayColors.Rose, state.likesYou.size, stringResource(R.string.home_likes_you), Modifier.weight(1f), onLikes)
            StatCard(Icons.Rounded.ChatBubble, SwayColors.Teal, state.matches.size, stringResource(R.string.home_matches), Modifier.weight(1f), onChats)
            StatCard(Icons.Rounded.MarkChatUnread, SwayColors.Amber, unread, stringResource(R.string.home_unread), Modifier.weight(1f), onChats)
        }

        // Top picks
        SectionHeader(stringResource(R.string.home_top_picks), stringResource(R.string.see_all), onDiscover)
        Text(stringResource(R.string.home_top_picks_sub), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted,
            modifier = Modifier.padding(horizontal = 20.dp))
        Spacer(Modifier.height(12.dp))
        LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            items(picks, key = { it.id }) { p -> PickCard(p) { onOpenProfile(p.id) } }
        }

        // Messages
        Spacer(Modifier.height(20.dp))
        Row(
            Modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp))
                .background(MaterialTheme.colorScheme.surface).border(1.dp, LocalSwayExtras.current.line, RoundedCornerShape(18.dp))
                .clickable(onClick = onChats).padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(44.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)), contentAlignment = Alignment.Center) {
                Icon(Icons.Rounded.ChatBubble, null, tint = MaterialTheme.colorScheme.primary)
            }
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(if (unread > 0) stringResource(R.string.home_messages_some, unread) else stringResource(R.string.home_messages_none),
                    style = MaterialTheme.typography.titleSmall)
                Text(stringResource(R.string.home_messages_body), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
            }
            if (unread > 0) Box(Modifier.size(24.dp).clip(CircleShape).background(SwayColors.Rose), contentAlignment = Alignment.Center) {
                Text("$unread", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
            } else Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = LocalSwayExtras.current.muted)
        }

        // Tebesa Plus
        if (!state.premium) {
            Spacer(Modifier.height(14.dp))
            Row(
                Modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp))
                    .background(SwayColors.PremiumGradient).clickable(onClick = onPremium).padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(44.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
                    Icon(Icons.Rounded.WorkspacePremium, null, tint = SwayColors.Amber)
                }
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text("Tebesa Plus", color = Color.White, style = MaterialTheme.typography.titleSmall)
                    Text(stringResource(R.string.home_plus_body), color = Color.White.copy(alpha = 0.8f), style = MaterialTheme.typography.bodySmall)
                }
                Spacer(Modifier.width(8.dp))
                Box(Modifier.clip(RoundedCornerShape(16.dp)).background(Color.White).padding(horizontal = 12.dp, vertical = 7.dp)) {
                    Text(stringResource(R.string.home_upgrade).uppercase(), color = SwayColors.Indigo, style = MaterialTheme.typography.labelSmall)
                }
            }
        }

        // Recent activity
        SectionHeader(stringResource(R.string.home_activity), stringResource(R.string.view_all), onNotifications)
        val recent = state.notifications.take(3)
        if (recent.isEmpty()) {
            Text(stringResource(R.string.home_no_activity), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted,
                modifier = Modifier.padding(horizontal = 20.dp))
        } else Column(
            Modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp))
                .background(MaterialTheme.colorScheme.surface).border(1.dp, LocalSwayExtras.current.line, RoundedCornerShape(18.dp)),
        ) {
            recent.forEachIndexed { i, n ->
                ActivityRow(n, onNotifications)
                if (i < recent.lastIndex) Box(Modifier.padding(start = 70.dp).fillMaxWidth().height(1.dp).background(LocalSwayExtras.current.line))
            }
        }
    }
}

@Composable
private fun SectionHeader(title: String, action: String, onAction: () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 26.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(title, style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
        Text(action, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary,
            modifier = Modifier.clip(RoundedCornerShape(12.dp)).clickable(onClick = onAction).padding(horizontal = 12.dp, vertical = 6.dp))
    }
}

@Composable
private fun StatCard(icon: ImageVector, tint: Color, value: Int, label: String, modifier: Modifier, onClick: () -> Unit) {
    Column(
        modifier.clip(RoundedCornerShape(18.dp)).background(LocalSwayExtras.current.chipSurface).clickable(onClick = onClick).padding(14.dp),
    ) {
        Box(Modifier.size(32.dp).clip(CircleShape).background(tint.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = tint, modifier = Modifier.size(18.dp))
        }
        Spacer(Modifier.height(10.dp))
        Text("$value", style = MaterialTheme.typography.headlineSmall)
        Text(label, style = MaterialTheme.typography.labelMedium, color = LocalSwayExtras.current.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun PickCard(p: Profile, onClick: () -> Unit) {
    Box(Modifier.width(132.dp).height(184.dp).clip(RoundedCornerShape(16.dp)).clickable(onClick = onClick)) {
        ProfileArt(p.seed, 0, Modifier.fillMaxSize())
        Box(Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Brush.verticalGradient(
            0.5f to Color.Transparent, 1f to Color.Black.copy(alpha = 0.7f))))
        Column(Modifier.align(Alignment.BottomStart).padding(10.dp)) {
            Text("${p.name}, ${p.age}", color = Color.White, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(stringResource(R.string.km_away, p.distanceKm), color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.labelSmall)
        }
        if (p.likesYou) Box(Modifier.align(Alignment.TopEnd).padding(8.dp).size(24.dp).clip(CircleShape).background(Color.White), contentAlignment = Alignment.Center) {
            Icon(Icons.Rounded.Favorite, null, tint = SwayColors.Rose, modifier = Modifier.size(14.dp))
        }
    }
}

@Composable
private fun ActivityRow(n: AppNotification, onClick: () -> Unit) {
    val (icon, tint) = when (n.kind) {
        AppNotification.Kind.Match -> Icons.Rounded.Favorite to SwayColors.Teal
        AppNotification.Kind.Like -> Icons.Rounded.Star to SwayColors.Indigo
        AppNotification.Kind.Message -> Icons.Rounded.ChatBubble to SwayColors.Amber
        AppNotification.Kind.System -> Icons.Rounded.Notifications to SwayColors.Slate
    }
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 14.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(42.dp).clip(CircleShape).background(tint.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) { Icon(icon, null, tint = tint, modifier = Modifier.size(20.dp)) }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(if (n.titleArg != null) stringResource(n.titleRes, n.titleArg) else stringResource(n.titleRes), style = MaterialTheme.typography.titleSmall,
                maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(if (n.bodyArg != null) stringResource(n.bodyRes, n.bodyArg) else stringResource(n.bodyRes), style = MaterialTheme.typography.bodySmall,
                color = LocalSwayExtras.current.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Spacer(Modifier.width(8.dp))
        Text(n.timeLabel, style = MaterialTheme.typography.labelSmall, color = LocalSwayExtras.current.muted)
        if (n.unread) { Spacer(Modifier.width(8.dp)); Box(Modifier.size(8.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary)) }
    }
}
