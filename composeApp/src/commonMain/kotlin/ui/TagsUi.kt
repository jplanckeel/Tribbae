package ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import data.Link
import data.LinkCategory
import data.TagChip
import data.TagSet
import data.TagSets
import kotlinx.coroutines.delay
import ui.campfire.ButtonKind
import ui.campfire.CampButton
import ui.campfire.SheetHandle
import ui.campfire.categoryUi
import ui.campfire.dashedBorder
import viewmodel.LinkViewModel

// Tags par catégorie (maquette « Tags par catégorie ») : une liste toute prête
// par catégorie, un toucher pour poser, un toucher pour filtrer. Pas de « # ».
// Mêmes règles que le web (frontend/src/components/Tags.tsx), logique dans data/TagSets.kt.

/** Au plus 10 tags par idée (limite du serveur). */
private const val MAX_TAGS = 10
/** Puces montrées avant « + n » à l'ajout. */
private const val FIRST_CHIPS = 8

private val ChipShape = RoundedCornerShape(12.dp)

/**
 * Suggestions du serveur (deux au plus) d'après le titre et la description,
 * relancées quand ils changent ; rien hors ligne ou sans titre.
 */
@Composable
fun rememberTagSuggestions(vm: LinkViewModel, category: LinkCategory, title: String, description: String, enabled: Boolean = true): List<String> {
    val state = produceState(emptyList<String>(), category, title, description, enabled) {
        if (!enabled || title.isBlank()) {
            value = emptyList()
            return@produceState
        }
        delay(400)
        value = vm.suggestTags(category, title, description)
    }
    return state.value
}

