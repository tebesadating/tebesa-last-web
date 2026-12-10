package app.sway.ui.components

import androidx.compose.ui.res.stringResource
import app.sway.R
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import kotlin.math.abs

/* ----------------------------------------------------------------------------------------------
 * Generated portrait art. The demo has no real photos, so each profile gets a deterministic,
 * original illustration (gradient backdrop + abstract figure) that changes per photo index.
 * -------------------------------------------------------------------------------------------- */
@Composable
fun ProfileArt(seed: Int, photoIndex: Int = 0, modifier: Modifier = Modifier) {
    val s = seed * 31 + photoIndex * 17
    val hue1 = (s * 47 % 360).toFloat()
    val hue2 = ((hue1 + 40 + photoIndex * 25) % 360)
    val bgTop = Color.hsv(hue1, 0.45f, 0.92f)
    val bgBottom = Color.hsv(hue2, 0.65f, 0.55f)
    val skin = listOf(Color(0xFFF1C7A5), Color(0xFFD9A27C), Color(0xFFB07A55), Color(0xFF8A5A3B), Color(0xFF5E3B26))[abs(seed) % 5]
    val hair = listOf(Color(0xFF2B1D16), Color(0xFF5A3A22), Color(0xFFB98A4E), Color(0xFF1C1C24), Color(0xFF7A2E1E))[abs(seed / 3) % 5]
    val shirt = Color.hsv((hue1 + 180) % 360, 0.55f, 0.75f)
    val variant = abs(s) % 3
    Canvas(modifier.background(Brush.verticalGradient(listOf(bgTop, bgBottom)))) {
        val w = size.width; val h = size.height
        // soft backdrop shapes
        drawCircle(Color.White.copy(alpha = 0.18f), radius = w * 0.55f, center = Offset(w * (0.15f + variant * 0.3f), h * 0.18f))
        drawCircle(Color.Black.copy(alpha = 0.08f), radius = w * 0.4f, center = Offset(w * 0.95f, h * 0.55f))
        when (variant) {
            0 -> for (i in 0..5) drawLine(Color.White.copy(alpha = 0.10f), Offset(0f, h * (0.1f + i * 0.07f)), Offset(w, h * (0.02f + i * 0.07f)), strokeWidth = 6f)
            1 -> drawCircle(Color(0xFFFFE7A3).copy(alpha = 0.55f), radius = w * 0.12f, center = Offset(w * 0.8f, h * 0.16f))
            else -> drawRect(Color.White.copy(alpha = 0.07f), topLeft = Offset(w * 0.08f, h * 0.08f), size = Size(w * 0.4f, h * 0.35f))
        }
        val cx = w * (0.5f + (variant - 1) * 0.06f)
        val headR = w * 0.16f
        val headY = h * 0.42f
        // shoulders / torso
        val torso = Path().apply {
            moveTo(cx - w * 0.42f, h * 1.02f)
            cubicTo(cx - w * 0.40f, h * 0.70f, cx - w * 0.20f, h * 0.62f, cx, h * 0.62f)
            cubicTo(cx + w * 0.20f, h * 0.62f, cx + w * 0.40f, h * 0.70f, cx + w * 0.42f, h * 1.02f)
            close()
        }
        drawPath(torso, shirt)
        drawRect(skin, topLeft = Offset(cx - headR * 0.38f, headY + headR * 0.6f), size = Size(headR * 0.76f, h * 0.62f - headY - headR * 0.4f))
        // hair back
        if (abs(seed) % 2 == 0) drawRoundRect(hair, topLeft = Offset(cx - headR * 1.15f, headY - headR * 1.05f), size = Size(headR * 2.3f, headR * 2.9f), cornerRadius = androidx.compose.ui.geometry.CornerRadius(headR, headR))
        drawCircle(skin, radius = headR, center = Offset(cx, headY))
        // hair top
        drawArc(hair, startAngle = 180f, sweepAngle = 180f, useCenter = true, topLeft = Offset(cx - headR * 1.05f, headY - headR * 1.1f), size = Size(headR * 2.1f, headR * 1.5f))
        // simple face
        val eye = Color(0xFF2A1E1A).copy(alpha = 0.85f)
        drawCircle(eye, radius = headR * 0.08f, center = Offset(cx - headR * 0.35f, headY + headR * 0.05f))
        drawCircle(eye, radius = headR * 0.08f, center = Offset(cx + headR * 0.35f, headY + headR * 0.05f))
        drawArc(eye, 20f, 140f, false, topLeft = Offset(cx - headR * 0.35f, headY + headR * 0.1f), size = Size(headR * 0.7f, headR * 0.5f), style = Stroke(width = headR * 0.07f, cap = StrokeCap.Round))
    }
}

