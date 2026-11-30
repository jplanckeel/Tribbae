package data

import kotlin.test.Test
import kotlin.test.assertEquals

class TagSetsRepositoryTest {
    /** « Autre » hors ligne : le tag rejoint aussitôt la liste de la catégorie, une seule fois. */
    @Test
    fun seenTagsJoinTheLocalList() {
        val repo = LinkRepository()
        repo.seeTags(LinkCategory.ACTIVITE, listOf("dehors", "Saint-Martin", "saint martin"), me = "alice")
        val set = TagSets.setFor(repo.tagSets.value, LinkCategory.ACTIVITE)
        assertEquals(TagSets.starter(LinkCategory.ACTIVITE).tags.size + 1, set.tags.size)
        assertEquals(TagEntry("saint-martin", "Saint-Martin", addedBy = "alice"), set.tags.last())
        // Déjà connu : rien ne change
        repo.seeTags(LinkCategory.ACTIVITE, listOf("Saint-Martin"), me = "bob")
        assertEquals(set, TagSets.setFor(repo.tagSets.value, LinkCategory.ACTIVITE))
        // Une liste reçue du serveur remplace celle de l'appareil
        repo.setTagSet(TagSets.starter(LinkCategory.ACTIVITE))
        assertEquals(TagSets.starter(LinkCategory.ACTIVITE).tags, TagSets.setFor(repo.tagSets.value, LinkCategory.ACTIVITE).tags)
    }
}
