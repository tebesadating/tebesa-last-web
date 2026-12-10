package app.sway.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import app.sway.data.AppLanguage
import app.sway.data.SampleData
import app.sway.ui.screens.LanguageScreen
import app.sway.ui.screens.ChatScreen
import app.sway.ui.screens.ChatsScreen
import app.sway.ui.screens.DiscoverScreen
import app.sway.ui.screens.EditProfileScreen
import app.sway.ui.screens.HomeScreen
import app.sway.ui.screens.NoMatchDialog
import app.sway.ui.screens.PaymentScreen
import androidx.compose.runtime.remember
import app.sway.ui.screens.PrivacyScreen
import app.sway.ui.screens.BlockedListScreen
import app.sway.ui.screens.LinkEmailScreen
import app.sway.ui.screens.LogoutScreen
import app.sway.ui.screens.DeleteAccountScreen
import app.sway.ui.screens.FiltersSheet
import app.sway.ui.screens.LikesScreen
import app.sway.ui.screens.MatchOverlay
import app.sway.ui.screens.MeScreen
import app.sway.ui.screens.NotificationsScreen
import app.sway.ui.screens.OnboardingScreen
import app.sway.ui.screens.PermissionScreen
import app.sway.ui.screens.PremiumScreen
import app.sway.ui.screens.ProfileDetailScreen
import app.sway.ui.screens.SettingsScreen
import app.sway.ui.screens.AuthChoiceScreen
import app.sway.ui.screens.EmailAuthScreen
import app.sway.ui.screens.TelegramAuthScreen
import android.net.Uri
import app.sway.ui.screens.SplashScreen
import app.sway.ui.screens.SwayBottomBar
import app.sway.ui.screens.Tab
import app.sway.ui.screens.VerifyScreen
import app.sway.ui.screens.WelcomeScreen
import app.sway.ui.theme.SwayTheme

object Routes {
    const val Splash = "splash"; const val Welcome = "welcome"; const val Auth = "auth/{mode}"; const val Email = "email/{mode}"
    const val Telegram = "telegram/{mode}"; const val Verify = "verify/{mode}/{target}"
    const val Onboarding = "onboarding"; const val Permission = "permission/{kind}"; const val Main = "main"
    const val Chat = "chat/{id}"; const val Profile = "profile/{id}"; const val Edit = "edit"; const val Settings = "settings"
    const val Language = "language"; const val LanguageFromSettings = "language/settings"
    const val Premium = "premium"; const val Checkout = "checkout/{plan}"; const val Notifications = "notifications"
    const val Privacy = "privacy"; const val Blocked = "blocked"; const val LinkEmail = "link_email"
    const val Logout = "logout"; const val DeleteAccount = "delete_account"
}

