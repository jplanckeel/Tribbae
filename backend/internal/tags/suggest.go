package tags

import (
	"slices"
	"strings"
)

// synonyms : anciens tags (clés) rapprochés d'un tag de départ de la même
// catégorie, à la reprise des tags existants et pour lire ce que l'IA propose.
// La pluralisation et les accents sont déjà absorbés par Key.
var synonyms = map[string]map[string]string{
	"LINK_CATEGORY_ACTIVITE": {
		"pleinair": "dehors", "plein-air": "dehors", "exterieur": "dehors", "en-exterieur": "dehors", "jardin": "dehors",
		"pluie": "jour-de-pluie", "jour-pluvieux": "jour-de-pluie", "temps-de-pluie": "jour-de-pluie",
		"interieur": "a-la-maison", "maison": "a-la-maison",
		"diy": "bricolage", "loisir-creatif": "bricolage", "creatif": "bricolage", "recup": "bricolage",
		"dessin": "peinture", "coloriage": "peinture",
		"pate-a-sel": "pate-a-modeler", "slime": "pate-a-modeler",
		"jeu-eau": "jeu-d-eau", "eau": "jeu-d-eau",
		"experience": "science",
		"yoga":       "calme", "relaxation": "calme", "zen": "calme",
		"ecran":      "sans-ecran",
		"patisserie": "cuisine",
		"foret":      "nature",
	},
	"LINK_CATEGORY_RECETTE": {
		"gateau": "dessert", "patisserie": "dessert", "sucre": "dessert",
		"encas": "gouter", "snack": "gouter",
		"aperitif":   "apero",
		"vegetarien": "vege", "vegan": "vege", "veggie": "vege", "vegetal": "vege",
		"facile": "rapide", "express": "rapide",
		"plat-principal": "plat",
		"petit-dej":      "petit-dejeuner", "brunch": "petit-dejeuner",
		"anniversaire": "fete", "noel": "fete",
		"enfant": "avec-les-enfant", "avec-enfant": "avec-les-enfant", "cuisine-enfant": "avec-les-enfant",
		"saison":       "de-saison",
		"sans-cuisson": "sans-four",
		"batch":        "batch-cooking",
	},
	"LINK_CATEGORY_EVENEMENT": {
		"expo": "musee", "exposition": "musee",
		"theatre": "spectacle", "concert": "spectacle", "cirque": "spectacle",
		"cine": "cinema", "film": "cinema",
		"ferme-pedagogique": "ferme",
		"baignade":          "piscine",
		"mer":               "plage",
		"rando":             "balade", "randonnee": "balade", "promenade": "balade",
		"gratuite": "gratuit",
		"festival": "fete",
	},
	"LINK_CATEGORY_LIVRE": {
		"bande-dessinee": "bd", "manga": "bd",
		"dormir": "pour-dormir", "coucher": "pour-dormir", "histoire-du-soir": "pour-dormir",
		"audio": "a-ecouter", "livre-audio": "a-ecouter",
		"drole": "humour",
	},
	"LINK_CATEGORY_CADEAU": {
		"jeu":      "jouet",
		"lego":     "construction",
		"diy":      "fait-main",
		"pas-cher": "petit-prix", "petit-budget": "petit-prix",
		"pleinair": "plein-air", "exterieur": "plein-air",
		"creative": "creatif",
	},
	"LINK_CATEGORY_DECORATION": {
		"deco-noel":  "noel",
		"anniv":      "anniversaire",
		"imprimable": "a-imprimer", "printable": "a-imprimer",
		"diy":       "fait-main",
		"guirlande": "lumiere", "lampe": "lumiere",
		"saison": "de-saison",
	},
}

