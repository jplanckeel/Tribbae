package ui

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DragIndicator
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.MoreHoriz
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import data.Link
import data.LinkCategory
import data.TagEntry
import data.TagSets
import ui.campfire.ButtonKind
import ui.campfire.CampButton
import ui.campfire.CampField
import ui.campfire.CircleIconButton
import ui.campfire.SheetHandle
import ui.campfire.categoryUi
import ui.campfire.CategoryOrder
import ui.campfire.display
import viewmodel.LinkViewModel
import kotlin.math.roundToInt

private val RowHeight = 56.dp

/** Ouvrir les écrans de tags depuis n'importe quel écran (fourni par AppModern). */
class TagNav(
    /** « Tags des recettes » */
    val editor: (LinkCategory) -> Unit = {},
    /** Réglages › La tribu › Tags */
    val sets: () -> Unit = {},
    /** « Les ranger » */
    val queue: () -> Unit = {},
    /** Catégorie filtrée sur un tag (toucher un tag sur une fiche) */
    val category: (LinkCategory, String) -> Unit = { _, _ -> },
)

val LocalTagNav = staticCompositionLocalOf { TagNav() }

/**
 * « Tags des recettes » : renommer (sur toutes les idées de la tribu ; vers un
 * tag qui existe, proposer de les réunir), masquer, réordonner (glisser par la
 * poignée après un appui long, ou actions d'accessibilité), ajouter, et
 * revenir aux tags de départ (menu ⋯). Demande le réseau.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TagSetEditorScreen(category: LinkCategory, vm: LinkViewModel, onBack: () -> Unit) {
    val tagSets by vm.tagSets.collectAsState()
    val links by vm.repository.links.collectAsState()
    val tribe by vm.tribe.collectAsState()
    val cat = categoryUi(category)
    val noun = cat.label.lowercase()
    val nouns = cat.plural.lowercase()
    val list = TagSets.setFor(tagSets, category).tags
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var renaming by remember { mutableStateOf<TagEntry?>(null) }
    var merge by remember { mutableStateOf<Triple<TagEntry, TagEntry, String>?>(null) }
    var menu by remember { mutableStateOf(false) }
    var confirmReset by remember { mutableStateOf(false) }
    var adding by remember { mutableStateOf("") }
    val me = vm.currentUserId()
    val counts = remember(links, category) {
        links.filter { it.category == category }.flatMap { it.tags }.groupingBy { it }.eachCount()
    }
    fun done(err: String?) { busy = false; error = err }
    fun save(next: List<TagEntry>) { busy = true; vm.updateTagSet(category, next, ::done) }
    fun move(from: Int, to: Int) {
        if (to !in list.indices || from == to) return
        val next = list.toMutableList()
        next.add(to, next.removeAt(from))
        save(next)
    }
    fun rename(t: TagEntry, typed: String) {
        val label = TagSets.cleanLabel(typed)
        renaming = null
        if (label.isEmpty() || label == t.label) return
        val existing = list.find { it.key == TagSets.key(label) && it.key != t.key }
        if (existing != null) { merge = Triple(t, existing, label); return }
        busy = true
        vm.renameTag(category, t.key, label, ::done)
    }

    Column(Modifier.fillMaxSize().background(Sable).statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            CircleIconButton(Icons.Outlined.ChevronLeft, "Retour", onBack)
            Text("Tags des $nouns", style = display(24.sp), modifier = Modifier.weight(1f).padding(horizontal = 12.dp), maxLines = 1, overflow = TextOverflow.Ellipsis)
            CircleIconButton(Icons.Outlined.MoreHoriz, "Plus d'options", { menu = !menu })
        }
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, top = 16.dp, bottom = 40.dp).navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (menu) {
                CampButton("Revenir aux tags de départ", { menu = false; confirmReset = true }, Modifier.fillMaxWidth(), kind = ButtonKind.Ghost, height = 48.dp)
            }
            Text("L'ordre est celui des puces à l'ajout et dans les filtres. Masquer un tag le retire des propositions ; les idées le gardent.", fontSize = 13.sp, color = TextSec)
            error?.let { Text(it, fontSize = 13.sp, color = TerracottaDark) }

            // Glisser : appui long sur la poignée, puis déplacer
            val rowPx = with(LocalDensity.current) { RowHeight.toPx() }
            var drag by remember { mutableStateOf<Pair<Int, Float>?>(null) }
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(CardColor).border(1.dp, CardBorder, RoundedCornerShape(20.dp))) {
                list.forEachIndexed { i, t ->
                    val n = counts[t.key] ?: 0
                    val by = when {
                        t.addedBy.isBlank() -> ""
                        t.addedBy == me -> "vous"
                        else -> tribe?.members?.find { it.userId == t.addedBy }?.displayName.orEmpty()
                    }
                    val sub = if (t.hidden) "Masqué" else listOfNotNull(
                        if (n > 0) "$n ${if (n > 1) nouns else noun}" else "Aucune $noun",
                        by.takeIf { it.isNotEmpty() }?.let { "ajouté par $it" },
                    ).joinToString(" · ")
                    val dragging = drag?.first == i
                    val target = drag?.let { (from, dy) -> (from + (dy / rowPx).roundToInt()).coerceIn(list.indices) }
                    if (i > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(if (target == i && !dragging) Terracotta else Sable2))
                    Row(
                        Modifier.fillMaxWidth().heightIn(min = RowHeight)
                            .background(if (dragging) Sable2 else CardColor)
                            .padding(start = 4.dp, end = 6.dp)
                            .semantics {
                                customActions = listOf(
                                    CustomAccessibilityAction("Monter") { move(i, i - 1); true },
                                    CustomAccessibilityAction("Descendre") { move(i, i + 1); true },
                                )
                            },
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(
                            Modifier.size(40.dp, 48.dp).pointerInput(i, list) {
                                detectDragGesturesAfterLongPress(
                                    onDragStart = { drag = i to 0f },
                                    onDrag = { change, amount -> change.consume(); drag = drag?.let { it.first to it.second + amount.y } },
                                    onDragEnd = { val d = drag; drag = null; if (d != null) move(d.first, (d.first + (d.second / rowPx).roundToInt()).coerceIn(list.indices)) },
                                    onDragCancel = { drag = null },
                                )
                            },
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Outlined.DragIndicator, "Déplacer (appui long)", tint = TextMuted, modifier = Modifier.size(20.dp)) }
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
                            Text(t.label, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = if (t.hidden) TextMuted else Ecorce, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(sub, fontSize = 12.sp, color = TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).clickable(enabled = !busy, role = Role.Button, onClickLabel = "Renommer ${t.label}") { renaming = t }, contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.Edit, "Renommer ${t.label}", tint = TextSec, modifier = Modifier.size(18.dp))
                        }
                        Box(
                            Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).clickable(enabled = !busy, role = Role.Switch, onClickLabel = if (t.hidden) "Remontrer" else "Masquer") {
                                save(list.map { if (it.key == t.key) it.copy(hidden = !it.hidden) else it })
                            },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(if (t.hidden) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility, if (t.hidden) "Remontrer ${t.label}" else "Masquer ${t.label}", tint = TextSec, modifier = Modifier.size(18.dp))
                        }
                    }
                }
            }

            Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                CampField("Ajouter un tag", adding, { adding = it }, Modifier.weight(1f), placeholder = "Un tag pour les $nouns…", maxLength = TagSets.MAX_LABEL)
                CampButton("Ajouter", {
                    val label = TagSets.cleanLabel(adding)
                    adding = ""
                    if (label.isNotEmpty()) {
                        val k = TagSets.key(label)
                        val known = list.find { it.key == k }
                        when {
                            known == null -> save(list + TagEntry("", label))
                            known.hidden -> save(list.map { if (it.key == k) it.copy(hidden = false) else it })
                            else -> error = "« ${known.label} » est déjà dans la liste"
                        }
                    }
                }, enabled = !busy && TagSets.cleanLabel(adding).isNotEmpty(), height = 52.dp)
            }
        }
    }

    renaming?.let { t ->
        var typed by remember(t.key) { mutableStateOf(t.label) }
        ModalBottomSheet(onDismissRequest = { renaming = null }, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = SheetColor, dragHandle = { SheetHandle() }) {
            Column(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, bottom = 24.dp).imePadding(), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Text("Renommer « ${t.label} »", style = display(22.sp))
                Text("Le tag change sur toutes les $nouns de la tribu.", fontSize = 14.sp, color = TextSec)
                CampField("Nouveau nom", typed, { typed = it }, maxLength = TagSets.MAX_LABEL)
                CampButton("Renommer", { rename(t, typed) }, Modifier.fillMaxWidth(), kind = ButtonKind.Dark, enabled = TagSets.cleanLabel(typed).isNotEmpty())
            }
        }
    }
    merge?.let { (from, into, label) ->
        ConfirmSheet(
            title = "Réunir « ${from.label} » et « ${into.label} » ?",
            text = "Les $nouns tagguées « ${from.label} » prendront le tag « ${into.label} ».",
            confirmLabel = "Réunir",
            onConfirm = { merge = null; busy = true; vm.renameTag(category, from.key, label, ::done) },
            onDismiss = { merge = null },
        )
    }
    if (confirmReset) {
        ConfirmSheet(
            title = "Revenir aux tags de départ ?",
            text = "La liste des $nouns redevient celle proposée au départ. Les idées gardent leurs tags.",
            confirmLabel = "Revenir",
            onConfirm = { confirmReset = false; busy = true; vm.resetTagSet(category, ::done) },
            onDismiss = { confirmReset = false },
        )
    }
}

/** Réglages › La tribu › Tags : une catégorie à choisir, puis sa liste. */
@Composable
fun TagSetsScreen(vm: LinkViewModel, onBack: () -> Unit, onOpen: (LinkCategory) -> Unit) {
    val tagSets by vm.tagSets.collectAsState()
    Column(Modifier.fillMaxSize().background(Sable).statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            CircleIconButton(Icons.Outlined.ChevronLeft, "Retour", onBack)
            Text("Tags", style = display(24.sp), modifier = Modifier.padding(horizontal = 12.dp))
        }
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp).navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Chaque catégorie a sa liste de tags, la même pour toute la tribu.", fontSize = 13.sp, color = TextSec)
            CategoryOrder.forEach { c ->
                val tags = TagSets.setFor(tagSets, c.category).tags.filter { !it.hidden }
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(CardColor).clickable(role = Role.Button) { onOpen(c.category) }.padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(c.bg), contentAlignment = Alignment.Center) { Icon(c.icon, null, tint = c.tint, modifier = Modifier.size(20.dp)) }
                    Column(Modifier.weight(1f)) {
                        Text(c.plural, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Ecorce)
                        Text(tags.take(5).joinToString(", ") { it.label } + if (tags.size > 5) "…" else "", fontSize = 12.sp, color = TextSec, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Icon(Icons.Outlined.ChevronRight, null, tint = TextMuted, modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

private const val SEEN = "tagsImportSeen"

/**
 * Premier passage après la reprise des anciens tags : « Vos tags sont rangés
 * par catégorie », et « Les ranger » pour les idées encore sans tag.
 */
@Composable
fun TagsImportBanner(vm: LinkViewModel, onQueue: () -> Unit) {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("tribbae_settings", Context.MODE_PRIVATE) }
    var hidden by remember { mutableStateOf(prefs.getBoolean(SEEN, false)) }
    val tagSets by vm.tagSets.collectAsState()
    val links by vm.repository.links.collectAsState()
    val todo = remember(links) { TagSets.untagged(links.filter { vm.isTribeIdea(it) }).size }
    val message = TagSets.importMessage(tagSets, todo)
    if (hidden || message == null) return
    fun close() { hidden = true; prefs.edit().putBoolean(SEEN, true).apply() }
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(SoleilPanel).padding(14.dp),
        verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(CardColor.copy(alpha = 0.8f)), contentAlignment = Alignment.Center) {
            Icon(Icons.Outlined.AutoAwesome, null, tint = TerracottaDark, modifier = Modifier.size(20.dp))
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("Vos tags sont rangés par catégorie", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Ecorce)
            Text(message, fontSize = 12.sp, lineHeight = 17.sp, color = HoneyInk)
            if (todo > 0) {
                Text("Les ranger", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TerracottaDark,
                    modifier = Modifier.padding(top = 4.dp).clickable(role = Role.Button) { close(); onQueue() })
            }
        }
        Box(Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).clickable(role = Role.Button, onClickLabel = "Fermer") { close() }, contentAlignment = Alignment.Center) {
            Icon(Icons.Outlined.Close, "Fermer", tint = TextSec, modifier = Modifier.size(18.dp))
        }
    }
}

