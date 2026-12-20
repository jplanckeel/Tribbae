package data

/**
 * « Offrir une idée » : liste de cadeaux partagée. Personne ne voit qui offre
 * quoi ; chacun voit si un cadeau est libre, réservé ou offert, et les siens.
 * Mêmes libellés et mêmes cas que frontend/src/lib/gifts.ts (gifts.test.ts).
 */
object Gifts {
    enum class Tone { FREE, MINE, TAKEN, DONE }

    data class State(
        val label: String,
        val long: String,
        val sub: String,
        val tone: Tone,
        val free: Boolean,
        val mine: Boolean,
        val dim: Boolean,
        val strike: Boolean,
    )

    /** « ours » : la tribu de la liste l'a acheté (« On l'a acheté ») ; les autres lisent « bought ». */
    fun state(status: String?): State = when (status) {
        "mine" -> State("Vous l'offrez", "Vous l'offrez", "Pas encore acheté", Tone.MINE, free = false, mine = true, dim = false, strike = false)
        "mine_bought" -> State("Acheté par vous", "Acheté, il n'y a plus qu'à l'emballer", "Les autres le voient comme offert", Tone.DONE, free = false, mine = true, dim = false, strike = false)
        "pending" -> State("Vous l'offrez", "Vous l'offrez", "Le lien reçu par e-mail sert à dire « C'est acheté » ou à le libérer.", Tone.MINE, free = false, mine = true, dim = false, strike = false)
        "ours" -> State("On l'a acheté", "Vous l'avez acheté", "Les proches le voient comme offert : personne ne le réservera.", Tone.DONE, free = false, mine = false, dim = true, strike = false)
        "reserved" -> State("Réservé", "Quelqu'un s'en occupe", "Personne ne sait qui, pas même la personne qui a fait la liste.", Tone.TAKEN, free = false, mine = false, dim = true, strike = false)
        "bought" -> State("Offert", "Déjà acheté", "Rien à faire de ce côté", Tone.DONE, free = false, mine = false, dim = true, strike = true)
        else -> State("Libre", "Personne ne l'offre encore", "Réservez-le pour qu'il ne soit pas offert deux fois.", Tone.FREE, free = true, mine = false, dim = false, strike = false)
    }

    data class Progress(val done: Int, val taken: Int, val free: Int, val pDone: Int, val pTaken: Int, val label: String, val freeLabel: String)

    private fun plural(n: Int, one: String, many: String) = "$n ${if (n > 1) many else one}"

    fun progress(statuses: List<String>): Progress {
        val total = statuses.size
        val done = statuses.count { it == "bought" || it == "mine_bought" || it == "ours" }
        val taken = statuses.count { it == "reserved" || it == "mine" || it == "pending" }
        val free = total - done - taken
        fun pct(n: Int) = if (total == 0) 0 else Math.round(n * 100f / total)
        return Progress(
            done, taken, free, pct(done), pct(taken),
            "${plural(done, "offert", "offerts")} · ${plural(taken, "réservé", "réservés")}",
            plural(free, "encore libre", "encore libres"),
        )
    }

    enum class Filter(val label: String) { ALL("Tout"), FREE("À offrir"), MINE("Mes cadeaux") }

    fun matches(status: String?, filter: Filter): Boolean {
        val s = state(status)
        return when (filter) {
            Filter.ALL -> true
            Filter.FREE -> s.free
            Filter.MINE -> s.mine
        }
    }

    /** Créatrice de la liste : seulement le nombre d'idées qui ont trouvé preneur. */
    fun surpriseLabel(statuses: List<String>): String {
        // Ce que la tribu a déjà ne compte pas : ce n'est pas une surprise
        val list = statuses.filter { it != "ours" }
        val total = list.size
        val taken = list.count { it.isNotEmpty() }
        if (taken == 0) return "Aucune idée n'a encore trouvé preneur."
        return "$taken ${if (taken > 1) "idées" else "idée"} sur $total ${if (taken > 1) "ont" else "a"} trouvé preneur."
    }

    /** Réservé sans compte depuis cet appareil : « Vous l'offrez » le temps de voir la liste jusqu'à la fête. */
    const val PENDING_MS = 180 * 24 * 60 * 60 * 1000L

    /** Réservations faites sans compte depuis cet appareil, encore à afficher. */
    fun stillPending(all: Map<String, Long>, now: Long): Map<String, Long> = all.filterValues { it > now }

    /**
     * Statut affiché sur le lien de partage : celui du serveur, ou « Vous l'offrez » (« pending ») pour
     * cet appareil tant que le cadeau reste réservé ; libéré par le lien de l'e-mail, il redevient libre.
     */
    fun sharedStatus(serverStatus: String?, pendingHere: Boolean): String =
        if (pendingHere && serverStatus == "reserved") "pending" else serverStatus.orEmpty()

    /** Message d'un refus du serveur (mêmes textes que frenchMessage dans lib/api.ts). */
    fun errorMessage(raw: String): String = when {
        "gift already reserved" in raw -> "Quelqu'un vient de le réserver."
        "gift reservations are off" in raw -> "Cette liste n'accepte plus de réservations."
        "too many gift reservations" in raw -> "Vous avez déjà réservé 5 cadeaux sur cette liste aujourd'hui : réessayez demain."
        "(429)" in raw -> "Trop de tentatives, réessayez dans une minute."
        "(400)" in raw -> "Vérifiez votre prénom et votre adresse e-mail."
        "(404)" in raw -> "Introuvable — l'élément a peut-être été supprimé."
        else -> "Le cadeau n'a pas pu être mis à jour. Vérifiez votre connexion."
    }

    /** Statut renvoyé par le serveur après une action de l'offreur (compte). */
    fun mineFrom(serverStatus: String): String = when (serverStatus) {
        "bought" -> "mine_bought"
        "reserved" -> "mine"
        "ours" -> "ours"
        else -> ""
    }
}
