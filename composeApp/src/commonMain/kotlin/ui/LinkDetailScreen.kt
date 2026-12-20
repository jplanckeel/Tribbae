package ui

import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import data.Comment
import data.CommentRepository
import data.FollowRepository
import data.Link
import data.SessionManager
import kotlinx.coroutines.launch
import ui.campfire.*
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

/** Fiche idée « feu de camp » : visuel, infos, rappel, ingrédients, commentaires, barre d'actions. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LinkDetailScreen(
    link: Link,
    onBack: () -> Unit,
    onDelete: () -> Unit,
    onEdit: () -> Unit = {},
    onOpenUrl: ((String) -> Unit)? = null,
    readOnly: Boolean = false,
    onSaveToMyList: ((Link, String?) -> Unit)? = null,
    folders: List<data.Folder> = emptyList(),
    followRepository: FollowRepository? = null,
    sessionManager: SessionManager? = null,
    commentRepository: CommentRepository? = null,
    viewModel: viewmodel.LinkViewModel? = null,
    ensureSignedIn: () -> Boolean = { sessionManager?.hasToken() == true },
    onOpenFolder: ((data.Folder) -> Unit)? = null,
    /** Liste de courses avec cette recette (absent pour l'idée d'un autre) */
    onOpenShopping: (() -> Unit)? = null,
) {
    // Ouverture depuis une carte : les infos et la barre arrivent après l'en-tête
    val openProgress = LocalOpenProgress.current
    // Idée sans image : tentative de récupération dès l'ouverture de la fiche
    LaunchedEffect(link.id) { if (!readOnly && link.imageUrl.isBlank()) viewModel?.ensureImage(link.id) }
    val cat = categoryUi(link.category)
    val scope = rememberCoroutineScope()
    val scroll = rememberScrollState()
    val context = LocalContext.current
    val myId = sessionManager?.getUserId()
    val isLoggedIn = sessionManager?.hasToken() == true
    var confirmPublish by remember { mutableStateOf(false) }

    var liked by remember(link.id, link.likedByMe, link.likeCount) { mutableStateOf(link.likedByMe) }
    var likeCount by remember(link.id, link.likedByMe, link.likeCount) { mutableStateOf(link.likeCount) }
    var isFollowing by remember { mutableStateOf<Boolean?>(null) }
    var comments by remember { mutableStateOf<List<Comment>>(emptyList()) }
    var commentsLoading by remember { mutableStateOf(commentRepository != null) }
    var commentsY by remember { mutableStateOf(0) }
    var showMenu by remember { mutableStateOf(false) }
    var showTags by remember { mutableStateOf(false) }
    // Signalement en cours ("idea", "account" ou "comment") et blocage de l'auteur
    var reporting by remember { mutableStateOf<Pair<String, String>?>(null) }
    var confirmBlock by remember { mutableStateOf(false) }
    // L'idée d'un autre compte, hors tribu : on peut la signaler ou bloquer son auteur
    val othersIdea = link.ownerId.isNotBlank() && link.ownerId != myId && viewModel?.isTribePeer(link.ownerId) != true
    var showSave by remember { mutableStateOf(false) }
    var showDelete by remember { mutableStateOf(false) }
    var savedCopy by remember { mutableStateOf(false) }

    LaunchedEffect(link.ownerId) {
        if (followRepository != null && isLoggedIn && link.ownerId.isNotEmpty() && myId != link.ownerId) {
            followRepository.isFollowing(link.ownerId).onSuccess { isFollowing = it }
        }
    }
    LaunchedEffect(link.id) {
        commentRepository?.getComments(link.id)?.onSuccess { comments = it }
        commentsLoading = false
    }

    val folder = folders.find { it.id == link.folderId }
    // « C'est fait » : la tribu de l'idée et les membres de son dossier
    val done = LocalDone.current
    val canMark = !readOnly && done?.canMark(link) == true
    val made = done?.canSee(link) == true && data.Done.isDone(link)
    val at = eventMs(link)
    val infos = buildList<Triple<ImageVector, String, String>> {
        if (at != null) add(Triple(Icons.Outlined.CalendarMonth, "Quand", listOf(formatShortDate(at), formatTime(at)).filter { it.isNotEmpty() }.joinToString(" · ")))
        if (link.ageRange.isNotBlank()) add(Triple(Icons.Outlined.Person, "Âge", link.ageRange))
        if (link.location.isNotBlank()) add(Triple(Icons.Outlined.Place, "Où", link.location))
        if (link.price.isNotBlank()) add(Triple(Icons.Outlined.Euro, "Prix", link.price))
    }

    val share = {
        val body = listOf(link.title, link.url.ifBlank { if (link.visibility == "public") "${data.Backend.PRODUCTION}/links/${link.id}" else "" })
            .filter { it.isNotBlank() }.joinToString("\n")
        context.startActivity(
            Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, body), "Envoyer l'idée")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
    }

    var showImage by remember { mutableStateOf(false) }
    if (showImage && link.imageUrl.isNotBlank()) ImageViewer(link.imageUrl, link.title) { showImage = false }

    Box(Modifier.fillMaxSize().background(Sable)) {
        Column(Modifier.fillMaxSize().verticalScroll(scroll).padding(bottom = 110.dp)) {
            // ── Visuel ──
            Box(Modifier.fillMaxWidth().height(300.dp).background(cat.bg)) {
                if (link.imageUrl.isNotBlank()) {
                    // Toucher l'image l'ouvre en plein écran, pour l'agrandir
                    AsyncImage(
                        link.imageUrl, null, contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize().clickable(role = Role.Button, onClickLabel = "Agrandir l'image") { showImage = true },
                    )
                } else {
                    Box(Modifier.align(Alignment.BottomCenter).offset(y = 120.dp).size(320.dp).clip(CircleShape).background(SunDisc))
                    TipiMark(150.dp, stroke = 1.6f, modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 24.dp))
                }
                Row(
                    Modifier.fillMaxWidth().statusBarsPadding().padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    CircleIconButton(Icons.Outlined.ChevronLeft, "Retour", onBack, background = PhotoVeil)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CircleIconButton(Icons.Outlined.IosShare, "Envoyer l'idée", share, background = PhotoVeil)
                        CircleIconButton(Icons.Outlined.MoreHoriz, "Plus d'actions", { showMenu = true }, background = PhotoVeil)
                    }
                }
                if (made) DoneStamp(data.Done.stamp(link), Modifier.align(Alignment.BottomEnd).padding(end = 20.dp, bottom = 44.dp))
            }

            // ── Contenu ──
            Column(
                Modifier
                    .graphicsLayer {
                        val p = lateProgress(openProgress())
                        alpha = p
                        translationY = (1f - EaseSoft.transform(p)) * 24.dp.toPx()
                    }
                    .offset(y = (-28).dp)
                    .clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                    .background(Sable)
                    .padding(start = 20.dp, end = 20.dp, top = 22.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        cat.label, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = cat.ink,
                        modifier = Modifier.clip(CircleShape).background(cat.bg).padding(horizontal = 12.dp, vertical = 5.dp)
                    )
                    // Toujours le nom du compte qui a ajouté l'idée, même au sein d'une tribu
                    val mine = link.ownerId.isBlank() || link.ownerId == myId
                    val by = when {
                        link.ownerDisplayName.isNotBlank() -> "par ${link.ownerDisplayName}" + if (mine) " (vous)" else ""
                        mine -> "par vous"
                        else -> ""
                    }
                    Text(
                        listOf(by, folder?.let { "dossier ${it.name}" }.orEmpty()).filter { it.isNotEmpty() }.joinToString(" · "),
                        fontSize = 13.sp, color = TextSec, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false)
                    )
                    VisibilityBadge(LocalAudiences.current.of(link))
                    data.ConnectedApps.createdViaLabel(link.createdVia)?.let { label ->
                        Icon(Icons.Outlined.AutoAwesome, null, tint = TextSec, modifier = Modifier.size(14.dp))
                        Text(label, fontSize = 12.sp, color = TextSec, maxLines = 1)
                    }
                }

                Text(link.title, style = display(28.sp))

                if (made) DonePill(link)
                DoneFamiliesChip(link.doneFamilies)
                if (made && viewModel != null) MemoryCard(link, viewModel)

                // Liste de cadeaux : la famille de la liste voit l'état et dit « On l'a acheté », les autres proches peuvent l'offrir
                if (viewModel != null && link.category == data.LinkCategory.CADEAU && (folder?.giftReservations == true || link.giftStatus.isNotEmpty())) {
                    val family = folder == null || folder.ownerId.isBlank() || folder.ownerId == myId || viewModel.isTribePeer(folder.ownerId)
                    GiftPanel(
                        viewModel, link.id, link.title, link.giftStatus,
                        canOffer = isLoggedIn && folder?.giftReservations == true && !family,
                        family = isLoggedIn && folder?.giftReservations == true && family,
                    )
                }

                if (link.hidden) {
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(CardColor).padding(horizontal = 14.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(Icons.Outlined.Flag, null, tint = TextSec, modifier = Modifier.size(16.dp).padding(top = 1.dp))
                        Text(
                            "Idée retirée par la modération : elle reste dans vos idées et celles de votre tribu, mais ne peut plus être publiée.",
                            fontSize = 13.sp, color = TextSec
                        )
                    }
                }

                if (readOnly && isFollowing != null && link.ownerId.isNotEmpty()) {
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(CardColor).padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        InitialAvatar(link.ownerDisplayName, 0, 36.dp, 12.dp, 15.sp)
                        Text(link.ownerDisplayName.ifBlank { "Une tribu" }, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Ecorce, modifier = Modifier.weight(1f))
                        CampButton(
                            if (isFollowing == true) "Suivie" else "Suivre",
                            {
                                val now = isFollowing == true
                                isFollowing = !now
                                scope.launch {
                                    val r = if (now) followRepository!!.unfollow(link.ownerId) else followRepository!!.follow(link.ownerId)
                                    if (r.isFailure) isFollowing = now
                                }
                            },
                            kind = if (isFollowing == true) ButtonKind.Ghost else ButtonKind.Dark,
                            height = 40.dp
                        )
                    }
                }

                if (infos.isNotEmpty()) {
                    infos.chunked(2).forEach { row ->
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            row.forEach { (icon, label, value) ->
                                // L'adresse s'ouvre dans l'app de cartes du téléphone
                                val open = if (icon == Icons.Outlined.Place) viewModel?.addressOpener?.let { o -> { o(value) } } else null
                                InfoTile(icon, label, value, cat.tint, Modifier.weight(1f), open)
                            }
                            if (row.size == 1) Spacer(Modifier.weight(1f))
                        }
                    }
                }

                if (at != null && !readOnly && viewModel != null) {
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(SoleilPanel).padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Icon(Icons.Outlined.NotificationsNone, null, tint = Ecorce, modifier = Modifier.size(20.dp))
                        Text("Me le rappeler la veille", fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = Ecorce, modifier = Modifier.weight(1f))
                        CampSwitch(link.reminderEnabled, { viewModel.updateLink(link.copy(reminderEnabled = it)) }, "Rappel la veille")
                    }
                }

                if (link.rating > 0) {
                    Row(Modifier.semantics { contentDescription = "Note : ${link.rating} sur 5" }) {
                        repeat(5) { i ->
                            Icon(if (i < link.rating) Icons.Filled.Star else Icons.Outlined.StarBorder, null, tint = Braise, modifier = Modifier.size(20.dp))
                        }
                    }
                }

                if (link.description.isNotBlank()) {
                    Text(link.description, fontSize = 15.sp, lineHeight = 22.sp, color = Ecorce2)
                }

                if (folder != null && onOpenFolder != null) {
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(CardColor)
                            .clickable(role = Role.Button) { onOpenFolder(folder) }.padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(Modifier.size(40.dp).clip(RoundedCornerShape(13.dp)).background(folderBg(folder.color)), contentAlignment = Alignment.Center) {
                            Icon(folderIconVector(folder), null, tint = folderSolid(folder.color), modifier = Modifier.size(20.dp))
                        }
                        Column(Modifier.weight(1f)) {
                            Text("Rangée dans", fontSize = 12.sp, color = TextSec)
                            Text(folder.name, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Ecorce, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Icon(Icons.Outlined.ChevronRight, null, tint = TextMuted, modifier = Modifier.size(20.dp))
                    }
                }

                if (link.ingredients.isNotEmpty()) {
                    val rc = categoryUi(data.LinkCategory.RECETTE)
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(CardColor).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Outlined.ShoppingCart, null, tint = rc.tint, modifier = Modifier.size(20.dp))
                            Text("Ingrédients", style = display(18.sp, FontWeight.Bold))
                        }
                        link.ingredients.forEach { ing ->
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                                Box(Modifier.size(6.dp).clip(CircleShape).background(rc.tint))
                                Text(ing, fontSize = 15.sp, color = Ecorce2)
                            }
                        }
                        // « Au menu » des courses de la tribu (nos recettes seulement)
                        if (onOpenShopping != null && viewModel != null) {
                            val shopping by viewModel.shopping.collectAsState()
                            val entry = shopping.list.menu.firstOrNull { it.linkId == link.id }
                            if (entry != null) {
                                Row(
                                    Modifier.fillMaxWidth().height(48.dp).clip(RoundedCornerShape(16.dp)).background(DoneBg)
                                        .clickable(role = Role.Button, onClickLabel = "Voir les courses", onClick = onOpenShopping),
                                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center,
                                ) {
                                    Icon(Icons.Outlined.Check, null, tint = DoneInk, modifier = Modifier.size(18.dp))
                                    Text(" Au menu · ${entry.servings} pers.", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = DoneInk)
                                    Icon(Icons.Outlined.ChevronRight, null, tint = DoneInk, modifier = Modifier.size(18.dp))
                                }
                            } else {
                                CampButton(
                                    "Au menu",
                                    { viewModel.changeShopping(data.ShoppingList.Op("menu_add", linkId = link.id), viewModel.recipeInfo(link)) },
                                    Modifier.fillMaxWidth(), icon = Icons.Outlined.Add, height = 48.dp,
                                )
                            }
                        }
                    }
                }

                // Tags : un toucher ouvre la catégorie filtrée ; « Modifier » ouvre la feuille de puces
                val tagSets = viewModel?.tagSets?.collectAsState()?.value.orEmpty()
                val tagNav = LocalTagNav.current
                IdeaTagsCard(
                    link, tagSets,
                    onTag = if (readOnly) null else { k -> tagNav.category(link.category, k) },
                    onEdit = if (readOnly || viewModel == null) null else { { showTags = true } },
                )

                // ── Commentaires ──
                Column(
                    Modifier.fillMaxWidth().padding(top = 8.dp).onGloballyPositioned { commentsY = it.positionInParent().y.toInt() },
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text("Commentaires" + if (comments.isNotEmpty()) " (${comments.size})" else "", style = display(20.sp, FontWeight.Bold))
                    when {
                        commentsLoading -> CircularProgressIndicator(color = Terracotta, modifier = Modifier.size(24.dp), strokeWidth = 2.dp)
                        comments.isEmpty() -> Text("Pas encore de commentaire. Une astuce, un retour d'expérience ?", fontSize = 14.sp, color = TextSec)
                        else -> comments.forEachIndexed { i, c ->
                            // Même règle que le serveur et le web : l'auteur du commentaire, ou celui de l'idée et sa tribu
                            val managesIdea = link.ownerId.isBlank() || link.ownerId == myId || viewModel?.isTribePeer(link.ownerId) == true
                            CommentBubble(
                                c, i, canDelete = c.userId == myId || managesIdea,
                                onReport = if (isLoggedIn && c.userId != myId) { { reporting = "comment" to c.id } } else null,
                            ) {
                                scope.launch {
                                    commentRepository?.deleteComment(c.id)
                                        ?.onSuccess { comments = comments.filterNot { it.id == c.id } }
                                        ?.onFailure {
                                            android.widget.Toast.makeText(context, "Le commentaire n'a pas pu être supprimé.", android.widget.Toast.LENGTH_SHORT).show()
                                        }
                                }
                            }
                        }
                    }
                    if (commentRepository != null && isLoggedIn) {
                        CommentInput { text ->
                            scope.launch {
                                commentRepository.createComment(link.id, text).onSuccess { comments = comments + it }
                            }
                        }
                    } else if (!isLoggedIn) {
                        Text("Connectez-vous dans « Ma tribu » pour commenter.", fontSize = 13.sp, color = TextSec)
                    }
                }
            }
        }

        // ── Barre d'actions ──
        Row(
            Modifier
                .align(Alignment.BottomCenter)
                .graphicsLayer {
                    val p = lateProgress(openProgress())
                    alpha = p
                    translationY = (1f - p) * 40.dp.toPx()
                }
                .fillMaxWidth()
                .background(Sable)
                .drawBehind { drawLine(Line, androidx.compose.ui.geometry.Offset(0f, 0f), androidx.compose.ui.geometry.Offset(size.width, 0f), 1.dp.toPx()) }
                .navigationBarsPadding()
                .padding(start = 20.dp, end = 20.dp, top = 14.dp, bottom = 20.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            ActionChip(
                if (liked) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder, "$likeCount", Terracotta,
                if (liked) "Je n'aime plus, $likeCount" else "J'aime, $likeCount",
                iconModifier = Modifier.likePop(liked),
            ) {
                if (viewModel == null || !ensureSignedIn()) return@ActionChip
                val was = liked
                liked = !was
                val before = likeCount
                likeCount += if (was) -1 else 1
                viewModel.toggleLike(link.id, was, onFailed = { liked = was; likeCount = before }) { l, c -> liked = l; likeCount = c }
            }
            ActionChip(Icons.Outlined.ChatBubbleOutline, "${comments.size}", Ecorce, "Commentaires, ${comments.size}") {
                scope.launch { scroll.animateScrollTo(commentsY) }
            }
            when {
                // L'idée d'un autre : la garder passe avant de visiter le site
                readOnly && onSaveToMyList != null -> {
                    CampButton(
                        if (savedCopy) "Enregistrée" else "Enregistrer", { if (!savedCopy) showSave = true }, Modifier.weight(1f),
                        icon = if (savedCopy) Icons.Outlined.Check else Icons.Outlined.BookmarkBorder, height = 54.dp,
                    )
                    if (link.url.isNotBlank()) CircleIconButton(Icons.Outlined.ArrowOutward, "Voir le site", { onOpenUrl?.invoke(link.url) })
                }
                // À faire : le bouton principal dit que c'est fait ; faite : « On l'a refait »
                canMark -> {
                    val words = data.Done.words(link.category)
                    if (made) CampButton(words.again, { done.remember(link) }, Modifier.weight(1f), kind = ButtonKind.Ghost, icon = Icons.Outlined.Refresh, height = 54.dp)
                    else CampButton(words.verb, { done.remember(link) }, Modifier.weight(1f), icon = Icons.Outlined.Check, height = 54.dp)
                    if (link.url.isNotBlank()) CircleIconButton(Icons.Outlined.ArrowOutward, "Voir le site", { onOpenUrl?.invoke(link.url) })
                }
                link.url.isNotBlank() -> CampButton(
                    "Voir le site", { onOpenUrl?.invoke(link.url) }, Modifier.weight(1f), trailingIcon = Icons.Outlined.ArrowOutward, height = 54.dp
                )
                !readOnly -> CampButton("Modifier", onEdit, Modifier.weight(1f), icon = Icons.Outlined.Edit, height = 54.dp)
            }
        }
    }

    // ── Menu « … » ──
    if (showMenu) {
        ModalBottomSheet(onDismissRequest = { showMenu = false }, containerColor = SheetColor, dragHandle = { SheetHandle() }) {
            Column(Modifier.padding(horizontal = 20.dp).padding(bottom = 32.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Idée", style = display(24.sp), modifier = Modifier.padding(bottom = 8.dp))
                if (canMark && !made) MenuRow(Icons.Outlined.Check, "Marquer comme fait") { showMenu = false; done.quick(link) }
                if (canMark && made) MenuRow(Icons.Outlined.Refresh, data.Done.words(link.category).again) { showMenu = false; done.remember(link) }
                if (!readOnly) {
                    MenuRow(Icons.Outlined.Edit, "Modifier") { showMenu = false; onEdit() }
                    // Seul l'auteur décide de publier son idée (pas un autre membre de la tribu)
                    val canPublish = viewModel?.emailVerified?.collectAsState()?.value ?: true
                    if (link.hidden) {
                        // Retirée par la modération : plus de publication
                    } else if ((link.ownerId.isBlank() || link.ownerId == myId) && !canPublish && link.visibility != "public") {
                        // Publier attend la confirmation de l'adresse
                        PublishLockedNote(Modifier.padding(horizontal = 4.dp, vertical = 8.dp))
                    } else if (link.ownerId.isBlank() || link.ownerId == myId) {
                        MenuRow(
                            if (link.visibility == "public") Icons.Outlined.Lock else Icons.Outlined.Public,
                            if (link.visibility == "public") "Retirer de la communauté" else "Publier dans la communauté"
                        ) {
                            showMenu = false
                            if (link.visibility == "public") viewModel?.updateLinkVisibility(link.id, "private") else confirmPublish = true
                        }
                    }
                } else if (onSaveToMyList != null) {
                    MenuRow(Icons.Outlined.BookmarkBorder, "Enregistrer dans mes idées") { showMenu = false; showSave = true }
                }
                MenuRow(Icons.Outlined.IosShare, "Envoyer l'idée") { showMenu = false; share() }
                if (canMark && made) MenuRow(Icons.Outlined.RemoveDone, "Plus fait (retirer)", danger = true) { showMenu = false; done.unmark(link) }
                if (!readOnly) MenuRow(Icons.Outlined.Delete, "Supprimer", danger = true) { showMenu = false; showDelete = true }
                if (othersIdea && isLoggedIn) {
                    val author = link.ownerDisplayName.ifBlank { "l'auteur" }
                    MenuRow(Icons.Outlined.Flag, "Signaler l'idée") { showMenu = false; reporting = "idea" to link.id }
                    MenuRow(Icons.Outlined.Flag, "Signaler $author") { showMenu = false; reporting = "account" to link.ownerId }
                    MenuRow(Icons.Outlined.Block, "Bloquer $author", danger = true) { showMenu = false; confirmBlock = true }
                }
            }
        }
    }

    // ── Enregistrer une idée de la communauté ──
    if (confirmPublish) {
        ConfirmSheet(
            data.PublishConfirm.IDEA_TITLE, data.PublishConfirm.IDEA_TEXT, "Publier",
            onConfirm = { viewModel?.updateLinkVisibility(link.id, "public"); confirmPublish = false },
            onDismiss = { confirmPublish = false },
        )
    }

    reporting?.let { (type, id) ->
        ReportSheet(
            type,
            onSend = { reason, details ->
                viewModel?.report(type, id, reason, details).also { err ->
                    if (err == null) android.widget.Toast.makeText(context, "Merci, nous allons regarder ce signalement.", android.widget.Toast.LENGTH_SHORT).show()
                }
            },
            onDismiss = { reporting = null },
        )
    }
    if (confirmBlock) {
        val author = link.ownerDisplayName.ifBlank { "ce compte" }
        ConfirmSheet(
            "Bloquer $author\u00a0?",
            "Ses idées, ses dossiers publics et ses commentaires ne s'afficheront plus pour vous. Vous pourrez le débloquer dans les Réglages.",
            "Bloquer",
            onConfirm = {
                confirmBlock = false
                scope.launch { if (viewModel?.blockUser(link.ownerId) == true) onBack() }
            },
            onDismiss = { confirmBlock = false },
        )
    }

    if (showSave && onSaveToMyList != null) {
        ModalBottomSheet(onDismissRequest = { showSave = false }, containerColor = SheetColor, dragHandle = { SheetHandle() }) {
            Column(
                Modifier.padding(horizontal = 20.dp).padding(bottom = 32.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("Ranger dans…", style = display(24.sp), modifier = Modifier.padding(bottom = 8.dp))
                MenuRow(Icons.Outlined.BookmarkBorder, "Mes idées (sans dossier)") {
                    onSaveToMyList(link, null); savedCopy = true; showSave = false
                }
                // La copie reste privée : un dossier public la publierait
                folders.filterNot(data.AddFlow::isPublic).forEach { f ->
                    MenuRow(folderIconVector(f), f.name, tint = folderSolid(f.color)) {
                        onSaveToMyList(link, f.id); savedCopy = true; showSave = false
                    }
                }
            }
        }
    }

    if (showTags && viewModel != null) IdeaTagsSheet(link, viewModel) { showTags = false }
    if (showDelete) {
        AlertDialog(
            onDismissRequest = { showDelete = false },
            containerColor = SheetColor,
            title = { Text("Supprimer cette idée ?", style = display(20.sp, FontWeight.Bold)) },
            text = { Text("« ${link.title} » sera définitivement supprimée.", color = Ecorce2) },
            confirmButton = {
                TextButton(onClick = { showDelete = false; onDelete() }) { Text("Supprimer", color = Terracotta, fontWeight = FontWeight.Bold) }
            },
            dismissButton = { TextButton(onClick = { showDelete = false }) { Text("Annuler", color = Ecorce) } }
        )
    }
}

@Composable
private fun InfoTile(icon: ImageVector, label: String, value: String, tint: Color, modifier: Modifier, onClick: (() -> Unit)? = null) {
    Row(
        modifier.clip(RoundedCornerShape(16.dp)).background(CardColor)
            .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClickLabel = "Ouvrir dans une app de cartes", onClick = onClick) else Modifier)
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Icon(icon, null, tint = tint, modifier = Modifier.size(20.dp))
        Column {
            Text(label, fontSize = 12.sp, color = TextSec)
            Text(value, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = if (onClick != null) TerracottaDark else Ecorce, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
private fun ActionChip(icon: ImageVector, text: String, tint: Color, label: String, iconModifier: Modifier = Modifier, onClick: () -> Unit) {
    Row(
        Modifier
            .height(54.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(CardColor)
            .border(ThinBorder, RoundedCornerShape(18.dp))
            .clickable(role = Role.Button, onClick = onClick)
            .semantics(mergeDescendants = true) { contentDescription = label }
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Icon(icon, null, tint = tint, modifier = iconModifier.size(20.dp))
        Text(text, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = tint)
    }
}

@Composable
fun MenuRow(icon: ImageVector, label: String, danger: Boolean = false, tint: Color? = null, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(56.dp).clip(RoundedCornerShape(18.dp)).background(CardColor).clickable(onClick = onClick).padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        val c = if (danger) CoralInk else Ecorce
        Icon(icon, null, tint = tint ?: c, modifier = Modifier.size(20.dp))
        Text(label, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = c)
    }
}

@Composable
private fun CommentBubble(c: Comment, index: Int, canDelete: Boolean, onReport: (() -> Unit)? = null, onDelete: () -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        InitialAvatar(c.userDisplayName, index, 34.dp, 12.dp, 14.sp)
        Column(
            Modifier.weight(1f).clip(RoundedCornerShape(topStart = 6.dp, topEnd = 16.dp, bottomEnd = 16.dp, bottomStart = 16.dp)).background(CardColor).padding(horizontal = 14.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(c.userDisplayName.ifBlank { "Membre" }, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Ecorce)
                Text(relativeTime(c.createdAt), fontSize = 12.sp, color = TextMuted, modifier = Modifier.weight(1f))
                if (canDelete) {
                    Icon(
                        Icons.Outlined.Delete, "Supprimer le commentaire", tint = TextMuted,
                        modifier = Modifier.size(18.dp).clip(CircleShape).clickable(onClick = onDelete)
                    )
                }
                if (onReport != null) {
                    // Cible tactile de 48 dp autour d'une petite icône
                    Box(
                        Modifier.minimumInteractiveComponentSize().clip(CircleShape).clickable(onClick = onReport),
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Outlined.Flag, "Signaler le commentaire", tint = TextMuted, modifier = Modifier.size(18.dp)) }
                }
            }
            Text(c.text, fontSize = 14.sp, lineHeight = 20.sp, color = Ecorce2)
        }
    }
}

@Composable
private fun CommentInput(onSend: (String) -> Unit) {
    var text by remember { mutableStateOf("") }
    Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(
            Modifier.weight(1f).heightIn(min = 48.dp).clip(RoundedCornerShape(18.dp)).background(CardColor)
                .border(FieldBorder, RoundedCornerShape(18.dp)).padding(horizontal = 16.dp, vertical = 13.dp)
        ) {
            if (text.isEmpty()) Text("Ajouter un commentaire…", color = TextMuted, fontSize = 15.sp)
            BasicTextField(
                value = text,
                onValueChange = { if (it.length <= 1000) text = it },
                textStyle = TextStyle(fontSize = 15.sp, color = Ecorce),
                cursorBrush = SolidColor(Terracotta),
                modifier = Modifier.fillMaxWidth().semantics { contentDescription = "Votre commentaire" }
            )
        }
        Box(
            Modifier.size(48.dp).clip(RoundedCornerShape(18.dp)).background(if (text.isBlank()) Dash else Ecorce)
                .clickable(enabled = text.isNotBlank(), role = Role.Button) { onSend(text.trim()); text = "" }
                .semantics { contentDescription = "Envoyer" },
            contentAlignment = Alignment.Center
        ) {
            Icon(Icons.Outlined.Send, null, tint = Sable, modifier = Modifier.size(20.dp))
        }
    }
}

/** « il y a 5 min », « hier », « 12 oct. » à partir d'un horodatage ISO 8601. */
fun relativeTime(iso: String): String {
    if (iso.isBlank()) return ""
    val ms = runCatching {
        SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }.parse(iso.take(19))!!.time
    }.getOrNull() ?: return ""
    val diff = (System.currentTimeMillis() - ms) / 1000
    return when {
        diff < 60 -> "à l'instant"
        diff < 3600 -> "il y a ${diff / 60} min"
        diff < 86400 -> "il y a ${diff / 3600} h"
        diff < 172800 -> "hier"
        else -> SimpleDateFormat("d MMM", Locale.FRENCH).format(java.util.Date(ms))
    }
}
