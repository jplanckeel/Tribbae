package data

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

// Mêmes cas que frontend/src/lib/tagSets.test.ts et backend/internal/tags/tags_test.go
class TagSetsTest {
    @Test
    fun keyOfATag() {
        mapOf(
            "Plein air" to "plein-air",
            "plein-air" to "plein-air",
            "#Pleinair" to "pleinair",
            "Jeux d'eau" to "jeu-d-eau",
            "desserts" to "dessert",
            "Gâteaux" to "gateau",
            "animaux" to "animal",
            "Noël" to "noel",
            "petit-déjeuner" to "petit-dejeuner",
            "sans four" to "sans-four",
            "avec les enfants" to "avec-les-enfant",
            "  BD  " to "bd",
            "Pâques" to "paque",
            "repas" to "repas",
            "Œufs" to "oeuf",
            "jeu  -  vidéo !" to "jeu-video",
            "#" to "",
            "" to "",
            "3 ans" to "3-ans",
            "dehors" to "dehors",
            "Saint-Martin" to "saint-martin",
            "lumières" to "lumiere",
        ).forEach { (input, key) -> assertEquals(key, TagSets.key(input), input) }
        TagSets.STARTER.keys.forEach { cat ->
            TagSets.starter(cat).tags.forEach { assertEquals(it.key, TagSets.key(it.key)) }
        }
    }

    @Test
    fun starterLists() {
        mapOf(
            LinkCategory.RECETTE to 16, LinkCategory.ACTIVITE to 16, LinkCategory.EVENEMENT to 16,
            LinkCategory.LIVRE to 13, LinkCategory.CADEAU to 14, LinkCategory.DECORATION to 12,
        ).forEach { (cat, n) ->
            val keys = TagSets.starter(cat).tags.map { it.key }
            assertEquals(n, keys.size, cat.name)
            assertEquals(n, keys.toSet().size, cat.name)
        }
        assertEquals(listOf("dessert", "plat", "gouter"), TagSets.starter(LinkCategory.RECETTE).tags.take(3).map { it.key })
    }

    @Test
    fun cleansTypedTagsAndFindsLabels() {
        assertEquals("un tag beaucoup trop long pour", TagSets.cleanLabel("  #un   tag   beaucoup   trop   long   pour   la   liste  "))
        assertEquals("", TagSets.cleanLabel(" # "))
        assertEquals("saint-martin", TagSets.otherKey("#Saint Martin"))
        assertEquals("goûter", TagSets.label(null, LinkCategory.RECETTE, "gouter"))
        assertEquals("saint martin", TagSets.label(null, LinkCategory.RECETTE, "saint-martin"))
        val sets = listOf(TagSet(LinkCategory.RECETTE, listOf(TagEntry("gouter", "Goûter du mercredi"))))
        assertEquals("Goûter du mercredi", TagSets.label(sets, LinkCategory.RECETTE, "gouter"))
        assertEquals(13, TagSets.setFor(sets, LinkCategory.LIVRE).tags.size)
    }

    private val recipes = TagSet(
        LinkCategory.RECETTE,
        listOf(
            TagEntry("dessert", "dessert"), TagEntry("plat", "plat"), TagEntry("gouter", "goûter"),
            TagEntry("entree", "entrée", hidden = true), TagEntry("brunch", "Brunch"),
        ),
    )

    private fun link(id: String, category: LinkCategory, vararg tags: String) =
        Link(id = id, title = id, url = "", category = category, tags = tags.toList())

    @Test
    fun pickerPutsMostUsedFirstWithoutHiddenThenChosenOnes() {
        val links = listOf(
            link("a", LinkCategory.RECETTE, "gouter"),
            link("b", LinkCategory.RECETTE, "gouter", "brunch"),
            link("c", LinkCategory.ACTIVITE, "plat", "plat"),
        )
        assertEquals(listOf("gouter", "brunch", "dessert", "plat"), TagSets.picker(recipes, links).map { it.key })
        assertEquals(
            listOf("gouter", "brunch", "dessert", "plat", "entree", "saint-martin"),
            TagSets.picker(recipes, links, listOf("entree", "saint-martin")).map { it.key },
        )
    }

    @Test
    fun checksSuggestionsUntilTagsAreTouched() {
        assertEquals(listOf("Saint-Martin", "dessert"), TagSets.withSuggested(listOf("Saint-Martin"), listOf("dessert", "saint-martin"), false))
        assertEquals(listOf("plat"), TagSets.withSuggested(listOf("plat"), listOf("dessert"), true))
    }