@Composable
private fun Chip(
    label: String,
    on: Boolean,
    onClick: () -> Unit,
    ink: Color,
    count: Int? = null,
    sparkle: Boolean = false,
    square: Color? = null,
) {
    Row(
        Modifier
            .height(36.dp)
            .clip(ChipShape)
            .then(if (on) Modifier.background(ink) else Modifier.background(CardColor).border(1.5.dp, Line, ChipShape))
            .clickable(role = Role.Checkbox, onClickLabel = if (on) "Décocher" else "Cocher", onClick = onClick)
            .padding(start = if (on) 8.dp else 12.dp, end = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        val fg = if (on) OnSolid else Ecorce
        if (on) Icon(Icons.Outlined.Check, null, tint = fg, modifier = Modifier.size(15.dp))
        if (square != null && !on) Box(Modifier.size(8.dp).clip(RoundedCornerShape(2.dp)).background(square))
        Text(label, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = fg, maxLines = 1)
        if (count != null && !on) Text(count.toString(), fontSize = 13.sp, color = fg.copy(alpha = 0.65f))
        if (sparkle && on) Icon(Icons.Outlined.AutoAwesome, "suggéré", tint = fg, modifier = Modifier.size(12.dp))
    }
}

/**
 * Bloc de puces pour poser des tags : à l'ajout, dans le formulaire complet,
 * depuis la fiche et pour ranger les idées anciennes. [value] mêle des clés et,
 * pour « Autre », des libellés tapés (le serveur les normalise et les ajoute à
 * la liste de la tribu ; LinkRepository.seeTags le fait aussitôt ici).
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TagPicker(
    category: LinkCategory,
    value: List<String>,
    onChange: (List<String>) -> Unit,
    tagSets: List<TagSet>,
    links: List<Link>,
    suggested: List<String> = emptyList(),
    framed: Boolean = true,
) {
    val cat = categoryUi(category)
    val set = TagSets.setFor(tagSets, category)
    val keys = value.map { TagSets.key(it) }
    var all by remember { mutableStateOf(false) }
    var other by remember { mutableStateOf<String?>(null) }
    val chips = TagSets.picker(set, links, keys)
    val shown = if (all) chips else chips.filterIndexed { i, t -> i < FIRST_CHIPS || t.key in keys }
    fun label(k: String) = set.tags.find { it.key == k }?.label ?: value.find { TagSets.key(it) == k } ?: k.replace("-", " ")
    fun toggle(k: String) {
        if (k !in keys && keys.size >= MAX_TAGS) return
        onChange(TagSets.toggle(keys, k).map { key -> value.find { TagSets.key(it) == key } ?: key })
    }
    fun addOther() {
        val text = other.orEmpty().trim()
        other = null
        val k = TagSets.otherKey(text)
        if (k.isEmpty() || k in keys || keys.size >= MAX_TAGS) return
        onChange(value + if (set.tags.any { it.key == k }) k else TagSets.cleanLabel(text))
    }
    val sparkled = suggested.filter { it in keys }

    Column(
        if (framed) Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(CardColor).border(1.dp, CardBorder, RoundedCornerShape(20.dp)).padding(14.dp)
        else Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("Tags", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Ecorce)
            Text(" · ${cat.label}", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = cat.ink, modifier = Modifier.weight(1f))
            Text(if (keys.isEmpty()) "Aucun" else "${keys.size} choisi${if (keys.size > 1) "s" else ""}", fontSize = 12.sp, color = TextMuted)
        }
        if (sparkled.isNotEmpty()) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                Icon(Icons.Outlined.AutoAwesome, null, tint = Terracotta, modifier = Modifier.size(13.dp))
                Text("Suggérés d'après le titre, déjà cochés.", fontSize = 12.sp, color = TextSec)
            }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            shown.forEach { t ->
                val on = t.key in keys
                Chip(if (on) label(t.key) else t.label, on, { toggle(t.key) }, cat.ink, sparkle = t.key in suggested)
            }
            if (!all && chips.size > shown.size) {
                Chip("+${chips.size - shown.size}", false, { all = true }, cat.ink)
            }
            if (other == null) {
                Row(
                    Modifier.height(36.dp).clip(ChipShape).dashedBorder(Dash, 12.dp).clickable(role = Role.Button) { other = "" }.padding(start = 8.dp, end = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(Icons.Outlined.Add, null, tint = TerracottaDark, modifier = Modifier.size(15.dp))
                    Text("Autre", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TerracottaDark)
                }
            } else {
                val focus = remember { FocusRequester() }
                var focused by remember { mutableStateOf(false) }
                LaunchedEffect(Unit) { focus.requestFocus() }
                Box(Modifier.height(36.dp).widthIn(min = 140.dp).dashedBorder(Dash, 12.dp).padding(horizontal = 10.dp), contentAlignment = Alignment.CenterStart) {
                    BasicTextField(
                        value = other.orEmpty(),
                        onValueChange = { if (it.length <= TagSets.MAX_LABEL) other = it },
                        singleLine = true,
                        textStyle = TextStyle(fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Ecorce),
                        cursorBrush = SolidColor(Terracotta),
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = { addOther() }),
                        modifier = Modifier.focusRequester(focus).semantics { contentDescription = "Nouveau tag" }
                            .onFocusChanged { if (focused && !it.isFocused) addOther(); focused = it.isFocused },
                        decorationBox = { inner ->
                            if (other.isNullOrEmpty()) Text("saint-martin…", fontSize = 13.sp, color = TextMuted)
                            inner()
                        },
                    )
                }
            }
        }
    }
}

/**
 * Ligne de tags d'une catégorie ou d'un dossier : « Toutes », les tags présents
 * avec leur nombre, le crayon. Plusieurs tags = les idées qui les ont tous.
 */
@Composable
fun TagFilterRow(
    result: TagSets.Filter,
    onToggle: (TagChip) -> Unit,
    onClear: () -> Unit,
    noun: Pair<String, String>,
    allLabel: String = "Toutes",
    onEdit: (() -> Unit)? = null,
) {
    if (result.chips.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            val none = result.active.isEmpty()
            Box(
                Modifier.height(36.dp).clip(ChipShape)
                    .then(if (none) Modifier.background(Ecorce) else Modifier.background(CardColor).border(1.5.dp, Line, ChipShape))
                    .clickable(role = Role.Button, onClick = onClear).padding(horizontal = 12.dp),
                contentAlignment = Alignment.Center,
            ) { Text(allLabel, fontSize = 13.sp, fontWeight = if (none) FontWeight.Bold else FontWeight.SemiBold, color = if (none) Sable else Ecorce) }
            result.chips.forEach { c ->
                val cat = categoryUi(c.category)
                Chip(c.label, c.active, { onToggle(c) }, cat.ink, count = c.count, square = if (result.mixed) cat.tint else null)
            }
            if (onEdit != null) {
                Box(
                    Modifier.size(36.dp).clip(ChipShape).background(Sable2).clickable(role = Role.Button, onClickLabel = "Modifier les tags", onClick = onEdit),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.Edit, "Modifier les tags", tint = TextSec, modifier = Modifier.size(17.dp)) }
            }
        }
        val on = result.chips.filter { it.active }
        if (on.isNotEmpty()) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                val n = result.links.size
                Text(
                    "$n ${if (n > 1) noun.second else noun.first} ${on.joinToString(" + ") { it.label }}",
                    fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Ecorce, modifier = Modifier.weight(1f),
                    maxLines = 1, overflow = TextOverflow.Ellipsis,
                )
                Text("Effacer", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TerracottaDark, modifier = Modifier.clickable(role = Role.Button, onClick = onClear).padding(4.dp))
            }
        }
    }
}

