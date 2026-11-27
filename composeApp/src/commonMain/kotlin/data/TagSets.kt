package data

import kotlinx.serialization.Serializable
import java.util.Locale

/**
 * Tags par catégorie (maquette « Tags par catégorie »).
 *
 * Chaque catégorie arrive avec une liste de départ que la tribu peut modifier
 * (serveur : internal/tags). Une idée garde des clés normalisées ; le libellé
 * affiché vient de la liste de la tribu. Plus de « # » à l'écran.
 *
 * Mêmes listes, même normalisation et mêmes cas de test que
 * backend/internal/tags (tags_test.go) et frontend/src/lib/tagSets.ts
 * (tagSets.test.ts) : les changer ensemble.
 */
@Serializable
data class TagEntry(
    val key: String,
    val label: String,
    /** Plus proposé à l'ajout ni en filtre ; les idées le gardent. */
    val hidden: Boolean = false,
    /** Compte qui l'a ajouté à la liste de la tribu (vide pour un tag de départ). */
    val addedBy: String = "",
)

@Serializable
data class TagSet(
    val category: LinkCategory,
    val tags: List<TagEntry>,
    /** false : la liste de départ, jamais modifiée. */
    val customized: Boolean = false,
    /** Reprise des anciens tags : rapprochés de la liste de départ, ajoutés. */
    val importedMatched: Int = 0,
    val importedAdded: Int = 0,
)

/** Une puce de la ligne de filtres. [id] = « CATÉGORIE|clé » : un même mot dans deux catégories fait deux tags. */
data class TagChip(
    val id: String,
    val category: LinkCategory,
    val key: String,
    val label: String,
    /** Idées qui resteraient en ajoutant ce tag (celles affichées s'il est déjà choisi). */
    val count: Int,
    val active: Boolean,
)

object TagSets {
    const val MAX_LABEL = 30
    private const val MAX_KEY = 40

    /** Tags de départ de chaque catégorie, dans l'ordre proposé (type, moment, lieu, envie). */
    val STARTER: Map<LinkCategory, List<String>> = mapOf(
        LinkCategory.RECETTE to listOf(
            "dessert", "plat", "goûter", "apéro", "entrée", "soupe", "salade", "petit-déjeuner",
            "rapide", "végé", "sans four", "batch cooking", "fête", "pique-nique", "avec les enfants", "de saison",
        ),
        LinkCategory.ACTIVITE to listOf(
            "bricolage", "peinture", "pâte à modeler", "à la maison", "dehors", "jeux", "jeux d'eau", "nature",
            "sport", "musique", "cuisine", "science", "calme", "jour de pluie", "motricité", "sans écran",
        ),
        LinkCategory.EVENEMENT to listOf(
            "parc", "aire de jeux", "musée", "spectacle", "cinéma", "ferme", "zoo", "fête",
            "marché", "piscine", "plage", "montagne", "restaurant", "balade", "vélo", "gratuit",
        ),
        LinkCategory.LIVRE to listOf(
            "album", "imagier", "roman", "BD", "documentaire", "pour dormir", "premières lectures",
            "contes", "humour", "émotions", "animaux", "livre-jeu", "à écouter",
        ),
        LinkCategory.CADEAU to listOf(
            "jouet", "jeu de société", "créatif", "livre", "peluche", "déguisement", "plein air",
            "musique", "puzzle", "construction", "expérience", "déco chambre", "fait main", "petit prix",
        ),
        LinkCategory.DECORATION to listOf(
            "chambre", "salle de jeux", "Noël", "Halloween", "Pâques", "anniversaire", "fait main",
            "rangement", "mur", "lumières", "de saison", "à imprimer",
        ),
    )

    // Lettres accentuées ramenées à leur lettre de base (même table que le serveur)
    private val ACCENTS = mapOf(
        "à" to "a", "â" to "a", "ä" to "a", "á" to "a", "ã" to "a", "å" to "a", "ç" to "c",
        "é" to "e", "è" to "e", "ê" to "e", "ë" to "e", "î" to "i", "ï" to "i", "í" to "i", "ì" to "i",
        "ô" to "o", "ö" to "o", "ó" to "o", "ò" to "o", "õ" to "o", "ù" to "u", "û" to "u", "ü" to "u", "ú" to "u",
        "ÿ" to "y", "ñ" to "n", "œ" to "oe", "æ" to "ae", "ß" to "ss",
    )