// keywords : mots du titre ou de la description qui révèlent un tag de départ
// (« crumble » → dessert, « muffins » → goûter). Écrits comme on les lit,
// normalisés au chargement.
var keywords = map[string]map[string][]string{
	"LINK_CATEGORY_RECETTE": {
		"dessert":         {"crumble", "gâteau", "tarte", "mousse", "cookie", "brownie", "fondant", "clafoutis", "glace", "flan", "tiramisu", "cheesecake", "compote", "crème"},
		"gouter":          {"muffin", "madeleine", "biscuit", "crêpe", "gaufre", "cake", "banana bread"},
		"apero":           {"tapas", "dip", "houmous", "rillettes", "tartinade", "crackers", "apéritif"},
		"plat":            {"gratin", "lasagnes", "quiche", "poulet", "curry", "risotto", "spaghetti", "boeuf", "poisson", "ragoût", "couscous", "tajine", "hachis"},
		"soupe":           {"velouté", "potage", "bouillon"},
		"salade":          {"taboulé"},
		"petit-dejeuner":  {"porridge", "granola", "pancakes", "brioche", "smoothie", "petit déj"},
		"rapide":          {"express", "minute", "facile", "en 10 min", "en 15 min"},
		"vege":            {"végétarien", "vegan", "lentilles", "tofu", "pois chiches"},
		"sans-four":       {"sans cuisson", "no bake"},
		"batch-cooking":   {"batch"},
		"fete":            {"anniversaire", "Noël", "Pâques", "Halloween"},
		"pique-nique":     {"wrap", "sandwich"},
		"avec-les-enfant": {"enfants", "kids"},
		"de-saison":       {"automne", "hiver", "printemps", "été", "potiron", "courge", "citrouille"},
	},
	"LINK_CATEGORY_ACTIVITE": {
		"bricolage":      {"diy", "carton", "collage", "origami", "récup"},
		"peinture":       {"dessin", "coloriage", "aquarelle"},
		"pate-a-modeler": {"slime", "pâte à sel"},
		"dehors":         {"jardin", "extérieur", "plein air"},
		"jeu-d-eau":      {"bataille d'eau", "eau"},
		"nature":         {"forêt", "feuilles", "cabane", "insectes"},
		"sport":          {"vélo", "foot", "course", "yoga"},
		"musique":        {"chanson", "instrument"},
		"cuisine":        {"recette", "gâteau"},
		"science":        {"expérience", "volcan"},
		"calme":          {"relaxation", "puzzle"},
		"jour-de-pluie":  {"pluie"},
		"motricite":      {"parcours", "équilibre"},
		"sans-ecran":     {"écran"},
	},
	"LINK_CATEGORY_EVENEMENT": {
		"musee":      {"expo", "exposition"},
		"spectacle":  {"théâtre", "concert", "cirque", "marionnettes"},
		"cinema":     {"film"},
		"zoo":        {"aquarium", "safari"},
		"fete":       {"festival", "carnaval"},
		"piscine":    {"baignade"},
		"plage":      {"mer"},
		"montagne":   {"ski"},
		"restaurant": {"resto", "crêperie"},
		"balade":     {"rando", "randonnée", "promenade"},
	},
	"LINK_CATEGORY_LIVRE": {
		"bd":               {"bande dessinée", "manga", "comics"},
		"pour-dormir":      {"dormir", "coucher", "soir", "nuit"},
		"premiere-lecture": {"lecture", "lire"},
		"humour":           {"drôle", "rire"},
		"emotion":          {"colère", "peur"},
		"animal":           {"chat", "chien", "loup", "lapin"},
		"livre-jeu":        {"cherche et trouve"},
		"a-ecouter":        {"audio", "écouter"},
	},
	"LINK_CATEGORY_CADEAU": {
		"jeu-de-societe": {"jeu de cartes"},
		"creatif":        {"coloriage", "perles", "kit"},
		"peluche":        {"doudou"},
		"deguisement":    {"costume"},
		"plein-air":      {"trottinette", "vélo", "toboggan", "balançoire"},
		"musique":        {"instrument", "xylophone"},
		"construction":   {"lego", "duplo", "kapla"},
		"experience":     {"séjour", "atelier", "billet"},
		"deco-chambre":   {"veilleuse", "lampe"},
		"fait-main":      {"diy"},
		"petit-prix":     {"pas cher"},
	},
	"LINK_CATEGORY_DECORATION": {
		"noel":       {"sapin"},
		"halloween":  {"citrouille"},
		"rangement":  {"étagère", "boîte"},
		"mur":        {"affiche", "poster", "cadre"},
		"lumiere":    {"guirlande", "lampe"},
		"de-saison":  {"automne", "hiver", "printemps", "été"},
		"a-imprimer": {"imprimer", "printable"},
		"fait-main":  {"diy"},
	},
}

// keywordKeys : keywords normalisés (clé du tag → clés des mots), au chargement.
var keywordKeys = func() map[string]map[string][]string {
	out := map[string]map[string][]string{}
	for cat, m := range keywords {
		out[cat] = map[string][]string{}
		for tag, words := range m {
			for _, w := range words {
				out[cat][tag] = append(out[cat][tag], Key(w))
			}
		}
	}
	return out
}()

// Match rapproche un tag existant (ancien tag, tag proposé par l'IA) d'un tag
// de départ de la catégorie : même clé, ou synonyme connu. Vide sinon.
func Match(category, raw string) string {
	k := Key(raw)
	if k == "" {
		return ""
	}
	if IsStarter(category, k) {
		return k
	}
	if to, ok := synonyms[category][k]; ok && IsStarter(category, to) {
		return to
	}
	return ""
}

// MaxSuggested : tags cochés d'office à l'ajout d'une idée.
const MaxSuggested = 2

// Suggest choisit au plus deux tags de la liste (non masqués) d'après le titre
// et la description de l'idée, puis ce que l'IA a proposé (hints). Le titre
// pèse plus que la description ; à égalité, l'ordre de la liste l'emporte.
func Suggest(category, title, description string, hints []string, list []Tag) []string {
	text := "-" + Key(title) + "-"
	desc := "-" + Key(description) + "-"
	has := func(s, word string) bool { return word != "" && strings.Contains(s, "-"+word+"-") }
	hinted := map[string]bool{}
	for _, h := range hints {
		k := Key(h)
		hinted[k] = true
		if to, ok := synonyms[category][k]; ok {
			hinted[to] = true
		}
	}
	type scored struct {
		key   string
		score int
		order int
	}
	var found []scored
	for i, t := range list {
		if t.Hidden {
			continue
		}
		// Le meilleur indice compte (titre 2, description 1), plus 1 si le tag
		// lui-même est écrit, plus 1 si l'IA l'a proposé
		score := 0
		for _, w := range append([]string{t.Key}, keywordKeys[category][t.Key]...) {
			switch {
			case has(text, w):
				score = max(score, 2)
			case has(desc, w):
				score = max(score, 1)
			}
		}
		if score > 0 && (has(text, t.Key) || has(desc, t.Key)) {
			score++
		}
		if hinted[t.Key] {
			score++
		}
		if score > 0 {
			found = append(found, scored{t.Key, score, i})
		}
	}
	slices.SortStableFunc(found, func(a, b scored) int { return b.score - a.score })
	out := []string{}
	for _, f := range found {
		if len(out) == MaxSuggested {
			break
		}
		out = append(out, f.key)
	}
	return out
}
