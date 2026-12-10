package app.sway.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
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
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.R
import app.sway.data.Countries
import app.sway.data.EthiopiaRegion
import app.sway.data.RelationshipGoal
import app.sway.data.Religion
import app.sway.ui.components.TagChip
import app.sway.ui.theme.LocalSwayExtras

/**
 * Onboarding step: relationship goal, religion, country and, for Ethiopia, the region.
 * Values are the stable codes from ProfileOptions.kt.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CompleteProfileStep(
    goal: String?, onGoal: (String) -> Unit,
    religion: String?, onReligion: (String) -> Unit,
    country: String?, onCountry: (String) -> Unit,
    region: String?, onRegion: (String) -> Unit,
) {
    val locale = LocalConfiguration.current.locales[0]
    var countrySheet by remember { mutableStateOf(false) }
    var regionSheet by remember { mutableStateOf(false) }

    // Relationship goals: 2-column grid of cards
    FieldLabel(stringResource(R.string.cp_goals))
    RelationshipGoal.entries.chunked(2).forEach { row ->
        Row(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            row.forEach { g -> GoalCard(g, selected = goal == g.code, Modifier.weight(1f)) { onGoal(g.code) } }
            if (row.size == 1) Spacer(Modifier.weight(1f))
        }
    }

    // Religion: chips
    FieldLabel(stringResource(R.string.cp_religion), top = 18.dp)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Religion.entries.forEach { r -> TagChip(stringResource(r.labelRes), selected = religion == r.code, onClick = { onReligion(r.code) }) }
    }

    // Country: picker field, Ethiopia first
    FieldLabel(stringResource(R.string.cp_country), top = 26.dp)
    SelectField(
        value = country?.let { Countries.name(it, locale) },
        placeholder = stringResource(R.string.cp_choose_country),
        leading = { if (country != null) Text(Countries.flag(country), fontSize = 22.sp) else Icon(Icons.Rounded.Public, null, tint = LocalSwayExtras.current.muted) },
        onClick = { countrySheet = true },
    )

    // Region: only for Ethiopia
    AnimatedVisibility(country == Countries.ETHIOPIA, enter = fadeIn() + expandVertically(), exit = fadeOut() + shrinkVertically()) {
        Column {
            FieldLabel(stringResource(R.string.cp_region), top = 18.dp)
            SelectField(
                value = EthiopiaRegion.fromCode(region)?.let { stringResource(it.labelRes) },
                placeholder = stringResource(R.string.cp_choose_region),
                leading = { Icon(Icons.Rounded.Place, null, tint = if (region != null) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.muted) },
                onClick = { regionSheet = true },
            )
        }
    }

    if (countrySheet) {
        val ordered = remember(locale) { Countries.ordered(locale) }
        PickerSheet(
            title = stringResource(R.string.cp_choose_country),
            items = ordered,
            label = { Countries.name(it, locale) },
            leading = { Text(Countries.flag(it), fontSize = 22.sp) },
            selected = country,
            searchable = true,
            dividerAfterFirst = true,
            onPick = { onCountry(it); countrySheet = false },
            onDismiss = { countrySheet = false },
        )
    }
    if (regionSheet) {
        val labels = EthiopiaRegion.entries.associate { it.code to stringResource(it.labelRes) }
        PickerSheet(
            title = stringResource(R.string.cp_choose_region),
            items = EthiopiaRegion.entries.map { it.code },
            label = { labels.getValue(it) },
            leading = { Icon(Icons.Rounded.Place, null, tint = LocalSwayExtras.current.muted, modifier = Modifier.size(22.dp)) },
            selected = region,
            searchable = false,
            dividerAfterFirst = false,
            onPick = { onRegion(it); regionSheet = false },
            onDismiss = { regionSheet = false },
        )
    }
}

@Composable
private fun FieldLabel(text: String, top: androidx.compose.ui.unit.Dp = 0.dp) {
    Text(text.uppercase(), style = MaterialTheme.typography.labelMedium, color = LocalSwayExtras.current.muted,
        modifier = Modifier.padding(top = top, bottom = 10.dp))
}

@Composable
private fun GoalCard(goal: RelationshipGoal, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val primary = MaterialTheme.colorScheme.primary
    Column(
        modifier.height(96.dp).clip(RoundedCornerShape(16.dp))
            .background(if (selected) primary.copy(alpha = 0.08f) else LocalSwayExtras.current.chipSurface)
            .border(1.5.dp, if (selected) primary else Color.Transparent, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick).padding(horizontal = 10.dp, vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
    ) {
        Text(goal.emoji, fontSize = 24.sp)
        Spacer(Modifier.height(6.dp))
        Text(stringResource(goal.labelRes), style = MaterialTheme.typography.labelMedium.copy(fontSize = 13.sp, lineHeight = 16.sp),
            color = if (selected) primary else MaterialTheme.colorScheme.onSurface, textAlign = TextAlign.Center,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis)
    }
}

/** Looks like Sway's outlined text fields, but opens a picker. */
@Composable
internal fun SelectField(value: String?, placeholder: String, leading: @Composable () -> Unit, onClick: () -> Unit) {
    val primary = MaterialTheme.colorScheme.primary
    Row(
        Modifier.fillMaxWidth().height(56.dp).clip(RoundedCornerShape(14.dp))
            .border(if (value != null) 1.5.dp else 1.dp, if (value != null) primary else LocalSwayExtras.current.line, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.width(30.dp), contentAlignment = Alignment.CenterStart) { leading() }
        Spacer(Modifier.width(8.dp))
        Text(value ?: placeholder, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis,
            color = if (value != null) MaterialTheme.colorScheme.onSurface else LocalSwayExtras.current.muted)
        Icon(Icons.Rounded.ExpandMore, null, tint = LocalSwayExtras.current.muted)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun PickerSheet(
    title: String,
    items: List<String>,
    label: (String) -> String,
    leading: @Composable (String) -> Unit,
    selected: String?,
    searchable: Boolean,
    dividerAfterFirst: Boolean,
    onPick: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    var query by remember { mutableStateOf("") }
    val shown = if (query.isBlank()) items else items.filter { label(it).contains(query.trim(), ignoreCase = true) }
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxWidth().fillMaxHeight(0.85f).navigationBarsPadding()) {
            Text(title, style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(horizontal = 24.dp))
            if (searchable) {
                OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp),
                    singleLine = true, placeholder = { Text(stringResource(R.string.cp_search_country)) },
                    leadingIcon = { Icon(Icons.Rounded.Search, null) }, shape = RoundedCornerShape(14.dp), colors = fieldColors())
            } else Spacer(Modifier.height(12.dp))
            LazyColumn(Modifier.weight(1f)) {
                items(shown, key = { it }) { code ->
                    val isSel = code == selected
                    Row(
                        Modifier.fillMaxWidth().heightIn(min = 56.dp).clickable { onPick(code) }
                            .background(if (isSel) MaterialTheme.colorScheme.primary.copy(alpha = 0.08f) else Color.Transparent)
                            .padding(horizontal = 24.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(Modifier.width(34.dp)) { leading(code) }
                        Text(label(code), Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge,
                            fontWeight = if (isSel) FontWeight.Bold else FontWeight.Normal,
                            color = if (isSel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface)
                        if (isSel) Icon(Icons.Rounded.CheckCircle, null, tint = MaterialTheme.colorScheme.primary)
                    }
                    if (dividerAfterFirst && query.isBlank() && code == items.first())
                        HorizontalDivider(Modifier.padding(horizontal = 24.dp, vertical = 4.dp), color = LocalSwayExtras.current.line)
                }
            }
        }
    }
}