@Composable
fun SwayApp(vm: AppViewModel = viewModel(), onLanguageChanged: () -> Unit = {}) {
    val state by vm.state.collectAsStateWithLifecycle()
    SwayTheme(dark = state.darkMode ?: androidx.compose.foundation.isSystemInDarkTheme()) {
        val nav = rememberNavController()
        // Right-to-left for Arabic; dialogs and sheets inherit this from the parent composition.
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.ui.platform.LocalLayoutDirection provides
                if (state.language?.rtl == true) androidx.compose.ui.unit.LayoutDirection.Rtl else androidx.compose.ui.unit.LayoutDirection.Ltr,
        ) {
        NavHost(
            nav, Routes.Splash,
            Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background),
            enterTransition = { slideInHorizontally(tween(300)) { it } + fadeIn(tween(300)) },
            exitTransition = { slideOutHorizontally(tween(300)) { -it / 4 } + fadeOut(tween(300)) },
            popEnterTransition = { slideInHorizontally(tween(300)) { -it / 4 } + fadeIn(tween(300)) },
            popExitTransition = { slideOutHorizontally(tween(300)) { it } + fadeOut(tween(300)) },
        ) {
            composable(Routes.Splash, enterTransition = { fadeIn() }, exitTransition = { fadeOut(tween(400)) }) {
                SplashScreen {
                    val next = when {
                        state.language == null -> Routes.Language
                        state.onboarded -> Routes.Main
                        else -> Routes.Welcome
                    }
                    nav.navigate(next) { popUpTo(0) }
                }
            }
            composable(Routes.Language, enterTransition = { fadeIn(tween(400)) }) {
                LanguageScreen(state.language, onBack = null) { lang ->
                    vm.setLanguage(lang)
                    nav.navigate(if (state.onboarded) Routes.Main else Routes.Welcome) { popUpTo(0) }
                    onLanguageChanged() // restart the Activity so every window picks up the language
                }
            }
            composable(Routes.LanguageFromSettings) {
                LanguageScreen(state.language, onBack = { nav.popBackStack() }) { lang -> vm.setLanguage(lang); nav.popBackStack(); onLanguageChanged() }
            }
            composable(Routes.Welcome, enterTransition = { fadeIn(tween(400)) }) {
                WelcomeScreen(onCreate = { nav.navigate("auth/signup") }, onSignIn = { nav.navigate("auth/signin") })
            }
            // After an account is ready: new accounts set up their profile, existing ones go straight in.
            val finishAuth = { signUp: Boolean ->
                if (signUp) nav.navigate(Routes.Onboarding) { popUpTo(0) }
                else { vm.finishSignIn(); nav.navigate("permission/location") { popUpTo(0) } }
            }
            composable(Routes.Auth) { e ->
                val signUp = e.arguments?.getString("mode") == "signup"
                val mode = if (signUp) "signup" else "signin"
                AuthChoiceScreen(signUp, onBack = { nav.popBackStack() },
                    onEmail = { nav.navigate("email/$mode") }, onTelegram = { nav.navigate("telegram/$mode") },
                    onSwitchMode = { nav.navigate(if (signUp) "auth/signin" else "auth/signup") { popUpTo(Routes.Welcome) } })
            }
            composable(Routes.Email) { e ->
                val signUp = e.arguments?.getString("mode") == "signup"
                EmailAuthScreen(signUp, onBack = { nav.popBackStack() },
                    submit = { email, password -> if (signUp) vm.requestCode(email) else vm.signInWithEmail(email, password) },
                    onDone = { email -> if (signUp) nav.navigate("verify/signup/${Uri.encode(email)}") else finishAuth(false) })
            }
            composable(Routes.Telegram) { e ->
                val mode = e.arguments?.getString("mode") ?: "signin"
                TelegramAuthScreen(onBack = { nav.popBackStack() }, request = vm::requestCode,
                    onCodeSent = { user -> nav.navigate("verify/$mode/${Uri.encode(user)}") })
            }
            composable(Routes.Verify) { e ->
                val signUp = e.arguments?.getString("mode") == "signup"
                val target = e.arguments?.getString("target").orEmpty()
                VerifyScreen(target, onBack = { nav.popBackStack() }, onVerified = { finishAuth(signUp) }, verify = { vm.verifyCode(target, it) })
            }
            composable(Routes.Onboarding) {
                OnboardingScreen(onExit = { vm.signOut(); nav.navigate(Routes.Welcome) { popUpTo(0) } }) { name, age, interests, details ->
                    vm.completeOnboarding(name, age, interests, details)
                    nav.navigate("permission/location") { popUpTo(0) }
                }
            }
            composable(Routes.Permission) { e ->
                val kind = e.arguments?.getString("kind").orEmpty()
                val next = { if (kind == "location") nav.navigate("permission/notifications") else nav.navigate(Routes.Main) { popUpTo(0) } }
                PermissionRequest(kind, next)
            }
            composable(Routes.Main, enterTransition = { fadeIn(tween(350)) }) { MainScreen(state, vm, nav) }
            composable(Routes.Chat) { e ->
                val id = e.arguments?.getString("id").orEmpty()
                androidx.compose.runtime.LaunchedEffect(id) { vm.openMatch(id) }
                ChatScreen(state, id, onBack = { nav.popBackStack() }, onSend = { vm.sendBeforeMatch(id, it) },
                    onOpenProfile = { nav.navigate("profile/$id") }, onUnmatch = { vm.unmatch(id); nav.popBackStack() },
                    onDeleteChat = { vm.deleteChat(id); nav.popBackStack() },
                    onBlock = { vm.block(id); nav.popBackStack() }, onPremium = { nav.navigate(Routes.Premium) })
            }
            composable(Routes.Profile,
                enterTransition = { slideInVertically(tween(320)) { it } }, popExitTransition = { slideOutVertically(tween(280)) { it } }) { e ->
                val id = e.arguments?.getString("id").orEmpty()
                val p = if (id == "me") state.me else SampleData.profiles.firstOrNull { it.id == id }
                if (p != null) {
                    val inDeck = (state.deck as? DeckState.Ready)?.cards?.any { it.id == id } == true
                    var noMatch by remember { mutableStateOf(false) }
                    ProfileDetailScreen(p, canAct = inDeck, onBack = { nav.popBackStack() }, onAction = { vm.swipe(p, it); nav.popBackStack() },
                        onMessage = if (id == "me") null else {
                            // Matched, or Tebesa Plus with messages left (or an existing chat): open the chat. Otherwise explain.
                            {
                                if (state.isMatched(id) || state.preMatchLeft() > 0 || !state.conversations[id].isNullOrEmpty()) nav.navigate("chat/$id")
                                else noMatch = true
                            }
                        })
                    if (noMatch) NoMatchDialog(state.premium, onUpgrade = { noMatch = false; nav.navigate(Routes.Premium) }, onDismiss = { noMatch = false })
                }
            }
            composable(Routes.Edit) {
                EditProfileScreen(state.me, state.premium, onBack = { nav.popBackStack() }, onSave = { p -> vm.updateMe { p } },
                    onPreview = { nav.navigate("profile/me") }, onPremium = { nav.navigate(Routes.Premium) })
            }
            composable(Routes.Settings) {
                SettingsScreen(state, onBack = { nav.popBackStack() }, onUpdate = vm::updateSettings, onNotifPrefs = vm::updateNotificationPrefs,
                    onOffline = vm::setSimulateOffline, onDark = vm::setDarkMode, onPremium = { nav.navigate(Routes.Premium) },
                    onLanguage = { nav.navigate(Routes.LanguageFromSettings) },
                    onPrivacy = { nav.navigate(Routes.Privacy) }, onBlocked = { nav.navigate(Routes.Blocked) },
                    onLinkEmail = { nav.navigate(Routes.LinkEmail) }, onLogout = { nav.navigate(Routes.Logout) },
                    onDelete = { nav.navigate(Routes.DeleteAccount) })
            }
            composable(Routes.Privacy) {
                PrivacyScreen(state, onBack = { nav.popBackStack() }, onGhost = vm::setGhostMode, onReadReceipts = vm::setReadReceipts,
                    onOnline = vm::setOnlineStatus, onPremium = { nav.navigate(Routes.Premium) })
            }
            composable(Routes.Blocked) { BlockedListScreen(state.blocked, onBack = { nav.popBackStack() }, onUnblock = vm::unblock) }
            composable(Routes.LinkEmail) {
                LinkEmailScreen(state.linkedEmail, onBack = { nav.popBackStack() }, sendCode = vm::sendEmailLinkCode, confirm = vm::confirmEmailLink)
            }
            composable(Routes.Logout) {
                LogoutScreen(onBack = { nav.popBackStack() }, onConfirm = { vm.signOut(); nav.navigate(Routes.Welcome) { popUpTo(0) } })
            }
            composable(Routes.DeleteAccount) {
                DeleteAccountScreen(onBack = { nav.popBackStack() }, onDelete = vm::deleteAccount,
                    onFinished = { nav.navigate(Routes.Welcome) { popUpTo(0) } })
            }
            composable(Routes.Premium,
                enterTransition = { slideInVertically(tween(320)) { it } }, popExitTransition = { slideOutVertically(tween(280)) { it } }) {
                PremiumScreen(state.premium, onClose = { nav.popBackStack() }, onContinue = { nav.navigate("checkout/${it.id}") },
                    paymentPending = state.pendingPayment != null)
            }
            composable(Routes.Checkout) { e ->
                val plan = SampleData.plans.first { it.id == e.arguments?.getString("plan") }
                PaymentScreen(plan, state.pendingPayment, state.premium, onBack = { nav.popBackStack() },
                    onSubmit = { uri -> vm.submitTelebirrReceipt(plan.id, uri) },
                    onCardPaid = { vm.confirmCardPayment(plan.id) },
                    onDone = { nav.popBackStack(Routes.Main, false) })
            }
            composable(Routes.Notifications) {
                NotificationsScreen(state.notifications, onBack = { nav.popBackStack() }, onSeen = vm::markNotificationsRead)
            }
        }
        }
    }
}

