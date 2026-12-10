package app.sway.data

/** Fictional people for the offline demo build. Replace with a backend source later. */
object SampleData {
    val interestsCatalog = listOf(
        "Hiking", "Coffee", "Live music", "Climbing", "Cooking", "Film photography", "Board games",
        "Yoga", "Cycling", "Travel", "Jazz", "Running", "Museums", "Gardening", "Pottery",
        "Sci-fi", "Dogs", "Cats", "Karaoke", "Swimming", "Baking", "Podcasts", "Poetry", "Surfing",
    )

    val profiles = listOf(
        Profile("p1", "Maya", 27, "Product designer", "Delft University", 3,
            "Weekend pottery, weekday spreadsheets. Looking for someone to split dumplings with.",
            listOf("Pottery", "Coffee", "Travel", "Film photography"),
            listOf("A perfect Sunday" to "Flea market, a long lunch, then a nap I won't apologise for.",
                "I'm weirdly good at" to "Parallel parking on the first try."),
            4, 11, verified = true, heightCm = 168, pronouns = "she/her"),
        Profile("p2", "Jonas", 30, "Sound engineer", null, 6,
            "Mostly found behind a mixing desk. Will make you a playlist whether you want one or not.",
            listOf("Live music", "Jazz", "Cycling", "Cooking"),
            listOf("Green flag I look for" to "You clap when the plane lands. Ironically. Mostly."),
            3, 23, heightCm = 184),
        Profile("p3", "Amara", 25, "Marine biologist", "University of Lisbon", 12,
            "I talk to octopuses professionally. Ask me about cephalopod intelligence at your own risk.",
            listOf("Surfing", "Swimming", "Sci-fi", "Podcasts"),
            listOf("Two truths and a lie" to "I've been bitten by a crab, a seal, and a goose."),
            5, 37, verified = true, likesYou = true, pronouns = "she/her"),
        Profile("p4", "Theo", 29, "Primary school teacher", null, 2,
            "Professional dinosaur fact-checker. Amateur sourdough guy.",
            listOf("Baking", "Board games", "Dogs", "Running"),
            listOf("My simple pleasures" to "First coffee, a crossword I can actually finish, my dog's sigh."),
            3, 41, heightCm = 179, likesYou = true),
        Profile("p5", "Lena", 31, "Architect", "ETH Zurich", 8,
            "I like buildings with good light and people with good stories.",
            listOf("Museums", "Climbing", "Coffee", "Travel"),
            listOf("Let's debate" to "Brutalism is cosy, actually."),
            4, 53, verified = true, lookingFor = "Long-term, open to short"),
        Profile("p6", "Ravi", 28, "Data scientist", "IIT Bombay", 5,
            "Spends weekends on a bike and weeknights losing at chess online.",
            listOf("Cycling", "Board games", "Cooking", "Sci-fi"),
            listOf("Together we could" to "Find the best biryani in the city. Spreadsheet included."),
            3, 67, heightCm = 176, likesYou = true),
        Profile("p7", "Sofia", 26, "Nurse", null, 9,
            "Night shifts, bright mornings. Big fan of karaoke and bad puns.",
            listOf("Karaoke", "Yoga", "Cats", "Baking"),
            listOf("The way to win me over" to "Bring snacks. Any snacks. Seriously."),
            4, 79, pronouns = "she/her"),
        Profile("p8", "Elliot", 33, "Carpenter", null, 15,
            "I build tables and occasionally the courage to text first.",
            listOf("Gardening", "Hiking", "Dogs", "Poetry"),
            listOf("I'm looking for" to "Someone who likes slow mornings and long walks."),
            3, 83, verified = true, heightCm = 188),
        Profile("p9", "Noor", 27, "Journalist", "SOAS", 4,
            "Curious about everything. Will ask follow-up questions.",
            listOf("Podcasts", "Travel", "Running", "Museums"),
            listOf("Best travel story" to "Missed a train in Georgia, ended up at a wedding."),
            5, 97, likesYou = true),
        Profile("p10", "Kai", 24, "Barista & illustrator", null, 1,
            "I'll draw you as a frog. It's a compliment.",
            listOf("Coffee", "Film photography", "Sci-fi", "Cats"),
            listOf("Unusual skill" to "Latte art shaped like your pet."),
            3, 101, pronouns = "they/them"),
    )

    val me = Profile("me", "Alex", 28, "UX researcher", "University of Leeds", 0,
        "Into slow travel, fast bikes and honest conversation.",
        listOf("Cycling", "Coffee", "Hiking", "Board games"),
        listOf("A perfect Sunday" to "Long ride, longer brunch."),
        4, 5, verified = false)

    val plans = listOf(
        Plan("day", 1, app.sway.R.string.unit_day, app.sway.R.string.plan_day, 100, null, "$3", PaymentConfig.POLAR_DAY, cardRenews = false),
        Plan("week", 7, app.sway.R.string.unit_week, app.sway.R.string.plan_week, 500, app.sway.R.string.most_popular, "$10", PaymentConfig.POLAR_WEEK, cardRenews = true),
        Plan("month", 30, app.sway.R.string.unit_month, app.sway.R.string.plan_month, 1500, app.sway.R.string.best_value, "$24.80", PaymentConfig.POLAR_MONTH, cardRenews = true),
    )

    val autoReplies = listOf(
        "Haha, that's a great opener 😄",
        "Okay you have my attention. What's your go-to weekend plan?",
        "I was hoping you'd message!",
        "Tell me something you're weirdly passionate about.",
        "Coffee or a walk sometime this week?",
    )
}