@Composable
fun Avatar(seed: Int, size: Dp, modifier: Modifier = Modifier, ring: Brush? = null) {
    Box(
        modifier
            .size(size)
            .then(if (ring != null) Modifier.border(BorderStroke(2.5.dp, ring), CircleShape).padding(4.dp) else Modifier)
            .clip(CircleShape)
    ) { ProfileArt(seed, 0, Modifier.fillMaxSize()) }
}

/* ---------------------------------------------------------------------------------------------- */

@Composable
fun SwayWordmark(modifier: Modifier = Modifier, color: Color = MaterialTheme.colorScheme.primary, size: Dp = 28.dp) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        SwayMark(size, color)
        Spacer(Modifier.width(8.dp))
        Text("sway", color = color, fontWeight = FontWeight.ExtraBold, fontSize = (size.value * 0.95f).sp, letterSpacing = (-0.5).sp)
    }
}

/** The Sway mark: two stacked waves. */
@Composable
fun SwayMark(size: Dp, color: Color = Color.White) {
    Canvas(Modifier.size(size)) {
        val w = this.size.width; val h = this.size.height
        fun wave(y: Float, a: Float) {
            val p = Path().apply {
                moveTo(w * 0.08f, y)
                cubicTo(w * 0.28f, y - h * 0.22f, w * 0.42f, y - h * 0.22f, w * 0.5f, y)
                cubicTo(w * 0.58f, y + h * 0.22f, w * 0.72f, y + h * 0.22f, w * 0.92f, y)
            }
            drawPath(p, color.copy(alpha = a), style = Stroke(width = w * 0.14f, cap = StrokeCap.Round))
        }
        wave(h * 0.36f, 1f); wave(h * 0.68f, 0.65f)
    }
}

@Composable
fun GradientButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, loading: Boolean = false, brush: Brush = SwayColors.BrandGradientH) {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.97f else 1f, tween(120), label = "btn")
    Box(
        modifier
            .scale(scale)
            .fillMaxWidth()
            .height(54.dp)
            .clip(RoundedCornerShape(27.dp))
            .background(if (enabled) brush else Brush.linearGradient(listOf(LocalSwayExtras.current.line, LocalSwayExtras.current.line)))
            .clickable(source, indication = androidx.compose.material3.ripple(color = Color.White), enabled = enabled && !loading, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        if (loading) CircularProgressIndicator(Modifier.size(22.dp), color = Color.White, strokeWidth = 2.5.dp)
        else Text(text.uppercase(), color = if (enabled) Color.White else LocalSwayExtras.current.muted, style = MaterialTheme.typography.labelLarge, letterSpacing = 1.sp)
    }
}

@Composable
fun OutlinePillButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, icon: ImageVector? = null, color: Color = MaterialTheme.colorScheme.onBackground) {
    Surface(
        onClick = onClick,
        modifier = modifier.fillMaxWidth().height(54.dp),
        shape = RoundedCornerShape(27.dp),
        color = Color.Transparent,
        border = BorderStroke(1.5.dp, color.copy(alpha = 0.6f)),
    ) {
        Row(Modifier.padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
            if (icon != null) { Icon(icon, null, tint = color, modifier = Modifier.size(20.dp)); Spacer(Modifier.width(10.dp)) }
            Text(text.uppercase(), color = color, style = MaterialTheme.typography.labelLarge, letterSpacing = 1.sp)
        }
    }
}

@Composable
fun TagChip(text: String, selected: Boolean = false, onClick: (() -> Unit)? = null, modifier: Modifier = Modifier) {
    val extras = LocalSwayExtras.current
    val bg = if (selected) MaterialTheme.colorScheme.primary.copy(alpha = 0.12f) else extras.chipSurface
    val fg = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
    Box(
        modifier
            .clip(RoundedCornerShape(18.dp))
            .background(bg)
            .border(1.dp, if (selected) MaterialTheme.colorScheme.primary else Color.Transparent, RoundedCornerShape(18.dp))
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .padding(horizontal = 14.dp, vertical = 8.dp)
    ) { Text(text, color = fg, style = MaterialTheme.typography.labelMedium.copy(fontSize = 13.sp)) }
}

