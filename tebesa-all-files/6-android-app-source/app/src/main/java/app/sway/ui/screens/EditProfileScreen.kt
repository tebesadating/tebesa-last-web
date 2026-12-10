package app.sway.ui.screens

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.R
import app.sway.data.Countries
import app.sway.data.EthiopiaRegion
import app.sway.data.Profile
import app.sway.data.RelationshipGoal
import app.sway.data.Religion
import app.sway.data.SampleData
import app.sway.data.ageFrom
import app.sway.ui.components.SectionLabel
import app.sway.ui.components.TagChip
import app.sway.ui.components.TopBar
import app.sway.ui.interestLabel
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import java.time.LocalDate

/**
 * Edit profile: photos, premium status, about me, identity & location (name, birthday, country, region),
 * relationship goal, religion, interests, job and school.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EditProfileScreen(me: Profile, premium: Boolean, onBack: () -> Unit, onSave: (Profile) -> Unit, onPreview: () -> Unit, onPremium: () -> Unit) {
    val locale = LocalConfiguration.current.locales[0]
    var name by remember { mutableStateOf(me.name) }
    var bio by remember { mutableStateOf(me.bio.take(BIO_MAX)) }
    var job by remember { mutableStateOf(me.job) }
    var school by remember { mutableStateOf(me.school ?: "") }
    var day by remember { mutableStateOf(me.birthDate?.dayOfMonth?.toString() ?: "") }
    var month by remember { mutableStateOf(me.birthDate?.monthValue?.toString() ?: "") }
    var year by remember { mutableStateOf(me.birthDate?.year?.toString() ?: (LocalDate.now().year - me.age).toString()) }
    var country by remember { mutableStateOf(me.countryCode) }
    var region by remember { mutableStateOf(me.region) }
    var goal by remember { mutableStateOf(me.relationshipGoal) }
    var religion by remember { mutableStateOf(me.religion) }
    var countrySheet by remember { mutableStateOf(false) }
    var regionSheet by remember { mutableStateOf(false) }
    val interests = remember { mutableStateListOf(*me.interests.toTypedArray()) }
    val photos = remember { mutableStateListOf(*List(me.photoCount) { me.seed + it * 13 }.toTypedArray()) }

    val birth = runCatching { LocalDate.of(year.toInt(), month.toInt(), day.toInt()) }.getOrNull()
    val age = birth?.let(::ageFrom) ?: year.toIntOrNull()?.let { LocalDate.now().year - it } ?: me.age
    val tooYoung = year.length == 4 && age < 18
    val canSave = name.isNotBlank() && !tooYoung && photos.isNotEmpty() && (country != Countries.ETHIOPIA || region != null)
    val save = {
        onSave(me.copy(
            name = name.trim(), bio = bio.trim(), job = job.trim(), school = school.trim().ifBlank { null }, age = age, birthDate = birth ?: me.birthDate,
            interests = interests.toList(), photoCount = photos.size, seed = photos.firstOrNull() ?: me.seed,
            countryCode = country, region = if (country == Countries.ETHIOPIA) region else null, relationshipGoal = goal, religion = religion,
        ))
        onBack()
    }

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().imePadding()) {
        TopBar(stringResource(R.string.edit_profile), onBack) {
            TextButton(onClick = save, enabled = canSave) { Text(stringResource(R.string.save).uppercase(), fontWeight = FontWeight.Bold) }
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            // Photos
            SectionLabel(stringResource(R.string.edit_photos_title))
            Box(Modifier.padding(horizontal = 16.dp)) { PhotoGrid(photos) }
            Text(stringResource(R.string.edit_main_photo), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted,
                modifier = Modifier.padding(horizontal = 20.dp, vertical = 8.dp))

            // Premium status
            Row(
                Modifier.padding(horizontal = 16.dp, vertical = 8.dp).fillMaxWidth().clip(RoundedCornerShape(18.dp))
                    .background(SwayColors.PremiumGradient).clickable(onClick = onPremium).padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(42.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
                    Icon(Icons.Rounded.WorkspacePremium, null, tint = SwayColors.Amber)
                }
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(stringResource(R.string.edit_premium_status).uppercase(), color = Color.White.copy(alpha = 0.75f), style = MaterialTheme.typography.labelSmall)
                    Text("Tebesa Plus", color = Color.White, style = MaterialTheme.typography.titleMedium)
                    Text(stringResource(if (premium) R.string.edit_premium_active else R.string.edit_premium_free), color = Color.White.copy(alpha = 0.85f),
                        style = MaterialTheme.typography.bodySmall)
                }
                Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Color.White)
            }

            // About me
            SectionLabel(stringResource(R.string.preview_about))
            OutlinedTextField(bio, { bio = it.take(BIO_MAX) }, Modifier.fillMaxWidth().padding(horizontal = 16.dp), minLines = 3, maxLines = 6,
                placeholder = { Text(stringResource(R.string.bio_hint)) },
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                supportingText = { Text(stringResource(R.string.bio_counter, bio.length, BIO_MAX), Modifier.fillMaxWidth(), textAlign = androidx.compose.ui.text.style.TextAlign.End) },
                shape = RoundedCornerShape(14.dp), colors = fieldColors())

            // Identity & location
            SectionLabel(stringResource(R.string.edit_identity))
            Column(Modifier.padding(horizontal = 16.dp)) {
                FieldTitle(stringResource(R.string.full_name))
                OutlinedTextField(name, { name = it.take(24) }, Modifier.fillMaxWidth(), singleLine = true, isError = name.isBlank(),
                    supportingText = if (name.isBlank()) { { Text(stringResource(R.string.edit_name_error)) } } else null,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words), shape = RoundedCornerShape(14.dp), colors = fieldColors())
                FieldTitle(stringResource(R.string.date_of_birth), top = 14.dp)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    DigitField(day, { day = it.take(2) }, stringResource(R.string.dd), Modifier.weight(1f))
                    DigitField(month, { month = it.take(2) }, stringResource(R.string.mm), Modifier.weight(1f))
                    DigitField(year, { year = it.take(4) }, stringResource(R.string.yyyy), Modifier.weight(1.6f))
                }
                if (tooYoung) Text(stringResource(R.string.ob_age_error), color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall,
                    modifier = Modifier.padding(top = 6.dp))
                FieldTitle(stringResource(R.string.cp_country), top = 14.dp)
                SelectField(
                    value = country?.let { Countries.name(it, locale) },
                    placeholder = stringResource(R.string.cp_choose_country),
                    leading = { if (country != null) Text(Countries.flag(country!!), fontSize = 22.sp) else Icon(Icons.Rounded.Public, null, tint = LocalSwayExtras.current.muted) },
                    onClick = { countrySheet = true },
                )
                AnimatedVisibility(country == Countries.ETHIOPIA) {
                    Column {
                        FieldTitle(stringResource(R.string.cp_region), top = 14.dp)
                        SelectField(
                            value = EthiopiaRegion.fromCode(region)?.let { stringResource(it.labelRes) },
                            placeholder = stringResource(R.string.cp_choose_region),
                            leading = { Icon(Icons.Rounded.Place, null, tint = if (region != null) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.muted) },
                            onClick = { regionSheet = true },
                        )
                    }
                }
            }

            // Relationship goal
            SectionLabel(stringResource(R.string.cp_goals))
            FlowRow(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                RelationshipGoal.entries.forEach { g -> TagChip("${g.emoji} ${stringResource(g.labelRes)}", goal == g.code, { goal = g.code }) }
            }

            // Religion
            SectionLabel(stringResource(R.string.cp_religion))
            FlowRow(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Religion.entries.forEach { r -> TagChip(stringResource(r.labelRes), religion == r.code, { religion = r.code }) }
            }

            // Interests
            SectionLabel(stringResource(R.string.interests) + "  ·  " + stringResource(R.string.interests_selected, interests.size, INTERESTS_MAX))
            FlowRow(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SampleData.interestsCatalog.forEach { i ->
                    TagChip(interestLabel(i), i in interests, { if (i in interests) interests.remove(i) else if (interests.size < INTERESTS_MAX) interests.add(i) })
                }
            }

            // Work & education
            SectionLabel(stringResource(R.string.job_title))
            OutlinedTextField(job, { job = it.take(40) }, Modifier.fillMaxWidth().padding(horizontal = 16.dp), singleLine = true,
                shape = RoundedCornerShape(14.dp), colors = fieldColors())
            SectionLabel(stringResource(R.string.school))
            OutlinedTextField(school, { school = it.take(60) }, Modifier.fillMaxWidth().padding(horizontal = 16.dp), singleLine = true,
                placeholder = { Text(stringResource(R.string.add_school)) }, shape = RoundedCornerShape(14.dp), colors = fieldColors())

            Spacer(Modifier.height(20.dp))
            TextButton(onClick = onPreview, modifier = Modifier.fillMaxWidth()) {
                Icon(Icons.Rounded.Visibility, null); Spacer(Modifier.width(8.dp)); Text(stringResource(R.string.preview_profile).uppercase())
            }
            Spacer(Modifier.height(24.dp))
        }
    }

    if (countrySheet) {
        val ordered = remember(locale) { Countries.ordered(locale) }
        PickerSheet(
            title = stringResource(R.string.cp_choose_country), items = ordered, label = { Countries.name(it, locale) },
            leading = { Text(Countries.flag(it), fontSize = 22.sp) }, selected = country, searchable = true, dividerAfterFirst = true,
            onPick = { if (it != country) region = null; country = it; countrySheet = false }, onDismiss = { countrySheet = false },
        )
    }
    if (regionSheet) {
        val labels = EthiopiaRegion.entries.associate { it.code to stringResource(it.labelRes) }
        PickerSheet(
            title = stringResource(R.string.cp_choose_region), items = EthiopiaRegion.entries.map { it.code }, label = { labels.getValue(it) },
            leading = { Icon(Icons.Rounded.Place, null, tint = LocalSwayExtras.current.muted, modifier = Modifier.size(22.dp)) },
            selected = region, searchable = false, dividerAfterFirst = false,
            onPick = { region = it; regionSheet = false }, onDismiss = { regionSheet = false },
        )
    }
}

@Composable
private fun FieldTitle(text: String, top: androidx.compose.ui.unit.Dp = 0.dp) {
    Text(text, style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(top = top, bottom = 6.dp))
}

@Composable
private fun DigitField(v: String, on: (String) -> Unit, hint: String, modifier: Modifier) {
    OutlinedTextField(v, { on(it.filter(Char::isDigit)) }, modifier, singleLine = true, placeholder = { Text(hint) },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(14.dp), colors = fieldColors())
}
