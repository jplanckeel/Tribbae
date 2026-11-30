// Package tags gère les tags des idées, rangés par catégorie.
//
// Chaque catégorie arrive avec une liste de départ (Recettes : dessert, plat,
// goûter…) que chaque tribu peut ensuite modifier : ajouter, renommer, masquer,
// réordonner (collection tribe_tag_sets, créée à la première modification ;
// sans elle, la liste de départ). Une idée garde des clés normalisées
// (minuscules, sans accents, tirets, pluriel simple) : « Plein air »,
// « plein-air » et « #pleinair » ne font plus trois tags.
//
// Les listes de départ et la normalisation existent aussi chez les clients
// (frontend/src/lib/tagSets.ts ↔ composeApp/.../data/TagSets.kt), avec les
// mêmes cas de test : les changer ensemble.
package tags

import (
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	// MaxLabel : longueur d'un tag affiché (« petit-déjeuner », « avec les enfants »)
	MaxLabel = 30
	// MaxKey : longueur d'une clé normalisée
	MaxKey = 40
	// MaxPerSet : tags dans la liste d'une catégorie (départ + ajouts de la tribu)
	MaxPerSet = 60
)

// Categories : les catégories qui ont une liste de tags (enum de link.proto).
var Categories = []string{
	"LINK_CATEGORY_ACTIVITE", "LINK_CATEGORY_CADEAU", "LINK_CATEGORY_EVENEMENT",
	"LINK_CATEGORY_RECETTE", "LINK_CATEGORY_LIVRE", "LINK_CATEGORY_DECORATION",
}

// starterLabels : les tags de départ de chaque catégorie, dans l'ordre proposé
// (le type, le moment, le lieu, l'envie). Un même mot peut exister dans deux
// catégories : ce sont deux tags distincts.
var starterLabels = map[string][]string{
	"LINK_CATEGORY_RECETTE": {
		"dessert", "plat", "goûter", "apéro", "entrée", "soupe", "salade", "petit-déjeuner",
		"rapide", "végé", "sans four", "batch cooking", "fête", "pique-nique", "avec les enfants", "de saison",
	},
	"LINK_CATEGORY_ACTIVITE": {
		"bricolage", "peinture", "pâte à modeler", "à la maison", "dehors", "jeux", "jeux d'eau", "nature",
		"sport", "musique", "cuisine", "science", "calme", "jour de pluie", "motricité", "sans écran",
	},
	"LINK_CATEGORY_EVENEMENT": {
		"parc", "aire de jeux", "musée", "spectacle", "cinéma", "ferme", "zoo", "fête",
		"marché", "piscine", "plage", "montagne", "restaurant", "balade", "vélo", "gratuit",
	},
	"LINK_CATEGORY_LIVRE": {
		"album", "imagier", "roman", "BD", "documentaire", "pour dormir", "premières lectures",
		"contes", "humour", "émotions", "animaux", "livre-jeu", "à écouter",
	},
	"LINK_CATEGORY_CADEAU": {
		"jouet", "jeu de société", "créatif", "livre", "peluche", "déguisement", "plein air",
		"musique", "puzzle", "construction", "expérience", "déco chambre", "fait main", "petit prix",
	},
	"LINK_CATEGORY_DECORATION": {
		"chambre", "salle de jeux", "Noël", "Halloween", "Pâques", "anniversaire", "fait main",
		"rangement", "mur", "lumières", "de saison", "à imprimer",
	},
}

// Tag : une entrée de la liste d'une catégorie.
type Tag struct {
	Key   string `bson:"key"`
	Label string `bson:"label"`
	// Hidden : plus proposé à l'ajout ni en filtre ; les idées le gardent
	Hidden bool `bson:"hidden"`
	// AddedBy : compte qui l'a ajouté à la liste de la tribu (vide pour un tag de départ)
	AddedBy string `bson:"added_by,omitempty"`
}

// Starter retourne la liste de départ d'une catégorie (copie), vide si la
// catégorie n'en a pas.
func Starter(category string) []Tag {
	labels := starterLabels[category]
	out := make([]Tag, 0, len(labels))
	for _, l := range labels {
		out = append(out, Tag{Key: Key(l), Label: l})
	}
	return out
}

// IsStarter dit si key est un tag de départ de la catégorie.
func IsStarter(category, key string) bool {
	for _, l := range starterLabels[category] {
		if Key(l) == key {
			return true
		}
	}
	return false
}