    // Mots terminés par s ou x qui ne sont pas des pluriels
    private val INVARIABLE = setOf(
        "sans", "dans", "plus", "moins", "temps", "mois", "jus", "bois", "noix", "prix", "choix", "souris",
        "frais", "gris", "repas", "tapis", "ours", "puis", "depuis", "vers", "sous", "tres", "apres", "corps",
        "cours", "bras", "ananas", "matelas", "paris", "lilas", "velours", "anglais", "francais", "jamais", "toujours",
        "dehors", "fois", "parfois", "gras", "pois", "radis", "cassis", "mais", "avis", "puits", "tennis", "alors",
    )

    private fun singular(w: String): String = when {
        w.codePointCount(0, w.length) <= 3 || w in INVARIABLE -> w
        w.endsWith("eaux") || w.endsWith("eux") -> w.dropLast(1)
        w.endsWith("aux") -> w.dropLast(3) + "al"
        w.endsWith("s") && !w.endsWith("ss") -> w.dropLast(1)
        else -> w
    }

    /** Clé d'un tag : minuscules, sans accents, mots séparés par des tirets, pluriel simple retiré. */
    fun key(s: String): String {
        val lower = buildString {
            s.lowercase(Locale.ROOT).codePoints().forEach { cp ->
                val c = String(Character.toChars(cp))
                append(ACCENTS[c] ?: c)
            }
        }
        val words = mutableListOf<String>()
        val w = StringBuilder()
        lower.codePoints().forEach { cp ->
            if (Character.isLetterOrDigit(cp)) w.appendCodePoint(cp)
            else if (w.isNotEmpty()) { words += singular(w.toString()); w.clear() }
        }
        if (w.isNotEmpty()) words += singular(w.toString())
        var k = words.joinToString("-")
        if (k.codePointCount(0, k.length) > MAX_KEY) k = k.substring(0, k.offsetByCodePoints(0, MAX_KEY)).trimEnd('-')
        return k
    }

    /** Libellé d'un tag tapé à la main : sans « # », espaces resserrés, 30 caractères au plus. */
    fun cleanLabel(s: String): String {
        var l = s.trim().trimStart('#').trim().split(Regex("\\s+")).filter { it.isNotEmpty() }.joinToString(" ")
        if (l.codePointCount(0, l.length) > MAX_LABEL) l = l.substring(0, l.offsetByCodePoints(0, MAX_LABEL)).trim()
        return if (key(l).isEmpty()) "" else l
    }

    /** « Autre » : clé du tag tapé, ou "" s'il ne contient rien d'utile. */
    fun otherKey(typed: String): String = key(cleanLabel(typed))

    /** Liste de départ d'une catégorie. */
    fun starter(category: LinkCategory): TagSet =
        TagSet(category, STARTER[category].orEmpty().map { TagEntry(key(it), it) })

    /** Liste de la tribu pour une catégorie (celle de départ si elle n'est pas connue). */
    fun setFor(sets: List<TagSet>?, category: LinkCategory): TagSet =
        sets?.find { it.category == category } ?: starter(category)

    /** Libellé d'une clé : celui de la tribu, sinon celui de départ, sinon la clé sans tirets. */
    fun label(sets: List<TagSet>?, category: LinkCategory, key: String): String =
        setFor(sets, category).tags.find { it.key == key }?.label
            ?: STARTER[category].orEmpty().find { key(it) == key }
            ?: key.replace("-", " ")

    /**
     * Puces proposées à l'ajout : les tags visibles, les plus utilisés dans la
     * catégorie en tête (à égalité, l'ordre de la tribu), puis les tags cochés
     * qui n'y sont pas (masqués, d'une autre tribu).
     */
    fun picker(set: TagSet, links: List<Link>, chosen: List<String> = emptyList()): List<TagEntry> {
        val use = links.filter { it.category == set.category }.flatMap { it.tags }.groupingBy { it }.eachCount()
        val visible = set.tags.withIndex().filter { !it.value.hidden }
            .sortedWith(compareByDescending<IndexedValue<TagEntry>> { use[it.value.key] ?: 0 }.thenBy { it.index })
            .map { it.value }
        val extra = chosen.filter { k -> visible.none { it.key == k } }
            .map { k -> set.tags.find { it.key == k } ?: TagEntry(k, k.replace("-", " ")) }
        return visible + extra
    }

    /** Coche ou décoche une clé. */
    fun toggle(chosen: List<String>, key: String): List<String> = if (key in chosen) chosen - key else chosen + key

