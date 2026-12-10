package app.sway.ui.screens

import androidx.compose.ui.res.stringResource
import app.sway.R
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.sway.data.Countries
import app.sway.data.ProfileDetails
import app.sway.data.SampleData
import app.sway.ui.components.GradientButton
import app.sway.ui.components.ProfileArt
import app.sway.ui.components.TagChip
import app.sway.ui.components.TopBar
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingScreen(onExit: () -> Unit, onFinish: (name: String, age: Int, interests: List<String>, details: ProfileDetails) -> Unit) {
    // 0 name · 1 birthday · 2 gender · 3 complete profile · 4 photos · 5 bio & interests · 6 live preview
    val steps = 7
    var step by remember { mutableIntStateOf(0) }
    var name by remember { mutableStateOf("") }
    var day by remember { mutableStateOf("") }
    var month by remember { mutableStateOf("") }
    var year by remember { mutableStateOf("") }
    var gender by remember { mutableStateOf<Int?>(null) }
    val interests = remember { mutableStateListOf<String>() }
    val photos = remember { mutableStateListOf<Int>() }
    var goal by remember { mutableStateOf<String?>(null) }
    var religion by remember { mutableStateOf<String?>(null) }
    var country by remember { mutableStateOf<String?>(null) }
    var region by remember { mutableStateOf<String?>(null) }
    var bio by remember { mutableStateOf("") }

    val age = year.toIntOrNull()?.let { 2026 - it } ?: 0
    val canContinue = when (step) {
        0 -> name.isNotBlank()
        1 -> day.length in 1..2 && month.length in 1..2 && year.length == 4 && age >= 18
        2 -> gender != null
        3 -> goal != null && religion != null && country != null && (country != Countries.ETHIOPIA || region != null)
        4 -> photos.size >= 2
        5 -> bio.isNotBlank()
        else -> true
    }
    val progress by animateFloatAsState((step + 1f) / steps, tween(300), label = "progress")
    val back: () -> Unit = { if (step == 0) onExit() else step-- }
    BackHandler(onBack = back)

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().imePadding()) {
        Box(Modifier.fillMaxWidth().height(4.dp).background(LocalSwayExtras.current.line)) {
            Box(Modifier.fillMaxWidth(progress).height(4.dp).background(SwayColors.BrandGradientH))
        }
        TopBar("", onBack = back)
        AnimatedContent(step, Modifier.weight(1f), label = "step", transitionSpec = {
            val dir = if (targetState > initialState) 1 else -1
            slideInHorizontally(tween(280)) { it * dir } togetherWith slideOutHorizontally(tween(280)) { -it * dir }
        }) { s ->
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 28.dp)) {
                when (s) {
                    0 -> {
                        Title(stringResource(R.string.ob_name_title), stringResource(R.string.ob_name_body))
                        OutlinedTextField(name, { name = it.take(24) }, Modifier.fillMaxWidth(), singleLine = true, placeholder = { Text(stringResource(R.string.ob_name_hint)) },
                            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words), shape = RoundedCornerShape(14.dp), colors = fieldColors())
                    }
                    1 -> {
                        Title(stringResource(R.string.ob_bday_title), stringResource(R.string.ob_bday_body))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            DateField(day, { day = it.take(2) }, stringResource(R.string.dd), Modifier.weight(1f))
                            DateField(month, { month = it.take(2) }, stringResource(R.string.mm), Modifier.weight(1f))
                            DateField(year, { year = it.take(4) }, stringResource(R.string.yyyy), Modifier.weight(1.6f))
                        }
                        if (year.length == 4 && age < 18) Text(stringResource(R.string.ob_age_error), color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp))
                    }
                    2 -> {
                        Title(stringResource(R.string.ob_gender_title), stringResource(R.string.ob_gender_body))
                        listOf(R.string.gender_woman, R.string.gender_man, R.string.gender_nonbinary, R.string.gender_describe).forEach { g ->
                            val sel = gender == g
                            Box(
                                Modifier.fillMaxWidth().padding(vertical = 6.dp).height(56.dp).clip(RoundedCornerShape(28.dp))
                                    .border(1.5.dp, if (sel) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.line, RoundedCornerShape(28.dp))
                                    .background(if (sel) MaterialTheme.colorScheme.primary.copy(alpha = 0.08f) else Color.Transparent)
                                    .clickable { gender = g },
                                contentAlignment = Alignment.Center,
                            ) { Text(stringResource(g).uppercase(), style = MaterialTheme.typography.labelLarge, color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onBackground) }
                        }
                    }
                    3 -> {
                        Title(stringResource(R.string.cp_title), stringResource(R.string.cp_body))
                        CompleteProfileStep(
                            goal = goal, onGoal = { goal = it },
                            religion = religion, onReligion = { religion = it },
                            country = country, onCountry = { if (it != country) region = null; country = it },
                            region = region, onRegion = { region = it },
                        )
                    }
                    4 -> {
                        Title(stringResource(R.string.ob_photos_title), stringResource(R.string.ob_photos_body))
                        PhotoGrid(photos)
                    }
                    5 -> {
                        Title(stringResource(R.string.bio_title), stringResource(R.string.bio_body))
                        BioInterestsStep(bio, { bio = it }, interests) { i ->
                            if (i in interests) interests.remove(i) else if (interests.size < INTERESTS_MAX) interests.add(i)
                        }
                    }
                    else -> {
                        Title(stringResource(R.string.preview_title), stringResource(R.string.preview_body))
                        LivePreviewStep(name.trim(), age, photos.toList(), bio, interests.toList(), goal, religion, country, region)
                    }
                }
                Spacer(Modifier.height(24.dp))
            }
        }
        Box(Modifier.padding(24.dp)) {
            GradientButton(
                when (step) { steps - 1 -> stringResource(R.string.finish_matching); steps - 2 -> stringResource(R.string.next_preview); else -> stringResource(R.string.continue_btn) },
                enabled = canContinue, onClick = {
                if (step < steps - 1) step++ else onFinish(name.trim(), age, interests.toList(),
                    ProfileDetails(goal!!, religion!!, country!!, region, bio.trim(), photos.toList(),
                        runCatching { java.time.LocalDate.of(year.toInt(), month.toInt(), day.toInt()) }.getOrNull()))
            })
        }
    }
}