/**
 * Tags d'une idée sur sa fiche. Pour une idée de la tribu, un toucher ouvre la
 * catégorie filtrée sur ce tag ; [onEdit] ouvre la feuille de puces.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun IdeaTagsCard(link: Link, tagSets: List<TagSet>, onTag: ((String) -> Unit)?, onEdit: (() -> Unit)?) {
    val keys = link.tags.map { TagSets.key(it) }.filter { it.isNotEmpty() }.distinct()
    if (keys.isEmpty() && onEdit == null) return
    val cat = categoryUi(link.category)
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(CardColor).border(1.dp, CardBorder, RoundedCornerShape(20.dp)).padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("Tags", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Ecorce, modifier = Modifier.weight(1f))
            if (onEdit != null) {
                Row(Modifier.clip(RoundedCornerShape(8.dp)).clickable(role = Role.Button, onClick = onEdit).padding(4.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    Icon(Icons.Outlined.Edit, null, tint = TerracottaDark, modifier = Modifier.size(14.dp))
                    Text(if (keys.isEmpty()) "Ajouter" else "Modifier", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TerracottaDark)
                }
            }
        }
        if (keys.isEmpty()) {
            Text("Des tags pour la retrouver d'un geste dans les ${cat.plural.lowercase()}.", fontSize = 13.sp, color = TextSec)
        } else {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                keys.forEach { k ->
                    Text(
                        TagSets.label(tagSets, link.category, k), fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = cat.ink,
                        modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(cat.bg)
                            .then(if (onTag != null) Modifier.clickable(role = Role.Button) { onTag(k) } else Modifier)
                            .padding(horizontal = 11.dp, vertical = 6.dp),
                    )
                }
            }
        }
    }
}

/**
 * Feuille « Tags » d'une idée : la même liste de puces qu'à l'ajout (depuis la
 * fiche, ou appui long sur une vignette pour ranger vite une idée ancienne).
 * Enregistré sur l'appareil puis envoyé (LinkViewModel.setLinkTags).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun IdeaTagsSheet(link: Link, vm: LinkViewModel, onDismiss: () -> Unit) {
    val tagSets by vm.tagSets.collectAsState()
    val links by vm.repository.links.collectAsState()
    var tags by remember(link.id) { mutableStateOf(link.tags) }
    var touched by remember(link.id) { mutableStateOf(link.tags.isNotEmpty()) }
    val suggested = rememberTagSuggestions(vm, link.category, link.title, link.description, enabled = link.tags.isEmpty())
    val shown = TagSets.withSuggested(tags, suggested, touched)
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = SheetColor,
        dragHandle = { SheetHandle() },
    ) {
        Column(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Text("Tags", style = ui.campfire.display(24.sp))
            Text(link.title, fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = TextSec, maxLines = 1, overflow = TextOverflow.Ellipsis)
            TagPicker(link.category, shown, { touched = true; tags = it }, tagSets, links, suggested, framed = false)
            CampButton("Enregistrer", {
                vm.setLinkTags(link, shown)
                onDismiss()
            }, Modifier.fillMaxWidth(), kind = ButtonKind.Dark)
        }
    }
}
