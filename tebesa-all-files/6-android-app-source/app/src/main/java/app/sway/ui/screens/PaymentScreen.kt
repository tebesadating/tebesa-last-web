package app.sway.ui.screens

import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AddPhotoAlternate
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.HourglassTop
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.Receipt
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.R
import app.sway.data.PayMethod
import app.sway.data.PaymentConfig
import app.sway.data.PendingPayment
import androidx.compose.material.icons.rounded.CreditCard
import androidx.compose.ui.platform.LocalUriHandler
import app.sway.data.Plan
import app.sway.ui.components.GradientButton
import app.sway.ui.components.OutlinePillButton
import app.sway.ui.components.TopBar
import app.sway.ui.theme.LocalSwayExtras
import app.sway.ui.theme.SwayColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

/**
 * Tebesa Plus checkout on one page: order summary → send with Telebirr → upload the receipt → submit.
 * After submitting, the same page shows "Receipt sent" while the payment is checked.
 */
@Composable
fun PaymentScreen(
    plan: Plan,
    pending: PendingPayment?,
    premium: Boolean,
    onBack: () -> Unit,
    onSubmit: (Uri) -> Unit,          // Telebirr: receipt chosen
    onCardPaid: () -> Unit,           // Card (Polar): "I've paid"
    onDone: () -> Unit,
) {
    var method by remember { mutableStateOf(pending?.method ?: PayMethod.Telebirr) }
    var receipt by remember { mutableStateOf<Uri?>(null) }
    var cardOpened by remember { mutableStateOf(false) }
    val uriHandler = LocalUriHandler.current
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri -> if (uri != null) receipt = uri }
    val openPicker = { pick.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
    val isCard = method == PayMethod.Card
    val price = if (isCard) plan.priceUsd else stringResource(R.string.birr_amount, plan.priceBirr)
    val period = stringResource(plan.periodRes)
    val sent = pending != null || premium
    val cardPending = pending?.method == PayMethod.Card

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).statusBarsPadding().navigationBarsPadding()) {
        TopBar(stringResource(R.string.pay_title), onBack)
        AnimatedContent(sent, Modifier.weight(1f), label = "payment") { done ->
            if (done) Column(Modifier.fillMaxSize().padding(28.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                val tint = if (premium) SwayColors.Teal else SwayColors.Amber
                Box(Modifier.size(112.dp).clip(RoundedCornerShape(36.dp)).background(tint.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) {
                    Icon(if (premium) Icons.Rounded.CheckCircle else Icons.Rounded.HourglassTop, null, tint = tint, modifier = Modifier.size(52.dp))
                }
                Spacer(Modifier.height(24.dp))
                Text(
                    stringResource(when { premium -> R.string.plus_active_title; cardPending -> R.string.pay_checking_title; else -> R.string.receipt_sent_title }),
                    style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(10.dp))
                Text(
                    stringResource(when { premium -> R.string.plus_active_body; cardPending -> R.string.pay_checking_body; else -> R.string.receipt_sent_body }),
                    style = MaterialTheme.typography.bodyLarge, color = LocalSwayExtras.current.muted, textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(28.dp))
                GradientButton(stringResource(R.string.back_home), onDone)
            } else Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp)) {
                // Order summary
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(SwayColors.PremiumGradient).padding(18.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.size(44.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.18f)), contentAlignment = Alignment.Center) {
                        Icon(Icons.Rounded.WorkspacePremium, null, tint = SwayColors.Amber)
                    }
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(stringResource(R.string.checkout_item, period), color = Color.White, style = MaterialTheme.typography.titleMedium)
                        Text(
                            stringResource(when { !isCard -> R.string.pay_tele_once; plan.cardRenews && plan.id == "week" -> R.string.pay_card_renews_week
                                plan.cardRenews -> R.string.pay_card_renews_month; else -> R.string.pay_card_once }),
                            color = Color.White.copy(alpha = 0.8f), style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    Text(price + if (isCard && plan.cardRenews) " / " + stringResource(plan.unitRes) else "", color = Color.White, style = MaterialTheme.typography.titleLarge)
                }

                // Payment method
                Row(
                    Modifier.padding(top = 14.dp).fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(LocalSwayExtras.current.chipSurface).padding(4.dp),
                ) {
                    MethodTab(stringResource(R.string.pay_method_telebirr), Icons.Rounded.PhoneAndroid, !isCard, Modifier.weight(1f)) { method = PayMethod.Telebirr }
                    MethodTab(stringResource(R.string.pay_method_card), Icons.Rounded.CreditCard, isCard, Modifier.weight(1f)) { method = PayMethod.Card }
                }

                if (isCard) {
                    // Card through Polar
                    StepCard(1, stringResource(R.string.pay_card_step1), Icons.Rounded.CreditCard) {
                        Text(stringResource(R.string.pay_card_step1_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
                        Spacer(Modifier.height(14.dp))
                        GradientButton(stringResource(R.string.pay_card_btn, plan.priceUsd), { cardOpened = true; runCatching { uriHandler.openUri(plan.polarUrl) } })
                        Spacer(Modifier.height(10.dp))
                        Text(stringResource(R.string.pay_card_secure), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted,
                            textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
                    }
                    StepCard(2, stringResource(R.string.pay_card_step2), Icons.Rounded.CheckCircle) {
                        Text(stringResource(R.string.pay_card_step2_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
                    }
                    Row(Modifier.padding(top = 14.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(LocalSwayExtras.current.chipSurface).padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.Info, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(12.dp))
                        Text(stringResource(R.string.pay_card_help, PaymentConfig.TELEGRAM_SUPPORT), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
                    }
                    Spacer(Modifier.height(16.dp))
                } else {
                // Step 1: send with Telebirr
                StepCard(1, stringResource(R.string.pay_step1), Icons.Rounded.PhoneAndroid) {
                    Text(stringResource(R.string.pay_step1_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
                    Spacer(Modifier.height(14.dp))
                    CopyRow(stringResource(R.string.pay_number), PaymentConfig.TELEBIRR_NUMBER)
                    Spacer(Modifier.height(10.dp))
                    CopyRow(stringResource(R.string.pay_amount), price, copyValue = plan.priceBirr.toString(), highlight = true)
                }

                // Step 2: upload the receipt
                StepCard(2, stringResource(R.string.pay_step2), Icons.Rounded.Receipt) {
                    Text(stringResource(R.string.pay_step2_body), style = MaterialTheme.typography.bodyMedium, color = LocalSwayExtras.current.muted)
                    Spacer(Modifier.height(14.dp))
                    val r = receipt
                    if (r == null) {
                        val line = LocalSwayExtras.current.line
                        Column(
                            Modifier.fillMaxWidth().height(150.dp).clip(RoundedCornerShape(16.dp)).background(LocalSwayExtras.current.chipSurface)
                                .drawBehind {
                                    drawRoundRect(line, style = Stroke(4f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(18f, 12f))),
                                        cornerRadius = androidx.compose.ui.geometry.CornerRadius(16.dp.toPx()))
                                }
                                .clickable(onClick = openPicker),
                            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                        ) {
                            Box(Modifier.size(48.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primary), contentAlignment = Alignment.Center) {
                                Icon(Icons.Rounded.AddPhotoAlternate, null, tint = Color.White)
                            }
                            Spacer(Modifier.height(10.dp))
                            Text(stringResource(R.string.pay_upload), style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                            Text(stringResource(R.string.pay_upload_hint), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted)
                        }
                    } else {
                        ReceiptPreview(r)
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            SmallPill(stringResource(R.string.pay_change), MaterialTheme.colorScheme.primary, openPicker)
                            SmallPill(stringResource(R.string.pay_remove), MaterialTheme.colorScheme.error) { receipt = null }
                        }
                    }
                }

                // Telegram alternative + note
                Row(Modifier.padding(top = 14.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(LocalSwayExtras.current.chipSurface).padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.Info, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(12.dp))
                    Text(stringResource(R.string.pay_telegram, PaymentConfig.TELEGRAM_SUPPORT), style = MaterialTheme.typography.bodySmall,
                        color = LocalSwayExtras.current.muted)
                }
                Spacer(Modifier.height(16.dp))
                }
            }
        }
        if (!sent) Column(Modifier.padding(start = 24.dp, end = 24.dp, bottom = 20.dp, top = 8.dp)) {
            if (isCard) {
                GradientButton(stringResource(R.string.pay_card_confirm), onCardPaid, enabled = cardOpened)
                Text(stringResource(if (cardOpened) R.string.pay_card_note else R.string.pay_card_note_first), style = MaterialTheme.typography.bodySmall,
                    color = LocalSwayExtras.current.muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
            } else {
                GradientButton(stringResource(R.string.pay_submit), { receipt?.let(onSubmit) }, enabled = receipt != null)
                Text(stringResource(R.string.pay_note), style = MaterialTheme.typography.bodySmall, color = LocalSwayExtras.current.muted,
                    textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
            }
        }
    }
}

/** One option of the Telebirr / Card switch. */
@Composable
private fun MethodTab(label: String, icon: ImageVector, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Row(
        modifier.height(44.dp).clip(RoundedCornerShape(20.dp))
            .background(if (selected) MaterialTheme.colorScheme.surface else Color.Transparent)
            .clickable(onClick = onClick),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center,
    ) {
        Icon(icon, null, tint = if (selected) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.muted, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(8.dp))
        Text(label, style = MaterialTheme.typography.titleSmall, fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            color = if (selected) MaterialTheme.colorScheme.primary else LocalSwayExtras.current.muted)
    }
}

@Composable
private fun StepCard(number: Int, title: String, icon: ImageVector, content: @Composable () -> Unit) {
    Column(Modifier.padding(top = 14.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surface).padding(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(28.dp).clip(CircleShape).background(SwayColors.BrandGradient), contentAlignment = Alignment.Center) {
                Text("$number", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
            }
            Spacer(Modifier.width(12.dp))
            Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
            Icon(icon, null, tint = LocalSwayExtras.current.muted)
        }
        Spacer(Modifier.height(10.dp))
        content()
    }
}

/** Label + big value + Copy button; shows "Copied" for a moment after tapping. */
@Composable
private fun CopyRow(label: String, value: String, copyValue: String = value, highlight: Boolean = false) {
    val clipboard = LocalClipboardManager.current
    var copied by remember { mutableStateOf(false) }
    LaunchedEffect(copied) { if (copied) { delay(1500); copied = false } }
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp))
            .background(if (highlight) MaterialTheme.colorScheme.primary.copy(alpha = 0.08f) else LocalSwayExtras.current.chipSurface)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label.uppercase(), style = MaterialTheme.typography.labelSmall, color = LocalSwayExtras.current.muted)
            Text(value, style = MaterialTheme.typography.headlineSmall, color = if (highlight) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface)
        }
        Row(
            Modifier.clip(RoundedCornerShape(16.dp)).border(1.5.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(16.dp))
                .clickable { clipboard.setText(AnnotatedString(copyValue)); copied = true }.padding(horizontal = 12.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(if (copied) Icons.Rounded.CheckCircle else Icons.Rounded.ContentCopy, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text(stringResource(if (copied) R.string.copied else R.string.copy).uppercase(), style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary)
        }
    }
}

@Composable
private fun SmallPill(text: String, color: Color, onClick: () -> Unit) {
    Text(text.uppercase(), style = MaterialTheme.typography.labelMedium, color = color,
        modifier = Modifier.clip(RoundedCornerShape(16.dp)).border(1.5.dp, color, RoundedCornerShape(16.dp)).clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp))
}

/** Thumbnail of the chosen receipt, decoded off the main thread and scaled down. */
@Composable
private fun ReceiptPreview(uri: Uri) {
    val context = LocalContext.current
    val bitmap by produceState<ImageBitmap?>(null, uri) {
        value = withContext(Dispatchers.IO) {
            runCatching {
                val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
                var sample = 1
                while (bounds.outHeight / sample > 1200 || bounds.outWidth / sample > 1200) sample *= 2
                context.contentResolver.openInputStream(uri)?.use {
                    BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample })
                }?.asImageBitmap()
            }.getOrNull()
        }
    }
    Box(Modifier.fillMaxWidth().height(220.dp).clip(RoundedCornerShape(16.dp)).background(LocalSwayExtras.current.chipSurface), contentAlignment = Alignment.Center) {
        bitmap?.let { Image(it, stringResource(R.string.pay_receipt), Modifier.fillMaxSize(), contentScale = ContentScale.Fit) }
            ?: Icon(Icons.Rounded.Receipt, null, tint = LocalSwayExtras.current.muted, modifier = Modifier.size(40.dp))
        Row(Modifier.align(Alignment.TopStart).padding(10.dp).clip(RoundedCornerShape(12.dp)).background(SwayColors.Teal).padding(horizontal = 10.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.CheckCircle, null, tint = Color.White, modifier = Modifier.size(14.dp))
            Spacer(Modifier.width(4.dp))
            Text(stringResource(R.string.pay_receipt_added), color = Color.White, style = MaterialTheme.typography.labelSmall)
        }
    }
}
