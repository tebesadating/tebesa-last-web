package app.sway.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.R
import app.sway.data.Countries
import app.sway.data.EthiopiaRegion
import app.sway.data.RelationshipGoal
import app.sway.data.Religion
import app.sway.data.SampleData
import app.sway.ui.components.ProfileArt
import app.sway.ui.components.TagChip
import app.sway.ui.interestLabel
import app.sway.ui.theme.LocalSwayExtras

const val BIO_MAX = 300
const val INTERESTS_MAX = 5

/** Bio (required, 1–300 characters) and interests (optional, up to 5). */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BioInterestsStep(bio: String, onBio: (String) -> Unit, interests: List<String>, onToggleInterest: (String) -> Unit) {
    val muted = LocalSwayExtras.current.muted
    Text(stringResource(R.string.bio_label).uppercase(), style = MaterialTheme.typography.labelMedium, color = muted,
        modifier = Modifier.padding(bottom = 10.dp))
    OutlinedTextField(
        bio, { onBio(it.take(BIO_MAX)) }, Modifier.fillMaxWidth(),
        minLines = 4, maxLines = 7,
        placeholder = { Text(stringResource(R.string.bio_hint)) },
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        shape = RoundedCornerShape(14.dp), colors = fieldColors(),
    )
    Row(Modifier.fillMaxWidth().padding(top = 6.dp, start = 4.dp, end = 4.dp)) {
        Text(
            stringResource(R.string.bio_required), Modifier.weight(1f), style = MaterialTheme.typography.bodySmall,
            color = if (bio.isBlank()) MaterialTheme.colorScheme.primary else muted,
        )
        Text(
            stringResource(R.string.bio_counter, bio.length, BIO_MAX), style = MaterialTheme.typography.bodySmall,
            color = if (bio.length >= BIO_MAX) MaterialTheme.colorScheme.error else muted,
        )
    }

    Row(Modifier.fillMaxWidth().padding(top = 28.dp, bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(stringResource(R.string.interests_optional).uppercase(), Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = muted)
        Text(stringResource(R.string.interests_selected, interests.size, INTERESTS_MAX), style = MaterialTheme.typography.labelMedium,
            color = if (interests.isNotEmpty()) MaterialTheme.colorScheme.primary else muted)
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        SampleData.interestsCatalog.forEach { i -> TagChip(interestLabel(i), selected = i in interests, onClick = { onToggleInterest(i) }) }
    }
}

/**
 * Shows the new profile the way other people will see it on the Discover card.
 * Tap the right or left half of the photo to move between pictures.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LivePreviewStep(
    name: String, age: Int, photos: List<Int>, bio: String, interests: List<String>,
    goal: String?, religion: String?, country: String?, region: String?,
) {
    val locale = LocalConfiguration.current.locales[0]
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    var photo by remember { mutableIntStateOf(0) }
    val count = photos.size.coerceAtLeast(1)
    val place = listOfNotNull(
        EthiopiaRegion.fromCode(region)?.let { stringResource(it.labelRes) },
        country?.let { Countries.name(it, locale) },
    ).joinToString(", ")
    val goalOpt = RelationshipGoal.fromCode(goal)
    val religionOpt = Religion.fromCode(religion)

    // "Live preview" badge
    Row(
        Modifier.clip(RoundedCornerShape(14.dp)).background(MaterialTheme.colorScheme.primary.copy(alpha = 0.1f)).padding(horizontal = 12.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(8.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary))
        Spacer(Modifier.width(8.dp))
        Text(stringResource(R.string.preview_badge).uppercase(), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
    }
    Spacer(Modifier.height(16.dp))

    // Card: same look as the Discover deck
    Box(
        Modifier.fillMaxWidth().aspectRatio(0.72f).shadow(10.dp, RoundedCornerShape(16.dp)).clip(RoundedCornerShape(16.dp))
            .pointerInput(count, rtl) {
                detectTapGestures { pos ->
                    val forward = if (rtl) pos.x < size.width / 2 else pos.x > size.width / 2
                    photo = if (forward) (photo + 1).coerceAtMost(count - 1) else (photo - 1).coerceAtLeast(0)
                }
            },
    ) {
        ProfileArt(photos.getOrElse(photo) { 5 }, photo, Modifier.fillMaxSize())
        Row(Modifier.fillMaxWidth().padding(8.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            repeat(count) { i ->
                Box(Modifier.weight(1f).height(4.dp).clip(RoundedCornerShape(2.dp))
                    .background(if (i == photo) Color.White else Color.White.copy(alpha = 0.35f)))
            }
        }
        Column(
            Modifier.align(Alignment.BottomStart).fillMaxWidth()
                .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.8f))))
                .padding(start = 18.dp, end = 18.dp, top = 80.dp, bottom = 20.dp),
        ) {
            Row(verticalAlignment = Alignment.Bottom) {
                Text(name.ifBlank { stringResource(R.string.preview_your_name) }, color = Color.White, fontSize = 30.sp,
                    fontWeight = FontWeight.ExtraBold, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                if (age > 0) { Spacer(Modifier.width(10.dp)); Text("$age", color = Color.White, fontSize = 26.sp) }
            }
            if (place.isNotEmpty()) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 4.dp)) {
                    if (country != null) Text(Countries.flag(country), fontSize = 15.sp) else Icon(Icons.Rounded.Place, null, tint = Color.White, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(place, color = Color.White.copy(alpha = 0.95f), style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
            Spacer(Modifier.height(8.dp))
            when (photo) {
                0 -> Text(
                    if (bio.isBlank()) stringResource(R.string.preview_bio_placeholder) else "“${bio.trim()}”",
                    color = Color.White, style = MaterialTheme.typography.bodyMedium, maxLines = 3, overflow = TextOverflow.Ellipsis,
                )
                else -> FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    goalOpt?.let { CardPill("${it.emoji} ${stringResource(it.labelRes)}") }
                    interests.forEach { CardPill(interestLabel(it)) }
                }
            }
        }
    }

    Text(stringResource(R.string.preview_tap_hint), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted,
        textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 10.dp))

    // Full details below the card
    Spacer(Modifier.height(18.dp))
    DetailBlock(stringResource(R.string.preview_about)) {
        Text(bio.trim().ifBlank { stringResource(R.string.preview_bio_placeholder) }, style = MaterialTheme.typography.bodyLarge)
    }
    goalOpt?.let { g -> DetailBlock(stringResource(R.string.cp_goals)) { TagChip("${g.emoji} ${stringResource(g.labelRes)}", selected = true) } }
    religionOpt?.let { r -> DetailBlock(stringResource(R.string.cp_religion)) { TagChip(stringResource(r.labelRes)) } }
    if (interests.isNotEmpty()) DetailBlock(stringResource(R.string.interests)) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            interests.forEach { TagChip(interestLabel(it)) }
        }
    }
    Text(stringResource(R.string.edit_later), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted,
        textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 18.dp))
}

@Composable
private fun CardPill(text: String) {
    Text(text, color = Color.White, style = MaterialTheme.typography.labelMedium,
        modifier = Modifier.clip(RoundedCornerShape(14.dp)).background(Color.White.copy(alpha = 0.2f)).padding(horizontal = 10.dp, vertical = 6.dp))
}

@Composable
private fun DetailBlock(label: String, content: @Composable () -> Unit) {
    Column(
        Modifier.fillMaxWidth().padding(bottom = 12.dp).clip(RoundedCornerShape(16.dp))
            .background(LocalSwayExtras.current.chipSurface).padding(16.dp),
    ) {
        Text(label.uppercase(), style = MaterialTheme.typography.labelMedium, color = LocalSwayExtras.current.muted)
        Spacer(Modifier.height(8.dp))
        content()
    }
}