    @Test
    fun togglesAndCarriesTagsToTheNewCategory() {
        assertEquals(listOf("a", "b"), TagSets.toggle(listOf("a"), "b"))
        assertEquals(listOf("b"), TagSets.toggle(listOf("a", "b"), "a"))
        assertEquals(listOf("fete"), TagSets.carry(listOf("fete", "dessert", "pique-nique"), TagSets.starter(LinkCategory.EVENEMENT)))
        assertEquals(listOf("plat"), TagSets.carry(listOf("entree", "plat"), recipes))
    }

    private val R = LinkCategory.RECETTE
    private val S = LinkCategory.EVENEMENT
    private val ideas = listOf(
        link("1", R, "dessert", "gouter"),
        link("2", R, "dessert", "gouter", "rapide"),
        link("3", R, "dessert"),
        link("4", R, "plat"),
        link("5", R),
        link("6", R, "secret"),
    )
    private val sets = listOf(TagSet(R, TagSets.starter(R).tags + TagEntry("secret", "Secret de famille", hidden = true)))

    @Test
    fun showsPresentTagsInTribeOrderWithCounts() {
        val f = TagSets.filter(ideas, emptyList(), sets)
        assertEquals(6, f.links.size)
        assertEquals(false, f.mixed)
        assertEquals(listOf("dessert 3", "plat 1", "goûter 2", "rapide 1"), f.chips.map { "${it.label} ${it.count}" })
    }

    @Test
    fun combinesTagsAndDropsThoseThatWouldLeaveNothing() {
        val f = TagSets.filter(ideas, listOf("RECETTE|dessert", "RECETTE|gouter"), sets)
        assertEquals(listOf("1", "2"), f.links.map { it.id })
        assertEquals(listOf("dessert 2 true", "goûter 2 true", "rapide 1 false"), f.chips.map { "${it.label} ${it.count} ${it.active}" })
    }

    @Test
    fun forgetsATagThatIsOnNoneOfTheseIdeas() {
        val f = TagSets.filter(ideas, listOf("RECETTE|noel"), sets)
        assertEquals(emptyList(), f.active)
        assertEquals(6, f.links.size)
    }

    @Test
    fun mixedFolderKeepsCategoriesApartAndPutsMostPresentFirst() {
        val folder = ideas.take(3) + listOf(link("7", S, "fete", "parc"), link("8", S, "parc"), link("9", R, "fete"))
        val f = TagSets.filter(folder, emptyList(), sets)
        assertEquals(true, f.mixed)
        // À égalité, la place du tag dans la liste de sa catégorie (parc est 1er des sorties)
        assertEquals(
            listOf("RECETTE|dessert 3", "EVENEMENT|parc 2", "RECETTE|gouter 2", "EVENEMENT|fete 1", "RECETTE|rapide 1", "RECETTE|fete 1"),
            f.chips.map { "${it.id} ${it.count}" },
        )
        val parc = TagSets.filter(folder, listOf("EVENEMENT|parc"), sets)
        assertEquals(listOf("7", "8"), parc.links.map { it.id })
        assertEquals(listOf("EVENEMENT|parc", "EVENEMENT|fete"), parc.chips.map { it.id })
    }

    @Test
    fun summarizesTheImportOfOldTags() {
        val sets = listOf(
            TagSet(LinkCategory.RECETTE, emptyList(), importedMatched = 10, importedAdded = 1),
            TagSet(LinkCategory.ACTIVITE, emptyList(), importedMatched = 4, importedAdded = 2),
        )
        assertEquals("14 tags retrouvés, 3 ajoutés. 23 idées sans tag : les ranger en 2 minutes ?", TagSets.importMessage(sets, 23))
        assertEquals("1 tag retrouvé.", TagSets.importMessage(listOf(TagSet(LinkCategory.RECETTE, emptyList(), importedMatched = 1)), 0))
        assertEquals("1 ajouté. 1 idée sans tag : les ranger en 1 minute ?", TagSets.importMessage(listOf(TagSet(LinkCategory.RECETTE, emptyList(), importedAdded = 1)), 1))
        assertNull(TagSets.importMessage(listOf(TagSets.starter(LinkCategory.RECETTE)), 5))
        assertEquals(2, TagSets.untagged(listOf(link("a", R), link("b", R, "x"), link("c", R))).size)
    }
}
