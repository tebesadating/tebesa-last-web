package app.sway.ui.screens

import androidx.compose.ui.res.stringResource
import app.sway.R
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.EmojiEmotions
import androidx.compose.material.icons.rounded.Keyboard
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Person
import androidx.activity.compose.BackHandler
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.HeartBroken
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.sway.ui.UiState
import app.sway.ui.components.Avatar
import app.sway.ui.components.BouncingDots
import app.sway.ui.components.TagChip
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatScreen(
    state: UiState, id: String, onBack: () -> Unit,
    onSend: (String) -> Boolean,          // false = not allowed (no match and no messages left)
    onOpenProfile: () -> Unit, onUnmatch: () -> Unit,
    onDeleteChat: () -> Unit, onBlock: () -> Unit, onPremium: () -> Unit,
) {
    val match = state.matches.firstOrNull { it.profile.id == id }
    val p = match?.profile ?: app.sway.data.SampleData.profiles.firstOrNull { it.id == id }
    if (p == null || state.blocked.any { it.id == id }) { LaunchedEffect(Unit) { onBack() }; return }
    val isMatch = match != null
    val left = state.preMatchLeft()
    val canType = isMatch || left > 0
    val msgs = state.conversations[id].orEmpty()
    val typing = id in state.typing
    var text by remember { mutableStateOf("") }
    var menu by remember { mutableStateOf(false) }
    var confirmUnmatch by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var confirmBlock by remember { mutableStateOf(false) }
    var noMatch by remember { mutableStateOf(false) }
    var reportSheet by remember { mutableStateOf(false) }
    var emojiOpen by remember { mutableStateOf(false) }
    val keyboard = LocalSoftwareKeyboardController.current
    val focus = remember { FocusRequester() }
    val list = rememberLazyListState()
    LaunchedEffect(msgs.size, typing) { if (msgs.isNotEmpty()) list.animateScrollToItem(msgs.size + if (typing) 1 else 0) }
    BackHandler(enabled = emojiOpen) { emojiOpen = false }
    val send = {
        if (text.isNotBlank()) { if (onSend(text)) text = "" else noMatch = true }
    }

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding().imePadding()) {
        Row(Modifier.fillMaxWidth().height(64.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) }
            Row(Modifier.weight(1f).clickable(onClick = onOpenProfile), verticalAlignment = Alignment.CenterVertically) {
                Avatar(p.seed, 40.dp)
                Spacer(Modifier.width(10.dp))
                Column {
                    Text(p.name, style = MaterialTheme.typography.titleMedium)
                    Text(
                        when { typing -> stringResource(R.string.typing); !isMatch -> stringResource(R.string.not_matched_status); else -> stringResource(R.string.active_recently) },
                        style = MaterialTheme.typography.bodySmall, color = if (typing) SwayColors.Teal else LocalSwayExtras.current.muted,
                    )
                }
            }
            IconButton(onClick = { reportSheet = true }) { Icon(Icons.Rounded.Shield, stringResource(R.string.safety), tint = SwayColors.Indigo) }
            Box {
                IconButton(onClick = { menu = true }) { Icon(Icons.Rounded.MoreVert, stringResource(R.string.more)) }
                DropdownMenu(menu, { menu = false }) {
                    DropdownMenuItem({ Text(stringResource(R.string.view_profile)) }, leadingIcon = { Icon(Icons.Rounded.Person, null) }, onClick = { menu = false; onOpenProfile() })
                    if (msgs.isNotEmpty()) DropdownMenuItem({ Text(stringResource(R.string.delete_chat)) }, leadingIcon = { Icon(Icons.Rounded.DeleteOutline, null) },
                        onClick = { menu = false; confirmDelete = true })
                    if (isMatch) DropdownMenuItem({ Text(stringResource(R.string.unmatch)) }, leadingIcon = { Icon(Icons.Rounded.HeartBroken, null) }, onClick = { menu = false; confirmUnmatch = true })
                    DropdownMenuItem({ Text(stringResource(R.string.block)) }, leadingIcon = { Icon(Icons.Rounded.Block, null) }, onClick = { menu = false; confirmBlock = true })
                    DropdownMenuItem({ Text(stringResource(R.string.report), color = MaterialTheme.colorScheme.error) },
                        leadingIcon = { Icon(Icons.Rounded.Flag, null, tint = MaterialTheme.colorScheme.error) }, onClick = { menu = false; reportSheet = true })
                }
            }
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(LocalSwayExtras.current.line))
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = list, contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            item {
                Column(Modifier.fillMaxWidth().padding(vertical = 20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Avatar(p.seed, 96.dp, ring = SwayColors.BrandGradient)
                    Spacer(Modifier.height(10.dp))
                    if (isMatch) {
                        Text(stringResource(R.string.you_matched_with, p.name), style = MaterialTheme.typography.titleMedium)
                        Text(if (match!!.matchedArg != null) stringResource(match.matchedRes, match.matchedArg) else stringResource(match.matchedRes),
                            style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
                    } else {
                        Text(stringResource(R.string.not_matched_title, p.name), style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
                        Spacer(Modifier.height(4.dp))
                        Text(
                            if (state.premium) stringResource(R.string.prematch_left, left, app.sway.ui.PRE_MATCH_DAILY)
                            else stringResource(R.string.prematch_free, app.sway.ui.PRE_MATCH_DAILY),
                            style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted, textAlign = TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 24.dp),
                        )
                    }
                    if (msgs.isEmpty() && canType) {
                        Spacer(Modifier.height(18.dp))
                        Text(stringResource(R.string.try_opener), style = MaterialTheme.typography.labelMedium, color = LocalSwayExtras.current.muted)
                        Spacer(Modifier.height(8.dp))
                        listOf(
                            stringResource(R.string.hey_name, p.name),
                            stringResource(R.string.opener_interest, app.sway.ui.interestLabel(p.interests.first()).lowercase()),
                            p.prompts.firstOrNull()?.let { stringResource(R.string.opener_prompt, it.first) } ?: stringResource(R.string.opener_hi),
                        ).forEach { s -> TagChip(s, onClick = { if (!onSend(s)) noMatch = true }, modifier = Modifier.padding(vertical = 3.dp)) }
                    }
                }
            }
            items(msgs, key = { it.id }) { m ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = if (m.fromMe) Arrangement.End else Arrangement.Start) {
                    AnimatedVisibility(true, enter = fadeIn(tween(200)) + slideInVertically(tween(200)) { it / 2 }) {
                        Text(
                            m.text,
                            modifier = Modifier.widthIn(max = 280.dp)
                                .clip(RoundedCornerShape(20.dp, 20.dp, if (m.fromMe) 4.dp else 20.dp, if (m.fromMe) 20.dp else 4.dp))
                                .background(if (m.fromMe) SwayColors.Indigo else LocalSwayExtras.current.chipSurface)
                                .padding(horizontal = 14.dp, vertical = 10.dp),
                            color = if (m.fromMe) Color.White else MaterialTheme.colorScheme.onSurface,
                            style = MaterialTheme.typography.bodyLarge,
                        )
                    }
                }
            }
            if (typing) item {
                Box(Modifier.clip(RoundedCornerShape(20.dp)).background(LocalSwayExtras.current.chipSurface).padding(horizontal = 16.dp, vertical = 14.dp)) { BouncingDots() }
            }
        }
        if (!canType) {
            // Locked: not matched and no messages left (or not Plus)
            Row(
                Modifier.fillMaxWidth().padding(12.dp).clip(RoundedCornerShape(24.dp)).background(LocalSwayExtras.current.chipSurface)
                    .clickable { noMatch = true }.padding(horizontal = 18.dp, vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Rounded.Lock, null, tint = LocalSwayExtras.current.muted, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(10.dp))
                Text(stringResource(R.string.locked_input), Modifier.weight(1f), color = LocalSwayExtras.current.muted, style = MaterialTheme.typography.bodyLarge)
                if (!state.premium) Text(stringResource(R.string.home_upgrade).uppercase(), color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelLarge)
            }
        } else Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Row(Modifier.weight(1f).clip(RoundedCornerShape(24.dp)).background(LocalSwayExtras.current.chipSurface).padding(start = 4.dp, end = 16.dp),
                verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = {
                    if (emojiOpen) { emojiOpen = false; focus.requestFocus(); keyboard?.show() } else { keyboard?.hide(); emojiOpen = true }
                }) {
                    Icon(if (emojiOpen) Icons.Rounded.Keyboard else Icons.Rounded.EmojiEmotions,
                        stringResource(if (emojiOpen) R.string.keyboard else R.string.emoji),
                        tint = if (emojiOpen) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.muted)
                }
                BasicTextField(text, { text = it }, Modifier.weight(1f).padding(vertical = 14.dp).focusRequester(focus)
                    .onFocusChanged { if (it.isFocused) emojiOpen = false }, maxLines = 4,
                    textStyle = MaterialTheme.typography.bodyLarge.copy(color = MaterialTheme.colorScheme.onSurface),
                    cursorBrush = androidx.compose.ui.graphics.SolidColor(SwayColors.Indigo),
                    decorationBox = { inner -> if (text.isEmpty()) Text(stringResource(R.string.type_message), color = LocalSwayExtras.current.muted); inner() })
            }
            Spacer(Modifier.width(8.dp))
            val can = text.isNotBlank()
            Box(Modifier.size(48.dp).clip(CircleShape).background(if (can) SwayColors.BrandGradient else androidx.compose.ui.graphics.Brush.linearGradient(listOf(LocalSwayExtras.current.line, LocalSwayExtras.current.line)))
                .clickable(enabled = can) { send() }, contentAlignment = Alignment.Center) {
                Icon(Icons.AutoMirrored.Rounded.Send, stringResource(R.string.send), tint = Color.White, modifier = Modifier.size(20.dp))
            }
        }
        if (emojiOpen && canType) EmojiPanel(onEmoji = { text += it })
    }

    if (confirmUnmatch) AlertDialog(
        onDismissRequest = { confirmUnmatch = false },
        title = { Text(stringResource(R.string.unmatch_title, p.name)) },
        text = { Text(stringResource(R.string.unmatch_body)) },
        confirmButton = { TextButton({ confirmUnmatch = false; onUnmatch() }) { Text(stringResource(R.string.unmatch).uppercase(), color = MaterialTheme.colorScheme.error) } },
        dismissButton = { TextButton({ confirmUnmatch = false }) { Text(stringResource(R.string.cancel).uppercase()) } },
    )
    if (confirmDelete) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        icon = { Icon(Icons.Rounded.DeleteOutline, null) },
        title = { Text(stringResource(R.string.delete_chat_title)) },
        text = { Text(stringResource(R.string.delete_chat_body, p.name)) },
        confirmButton = { TextButton({ confirmDelete = false; onDeleteChat() }) { Text(stringResource(R.string.delete_btn).uppercase(), color = MaterialTheme.colorScheme.error) } },
        dismissButton = { TextButton({ confirmDelete = false }) { Text(stringResource(R.string.cancel).uppercase()) } },
    )
    if (confirmBlock) AlertDialog(
        onDismissRequest = { confirmBlock = false },
        icon = { Icon(Icons.Rounded.Block, null, tint = MaterialTheme.colorScheme.error) },
        title = { Text(stringResource(R.string.block_title, p.name)) },
        text = { Text(stringResource(R.string.block_body)) },
        confirmButton = { TextButton({ confirmBlock = false; onBlock() }) { Text(stringResource(R.string.block).uppercase(), color = MaterialTheme.colorScheme.error) } },
        dismissButton = { TextButton({ confirmBlock = false }) { Text(stringResource(R.string.cancel).uppercase()) } },
    )
    if (noMatch) NoMatchDialog(state.premium, onUpgrade = { noMatch = false; onPremium() }, onDismiss = { noMatch = false })

    if (reportSheet) ModalBottomSheet(onDismissRequest = { reportSheet = false }) {
        var sent by remember { mutableStateOf(false) }
        Column(Modifier.padding(horizontal = 24.dp).padding(bottom = 32.dp)) {
            if (sent) {
                Text(stringResource(R.string.thanks_report_title), style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(8.dp))
                Text(stringResource(R.string.thanks_report_body, p.name), color = LocalSwayExtras.current.muted)
                Spacer(Modifier.height(16.dp))
                TextButton({ reportSheet = false }, Modifier.fillMaxWidth()) { Text(stringResource(R.string.done).uppercase()) }
            } else {
                Text(stringResource(R.string.safety_toolkit), style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(4.dp))
                Text(stringResource(R.string.whats_going_on, p.name), color = LocalSwayExtras.current.muted)
                Spacer(Modifier.height(12.dp))
                listOf(
                    Icons.Rounded.Flag to R.string.report_messages,
                    Icons.Rounded.Flag to R.string.report_fake,
                    Icons.Rounded.Flag to R.string.report_offline,
                    Icons.Rounded.Block to R.string.block_only,
                ).forEach { (icon, label) ->
                    SheetRow(icon, stringResource(label)) { if (label == R.string.block_only) { reportSheet = false; onBlock() } else sent = true }
                }
            }
        }
    }
}