/** Round floating action used under the card deck. */
@Composable
fun RoundAction(icon: ImageVector, tint: Color, size: Dp, onClick: () -> Unit, enabled: Boolean = true, contentDescription: String) {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.88f else 1f, tween(110), label = "ra")
    Surface(
        onClick = onClick,
        enabled = enabled,
        interactionSource = source,
        shape = CircleShape,
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 6.dp,
        modifier = Modifier.size(size).scale(scale),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(icon, contentDescription, tint = if (enabled) tint else tint.copy(alpha = 0.3f), modifier = Modifier.size(size * 0.46f))
        }
    }
}

@Composable
fun TopBar(title: String, onBack: (() -> Unit)?, actions: @Composable () -> Unit = {}) {
    Row(
        Modifier.fillMaxWidth().height(56.dp).padding(horizontal = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (onBack != null) IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) }
        else Spacer(Modifier.width(16.dp))
        Text(title, style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f).padding(start = 4.dp))
        actions()
    }
}

@Composable
fun SectionLabel(text: String, modifier: Modifier = Modifier) {
    Text(text.uppercase(), style = MaterialTheme.typography.labelMedium, color = LocalSwayExtras.current.muted,
        modifier = modifier.padding(start = 20.dp, end = 20.dp, top = 24.dp, bottom = 8.dp))
}

/** Pulsing rings around an avatar: used while the deck is loading. */
@Composable
fun PulseLoader(seed: Int, modifier: Modifier = Modifier, label: String = stringResource(R.string.loading_nearby)) {
    val t = rememberInfiniteTransition(label = "pulse")
    val p1 by t.animateFloat(0f, 1f, infiniteRepeatable(tween(1800, easing = LinearEasing)), label = "p1")
    val p2 by t.animateFloat(0f, 1f, infiniteRepeatable(tween(1800, delayMillis = 600, easing = LinearEasing)), label = "p2")
    val primary = MaterialTheme.colorScheme.primary
    Column(modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Box(Modifier.size(260.dp), contentAlignment = Alignment.Center) {
            Canvas(Modifier.fillMaxSize()) {
                listOf(p1, p2).forEach { p ->
                    drawCircle(primary.copy(alpha = (1f - p) * 0.35f), radius = size.minDimension / 2 * (0.35f + p * 0.65f))
                }
            }
            Avatar(seed, 96.dp, ring = SwayColors.BrandGradient)
        }
        Spacer(Modifier.height(12.dp))
        Text(label, style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
    }
}

@Composable
fun BouncingDots(color: Color = LocalSwayExtras.current.muted) {
    val t = rememberInfiniteTransition(label = "dots")
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        repeat(3) { i ->
            val y by t.animateFloat(0f, 1f, infiniteRepeatable(tween(500, delayMillis = i * 140, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "d$i")
            Box(Modifier.padding(top = (4 * (1 - y)).dp).size(7.dp).clip(CircleShape).background(color.copy(alpha = 0.5f + 0.5f * y)))
        }
    }
}

@Composable
fun EmptyState(icon: ImageVector, title: String, body: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Column(modifier.fillMaxSize().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Box(Modifier.size(96.dp).clip(CircleShape).background(LocalSwayExtras.current.chipSurface), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(44.dp))
        }
        Spacer(Modifier.height(20.dp))
        Text(title, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        Text(body, style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted, textAlign = TextAlign.Center)
        if (action != null) { Spacer(Modifier.height(24.dp)); action() }
    }
}

@Composable
fun ErrorState(onRetry: () -> Unit, modifier: Modifier = Modifier) {
    EmptyState(Icons.Rounded.CloudOff, stringResource(R.string.offline_title), stringResource(R.string.offline_body), modifier) {
        Box(Modifier.width(200.dp)) { GradientButton(stringResource(R.string.try_again), onRetry) }
    }
}

@Composable
fun CountBadge(count: Int, modifier: Modifier = Modifier) {
    if (count <= 0) return
    Box(modifier.size(18.dp).clip(CircleShape).background(SwayColors.Rose), contentAlignment = Alignment.Center) {
        Text(if (count > 9) "9+" else count.toString(), color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
    }
}

@Composable
fun Dot(color: Color, size: Dp = 8.dp) = Box(Modifier.size(size).clip(CircleShape).background(color))

val ScreenPadding = PaddingValues(horizontal = 24.dp)