/**
 * « Les ranger » : les idées sans tag de la tribu, une par une, avec leurs
 * puces et leurs suggestions déjà cochées. Valider enregistre sur l'appareil,
 * puis l'envoi suit (hors ligne compris).
 */
@Composable
fun TagQueueScreen(vm: LinkViewModel, onBack: () -> Unit) {
    val links by vm.repository.links.collectAsState()
    val tagSets by vm.tagSets.collectAsState()
    // La liste est figée à l'ouverture : une idée rangée ne la décale pas
    val ids = remember {
        TagSets.untagged(links.filter { vm.isTribeIdea(it) }).sortedByDescending { it.createdAt.ifEmpty { it.updatedAt } }.map { it.id }
    }
    var index by rememberSaveable { mutableIntStateOf(0) }
    var saved by rememberSaveable { mutableIntStateOf(0) }
    val link = ids.getOrNull(index)?.let { id -> links.find { it.id == id } }
    Column(Modifier.fillMaxSize().background(Sable).statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            CircleIconButton(Icons.Outlined.ChevronLeft, "Retour", onBack)
            Text("Ranger avec des tags", style = display(22.sp), modifier = Modifier.padding(horizontal = 12.dp))
        }
        if (link == null) {
            Column(Modifier.fillMaxSize().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterVertically)) {
                Icon(Icons.Outlined.Check, null, tint = DoneSolid, modifier = Modifier.size(44.dp))
                Text("C'est rangé !", style = display(22.sp))
                Text(if (saved > 0) "$saved idée${if (saved > 1) "s" else ""} avec des tags." else "Rien n'a changé.", fontSize = 14.sp, color = TextSec)
                CampButton("Fermer", onBack, kind = ButtonKind.Dark)
            }
        } else {
            QueueItem(link, "${index + 1} sur ${ids.size}", vm, tagSets, links) { didSave ->
                if (didSave) saved++
                index++
            }
        }
    }
}

