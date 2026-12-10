package app.sway.data

import kotlinx.coroutines.delay

/**
 * Data access boundary. The app ships with [DemoRepository] (offline, in-memory).
 * Swap in a network/database implementation without touching UI code.
 */
interface SwayRepository {
    /** Sends a 6-digit code to an email address or a Telegram "@username". */
    suspend fun requestCode(target: String): Boolean
    suspend fun verifyCode(target: String, code: String): Boolean
    suspend fun signInWithEmail(email: String, password: String): Boolean
    suspend fun loadDeck(settings: DiscoverySettings): List<Profile>
    suspend fun loadMe(): Profile
    suspend fun sendLike(profile: Profile, action: SwipeAction): Boolean // true = it's a match
}

class DemoRepository : SwayRepository {
    // Demo: no real email or Telegram messages are sent; any 6-digit code and any 6+ character password work.
    override suspend fun requestCode(target: String): Boolean { delay(600); return target.isNotBlank() }
    override suspend fun verifyCode(target: String, code: String): Boolean { delay(700); return code.length == 6 }
    override suspend fun signInWithEmail(email: String, password: String): Boolean { delay(700); return password.length >= 6 }
    override suspend fun loadDeck(settings: DiscoverySettings): List<Profile> {
        delay(900)
        return SampleData.profiles.filter {
            (settings.global || it.distanceKm <= settings.maxDistanceKm) &&
                it.age in settings.ageMin.toInt()..settings.ageMax.toInt() &&
                (!settings.onlyVerified || it.verified)
        }
    }
    override suspend fun loadMe(): Profile = SampleData.me
    override suspend fun sendLike(profile: Profile, action: SwipeAction): Boolean =
        action != SwipeAction.Pass && (profile.likesYou || action == SwipeAction.Star)
}
