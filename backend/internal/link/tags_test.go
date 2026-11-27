package link

import (
	"context"
	"slices"
	"testing"

	"github.com/tribbae/backend/internal/tags"
)

// Les tags d'une idée sont enregistrés en clés normalisées, et ceux reçus
// rejoignent la liste de la tribu (tags.Service.Ensure).
func TestTagsAreSavedAsKeysAndSeen(t *testing.T) {
	_, db, cleanup := setupTestDB(t)
	defer cleanup()
	ctx := context.Background()
	svc := NewService(db.Collection("links"), db.Collection("folders"))
	type seen struct {
		user, category string
		tags           []tags.Tag
	}
	var calls []seen
	svc.SetTagsSeen(func(_ context.Context, userID, category string, ts []tags.Tag) error {
		calls = append(calls, seen{userID, category, ts})
		return nil
	})

	l, err := svc.Create(ctx, "alice", &Link{Title: "Cabane", Category: "LINK_CATEGORY_ACTIVITE", Tags: []string{"#Plein air", "plein-air", "Saint-Martin"}})
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(l.Tags, []string{"plein-air", "saint-martin"}) {
		t.Errorf("tags enregistrés : %v", l.Tags)
	}
	got, _ := svc.Get(ctx, l.ID.Hex(), "alice")
	if !slices.Equal(got.Tags, []string{"plein-air", "saint-martin"}) {
		t.Errorf("tags relus : %v", got.Tags)
	}
	if _, err := svc.Update(ctx, l.ID.Hex(), "alice", &Link{Title: "Cabane", Category: "LINK_CATEGORY_ACTIVITE", Tags: []string{"Jeux d'eau"}}); err != nil {
		t.Fatal(err)
	}
	if len(calls) != 2 || calls[0].user != "alice" || calls[0].category != "LINK_CATEGORY_ACTIVITE" ||
		calls[0].tags[0] != (tags.Tag{Key: "plein-air", Label: "Plein air"}) || calls[1].tags[0].Key != "jeu-d-eau" {
		t.Errorf("tags vus : %+v", calls)
	}
	// Sans tag : rien à voir
	if _, err := svc.Create(ctx, "alice", &Link{Title: "Sans tag", Category: "LINK_CATEGORY_ACTIVITE"}); err != nil {
		t.Fatal(err)
	}
	if len(calls) != 2 {
		t.Errorf("appel sans tag : %d", len(calls))
	}
}

// Explorer : filtre sur les tags de départ seulement, tous présents.
func TestCommunityFilterByStarterTags(t *testing.T) {
	_, db, cleanup := setupTestDB(t)
	defer cleanup()
	ctx := context.Background()
	svc := NewService(db.Collection("links"), db.Collection("folders"))
	for _, c := range []struct {
		title string
		tags  []string
	}{
		{"Crumble", []string{"dessert", "gouter"}},
		{"Tarte", []string{"dessert"}},
		{"Gâteau de mamie", []string{"dessert", "secret-de-famille"}},
	} {
		if _, err := db.Collection("links").InsertOne(ctx, Link{Title: c.title, Category: "LINK_CATEGORY_RECETTE", Tags: c.tags, Visibility: "public"}); err != nil {
			t.Fatal(err)
		}
	}
	titles := func(ls []*Link) []string {
		var out []string
		for _, l := range ls {
			out = append(out, l.Title)
		}
		slices.Sort(out)
		return out
	}
	both, _ := svc.ListCommunity(ctx, "LINK_CATEGORY_RECETTE", 10, "Desserts", "goûter")
	if got := titles(both); !slices.Equal(got, []string{"Crumble"}) {
		t.Errorf("dessert + goûter : %v", got)
	}
	// Un tag propre à une tribu est ignoré
	private, _ := svc.ListCommunity(ctx, "LINK_CATEGORY_RECETTE", 10, "secret-de-famille")
	if len(private) != 3 {
		t.Errorf("tag d'une tribu : %d idées, want 3", len(private))
	}
	if !hasAll([]string{"a", "b"}, []string{"b"}) || hasAll([]string{"a"}, []string{"a", "b"}) {
		t.Error("hasAll")
	}
}

// Créée par l'API, l'idée passe deux fois par sanitize : les libellés restent.
func TestSanitizeTwiceKeepsTagLabels(t *testing.T) {
	l := &Link{Title: "Crumble", Category: "LINK_CATEGORY_RECETTE", Tags: []string{"Brunch du dimanche"}}
	if err := l.sanitize(); err != nil {
		t.Fatal(err)
	}
	if err := l.sanitize(); err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(l.Tags, []string{"brunch-du-dimanche"}) || l.tagLabels[0].Label != "Brunch du dimanche" {
		t.Errorf("tags %v, libellés %+v", l.Tags, l.tagLabels)
	}
}