@Composable
private fun QueueItem(link: Link, position: String, vm: LinkViewModel, tagSets: List<data.TagSet>, links: List<Link>, onNext: (Boolean) -> Unit) {
    key(link.id) {
        val cat = categoryUi(link.category)
        var tags by remember { mutableStateOf(emptyList<String>()) }
        var touched by remember { mutableStateOf(false) }
        val suggested = rememberTagSuggestions(vm, link.category, link.title, link.description)
        val shown = TagSets.withSuggested(tags, suggested, touched)
        Column(Modifier.fillMaxSize().padding(20.dp).navigationBarsPadding(), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text(position.uppercase(), fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.6.sp, color = TextSec)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(cat.bg), contentAlignment = Alignment.Center) { Icon(cat.icon, null, tint = cat.tint, modifier = Modifier.size(22.dp)) }
                Column {
                    Text(link.title, fontSize = 17.sp, fontWeight = FontWeight.Bold, color = Ecorce, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text(cat.label, fontSize = 12.sp, color = TextSec)
                }
            }
            TagPicker(link.category, shown, { touched = true; tags = it }, tagSets, links, suggested)
            Spacer(Modifier.weight(1f))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                CampButton("Passer", { onNext(false) }, Modifier.weight(1f), kind = ButtonKind.Ghost)
                CampButton("Valider", {
                    if (shown.isEmpty()) onNext(false) else { vm.setLinkTags(link, shown); onNext(true) }
                }, Modifier.weight(1f), kind = ButtonKind.Dark, icon = Icons.Outlined.Check)
            }
        }
    }
}