    /**
     * Tags affichés à l'ajout : tant qu'on n'y a pas touché, les suggestions
     * (deux au plus, d'après le titre) sont cochées d'office en plus des tags choisis.
     */
    fun withSuggested(tags: List<String>, suggested: List<String>, touched: Boolean): List<String> {
        if (touched) return tags
        val keys = tags.map { key(it) }
        return tags + suggested.filter { it !in keys }
    }

    /** Changement de catégorie : un tag coché qui existe aussi dans la nouvelle liste reste coché. */
    fun carry(chosen: List<String>, next: TagSet): List<String> =
        chosen.filter { k -> next.tags.any { it.key == k && !it.hidden } }

    fun chipId(category: LinkCategory, key: String) = "${category.name}|$key"

    data class Filter(
        /** Idées qui portent tous les tags choisis. */
        val links: List<Link>,
        /** Puces de la ligne de filtres, dans l'ordre à afficher. */
        val chips: List<TagChip>,
        /** Tags choisis encore valables (un tag absent de ces idées est oublié). */
        val active: List<String>,
        /** Les idées mêlent plusieurs catégories (dossier) : puces avec leur petit carré. */
        val mixed: Boolean,
    )

    // Ordre alphabétique français, comme localeCompare(…, "fr") sur le web
    private val french = java.text.Collator.getInstance(Locale.FRENCH)

    /**
     * Ligne de tags d'une catégorie ou d'un dossier. Plusieurs tags choisis =
     * les idées qui les ont tous. Seuls les tags présents apparaissent ; un tag
     * qui ne laisserait aucune idée disparaît. Une seule catégorie : ordre de la
     * tribu ; plusieurs : les plus présents d'abord. Les tags masqués n'y sont pas.
     */
    fun filter(links: List<Link>, selected: List<String>, sets: List<TagSet>? = null): Filter {
        fun has(l: Link, id: String): Boolean {
            val (cat, key) = id.split("|", limit = 2)
            return l.category.name == cat && key in l.tags
        }
        val present = LinkedHashSet<String>()
        links.forEach { l -> l.tags.forEach { present += chipId(l.category, it) } }
        val active = selected.filter { it in present }
        val list = links.filter { l -> active.all { has(l, it) } }
        val mixed = links.map { it.category }.distinct().size > 1
        val counts = list.flatMap { l -> l.tags.map { chipId(l.category, it) } }.groupingBy { it }.eachCount()
        fun rank(cat: LinkCategory, key: String): Int =
            setFor(sets, cat).tags.indexOfFirst { it.key == key }.let { if (it < 0) Int.MAX_VALUE else it }
        fun hidden(cat: LinkCategory, key: String) = setFor(sets, cat).tags.find { it.key == key }?.hidden == true
        val chips = present.mapNotNull { id ->
            val (catName, key) = id.split("|", limit = 2)
            val cat = LinkCategory.valueOf(catName)
            val on = id in active
            val count = if (on) list.size else counts[id] ?: 0
            if (!on && (count == 0 || hidden(cat, key))) null
            else TagChip(id, cat, key, label(sets, cat, key), count, on)
        }
        val byRank = compareBy<TagChip> { rank(it.category, it.key) }.thenComparator { a, b -> french.compare(a.label, b.label) }
        val sorted = if (mixed) chips.sortedWith(compareByDescending<TagChip> { it.count }.then(byRank)) else chips.sortedWith(byRank)
        return Filter(list, sorted, active, mixed)
    }

    /** Idées sans tag (« Les ranger »). */
    fun untagged(links: List<Link>): List<Link> = links.filter { it.tags.isEmpty() }

    /**
     * Message du premier passage après la reprise des anciens tags, ou null s'il
     * n'y a rien eu à reprendre. « 14 tags retrouvés, 3 ajoutés. 23 idées sans
     * tag : les ranger en 2 minutes ? »
     */
    fun importMessage(sets: List<TagSet>, untaggedCount: Int): String? {
        val matched = sets.sumOf { it.importedMatched }
        val added = sets.sumOf { it.importedAdded }
        if (matched == 0 && added == 0) return null
        fun s(n: Int) = if (n > 1) "s" else ""
        val parts = listOfNotNull(
            if (matched > 0) "$matched tag${s(matched)} retrouvé${s(matched)}" else null,
            if (added > 0) "$added ajouté${s(added)}" else null,
        )
        var msg = parts.joinToString(", ") + "."
        msg = msg.replaceFirstChar { it.uppercase() }
        if (untaggedCount > 0) {
            val minutes = maxOf(1, (untaggedCount + 11) / 12)
            msg += " $untaggedCount idée${s(untaggedCount)} sans tag : les ranger en $minutes minute${s(minutes)} ?"
        }
        return msg
    }
}
