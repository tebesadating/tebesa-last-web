package app.sway.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.sway.ui.theme.LocalSwayExtras

/** Emoji categories: the tab shows the first emoji of each list. */
private val EmojiCategories: List<List<String>> = listOf(
    // Smileys
    "😀 😃 😄 😁 😆 😅 😂 🤣 😊 🙂 😉 😍 🥰 😘 😗 😙 😚 😋 😛 😜 🤪 😝 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 😴 😷 🤒 🥳 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😢 😭 😱 😤 😡 🥱 😇".split(" "),
    // Love
    "❤️ 🧡 💛 💚 💙 💜 🤎 🖤 🤍 💕 💞 💓 💗 💖 💘 💝 💟 ❣️ 💌 💋 😻 💑 💏 🌹 💐 🥀 🌷 🎁 💍 ✨".split(" "),
    // Gestures
    "👋 🤚 🖐️ ✋ 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🙏 💪 🫶".split(" "),
    // Food & drink
    "☕ 🍵 🧃 🥤 🍹 🍷 🥂 🍻 🍕 🍔 🍟 🌭 🥪 🌮 🍝 🍜 🍣 🍩 🍪 🎂 🍰 🧁 🍫 🍿 🍓 🍉 🍌 🍍 🥭 🥑".split(" "),
    // Activities & travel
    "⚽ 🏀 🏐 🎾 🏃 🚴 🏊 🧘 🎮 🎲 🎨 🎬 🎤 🎧 🎸 🎹 📚 ✈️ 🚗 🚲 🏖️ ⛰️ 🏕️ 🌍 📸 🎉 🎊 🎈 🕺 💃".split(" "),
    // Nature
    "☀️ 🌤️ 🌙 ⭐ 🌈 ☁️ 🌧️ ⛈️ ❄️ 🔥 💧 🌊 🌸 🌼 🌻 🌺 🍀 🌿 🌵 🌴 🐶 🐱 🐰 🦊 🐻 🐼 🦁 🐵 🦋 🐝".split(" "),
)

@Composable
fun EmojiPanel(onEmoji: (String) -> Unit, modifier: Modifier = Modifier) {
    var tab by rememberSaveable { mutableIntStateOf(0) }
    Column(modifier.fillMaxWidth().height(300.dp).background(MaterialTheme.colorScheme.surface)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
            EmojiCategories.forEachIndexed { i, list ->
                Box(
                    Modifier.clip(RoundedCornerShape(14.dp))
                        .background(if (i == tab) MaterialTheme.colorScheme.primary.copy(alpha = 0.12f) else Color.Transparent)
                        .clickable { tab = i }.padding(horizontal = 12.dp, vertical = 6.dp),
                    contentAlignment = Alignment.Center,
                ) { Text(list.first(), fontSize = 20.sp) }
            }
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(LocalSwayExtras.current.line))
        LazyVerticalGrid(GridCells.Fixed(8), contentPadding = PaddingValues(8.dp)) {
            items(EmojiCategories[tab]) { e ->
                Box(Modifier.aspectRatio(1f).clip(CircleShape).clickable { onEmoji(e) }, contentAlignment = Alignment.Center) {
                    Text(e, fontSize = 26.sp)
                }
            }
        }
    }
}
