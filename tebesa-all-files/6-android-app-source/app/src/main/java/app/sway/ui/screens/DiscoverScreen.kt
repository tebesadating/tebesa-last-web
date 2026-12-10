package app.sway.ui.screens

import androidx.compose.ui.res.stringResource
import app.sway.R
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Replay
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.Work
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.data.Profile
import app.sway.data.SwipeAction
import app.sway.ui.DeckState
import app.sway.ui.UiState
import app.sway.ui.components.EmptyState
import app.sway.ui.components.ErrorState
import app.sway.ui.components.GradientButton
import app.sway.ui.components.ProfileArt
import app.sway.ui.components.PulseLoader
import app.sway.ui.components.RoundAction
import app.sway.ui.components.SwayWordmark
import app.sway.ui.theme.SwayColors
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.components.OutlinePillButton
import androidx.compose.material3.TextButton
import androidx.compose.ui.text.style.TextAlign
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.filterNotNull
import androidx.compose.runtime.snapshotFlow
import kotlin.math.abs
import kotlin.math.min

/** Programmatic swipe requests from the action buttons. */
class DeckController {
    var request by mutableStateOf<SwipeAction?>(null)
}

@Composable
fun DiscoverScreen(
    state: UiState,
    onSwipe: (Profile, SwipeAction) -> Unit,
    onRewind: () -> Unit,
    onOpenProfile: (String) -> Unit,
    onFilters: () -> Unit,
    onRetry: () -> Unit,
    onNotifications: () -> Unit,
    onHome: () -> Unit = {},
) {
    val controller = remember { DeckController() }
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().height(56.dp).padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            SwayWordmark(Modifier.padding(start = 6.dp), size = 26.dp)
            Spacer(Modifier.weight(1f))
            val unread = state.notifications.count { it.unread }
            Box {
                IconButton(onClick = onNotifications) { Icon(Icons.Rounded.Notifications, stringResource(R.string.notifications), tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                if (unread > 0) Box(Modifier.align(Alignment.TopEnd).padding(top = 12.dp, end = 12.dp).size(9.dp).clip(CircleShape).background(SwayColors.Rose))
            }
            IconButton(onClick = onFilters) { Icon(Icons.Rounded.Tune, stringResource(R.string.filters), tint = MaterialTheme.colorScheme.onSurfaceVariant) }
        }
        when (val deck = state.deck) {
            DeckState.Loading -> PulseLoader(state.me.seed, Modifier.weight(1f))
            DeckState.Error -> ErrorState(onRetry, Modifier.weight(1f))
            is DeckState.Ready -> {
                if (deck.cards.isEmpty()) {
                    // "No one new right now" with a way back to Home
                    Column(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                        Box(Modifier.size(150.dp), contentAlignment = Alignment.Center) {
                            Box(Modifier.size(150.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary.copy(alpha = 0.08f)))
                            Box(Modifier.size(108.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)))
                            Box(Modifier.size(72.dp).clip(CircleShape).background(SwayColors.BrandGradient), contentAlignment = Alignment.Center) {
                                Icon(Icons.Rounded.Explore, null, tint = Color.White, modifier = Modifier.size(36.dp))
                            }
                        }
                        Spacer(Modifier.height(24.dp))
                        Text(stringResource(R.string.no_one_new_title), style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
                        Spacer(Modifier.height(8.dp))
                        Text(stringResource(R.string.no_one_new_body), style = MaterialTheme.typography.bodyMedium,
                            color = LocalSwayExtras.current.muted, textAlign = TextAlign.Center)
                        Spacer(Modifier.height(28.dp))
                        GradientButton(stringResource(R.string.back_home), onHome)
                        Spacer(Modifier.height(10.dp))
                        OutlinePillButton(stringResource(R.string.adjust_filters), onFilters)
                        if (state.lastSwiped != null) {
                            Spacer(Modifier.height(6.dp))
                            TextButton(onClick = onRewind) {
                                Icon(Icons.Rounded.Replay, null, tint = SwayColors.Amber, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text(stringResource(R.string.rewind).uppercase(), color = SwayColors.Amber, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                } else {
                    Box(Modifier.weight(1f).padding(horizontal = 10.dp)) {
                        // render top 2 cards; back card scales up as the top card moves
                        val visible = deck.cards.take(2).reversed()
                        visible.forEachIndexed { i, p ->
                            val isTop = i == visible.lastIndex
                            key(p.id) {
                                SwipeCard(
                                    profile = p,
                                    matchPct = app.sway.data.matchPercent(state.me, p),
                                    isTop = isTop,
                                    controller = controller,
                                    onSwiped = { action -> onSwipe(p, action) },
                                    onInfo = { onOpenProfile(p.id) },
                                )
                            }
                        }
                    }
                    Row(
                        Modifier.fillMaxWidth().padding(top = 14.dp, bottom = 14.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        RoundAction(Icons.Rounded.Replay, SwayColors.Amber, 46.dp, onRewind, enabled = state.lastSwiped != null, contentDescription = stringResource(R.string.rewind))
                        RoundAction(Icons.Rounded.Close, SwayColors.Slate, 62.dp, { controller.request = SwipeAction.Pass }, contentDescription = stringResource(R.string.pass))
                        Box {
                            RoundAction(Icons.Rounded.Star, SwayColors.Indigo, 50.dp, { controller.request = SwipeAction.Star }, enabled = state.stars > 0, contentDescription = stringResource(R.string.super_like))
                            Text("${state.stars}", Modifier.align(Alignment.TopEnd).clip(CircleShape).background(SwayColors.Indigo).padding(horizontal = 5.dp),
                                color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        }
                        RoundAction(Icons.Rounded.Favorite, SwayColors.Teal, 62.dp, { controller.request = SwipeAction.Like }, contentDescription = stringResource(R.string.like))
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SwipeCard(profile: Profile, matchPct: Int, isTop: Boolean, controller: DeckController, onSwiped: (SwipeAction) -> Unit, onInfo: () -> Unit) {
    val scope = rememberCoroutineScope()
    val offsetX = remember { Animatable(0f) }
    val offsetY = remember { Animatable(0f) }
    val backScale = remember { Animatable(0.94f) }
    var photo by remember { mutableIntStateOf(0) }
    val density = LocalDensity.current

    LaunchedEffect(isTop) { if (isTop) backScale.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy)) }

    BoxWithConstraints(Modifier.fillMaxSize()) {
        val widthPx = with(density) { maxWidth.toPx() }
        val heightPx = with(density) { maxHeight.toPx() }
        val threshold = widthPx * 0.3f

        suspend fun flyOut(action: SwipeAction) {
            val tx = when (action) { SwipeAction.Like -> widthPx * 1.6f; SwipeAction.Pass -> -widthPx * 1.6f; SwipeAction.Star -> offsetX.value }
            val ty = if (action == SwipeAction.Star) -heightPx * 1.4f else offsetY.value + 120f
            scope.launch { offsetY.animateTo(ty, tween(280)) }
            offsetX.animateTo(tx, tween(280))
            onSwiped(action)
        }

        // Collect button requests in a long-lived effect: keying the effect on the request itself would
        // cancel the fly-out animation as soon as the request is cleared.
        if (isTop) LaunchedEffect(Unit) {
            snapshotFlow { controller.request }.filterNotNull().collect { req ->
                controller.request = null
                if (req != SwipeAction.Star) offsetX.animateTo(if (req == SwipeAction.Like) threshold * 0.6f else -threshold * 0.6f, tween(120))
                flyOut(req)
            }
        }

        val progressX = (offsetX.value / threshold).coerceIn(-1f, 1f)
        val progressUp = (-offsetY.value / (heightPx * 0.25f)).coerceIn(0f, 1f)
        val scale = if (isTop) 1f else backScale.value

        Box(
            Modifier
                .fillMaxSize()
                .graphicsLayer {
                    translationX = offsetX.value
                    translationY = offsetY.value
                    rotationZ = offsetX.value / widthPx * 14f
                    scaleX = scale; scaleY = scale
                    transformOrigin = androidx.compose.ui.graphics.TransformOrigin(0.5f, 1.2f)
                }
                .shadow(10.dp, RoundedCornerShape(16.dp))
                .clip(RoundedCornerShape(16.dp))
                .then(
                    if (isTop) Modifier
                        .pointerInput(profile.id) {
                            detectDragGestures(
                                onDragEnd = {
                                    scope.launch {
                                        when {
                                            offsetX.value > threshold -> flyOut(SwipeAction.Like)
                                            offsetX.value < -threshold -> flyOut(SwipeAction.Pass)
                                            -offsetY.value > heightPx * 0.25f && abs(offsetX.value) < threshold -> flyOut(SwipeAction.Star)
                                            else -> {
                                                launch { offsetX.animateTo(0f, spring(dampingRatio = 0.6f, stiffness = 400f)) }
                                                offsetY.animateTo(0f, spring(dampingRatio = 0.6f, stiffness = 400f))
                                            }
                                        }
                                    }
                                },
                            ) { change, drag ->
                                change.consume()
                                scope.launch { offsetX.snapTo(offsetX.value + drag.x); offsetY.snapTo(offsetY.value + drag.y) }
                            }
                        }
                        .pointerInput("tap" + profile.id) {
                            detectTapGestures { pos ->
                                when {
                                    pos.y > size.height * 0.72f -> onInfo()
                                    pos.x > size.width / 2 -> photo = min(photo + 1, profile.photoCount - 1)
                                    else -> photo = (photo - 1).coerceAtLeast(0)
                                }
                            }
                        }
                    else Modifier
                ),
        ) {
            ProfileArt(profile.seed, photo, Modifier.fillMaxSize())
            // photo position indicators
            Row(Modifier.fillMaxWidth().padding(8.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                repeat(profile.photoCount) { i ->
                    Box(Modifier.weight(1f).height(4.dp).clip(RoundedCornerShape(2.dp))
                        .background(if (i == photo) Color.White else Color.White.copy(alpha = 0.35f)))
                }
            }
            // match score
            Row(
                Modifier.align(Alignment.TopEnd).padding(top = 20.dp, end = 12.dp).clip(RoundedCornerShape(14.dp))
                    .background(Color.Black.copy(alpha = 0.45f)).padding(start = 8.dp, end = 10.dp, top = 5.dp, bottom = 5.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(18.dp).clip(CircleShape).background(SwayColors.BrandGradient), contentAlignment = Alignment.Center) {
                    Icon(Icons.Rounded.Favorite, null, tint = Color.White, modifier = Modifier.size(11.dp))
                }
                Spacer(Modifier.width(6.dp))
                Text(stringResource(R.string.match_percent, matchPct), color = Color.White, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
            }
            // stamps
            Stamp(stringResource(R.string.stamp_like), SwayColors.Teal, progressX.coerceAtLeast(0f), -14f, Modifier.align(Alignment.TopStart).padding(top = 48.dp, start = 22.dp))
            Stamp(stringResource(R.string.stamp_pass), SwayColors.Slate, (-progressX).coerceAtLeast(0f), 14f, Modifier.align(Alignment.TopEnd).padding(top = 48.dp, end = 22.dp))
            Stamp(stringResource(R.string.stamp_super), SwayColors.Indigo, progressUp, 0f, Modifier.align(Alignment.Center))
            // info gradient
            Column(
                Modifier.align(Alignment.BottomStart).fillMaxWidth()
                    .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.78f))))
                    .padding(start = 18.dp, end = 18.dp, top = 80.dp, bottom = 20.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(profile.name, color = Color.White, fontSize = 30.sp, fontWeight = FontWeight.ExtraBold)
                    Spacer(Modifier.width(10.dp))
                    Text("${profile.age}", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Normal)
                    if (profile.verified) { Spacer(Modifier.width(8.dp)); Icon(Icons.Rounded.Verified, stringResource(R.string.verified), tint = Color(0xFF7DD3FC), modifier = Modifier.size(22.dp)) }
                    Spacer(Modifier.weight(1f))
                    Box(Modifier.size(34.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.2f)), contentAlignment = Alignment.Center) {
                        Icon(Icons.Rounded.Info, stringResource(R.string.more_info), tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                }
                Spacer(Modifier.height(6.dp))
                when (photo) {
                    0 -> {
                        InfoLine(Icons.Rounded.Work, profile.job)
                        InfoLine(Icons.Rounded.LocationOn, stringResource(R.string.km_away, profile.distanceKm))
                    }
                    1 -> Text(profile.bio, color = Color.White, style = MaterialTheme.typography.bodyMedium, maxLines = 3)
                    else -> FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        profile.interests.forEach {
                            Text(app.sway.ui.interestLabel(it), color = Color.White, style = MaterialTheme.typography.labelMedium,
                                modifier = Modifier.clip(RoundedCornerShape(14.dp)).background(Color.White.copy(alpha = 0.2f)).padding(horizontal = 10.dp, vertical = 6.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun InfoLine(icon: androidx.compose.ui.graphics.vector.ImageVector, text: String) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 2.dp)) {
        Icon(icon, null, tint = Color.White.copy(alpha = 0.9f), modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(6.dp))
        Text(text, color = Color.White.copy(alpha = 0.95f), style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun Stamp(text: String, color: Color, alpha: Float, rotation: Float, modifier: Modifier) {
    if (alpha <= 0.01f) return
    Text(
        text,
        modifier = modifier
            .graphicsLayer { this.alpha = alpha; rotationZ = rotation; scaleX = 0.8f + alpha * 0.2f; scaleY = 0.8f + alpha * 0.2f }
            .border(4.dp, color, RoundedCornerShape(10.dp))
            .background(Color.White.copy(alpha = 0.85f), RoundedCornerShape(10.dp))
            .padding(horizontal = 14.dp, vertical = 4.dp),
        color = color, fontSize = 34.sp, fontWeight = FontWeight.Black, letterSpacing = 2.sp,
    )
}
