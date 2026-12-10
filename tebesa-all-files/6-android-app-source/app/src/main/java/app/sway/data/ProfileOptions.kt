package app.sway.data

import app.sway.R
import java.util.Locale

/**
 * Choices on the "Complete your profile" step. Each option has a stable [code] (what gets saved,
 * e.g. to Supabase) and a string resource for the label shown in the user's language.
 */
enum class RelationshipGoal(val code: String, val emoji: String, val labelRes: Int) {
    LongTerm("long_term", "💞", R.string.goal_long_term),
    LongOpenShort("long_term_open_short", "😍", R.string.goal_long_open_short),
    ShortOpenLong("short_term_open_long", "🥂", R.string.goal_short_open_long),
    ShortFun("short_term_fun", "🎉", R.string.goal_short_fun),
    NewFriends("new_friends", "👋", R.string.goal_new_friends),
    FiguringOut("figuring_out", "🤔", R.string.goal_figuring_out);
    companion object { fun fromCode(c: String?) = entries.firstOrNull { it.code == c } }
}

enum class Religion(val code: String, val labelRes: Int) {
    Orthodox("ethiopian_orthodox", R.string.rel_orthodox),
    Protestant("protestant", R.string.rel_protestant),
    Catholic("catholic", R.string.rel_catholic),
    Muslim("muslim", R.string.rel_muslim),
    Adventist("seventh_day_adventist", R.string.rel_adventist),
    JehovahsWitness("jehovahs_witness", R.string.rel_jehovah),
    OtherChristian("other_christian", R.string.rel_other_christian),
    Traditional("traditional", R.string.rel_traditional),
    None("none", R.string.rel_none),
    PreferNotToSay("prefer_not_to_say", R.string.rel_prefer_not);
    companion object { fun fromCode(c: String?) = entries.firstOrNull { it.code == c } }
}

/** Ethiopia's regional states and chartered cities, shown only when the country is Ethiopia. */
enum class EthiopiaRegion(val code: String, val labelRes: Int) {
    AddisAbaba("addis_ababa", R.string.reg_addis_ababa),
    Afar("afar", R.string.reg_afar),
    Amhara("amhara", R.string.reg_amhara),
    BenishangulGumuz("benishangul_gumuz", R.string.reg_benishangul),
    CentralEthiopia("central_ethiopia", R.string.reg_central),
    DireDawa("dire_dawa", R.string.reg_dire_dawa),
    Gambela("gambela", R.string.reg_gambela),
    Harari("harari", R.string.reg_harari),
    Oromia("oromia", R.string.reg_oromia),
    Sidama("sidama", R.string.reg_sidama),
    Somali("somali", R.string.reg_somali),
    SouthEthiopia("south_ethiopia", R.string.reg_south),
    SouthWestEthiopia("south_west_ethiopia", R.string.reg_south_west),
    Tigray("tigray", R.string.reg_tigray);
    companion object { fun fromCode(c: String?) = entries.firstOrNull { it.code == c } }
}

/**
 * How well [other] fits [me], 55–99%. Shared interests count most, then the same relationship goal,
 * religion and place, then similar age and short distance. With Supabase this can move to the server.
 */
fun matchPercent(me: Profile, other: Profile): Int {
    var score = 52
    score += 9 * me.interests.intersect(other.interests.toSet()).size.coerceAtMost(3)
    if (me.relationshipGoal != null && me.relationshipGoal == other.relationshipGoal) score += 10
    if (me.religion != null && me.religion == other.religion) score += 8
    if (me.region != null && me.region == other.region) score += 6
    else if (me.countryCode != null && me.countryCode == other.countryCode) score += 3
    val ageGap = kotlin.math.abs(me.age - other.age)
    score += when { ageGap <= 3 -> 6; ageGap <= 6 -> 3; else -> 0 }
    if (other.distanceKm <= 5) score += 4
    score += kotlin.math.abs(other.id.hashCode()) % 7 // small stable spread so scores aren't all equal
    return score.coerceIn(55, 99)
}

object Countries {
    const val ETHIOPIA = "ET"

    /** ISO 3166 codes of the 193 UN member states plus the Holy See and Palestine. */
    val codes = listOf(
        "AF", "AL", "DZ", "AD", "AO", "AG", "AR", "AM", "AU", "AT", "AZ", "BS", "BH", "BD", "BB", "BY", "BE", "BZ", "BJ", "BT",
        "BO", "BA", "BW", "BR", "BN", "BG", "BF", "BI", "CV", "KH", "CM", "CA", "CF", "TD", "CL", "CN", "CO", "KM", "CG", "CD",
        "CR", "CI", "HR", "CU", "CY", "CZ", "DK", "DJ", "DM", "DO", "EC", "EG", "SV", "GQ", "ER", "EE", "SZ", "ET", "FJ", "FI",
        "FR", "GA", "GM", "GE", "DE", "GH", "GR", "GD", "GT", "GN", "GW", "GY", "HT", "VA", "HN", "HU", "IS", "IN", "ID", "IR",
        "IQ", "IE", "IL", "IT", "JM", "JP", "JO", "KZ", "KE", "KI", "KW", "KG", "LA", "LV", "LB", "LS", "LR", "LY", "LI", "LT",
        "LU", "MG", "MW", "MY", "MV", "ML", "MT", "MH", "MR", "MU", "MX", "FM", "MD", "MC", "MN", "ME", "MA", "MZ", "MM", "NA",
        "NR", "NP", "NL", "NZ", "NI", "NE", "NG", "KP", "MK", "NO", "OM", "PK", "PW", "PS", "PA", "PG", "PY", "PE", "PH", "PL",
        "PT", "QA", "RO", "RU", "RW", "KN", "LC", "VC", "WS", "SM", "ST", "SA", "SN", "RS", "SC", "SL", "SG", "SK", "SI", "SB",
        "SO", "ZA", "KR", "SS", "ES", "LK", "SD", "SR", "SE", "CH", "SY", "TJ", "TZ", "TH", "TL", "TG", "TO", "TT", "TN", "TR",
        "TM", "TV", "UG", "UA", "AE", "GB", "US", "UY", "UZ", "VU", "VE", "VN", "YE", "ZM", "ZW",
    )

    /** Country name in the given language (falls back to English where the system has no translation). */
    fun name(code: String, locale: Locale): String =
        Locale("", code).getDisplayCountry(locale).ifBlank { Locale("", code).getDisplayCountry(Locale.ENGLISH) }

    /** Flag emoji built from the two-letter code. */
    fun flag(code: String): String = code.uppercase().map { Character.toChars(0x1F1E6 + (it - 'A')).concatToString() }.joinToString("")

    /** Ethiopia first, then every other country sorted by its name in the user's language. */
    fun ordered(locale: Locale): List<String> {
        val collator = java.text.Collator.getInstance(locale)
        return listOf(ETHIOPIA) + codes.filter { it != ETHIOPIA }.sortedWith { a, b -> collator.compare(name(a, locale), name(b, locale)) }
    }
}
