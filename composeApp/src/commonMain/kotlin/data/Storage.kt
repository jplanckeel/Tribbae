package data

/**
 * Interface de persistance. Implémentée côté Android avec SharedPreferences.
 */
interface Storage {
    fun saveLinks(links: List<Link>)
    fun loadLinks(): List<Link>
    fun saveFolders(folders: List<Folder>)
    fun loadFolders(): List<Folder>
    /** Tags par catégorie de la tribu (data/TagSets.kt), en JSON, pour le hors-ligne. */
    fun saveTagSets(json: String) {}
    fun loadTagSets(): String? = null
    fun saveChildren(children: List<Child>)
    fun loadChildren(): List<Child>
    fun saveToken(token: String)
    fun loadToken(): String?

    /** Date (ms) de la dernière recherche d'image par idée : évite de relancer les mêmes sites à chaque ouverture. */
    fun saveImageChecks(checks: Map<String, Long>) {}
    fun loadImageChecks(): Map<String, Long> = emptyMap()

    /** Changements pas encore reçus par le serveur (voir PendingChanges). */
    /** Idées aimées : la dernière liste reçue, pour l'onglet J'aime hors ligne. */
    fun saveLiked(links: List<Link>) {}
    fun loadLiked(): List<Link> = emptyList()

    fun savePending(pending: PendingChanges) {}
    fun loadPending(): PendingChanges = PendingChanges()

    /** Cadeaux réservés sans compte depuis cet appareil, en attente de l'e-mail (id → échéance en ms). */
    fun saveGiftPending(pending: Map<String, Long>) {}
    fun loadGiftPending(): Map<String, Long> = emptyMap()

    /** Ancienne liste de courses gardée sur l'appareil (avant la liste partagée) : lue une fois pour la reprendre. */
    fun loadShopping(): ShoppingSelection = ShoppingSelection()
    fun clearOldShopping() {}

    /** « Les courses » : liste de la tribu et changements en attente (voir ShoppingRepository), en JSON. */
    fun saveShoppingList(json: String) {}
    fun loadShoppingList(): String? = null
}
