package app.sway.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import app.sway.R
import app.sway.data.AppLanguage
import app.sway.data.LanguageStore
import androidx.lifecycle.viewModelScope
import app.sway.data.AppNotification
import app.sway.data.DemoRepository
import app.sway.data.DiscoverySettings
import app.sway.data.Match
import app.sway.data.Message
import app.sway.data.NotificationPrefs
import app.sway.data.Profile
import app.sway.data.ProfileDetails
import app.sway.data.SampleData
import app.sway.data.SwayRepository
import app.sway.data.SwipeAction
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

sealed interface DeckState {
    data object Loading : DeckState
    data object Error : DeckState
    data class Ready(val cards: List<Profile>) : DeckState
}

data class UiState(
    val signedIn: Boolean = false,
    val onboarded: Boolean = false,
    val me: Profile = SampleData.me,
    val deck: DeckState = DeckState.Loading,
    val lastSwiped: Pair<Profile, SwipeAction>? = null,
    val matches: List<Match> = emptyList(),
    val conversations: Map<String, List<Message>> = emptyMap(),
    val typing: Set<String> = emptySet(),
    val likesYou: List<Profile> = SampleData.profiles.filter { it.likesYou },
    val pendingMatch: Profile? = null,
    val premium: Boolean = false,
    val stars: Int = 3,
    val settings: DiscoverySettings = DiscoverySettings(),
    val notificationPrefs: NotificationPrefs = NotificationPrefs(),
    val notifications: List<AppNotification> = initialNotifications(),
    val simulateOffline: Boolean = false,
    val darkMode: Boolean? = null,
    val language: AppLanguage? = null,
    // Privacy & account
    val ghostMode: Boolean = false,
    val readReceipts: Boolean = true,
    val onlineStatus: Boolean = true,
    val blocked: List<Profile> = emptyList(),
    val linkedEmail: String? = null,
    // Messages sent before matching (Tebesa Plus: PRE_MATCH_DAILY a day)
    val preMatchSent: Int = 0,
    val preMatchDay: java.time.LocalDate? = null,
    val pendingPayment: app.sway.data.PendingPayment? = null,
) {
    fun isMatched(id: String) = matches.any { it.profile.id == id }
    fun preMatchLeft(): Int =
        if (!premium) 0 else PRE_MATCH_DAILY - (if (preMatchDay == java.time.LocalDate.now()) preMatchSent else 0)
}

const val PRE_MATCH_DAILY = 3

private fun initialNotifications() = listOf(
    AppNotification(1, R.string.notif_likes_title, R.string.notif_likes_body, "2h", AppNotification.Kind.Like, true, titleArg = 4),
    AppNotification(2, R.string.notif_tip_title, R.string.notif_tip_body, "1d", AppNotification.Kind.System, true),
    AppNotification(3, R.string.notif_welcome_title, R.string.notif_welcome_body, "2d", AppNotification.Kind.System, false),
)

class AppViewModel(app: Application) : AndroidViewModel(app) {
    private val repo: SwayRepository = DemoRepository()
    private val languageStore = LanguageStore(app)
    private val _state = MutableStateFlow(UiState(language = languageStore.load()))
    val state: StateFlow<UiState> = _state.asStateFlow()
    private var msgId = 1000L

    init {
        // Seed one existing conversation so the inbox is not empty on first look.
        val seeded = SampleData.profiles.first { it.id == "p8" }
        _state.update {
            it.copy(
                matches = listOf(Match(seeded, isNew = false, matchedRes = R.string.matched_days_ago, matchedArg = 3)),
                conversations = mapOf(
                    seeded.id to listOf(
                        Message(1, false, "Hey! Your bike looks like it's seen some miles 🚲", "Mon"),
                        Message(2, true, "It has! Mostly to bakeries though.", "Mon"),
                        Message(3, false, "Respect. Favourite one?", "Mon", read = false),
                    )
                ),
            )
        }
    }

    // --- Auth -------------------------------------------------------------------------------
    suspend fun requestCode(target: String) = repo.requestCode(target)
    suspend fun verifyCode(target: String, code: String): Boolean {
        val ok = repo.verifyCode(target, code)
        if (ok) _state.update { it.copy(signedIn = true) }
        return ok
    }
    suspend fun signInWithEmail(email: String, password: String): Boolean {
        val ok = repo.signInWithEmail(email, password)
        if (ok) _state.update { it.copy(signedIn = true) }
        return ok
    }

    /** Signing in to an existing account skips the profile setup and opens the app with the saved profile. */
    fun finishSignIn() {
        _state.update { it.copy(signedIn = true, onboarded = true) }
        loadDeck()
    }

