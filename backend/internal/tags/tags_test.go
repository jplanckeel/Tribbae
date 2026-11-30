package tags

import (
	"slices"
	"testing"
)

// Mêmes cas que frontend/src/lib/tagSets.test.ts et TagSetsTest.kt
func TestKey(t *testing.T) {
	for in, want := range map[string]string{
		"Plein air":        "plein-air",
		"plein-air":        "plein-air",
		"#Pleinair":        "pleinair",
		"Jeux d'eau":       "jeu-d-eau",
		"desserts":         "dessert",
		"Gâteaux":          "gateau",
		"animaux":          "animal",
		"Noël":             "noel",
		"petit-déjeuner":   "petit-dejeuner",
		"sans four":        "sans-four",
		"avec les enfants": "avec-les-enfant",
		"  BD  ":           "bd",
		"Pâques":           "paque",
		"repas":            "repas",
		"Œufs":             "oeuf",
		"jeu  -  vidéo !":  "jeu-video",
		"#":                "",
		"":                 "",
		"3 ans":            "3-ans", "dehors": "dehors",
		"Saint-Martin": "saint-martin",
		"lumières":     "lumiere",
	} {
		if got := Key(in); got != want {
			t.Errorf("Key(%q) = %q, want %q", in, got, want)
		}
	}
}

// Une clé est stable : la normaliser de nouveau ne la change pas.
func TestKeyIsIdempotent(t *testing.T) {
	for _, cat := range Categories {
		for _, tag := range Starter(cat) {
			if again := Key(tag.Key); again != tag.Key {
				t.Errorf("%s : Key(%q) = %q", cat, tag.Key, again)
			}
		}
	}
}

func TestStarterLists(t *testing.T) {
	sizes := map[string]int{
		"LINK_CATEGORY_RECETTE": 16, "LINK_CATEGORY_ACTIVITE": 16, "LINK_CATEGORY_EVENEMENT": 16,
		"LINK_CATEGORY_LIVRE": 13, "LINK_CATEGORY_CADEAU": 14, "LINK_CATEGORY_DECORATION": 12,
	}
	for _, cat := range Categories {
		list := Starter(cat)
		if len(list) != sizes[cat] {
			t.Errorf("%s : %d tags, want %d", cat, len(list), sizes[cat])
		}
		seen := map[string]bool{}
		for _, tag := range list {
			if seen[tag.Key] {
				t.Errorf("%s : clé %q en double", cat, tag.Key)
			}
			seen[tag.Key] = true
		}
	}
	if got := Keys(Starter("LINK_CATEGORY_RECETTE"))[:3]; !slices.Equal(got, []string{"dessert", "plat", "gouter"}) {
		t.Errorf("recettes : %v", got)
	}
	if len(Starter("LINK_CATEGORY_IDEE")) != 0 {
		t.Error("catégorie inconnue : liste non vide")
	}
}

func TestNormalizeAndLabels(t *testing.T) {
	got := Normalize([]string{"#Plein air", "plein-air", " ", "Saint-Martin", "dessert"})
	want := []Tag{{Key: "plein-air", Label: "Plein air"}, {Key: "saint-martin", Label: "Saint-Martin"}, {Key: "dessert", Label: "dessert"}}
	if !slices.Equal(got, want) {
		t.Errorf("Normalize = %+v", got)
	}
	if l := CleanLabel("  #un   tag   beaucoup   trop   long   pour   la   liste  "); l != "un tag beaucoup trop long pour" {
		t.Errorf("CleanLabel = %q", l)
	}
	if l := FallbackLabel("LINK_CATEGORY_RECETTE", "gouter"); l != "goûter" {
		t.Errorf("FallbackLabel départ = %q", l)
	}
	if l := FallbackLabel("LINK_CATEGORY_RECETTE", "saint-martin"); l != "saint martin" {
		t.Errorf("FallbackLabel autre = %q", l)
	}
}

func TestMatch(t *testing.T) {
	for _, c := range []struct{ cat, raw, want string }{
		{"LINK_CATEGORY_ACTIVITE", "pleinair", "dehors"},
		{"LINK_CATEGORY_ACTIVITE", "Plein air", "dehors"},
		{"LINK_CATEGORY_ACTIVITE", "pluie", "jour-de-pluie"},
		{"LINK_CATEGORY_RECETTE", "Desserts", "dessert"},
		{"LINK_CATEGORY_CADEAU", "Plein air", "plein-air"},
		{"LINK_CATEGORY_ACTIVITE", "saint-martin", ""},
		{"LINK_CATEGORY_CADEAU", "Noël", ""},
	} {
		if got := Match(c.cat, c.raw); got != c.want {
			t.Errorf("Match(%s, %q) = %q, want %q", c.cat, c.raw, got, c.want)
		}
	}
}

func TestSuggest(t *testing.T) {
	recipes := Starter("LINK_CATEGORY_RECETTE")
	for _, c := range []struct {
		title, desc string
		hints       []string
		want        []string
	}{
		{"Crumble aux pommes", "", nil, []string{"dessert"}},
		{"Muffins à la banane", "Parfait pour le goûter, rapide à faire", nil, []string{"gouter", "rapide"}},
		{"Soupe de potiron", "", nil, []string{"soupe", "de-saison"}},
		{"Gratin de légumes", "", []string{"végétarien"}, []string{"plat", "vege"}},
		{"Recette mystère", "", nil, []string{}},
	} {
		if got := Suggest("LINK_CATEGORY_RECETTE", c.title, c.desc, c.hints, recipes); !slices.Equal(got, c.want) {
			t.Errorf("Suggest(%q) = %v, want %v", c.title, got, c.want)
		}
	}
	// Un tag masqué n'est jamais suggéré
	hidden := Starter("LINK_CATEGORY_RECETTE")
	hidden[0].Hidden = true
	if got := Suggest("LINK_CATEGORY_RECETTE", "Crumble", "", nil, hidden); len(got) != 0 {
		t.Errorf("tag masqué suggéré : %v", got)
	}
	if got := Suggest("LINK_CATEGORY_ACTIVITE", "Cabane en carton un jour de pluie", "", nil, Starter("LINK_CATEGORY_ACTIVITE")); !slices.Equal(got, []string{"jour-de-pluie", "bricolage"}) {
		t.Errorf("activité : %v", got)
	}
}

// Chaque synonyme et chaque mot-clé vise un tag de départ de sa catégorie.
func TestSynonymsAndKeywordsTargetStarterTags(t *testing.T) {
	for cat, m := range synonyms {
		for from, to := range m {
			if !IsStarter(cat, to) {
				t.Errorf("%s : synonyme %q → %q, qui n'est pas un tag de départ", cat, from, to)
			}
		}
	}
	for cat, m := range keywords {
		for tag := range m {
			if !IsStarter(cat, tag) {
				t.Errorf("%s : mots-clés de %q, qui n'est pas un tag de départ", cat, tag)
			}
		}
	}
}
