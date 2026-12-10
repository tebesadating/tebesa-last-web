package app.sway.data

data class Profile(
    val id: String,
    val name: String,
    val age: Int,
    val job: String,
    val school: String?,
    val distanceKm: Int,
    val bio: String,
    val interests: List<String>,
    val prompts: List<Pair<String, String>>,
    val photoCount: Int,
    val seed: Int,
    val verified: Boolean = false,
    val lookingFor: String = "Something long-term",
    val heightCm: Int? = null,
    val pronouns: String? = null,
    val likesYou: Boolean = false,
    // Codes from ProfileOptions.kt (RelationshipGoal, Religion, Countries, EthiopiaRegion)
    val relationshipGoal: String? = null,
    val religion: String? = null,
    val countryCode: String? = null,
    val region: String? = null,
    val birthDate: java.time.LocalDate? = null,
)

/** Answers from the "Complete your profile" onboarding step. */
data class ProfileDetails(
    val relationshipGoal: String, val religion: String, val countryCode: String, val region: String?,
    val bio: String, val photoSeeds: List<Int>, val birthDate: java.time.LocalDate? = null,
)

/** Whole years between [birth] and today. */
fun ageFrom(birth: java.time.LocalDate): Int = java.time.Period.between(birth, java.time.LocalDate.now()).years

data class Message(
    val id: Long,
    val fromMe: Boolean,
    val text: String,
    val timeLabel: String,
    val read: Boolean = true,
)

data class Match(
    val profile: Profile,
    val isNew: Boolean,
    val matchedRes: Int,
    val matchedArg: Int? = null,
)

data class AppNotification(
    val id: Int,
    val titleRes: Int,
    val bodyRes: Int,
    val timeLabel: String,
    val kind: Kind,
    val unread: Boolean,
    val titleArg: Any? = null,
    val bodyArg: Any? = null,
) {
    enum class Kind { Match, Like, Message, System }
}

enum class ShowMe(val labelRes: Int) { Women(app.sway.R.string.show_women), Men(app.sway.R.string.show_men), Everyone(app.sway.R.string.show_everyone) }

data class DiscoverySettings(
    val maxDistanceKm: Float = 40f,
    val ageMin: Float = 22f,
    val ageMax: Float = 36f,
    val showMe: ShowMe = ShowMe.Everyone,
    val global: Boolean = false,          // Location reach: false = Ethiopia, true = Worldwide
    val onlyVerified: Boolean = false,
    val region: String? = null,           // EthiopiaRegion code, null = all regions
    val religions: Set<String> = emptySet(), // Religion codes, empty = every religion
)

data class NotificationPrefs(
    val matches: Boolean = true,
    val messages: Boolean = true,
    val likes: Boolean = true,
    val tips: Boolean = false,
)

/** Payment details. Change them here only. */
object PaymentConfig {
    const val TELEBIRR_NUMBER = "0981151541"
    const val TELEGRAM_SUPPORT = "@tebesaadmin"

    // Polar checkout links (card payments in US dollars). One product per plan.
    const val POLAR_DAY = "https://buy.polar.sh/polar_cl_uQ1O6soxsafjzgIDhz1EquPj7JTMPgORRC2RA16EYBQ"
    const val POLAR_WEEK = "https://buy.polar.sh/polar_cl_aJMe3qOS2kMoC4sk1PWqpO2JXnuTYN3xcG7ya2gDWGq"
    const val POLAR_MONTH = "https://buy.polar.sh/polar_cl_OJbCPA7jwwQAHmV6lhZ4rl5nzp97XitbgQqTq0CKLWF"
}

enum class PayMethod { Telebirr, Card }

/**
 * A payment waiting to be confirmed. Telebirr has a [receipt] the team checks; a card payment through Polar has none
 * (Polar tells the server when it is paid).
 */
data class PendingPayment(
    val planId: String, val method: PayMethod, val receipt: android.net.Uri? = null,
    val submittedAt: Long = System.currentTimeMillis(),
)

/**
 * A Tebesa Plus pass of [days] days. Birr via Telebirr (one-time); US dollars by card through Polar ([polarUrl]).
 * Weekly and monthly card plans renew automatically ([cardRenews]); the daily plan does not.
 */
data class Plan(
    val id: String, val days: Int, val unitRes: Int, val periodRes: Int, val priceBirr: Int, val badgeRes: Int?,
    val priceUsd: String, val polarUrl: String, val cardRenews: Boolean,
)

enum class SwipeAction { Like, Pass, Star }