    fun completeOnboarding(name: String, age: Int, interests: List<String>, details: ProfileDetails) {
        _state.update {
            it.copy(onboarded = true, me = it.me.copy(
                name = name.ifBlank { it.me.name }, age = age, interests = interests.ifEmpty { it.me.interests },
                relationshipGoal = details.relationshipGoal, religion = details.religion,
                countryCode = details.countryCode, region = details.region,
                bio = details.bio.ifBlank { it.me.bio },
                seed = details.photoSeeds.firstOrNull() ?: it.me.seed,
                photoCount = details.photoSeeds.size.coerceAtLeast(1),
                birthDate = details.birthDate,
            ))
        }
        loadDeck()
    }

    fun signOut() { _state.value = UiState(language = _state.value.language) }

    fun setLanguage(lang: AppLanguage) { languageStore.save(lang); _state.update { it.copy(language = lang) } }

    // --- Deck -------------------------------------------------------------------------------
    fun loadDeck() {
        _state.update { it.copy(deck = DeckState.Loading) }
        viewModelScope.launch {
            delay(150)
            if (_state.value.simulateOffline) { delay(600); _state.update { it.copy(deck = DeckState.Error) }; return@launch }
            val seen = _state.value.matches.map { it.profile.id }.toSet()
            val cards = repo.loadDeck(_state.value.settings).filterNot { it.id in seen }
            _state.update { it.copy(deck = DeckState.Ready(cards)) }
        }
    }

    fun swipe(profile: Profile, action: SwipeAction) {
        val s = _state.value
        if (action == SwipeAction.Star && s.stars <= 0) return // Super likes are limited for everyone (not a Tebesa Plus perk)
        _state.update { st ->
            val deck = (st.deck as? DeckState.Ready)?.cards?.filterNot { it.id == profile.id } ?: emptyList()
            st.copy(
                deck = DeckState.Ready(deck),
                lastSwiped = profile to action,
                stars = if (action == SwipeAction.Star) st.stars - 1 else st.stars,
                likesYou = st.likesYou.filterNot { it.id == profile.id },
            )
        }
        viewModelScope.launch {
            if (repo.sendLike(profile, action)) {
                _state.update {
                    it.copy(
                        pendingMatch = profile,
                        matches = listOf(Match(profile, true, R.string.matched_now)) + it.matches,
                        notifications = listOf(AppNotification((it.notifications.maxOfOrNull { n -> n.id } ?: 0) + 1,
                            R.string.notif_match_title, R.string.notif_match_body, "now", AppNotification.Kind.Match, true, bodyArg = profile.name)) + it.notifications,
                    )
                }
            }
        }
    }

    /** Rewind is a Plus feature. Returns false if the user needs to upgrade. */
    fun rewind(): Boolean {
        val s = _state.value
        val last = s.lastSwiped ?: return true
        if (!s.premium) return false
        _state.update {
            val cards = (it.deck as? DeckState.Ready)?.cards ?: emptyList()
            it.copy(deck = DeckState.Ready(listOf(last.first) + cards), lastSwiped = null,
                matches = it.matches.filterNot { m -> m.profile.id == last.first.id && m.isNew })
        }
        return true
    }

    fun dismissMatch() = _state.update { it.copy(pendingMatch = null) }

    // --- Chat -------------------------------------------------------------------------------
    fun openMatch(id: String) = _state.update { st ->
        st.copy(matches = st.matches.map { if (it.profile.id == id) it.copy(isNew = false) else it },
            conversations = st.conversations[id]?.let { msgs -> st.conversations + (id to msgs.map { m -> m.copy(read = true) }) } ?: st.conversations)
    }

    fun send(id: String, text: String) {
        if (text.isBlank()) return
        val mine = Message(++msgId, true, text.trim(), "now")
        _state.update { st ->
            st.copy(conversations = st.conversations + (id to (st.conversations[id].orEmpty() + mine)),
                matches = st.matches.map { if (it.profile.id == id) it.copy(isNew = false) else it })
        }
        viewModelScope.launch {
            delay(900)
            _state.update { it.copy(typing = it.typing + id) }
            delay(1600)
            val reply = Message(++msgId, false, SampleData.autoReplies[(msgId % SampleData.autoReplies.size).toInt()], "now")
            _state.update { st ->
                st.copy(typing = st.typing - id, conversations = st.conversations + (id to (st.conversations[id].orEmpty() + reply)))
            }
        }
    }

    /**
     * Message someone you haven't matched with. Tebesa Plus only, [PRE_MATCH_DAILY] a day.
     * Returns false when the user can't send (not Plus, or out of messages for today).
     */
    fun sendBeforeMatch(id: String, text: String): Boolean {
        val st = _state.value
        if (text.isBlank() || st.isMatched(id)) { send(id, text); return true }
        if (st.preMatchLeft() <= 0) return false
        val today = java.time.LocalDate.now()
        val mine = Message(++msgId, true, text.trim(), "now")
        _state.update {
            it.copy(conversations = it.conversations + (id to (it.conversations[id].orEmpty() + mine)),
                preMatchSent = (if (it.preMatchDay == today) it.preMatchSent else 0) + 1, preMatchDay = today)
        }
        return true
    }

