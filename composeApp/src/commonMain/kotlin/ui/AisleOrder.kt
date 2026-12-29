package ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DragIndicator
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import data.ShoppingList
import ui.campfire.*
import kotlin.math.roundToInt

private val AisleRowHeight = 52.dp
private val AisleRowGap = 6.dp

/**
 * « L'ordre des rayons » : ranger les rayons comme dans son magasin, pour toute
 * la tribu. On glisse par la poignée ; TalkBack propose « Monter » et
 * « Descendre ». Pendant web : components/AisleOrderSheet.tsx.
 * [order] : ordre de la tribu (vide : celui de départ) ; [onChange] reçoit
 * l'ordre complet, ou une liste vide pour revenir à celui de départ.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun AisleOrderSheet(order: List<String>, onChange: (List<String>) -> Unit, onDismiss: () -> Unit) {
    var ids by remember(order) { mutableStateOf(ShoppingList.aisleOrder(order)) }
    // Rayon tiré et distance parcourue par le doigt (px)
    var drag by remember { mutableStateOf<Pair<String, Float>?>(null) }
    val step = with(LocalDensity.current) { (AisleRowHeight + AisleRowGap).toPx() }
    val haptic = LocalHapticFeedback.current

    fun slot(id: String, dy: Float) = (ids.indexOf(id) + (dy / step).roundToInt()).coerceIn(ids.indices)
    fun move(id: String, to: Int) {
        if (to !in ids.indices || ids.indexOf(id) == to) return
        ids = ids.toMutableList().apply { remove(id); add(to, id) }
        onChange(ids)
    }
    val target = drag?.let { (id, dy) -> slot(id, dy) }
    LaunchedEffect(target) { if (target != null) haptic.performHapticFeedback(HapticFeedbackType.SegmentTick) }

    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = SheetColor, dragHandle = { SheetHandle() }) {
        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("L'ordre des rayons", style = display(24.sp))
            Text("Rangez-les comme dans votre magasin : la liste suit le même chemin, pour toute la tribu.", fontSize = 14.sp, color = TextSec)
            Column(verticalArrangement = Arrangement.spacedBy(AisleRowGap)) {
                ids.forEachIndexed { i, id ->
                    key(id) {
                        val dragged = drag?.takeIf { it.first == id }
                        // Les autres rayons s'écartent pour laisser la place
                        val from = drag?.let { ids.indexOf(it.first) }
                        val shift = when {
                            from == null || target == null || dragged != null -> 0f
                            i in (from + 1)..target -> -step
                            i in target until from -> step
                            else -> 0f
                        }
                        val eased by animateFloatAsState(shift, if (drag != null) tween(220, easing = EaseSoft) else snap(), label = "rayon")
                        AisleRow(
                            id = id,
                            rank = i + 1,
                            count = ids.size,
                            lifted = dragged != null,
                            onMove = { delta -> move(id, i + delta) },
                            modifier = Modifier.zIndex(if (dragged != null) 1f else 0f).graphicsLayer { translationY = dragged?.second ?: eased },
                            handle = Modifier.pointerInput(id) {
                                detectDragGestures(
                                    onDragStart = { drag = id to 0f },
                                    onDrag = { change, amount -> change.consume(); drag = drag?.let { it.first to it.second + amount.y } },
                                    onDragEnd = { val d = drag; drag = null; if (d != null) move(d.first, slot(d.first, d.second)) },
                                    onDragCancel = { drag = null },
                                )
                            },
                        )
                    }
                }
            }
            if (ids != ShoppingList.aisleOrder()) {
                CampButton("Revenir à l'ordre de départ", { onChange(emptyList()) }, Modifier.fillMaxWidth(), kind = ButtonKind.Ghost, icon = Icons.Outlined.Refresh)
            }
        }
    }
}

@Composable
private fun AisleRow(id: String, rank: Int, count: Int, lifted: Boolean, onMove: (Int) -> Unit, modifier: Modifier, handle: Modifier) {
    val st = aisleStyle(id)
    val shape = RoundedCornerShape(18.dp)
    Row(
        modifier.fillMaxWidth().height(AisleRowHeight).clip(shape).background(CardColor)
            .then(if (lifted) Modifier.border(2.dp, ControlLine, shape) else Modifier)
            .semantics(mergeDescendants = true) {
                stateDescription = "Place $rank sur $count"
                customActions = listOf(
                    CustomAccessibilityAction("Monter") { onMove(-1); true },
                    CustomAccessibilityAction("Descendre") { onMove(1); true },
                )
            }
            .padding(start = 12.dp, end = 4.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("$rank", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextMuted, textAlign = TextAlign.End, modifier = Modifier.width(20.dp))
        Box(Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(st.bg), contentAlignment = Alignment.Center) {
            Icon(st.icon, null, tint = st.ink, modifier = Modifier.size(18.dp))
        }
        Text(ShoppingList.aisleName(id), fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = Ecorce, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
        Box(handle.size(48.dp), contentAlignment = Alignment.Center) {
            Icon(Icons.Outlined.DragIndicator, null, tint = TextSec, modifier = Modifier.size(22.dp))
        }
    }
}