/** "You can't message yet": shown when someone tries to message a person they haven't matched with. */
@Composable
fun NoMatchDialog(premium: Boolean, onUpgrade: () -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        icon = { Icon(Icons.Rounded.Lock, null, tint = MaterialTheme.colorScheme.primary) },
        title = { Text(stringResource(R.string.nomatch_title), textAlign = TextAlign.Center) },
        text = {
            Text(
                stringResource(R.string.nomatch_body) + "\n\n" +
                    if (premium) stringResource(R.string.nomatch_out, app.sway.ui.PRE_MATCH_DAILY) else stringResource(R.string.nomatch_plus, app.sway.ui.PRE_MATCH_DAILY),
                textAlign = TextAlign.Center,
            )
        },
        confirmButton = {
            if (!premium) TextButton(onUpgrade) { Text(stringResource(R.string.get_plus).uppercase(), fontWeight = androidx.compose.ui.text.font.FontWeight.Bold) }
            else TextButton(onDismiss) { Text(stringResource(R.string.done).uppercase()) }
        },
        dismissButton = { if (!premium) TextButton(onDismiss) { Text(stringResource(R.string.keep_swiping).uppercase(), color = LocalSwayExtras.current.muted) } },
    )
}

@Composable
fun SheetRow(icon: ImageVector, label: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable(onClick = onClick).padding(vertical = 14.dp, horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(icon, null, tint = LocalSwayExtras.current.muted)
        Spacer(Modifier.width(14.dp))
        Text(label, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Start)
    }
}