    /** Removes the messages but keeps the match (it moves back to "New matches"). */
    fun deleteChat(id: String) = _state.update { st -> st.copy(conversations = st.conversations - id, typing = st.typing - id) }

    fun unmatch(id: String) = _state.update { st ->
        st.copy(matches = st.matches.filterNot { it.profile.id == id }, conversations = st.conversations - id)
    }

    // --- Settings / premium -----------------------------------------------------------------
    fun updateSettings(transform: (DiscoverySettings) -> DiscoverySettings) = _state.update { it.copy(settings = transform(it.settings)) }
    fun updateNotificationPrefs(transform: (NotificationPrefs) -> NotificationPrefs) = _state.update { it.copy(notificationPrefs = transform(it.notificationPrefs)) }
    fun setSimulateOffline(v: Boolean) = _state.update { it.copy(simulateOffline = v) }
    fun setDarkMode(v: Boolean?) = _state.update { it.copy(darkMode = v) }
    fun activatePremium() = _state.update { it.copy(premium = true) }

    /**
     * Telebirr: the user uploads a receipt and waits for the team to verify it.
     * Demo: verification is simulated after a few seconds. With Supabase, the receipt is uploaded to storage
     * and Plus turns on when an admin approves it.
     */
    fun submitTelebirrReceipt(planId: String, receipt: android.net.Uri) =
        startPending(app.sway.data.PendingPayment(planId, app.sway.data.PayMethod.Telebirr, receipt))

    /**
     * Card (Polar): the user pays on Polar's checkout page, comes back and taps "I've paid".
     * Demo: confirmation is simulated after a few seconds. With Supabase, Polar's webhook tells the server the
     * order is paid and Plus turns on by itself (the user doesn't need to tap anything).
     */
    fun confirmCardPayment(planId: String) = startPending(app.sway.data.PendingPayment(planId, app.sway.data.PayMethod.Card))

    private fun startPending(payment: app.sway.data.PendingPayment) {
        _state.update { it.copy(pendingPayment = payment) }
        viewModelScope.launch {
            delay(8000)
            if (_state.value.pendingPayment != payment) return@launch
            _state.update {
                it.copy(premium = true, pendingPayment = null, notifications = listOf(
                    AppNotification((it.notifications.maxOfOrNull { n -> n.id } ?: 0) + 1, R.string.plus_active_title, R.string.plus_active_body,
                        "now", AppNotification.Kind.System, true)
                ) + it.notifications)
            }
        }
    }
    fun markNotificationsRead() = _state.update { st -> st.copy(notifications = st.notifications.map { it.copy(unread = false) }) }
    fun updateMe(transform: (Profile) -> Profile) = _state.update { it.copy(me = transform(it.me)) }

    // --- Privacy & account ------------------------------------------------------------------
    /** Ghost Mode is a Tebesa Plus feature; returns false when the user needs to upgrade first. */
    fun setGhostMode(on: Boolean): Boolean {
        if (on && !_state.value.premium) return false
        _state.update { it.copy(ghostMode = on) }; return true
    }
    fun setReadReceipts(on: Boolean) = _state.update { it.copy(readReceipts = on) }
    fun setOnlineStatus(on: Boolean) = _state.update { it.copy(onlineStatus = on) }
    fun block(id: String) = _state.update { st ->
        val p = SampleData.profiles.firstOrNull { it.id == id } ?: return@update st
        st.copy(blocked = (st.blocked + p).distinctBy { it.id }, matches = st.matches.filterNot { it.profile.id == id },
            conversations = st.conversations - id, likesYou = st.likesYou.filterNot { it.id == id },
            deck = (st.deck as? DeckState.Ready)?.let { d -> DeckState.Ready(d.cards.filterNot { it.id == id }) } ?: st.deck)
    }
    fun unblock(id: String) = _state.update { st -> st.copy(blocked = st.blocked.filterNot { it.id == id }) }
    suspend fun sendEmailLinkCode(email: String) = repo.requestCode(email)
    suspend fun confirmEmailLink(email: String, code: String): Boolean {
        val ok = repo.verifyCode(email, code)
        if (ok) _state.update { it.copy(linkedEmail = email) }
        return ok
    }
    /** Demo: clears the session. With Supabase this will also delete the account on the server. */
    fun deleteAccount(@Suppress("UNUSED_PARAMETER") reason: String?) = signOut()
}