@Composable
private fun Title(title: String, sub: String) {
    Text(title, style = MaterialTheme.typography.headlineMedium)
    Spacer(Modifier.height(8.dp))
    Text(sub, style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
    Spacer(Modifier.height(28.dp))
}

@Composable
private fun DateField(v: String, on: (String) -> Unit, hint: String, modifier: Modifier) {
    OutlinedTextField(v, { on(it.filter(Char::isDigit)) }, modifier, singleLine = true, placeholder = { Text(hint) },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(14.dp), colors = fieldColors())
}

@Composable
fun PhotoGrid(photos: MutableList<Int>, slots: Int = 6) {
    val line = LocalSwayExtras.current.line
    val primary = MaterialTheme.colorScheme.primary
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        for (r in 0 until slots / 3) Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            for (c in 0 until 3) {
                val idx = r * 3 + c
                val photo = photos.getOrNull(idx)
                Box(
                    Modifier.weight(1f).aspectRatio(0.72f).clip(RoundedCornerShape(14.dp))
                        .background(LocalSwayExtras.current.chipSurface)
                        .drawBehind {
                            if (photo == null) drawRoundRect(line, style = Stroke(width = 4f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(18f, 12f))),
                                cornerRadius = androidx.compose.ui.geometry.CornerRadius(14.dp.toPx()))
                        }
                        .clickable { if (photo == null) photos.add(5 + photos.size * 13) },
                ) {
                    if (photo != null) ProfileArt(photo, idx, Modifier.fillMaxSize())
                    Box(
                        Modifier.align(Alignment.BottomEnd).padding(6.dp).size(26.dp).clip(CircleShape)
                            .background(if (photo == null) primary else Color.White)
                            .clickable { if (photo != null) photos.removeAt(idx) else photos.add(5 + photos.size * 13) },
                        contentAlignment = Alignment.Center,
                    ) { Icon(if (photo == null) Icons.Rounded.Add else Icons.Rounded.Close, null, tint = if (photo == null) Color.White else MaterialTheme.colorScheme.onSurface, modifier = Modifier.size(18.dp)) }
                }
            }
        }
    }
}