// accents : lettres accentuées du français (et quelques voisines), ramenées à
// leur lettre de base. Même table chez les clients.
var accents = strings.NewReplacer(
	"à", "a", "â", "a", "ä", "a", "á", "a", "ã", "a", "å", "a",
	"ç", "c",
	"é", "e", "è", "e", "ê", "e", "ë", "e",
	"î", "i", "ï", "i", "í", "i", "ì", "i",
	"ô", "o", "ö", "o", "ó", "o", "ò", "o", "õ", "o",
	"ù", "u", "û", "u", "ü", "u", "ú", "u",
	"ÿ", "y", "ñ", "n", "œ", "oe", "æ", "ae", "ß", "ss",
)

// invariable : mots terminés par s ou x qui ne sont pas des pluriels.
var invariable = map[string]bool{
	"sans": true, "dans": true, "plus": true, "moins": true, "temps": true, "mois": true,
	"jus": true, "bois": true, "noix": true, "prix": true, "choix": true, "souris": true,
	"frais": true, "gris": true, "repas": true, "tapis": true, "ours": true, "puis": true,
	"depuis": true, "vers": true, "sous": true, "tres": true, "apres": true, "corps": true,
	"cours": true, "bras": true, "ananas": true, "matelas": true, "paris": true, "lilas": true,
	"velours": true, "anglais": true, "francais": true, "jamais": true, "toujours": true,
	"dehors": true, "fois": true, "parfois": true, "gras": true, "pois": true, "radis": true,
	"cassis": true, "mais": true, "avis": true, "puits": true, "tennis": true, "alors": true,
}

// singular retire un pluriel simple : desserts → dessert, jeux → jeu,
// gâteaux → gateau, animaux → animal. Les mots courts et invariables restent.
func singular(w string) string {
	if utf8.RuneCountInString(w) <= 3 || invariable[w] {
		return w
	}
	switch {
	case strings.HasSuffix(w, "eaux"), strings.HasSuffix(w, "eux"):
		return w[:len(w)-1]
	case strings.HasSuffix(w, "aux"):
		return w[:len(w)-3] + "al"
	case strings.HasSuffix(w, "s") && !strings.HasSuffix(w, "ss"):
		return w[:len(w)-1]
	}
	return w
}

// Key normalise un tag : minuscules, sans accents, mots séparés par des tirets,
// pluriel simple retiré. « Plein air », « plein-air » et « #Pleinair »
// donnent plein-air, plein-air et pleinair ; « Jeux d'eau » donne jeu-d-eau.
// Vide si rien ne reste.
func Key(s string) string {
	s = accents.Replace(strings.ToLower(s))
	var words []string
	var b strings.Builder
	flush := func() {
		if b.Len() > 0 {
			words = append(words, singular(b.String()))
			b.Reset()
		}
	}
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		} else if unicode.IsLetter(r) || unicode.IsDigit(r) {
			b.WriteRune(r) // autre alphabet : gardé tel quel
		} else {
			flush()
		}
	}
	flush()
	k := strings.Join(words, "-")
	if len(k) > MaxKey {
		k = strings.TrimRight(truncateRunes(k, MaxKey), "-")
	}
	return k
}

func truncateRunes(s string, n int) string {
	i := 0
	for j := range s {
		if i == n {
			return s[:j]
		}
		i++
	}
	return s
}

// CleanLabel retourne le libellé d'un tag tapé à la main : sans « # », espaces
// resserrés, 30 caractères au plus. Vide s'il ne contient rien d'utile.
func CleanLabel(s string) string {
	s = strings.Join(strings.Fields(strings.TrimLeft(strings.TrimSpace(s), "#")), " ")
	if utf8.RuneCountInString(s) > MaxLabel {
		s = strings.TrimSpace(truncateRunes(s, MaxLabel))
	}
	if Key(s) == "" {
		return ""
	}
	return s
}

// FallbackLabel : libellé d'une clé absente de la liste (idée d'une autre
// tribu) : celui du tag de départ s'il en est un, sinon la clé, tirets en espaces.
func FallbackLabel(category, key string) string {
	for _, l := range starterLabels[category] {
		if Key(l) == key {
			return l
		}
	}
	return strings.ReplaceAll(key, "-", " ")
}

// Normalize transforme les tags reçus d'un client (clés, libellés, anciens
// « #tags ») en tags {clé, libellé}, sans doublon, dans l'ordre reçu.
func Normalize(in []string) []Tag {
	out := make([]Tag, 0, len(in))
	seen := map[string]bool{}
	for _, raw := range in {
		label := CleanLabel(raw)
		k := Key(label)
		if k == "" || seen[k] {
			continue
		}
		seen[k] = true
		out = append(out, Tag{Key: k, Label: label})
	}
	return out
}

// Keys retourne les clés de tags.
func Keys(ts []Tag) []string {
	out := make([]string, len(ts))
	for i, t := range ts {
		out[i] = t.Key
	}
	return out
}
