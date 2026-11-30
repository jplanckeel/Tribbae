package ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import data.Folder
import data.Link
import data.LinkCategory
import ui.campfire.*

/** « Mes idées » : dossiers, idées aimées et tags de la tribu. */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun MyIdeasScreen(
    links: List<Link>,
    folders: List<Folder>,
    onNavigateToDetail: (String) -> Unit,
    onOpenLiked: (Link) -> Unit,
    onSaveLink: (Link) -> Unit,
    onAddFolderClick: () -> Unit,
    onFolderClick: (Folder) -> Unit,
    onNavigateToAdd: () -> Unit = {},
    onNavigateToCategory: (LinkCategory) -> Unit = {},
    viewModel: viewmodel.LinkViewModel,
    onOpenShopping: () -> Unit = {},
    onOpenLoose: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    var tab by rememberSaveable { mutableStateOf(0) }
    val isRefreshing by viewModel.isRefreshing.collectAsState()

    val counts = remember(links) { links.filter { it.folderId != null }.groupingBy { it.folderId!! }.eachCount() }
    // « C'est fait » : avancement de chaque dossier (null s'il n'en a pas)
    val progress = remember(links, folders) {
        val byFolder = links.groupBy { it.folderId }
        folders.associate { f -> f.id to data.Done.folderProgress(byFolder[f.id].orEmpty(), f.giftReservations) }
    }
    val folderIds = remember(folders) { folders.map { it.id }.toSet() }
    val loose = remember(links, folderIds) { links.filter { it.folderId == null || it.folderId !in folderIds } }
    // « Les courses » de la tribu : la carte passe en sombre quand le menu n'est pas vide
    val shopping by viewModel.shopping.collectAsState()
    val toBuy = remember(shopping.list) { data.ShoppingList.viewOf(shopping.list).arranged.remaining }
    val menuCount = shopping.list.menu.size
    LaunchedEffect(Unit) { viewModel.syncShopping() }
    val children by viewModel.children.collectAsState()
    var folderSort by rememberSaveable { mutableStateOf("recent") }
    val pinned = remember(folders) { folders.filter { it.pinned } }
    val others = remember(folders, folderSort) { sortFolders(folders.filter { !it.pinned }, folderSort) }
    val tagSets by viewModel.tagSets.collectAsState()
    val tagNav = ui.LocalTagNav.current
    val tagTotal = remember(links, tagSets) { data.TagSets.filter(links, emptyList(), tagSets).chips.size }
    val liked by viewModel.repository.liked.collectAsState()

    PullToRefreshBox(
        isRefreshing = isRefreshing,
        onRefresh = { viewModel.forceSync() },
        modifier = modifier.fillMaxSize().background(Sable)
    ) {
        Column(
            Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .statusBarsPadding()
                .padding(start = 20.dp, end = 20.dp, top = 20.dp, bottom = ui.components.bottomNavClearance()),
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            PageHeader(
                "Mes idées",
                subtitle = "${links.size} idée${if (links.size > 1) "s" else ""} · ${folders.size} dossier${if (folders.size > 1) "s" else ""} · $tagTotal tag${if (tagTotal > 1) "s" else ""}",
            )

            ui.TagsImportBanner(viewModel, onQueue = tagNav.queue)

            SegmentedTabs(
                listOf(Triple("Dossiers", folders.size, 0), Triple("J'aime", liked.size, 1), Triple("Tags", tagTotal, 2)).map { (l, n, _) -> if (n > 0) "$l $n" else l },
                tab, { tab = it }, Modifier.fillMaxWidth()
            )

            when (tab) {
                0 -> {
                    val dark = menuCount > 0
                    Row(
                        Modifier.fillMaxWidth().card(RoundedCornerShape(18.dp), 4.dp).then(if (dark) Modifier.background(Color(0xFF3A211B)) else Modifier)
                            .clickable(role = Role.Button, onClick = onOpenShopping).padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        val c = categoryUi(LinkCategory.RECETTE)
                        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(if (dark) Terracotta else c.bg), contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.ShoppingCart, null, tint = if (dark) Color.White else c.tint, modifier = Modifier.size(20.dp))
                        }
                        Column(Modifier.weight(1f)) {
                            Text("Les courses", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = if (dark) OnDark else Ecorce)
                            Text(
                                when {
                                    dark -> "$menuCount recette${if (menuCount > 1) "s" else ""} au menu · $toBuy à prendre"
                                    toBuy > 0 -> "$toBuy à prendre"
                                    else -> "Le menu de la semaine et la liste, avec la tribu"
                                },
                                fontSize = 13.sp, color = if (dark) OnDark.copy(alpha = 0.8f) else TextSec
                            )
                        }
                        Icon(Icons.Outlined.ChevronRight, null, tint = if (dark) OnDark.copy(alpha = 0.7f) else TextMuted, modifier = Modifier.size(20.dp))
                    }

                    if (pinned.isNotEmpty()) {
                        SectionLabel("Épinglés", Icons.Outlined.PushPin)
                        pinned.forEach { f -> PinnedFolderCard(f, counts[f.id] ?: f.linkCount, { onFolderClick(f) }, children) }
                    }

                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                        SectionLabel("Tous les dossiers")
                        Box {
                            var open by remember { mutableStateOf(false) }
                            Row(
                                Modifier.clip(RoundedCornerShape(8.dp)).clickable(role = Role.DropdownList) { open = true }.padding(4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(FOLDER_SORTS.first { it.first == folderSort }.second, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextSec)
                                Icon(Icons.Outlined.ExpandMore, "Trier les dossiers", tint = TextSec, modifier = Modifier.size(16.dp))
                            }
                            DropdownMenu(open, { open = false }, containerColor = CardColor) {
                                FOLDER_SORTS.forEach { (k, label) ->
                                    DropdownMenuItem(
                                        text = { Text(label, fontWeight = if (k == folderSort) FontWeight.Bold else FontWeight.Normal, color = Ecorce) },
                                        onClick = { folderSort = k; open = false }
                                    )
                                }
                            }
                        }
                    }

                    // Grille 2 colonnes : dossiers, « Non rangées », puis « Nouveau dossier »
                    val tiles: List<@Composable (Modifier) -> Unit> = buildList {
                        others.forEach { f ->
                            add { m -> FolderCard(f, counts[f.id] ?: f.linkCount, { onFolderClick(f) }, m, children = children, progress = progress[f.id]) }
                        }
                        if (loose.isNotEmpty()) add { m -> LooseCard(loose.size, onOpenLoose, m) }
                        add { m -> DashedAddTile("Nouveau dossier", onAddFolderClick, m) }
                    }
                    tiles.chunked(2).forEach { row ->
                        Row(Modifier.fillMaxWidth().height(IntrinsicSize.Max), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            row.forEach { tile -> tile(Modifier.weight(1f).fillMaxHeight()) }
                            if (row.size == 1) Spacer(Modifier.weight(1f))
                        }
                    }
                }

                1 -> {
                    if (liked.isEmpty()) {
                        EmptyBlock(
                            Icons.Outlined.FavoriteBorder,
                            "Pas encore de J'aime",
                            "Touchez le cœur d'une idée pour la retrouver ici en un clin d'œil."
                        )
                    } else {
                        TwoColumnMosaic(liked) { l, i ->
                            MosaicCard(l, i, { onOpenLiked(l) }, liked = true, onLike = { onSaveLink(l) })
                        }
                    }
                }

                else -> {
                    // Les tags utilisés, rangés par catégorie ; un toucher ouvre la catégorie filtrée
                    val groups = remember(links, tagSets) {
                        ui.campfire.CategoryOrder.map { c -> c to data.TagSets.filter(links.filter { it.category == c.category }, emptyList(), tagSets).chips }
                            .filter { it.second.isNotEmpty() }
                    }
                    if (groups.isEmpty()) {
                        EmptyBlock(Icons.Outlined.Sell, "Aucun tag", "Cochez des tags quand vous rangez une idée (dessert, dehors, jour de pluie…) pour la retrouver d'un geste.")
                    } else {
                        groups.forEach { (c, chips) ->
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Box(Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(c.bg), contentAlignment = Alignment.Center) {
                                        Icon(c.icon, null, tint = c.tint, modifier = Modifier.size(17.dp))
                                    }
                                    Text(c.plural, style = ui.campfire.display(18.sp, FontWeight.Bold), modifier = Modifier.weight(1f).clickable(role = Role.Button) { onNavigateToCategory(c.category) })
                                    Box(
                                        Modifier.size(36.dp).clip(RoundedCornerShape(12.dp)).background(Sable2).clickable(role = Role.Button, onClickLabel = "Modifier les tags des ${c.plural.lowercase()}") { tagNav.editor(c.category) },
                                        contentAlignment = Alignment.Center,
                                    ) { Icon(Icons.Outlined.Edit, "Modifier les tags des ${c.plural.lowercase()}", tint = TextSec, modifier = Modifier.size(16.dp)) }
                                }
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    chips.forEach { chip ->
                                        Row(
                                            Modifier.height(36.dp).clip(RoundedCornerShape(12.dp)).background(CardColor).border(1.5.dp, Line, RoundedCornerShape(12.dp))
                                                .clickable(role = Role.Button) { tagNav.category(c.category, chip.key) }.padding(horizontal = 12.dp),
                                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp),
                                        ) {
                                            Text(chip.label, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Ecorce)
                                            Text("${chip.count}", fontSize = 13.sp, color = Ecorce.copy(alpha = 0.65f))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

private val FOLDER_SORTS = listOf("recent" to "Récents", "date" to "Date clé", "name" to "A → Z")

private fun sortFolders(list: List<Folder>, sort: String): List<Folder> = when (sort) {
    "name" -> list.sortedBy { it.name.lowercase() }
    // Prochaine date clé d'abord, puis les dossiers sans date
    "date" -> list.sortedWith(compareBy<Folder> { data.FolderStyle.countdown(it)?.days ?: Int.MAX_VALUE }.thenByDescending { it.updatedAt })
    else -> list.sortedByDescending { it.updatedAt }
}

@Composable
private fun SectionLabel(text: String, icon: androidx.compose.ui.graphics.vector.ImageVector? = null) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        if (icon != null) Icon(icon, null, tint = Terracotta, modifier = Modifier.size(14.dp))
        Text(text.uppercase(), fontSize = 12.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.8.sp, color = TextSec)
    }
}

@Composable
private fun LooseCard(count: Int, onClick: () -> Unit, modifier: Modifier) {
    Box(modifier.card().clickable(onClick = onClick)) {
        Box(Modifier.align(Alignment.TopEnd).offset(x = 14.dp, y = (-14).dp).size(64.dp).clip(RoundedCornerShape(32.dp)).background(Sable2))
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Box(Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(TextSec), contentAlignment = Alignment.Center) {
                Icon(Icons.Outlined.BookmarkBorder, null, tint = Color.White, modifier = Modifier.size(22.dp))
            }
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text("Non rangées", style = display(16.sp, FontWeight.Bold))
                Text("$count idée${if (count > 1) "s" else ""}", fontSize = 13.sp, color = TextSec)
            }
        }
    }
}