@Composable
private fun PermissionRequest(kind: String, next: () -> Unit) {
    val launcher = androidx.activity.compose.rememberLauncherForActivityResult(
        androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { next() }
    PermissionScreen(kind, onAllow = {
        val perm = if (kind == "location") android.Manifest.permission.ACCESS_COARSE_LOCATION
        else if (android.os.Build.VERSION.SDK_INT >= 33) android.Manifest.permission.POST_NOTIFICATIONS else null
        if (perm != null) launcher.launch(perm) else next()
    }, onSkip = next)
}

@Composable
private fun MainScreen(state: UiState, vm: AppViewModel, nav: NavHostController) {
    var tab by rememberSaveable { mutableStateOf(Tab.Home) }
    val unread = state.conversations.values.count { msgs -> msgs.any { !it.read && !it.fromMe } } + state.matches.count { it.isNew }
    var filters by rememberSaveable { mutableStateOf(false) }
    androidx.compose.runtime.LaunchedEffect(Unit) { if (state.deck == DeckState.Loading) vm.loadDeck() }
    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f).statusBarsPadding()) {
                AnimatedContent(tab, label = "tab", transitionSpec = { fadeIn(tween(180)) togetherWith fadeOut(tween(120)) }) { t ->
                    when (t) {
                        Tab.Home -> HomeScreen(state, unread,
                            onDiscover = { tab = Tab.Discover }, onLikes = { tab = Tab.Likes }, onChats = { tab = Tab.Chats },
                            onPremium = { nav.navigate(Routes.Premium) }, onNotifications = { nav.navigate(Routes.Notifications) },
                            onOpenProfile = { nav.navigate("profile/$it") }, onMe = { tab = Tab.Me })
                        Tab.Discover -> DiscoverScreen(state, onSwipe = vm::swipe,
                            onRewind = { if (!vm.rewind()) nav.navigate(Routes.Premium) },
                            onOpenProfile = { nav.navigate("profile/$it") }, onFilters = { filters = true }, onRetry = vm::loadDeck,
                            onNotifications = { nav.navigate(Routes.Notifications) }, onHome = { tab = Tab.Home })
                        Tab.Likes -> LikesScreen(state, onUpgrade = { nav.navigate(Routes.Premium) }, onOpenProfile = { nav.navigate("profile/$it") })
                        Tab.Chats -> ChatsScreen(state, onOpenChat = { nav.navigate("chat/$it") }, onLikes = { tab = Tab.Likes })
                        Tab.Me -> MeScreen(state, onEdit = { nav.navigate(Routes.Edit) }, onSettings = { nav.navigate(Routes.Settings) },
                            onPremium = { nav.navigate(Routes.Premium) }, onPreview = { nav.navigate("profile/me") },
                            onPrivacy = { nav.navigate(Routes.Privacy) })
                    }
                }
            }
            SwayBottomBar(tab, { tab = it }, likes = state.likesYou.size, unreadChats = unread)
        }
        MatchOverlay(state.me, state.pendingMatch,
            onSend = { text -> state.pendingMatch?.let { p -> vm.send(p.id, text); vm.dismissMatch(); nav.navigate("chat/${p.id}") } },
            onKeepSwiping = vm::dismissMatch)
    }
    if (filters) FiltersSheet(state.settings, vm::updateSettings, onDismiss = { filters = false }, onApply = { filters = false; vm.loadDeck() })
}
