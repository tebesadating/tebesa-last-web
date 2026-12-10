package app.sway.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/** Sway brand palette. Original to this app. */
object SwayColors {
    val Indigo = Color(0xFF5B4CF0)
    val IndigoDark = Color(0xFF4335D6)
    val Teal = Color(0xFF14B8A6)
    val Amber = Color(0xFFF5A524)
    val Slate = Color(0xFF64748B)
    val Rose = Color(0xFFE5484D)
    val Ink = Color(0xFF17162B)
    val Muted = Color(0xFF6E6B85)
    val Line = Color(0xFFECE9F6)
    val Background = Color(0xFFFAF8FF)
    val Surface = Color(0xFFFFFFFF)
    val SurfaceTint = Color(0xFFF1EEFF)

    val DarkBackground = Color(0xFF0F0E1A)
    val DarkSurface = Color(0xFF1A1928)
    val DarkLine = Color(0xFF2A2840)

    val BrandGradient = Brush.linearGradient(listOf(Indigo, Teal))
    val BrandGradientH = Brush.horizontalGradient(listOf(Indigo, Teal))
    val PremiumGradient = Brush.linearGradient(listOf(Color(0xFF2B1F7A), Indigo, Color(0xFF7C6CFF)))
}

@Immutable
data class SwayExtras(
    val line: Color,
    val muted: Color,
    val cardSurface: Color,
    val chipSurface: Color,
)

val LocalSwayExtras = staticCompositionLocalOf {
    SwayExtras(SwayColors.Line, SwayColors.Muted, SwayColors.Surface, SwayColors.SurfaceTint)
}

private val LightScheme = lightColorScheme(
    primary = SwayColors.Indigo,
    onPrimary = Color.White,
    secondary = SwayColors.Teal,
    onSecondary = Color.White,
    tertiary = SwayColors.Amber,
    background = SwayColors.Background,
    onBackground = SwayColors.Ink,
    surface = SwayColors.Surface,
    onSurface = SwayColors.Ink,
    surfaceVariant = SwayColors.SurfaceTint,
    onSurfaceVariant = SwayColors.Muted,
    outline = SwayColors.Line,
    error = SwayColors.Rose,
)

private val DarkScheme = darkColorScheme(
    primary = Color(0xFF8A7DFF),
    onPrimary = Color.White,
    secondary = SwayColors.Teal,
    tertiary = SwayColors.Amber,
    background = SwayColors.DarkBackground,
    onBackground = Color(0xFFF2F0FF),
    surface = SwayColors.DarkSurface,
    onSurface = Color(0xFFF2F0FF),
    surfaceVariant = Color(0xFF24223A),
    onSurfaceVariant = Color(0xFFA9A6C2),
    outline = SwayColors.DarkLine,
    error = SwayColors.Rose,
)

private val Sans = FontFamily.SansSerif

val SwayTypography = Typography(
    displaySmall = TextStyle(fontFamily = Sans, fontWeight = FontWeight.ExtraBold, fontSize = 34.sp, lineHeight = 40.sp, letterSpacing = (-0.5).sp),
    headlineMedium = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Bold, fontSize = 28.sp, lineHeight = 34.sp, letterSpacing = (-0.3).sp),
    headlineSmall = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Bold, fontSize = 22.sp, lineHeight = 28.sp),
    titleLarge = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Bold, fontSize = 20.sp, lineHeight = 26.sp),
    titleMedium = TextStyle(fontFamily = Sans, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, lineHeight = 22.sp),
    titleSmall = TextStyle(fontFamily = Sans, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, lineHeight = 20.sp),
    bodyLarge = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Normal, fontSize = 16.sp, lineHeight = 23.sp),
    bodyMedium = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Normal, fontSize = 14.sp, lineHeight = 20.sp),
    bodySmall = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Normal, fontSize = 12.sp, lineHeight = 16.sp),
    labelLarge = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Bold, fontSize = 15.sp, lineHeight = 20.sp, letterSpacing = 0.2.sp),
    labelMedium = TextStyle(fontFamily = Sans, fontWeight = FontWeight.SemiBold, fontSize = 12.sp, lineHeight = 16.sp, letterSpacing = 0.3.sp),
    labelSmall = TextStyle(fontFamily = Sans, fontWeight = FontWeight.SemiBold, fontSize = 11.sp, lineHeight = 14.sp, letterSpacing = 0.4.sp),
)

@Composable
fun SwayTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val scheme = if (dark) DarkScheme else LightScheme
    val extras = if (dark) SwayExtras(SwayColors.DarkLine, Color(0xFFA9A6C2), SwayColors.DarkSurface, Color(0xFF24223A))
    else SwayExtras(SwayColors.Line, SwayColors.Muted, SwayColors.Surface, SwayColors.SurfaceTint)
    androidx.compose.runtime.CompositionLocalProvider(LocalSwayExtras provides extras) {
        MaterialTheme(colorScheme = scheme, typography = SwayTypography, content = content)
    }
}
