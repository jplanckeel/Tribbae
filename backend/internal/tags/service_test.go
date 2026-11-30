package tags

import (
	"context"
	"errors"
	"slices"
	"testing"
	"time"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

const (
	activity = "LINK_CATEGORY_ACTIVITE"
	recipe   = "LINK_CATEGORY_RECETTE"
	gift     = "LINK_CATEGORY_CADEAU"
)

// Alice et Bob forment une tribu ; Carol est seule.
type fixture struct {
	t     *testing.T
	ctx   context.Context
	db    *mongo.Database
	svc   *Service
	tribe map[string]string
}

func setup(t *testing.T) *fixture {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	t.Cleanup(cancel)
	client, err := mongo.Connect(options.Client().ApplyURI("mongodb://localhost:27017").SetServerSelectionTimeout(3 * time.Second))
	if err != nil || client.Ping(ctx, nil) != nil {
		t.Skip("Skipping test: MongoDB unavailable")
	}
	db := client.Database("tribbae_test_" + bson.NewObjectID().Hex())
	t.Cleanup(func() {
		_ = db.Drop(context.Background())
		_ = client.Disconnect(context.Background())
	})
	if _, err := db.Collection(Collection).Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys: bson.D{{Key: "tribe_id", Value: 1}, {Key: "category", Value: 1}}, Options: options.Index().SetUnique(true),
	}); err != nil {
		t.Fatal(err)
	}
	f := &fixture{t: t, ctx: ctx, db: db, tribe: map[string]string{"alice": "tribu-ab", "bob": "tribu-ab"}}
	household := func(_ context.Context, userID string) (string, bool, error) {
		if k, ok := f.tribe[userID]; ok {
			return k, false, nil
		}
		return userID, true, nil
	}
	peers := func(_ context.Context, userID string) []string {
		k, ok := f.tribe[userID]
		if !ok {
			return []string{userID}
		}
		var out []string
		for u, kk := range f.tribe {
			if kk == k {
				out = append(out, u)
			}
		}
		return out
	}
	f.svc = NewService(db, household, peers)
	return f
}

func (f *fixture) set(userID, category string) *Set {
	f.t.Helper()
	sets, err := f.svc.Sets(f.ctx, userID)
	if err != nil {
		f.t.Fatal(err)
	}
	for _, s := range sets {
		if s.Category == category {
			return s
		}
	}
	f.t.Fatalf("pas de liste %s", category)
	return nil
}

func (f *fixture) link(owner, category string, tags ...string) bson.ObjectID {
	f.t.Helper()
	id := bson.NewObjectID()
	if _, err := f.db.Collection("links").InsertOne(f.ctx, bson.M{"_id": id, "owner_id": owner, "category": category, "tags": tags, "visibility": "private"}); err != nil {
		f.t.Fatal(err)
	}
	return id
}

func (f *fixture) tagsOf(id bson.ObjectID) []string {
	f.t.Helper()
	var l struct {
		Tags []string `bson:"tags"`
	}
	if err := f.db.Collection("links").FindOne(f.ctx, bson.M{"_id": id}).Decode(&l); err != nil {
		f.t.Fatal(err)
	}
	return l.Tags
}

func find(list []Tag, key string) *Tag {
	for i := range list {
		if list[i].Key == key {
			return &list[i]
		}
	}
	return nil
}

func TestSetsStartWithTheStarterLists(t *testing.T) {
	f := setup(t)
	sets, err := f.svc.Sets(f.ctx, "alice")
	if err != nil {
		t.Fatal(err)
	}
	if len(sets) != len(Categories) {
		t.Fatalf("%d listes, want %d", len(sets), len(Categories))
	}
	r := f.set("alice", recipe)
	if r.Customized || !slices.Equal(Keys(r.Tags), Keys(Starter(recipe))) {
		t.Errorf("recettes : %+v", r)
	}
	if n, _ := f.db.Collection(Collection).CountDocuments(f.ctx, bson.M{}); n != 0 {
		t.Errorf("%d listes enregistrées sans modification", n)
	}
}

// « Autre » à l'ajout : le tag rejoint la liste de la tribu, une seule fois.
func TestEnsureAddsUnknownTagsForTheTribe(t *testing.T) {
	f := setup(t)
	if err := f.svc.Ensure(f.ctx, "alice", activity, Normalize([]string{"Saint-Martin", "dehors"})); err != nil {
		t.Fatal(err)
	}
	if err := f.svc.Ensure(f.ctx, "bob", activity, Normalize([]string{"saint martin", "Halloween"})); err != nil {
		t.Fatal(err)
	}
	list := f.set("bob", activity).Tags
	if len(list) != len(Starter(activity))+2 {
		t.Fatalf("%d tags : %+v", len(list), list)
	}
	sm := find(list, "saint-martin")
	if sm == nil || sm.Label != "Saint-Martin" || sm.Hidden || sm.AddedBy != "alice" {
		t.Errorf("saint-martin : %+v", sm)
	}
	if h := find(list, "halloween"); h == nil || h.AddedBy != "bob" {
		t.Errorf("halloween : %+v", h)
	}
	// Carol, seule, a sa propre liste
	if find(f.set("carol", activity).Tags, "saint-martin") != nil {
		t.Error("le tag d'une autre tribu est arrivé chez Carol")
	}
	// Catégorie sans liste : rien
	if err := f.svc.Ensure(f.ctx, "alice", "LINK_CATEGORY_IDEE", Normalize([]string{"x"})); err != nil {
		t.Fatal(err)
	}
}

func TestUpdateReordersHidesAddsAndResets(t *testing.T) {
	f := setup(t)
	in := []Tag{{Key: "plat", Label: "Plat"}, {Key: "dessert", Label: "dessert", Hidden: true}, {Label: "Brunch du dimanche"}}
	s, err := f.svc.Update(f.ctx, "alice", recipe, in, false)
	if err != nil {
		t.Fatal(err)
	}
	if !s.Customized || !slices.Equal(Keys(s.Tags), []string{"plat", "dessert", "brunch-du-dimanche"}) ||
		s.Tags[0].Label != "Plat" || !s.Tags[1].Hidden || s.Tags[2].AddedBy != "alice" {
		t.Errorf("liste : %+v", s)
	}
	// Bob voit la même liste
	if got := Keys(f.set("bob", recipe).Tags); !slices.Equal(got, []string{"plat", "dessert", "brunch-du-dimanche"}) {
		t.Errorf("bob : %v", got)
	}
	for name, bad := range map[string][]Tag{
		"changer de mot": {{Key: "plat", Label: "Plat principal"}},
		"doublon":        {{Label: "Dessert"}, {Label: "desserts"}},
		"vide":           {{Label: "  #  "}},
	} {
		if _, err := f.svc.Update(f.ctx, "alice", recipe, bad, false); !errors.Is(err, ErrInvalidInput) {
			t.Errorf("%s : %v", name, err)
		}
	}
	if _, err := f.svc.Update(f.ctx, "alice", "LINK_CATEGORY_IDEE", in, false); !errors.Is(err, ErrInvalidInput) {
		t.Errorf("catégorie inconnue : %v", err)
	}
	s, err = f.svc.Update(f.ctx, "bob", recipe, nil, true)
	if err != nil || s.Customized || !slices.Equal(Keys(s.Tags), Keys(Starter(recipe))) {
		t.Errorf("retour aux tags de départ : %+v, %v", s, err)
	}
}

func TestRenameUpdatesTheTribesIdeas(t *testing.T) {
	f := setup(t)
	a := f.link("alice", recipe, "dessert", "rapide")
	b := f.link("bob", recipe, "dessert")
	carol := f.link("carol", recipe, "dessert")
	other := f.link("alice", gift, "dessert")

	s, merged, n, err := f.svc.Rename(f.ctx, "alice", recipe, "dessert", "Desserts & douceurs")
	if err != nil || merged || n != 2 {
		t.Fatalf("rename : merged=%v n=%d err=%v", merged, n, err)
	}
	if s.Tags[0].Key != "dessert-douceur" || s.Tags[0].Label != "Desserts & douceurs" {
		t.Errorf("liste : %+v", s.Tags[0])
	}
	if got := f.tagsOf(a); !slices.Equal(got, []string{"rapide", "dessert-douceur"}) {
		t.Errorf("idée d'Alice : %v", got)
	}
	if got := f.tagsOf(b); !slices.Equal(got, []string{"dessert-douceur"}) {
		t.Errorf("idée de Bob : %v", got)
	}
	if got := f.tagsOf(carol); !slices.Equal(got, []string{"dessert"}) {
		t.Errorf("une autre tribu a changé : %v", got)
	}
	if got := f.tagsOf(other); !slices.Equal(got, []string{"dessert"}) {
		t.Errorf("une autre catégorie a changé : %v", got)
	}

	// Vers un tag qui existe : les deux sont réunis, sans doublon
	s, merged, n, err = f.svc.Rename(f.ctx, "bob", recipe, "dessert-douceur", "rapide")
	if err != nil || !merged || n != 2 {
		t.Fatalf("réunir : merged=%v n=%d err=%v", merged, n, err)
	}
	if find(s.Tags, "dessert-douceur") != nil || find(s.Tags, "rapide") == nil {
		t.Errorf("liste après réunion : %v", Keys(s.Tags))
	}
	if got := f.tagsOf(a); !slices.Equal(got, []string{"rapide"}) {
		t.Errorf("idée d'Alice après réunion : %v", got)
	}

	// Même mot, autre écriture : seul le libellé change
	s, _, n, err = f.svc.Rename(f.ctx, "alice", recipe, "rapide", "Rapide !")
	if err != nil || n != 0 || find(s.Tags, "rapide").Label != "Rapide !" {
		t.Errorf("libellé : n=%d err=%v %+v", n, err, find(s.Tags, "rapide"))
	}
	if _, _, _, err := f.svc.Rename(f.ctx, "alice", recipe, "inconnu", "x"); !errors.Is(err, ErrNotFound) {
		t.Errorf("tag inconnu : %v", err)
	}
}

func TestSuggestUsesTheTribeList(t *testing.T) {
	f := setup(t)
	got, err := f.svc.Suggest(f.ctx, "alice", recipe, "Crumble aux pommes", "", nil)
	if err != nil || !slices.Equal(got, []string{"dessert"}) {
		t.Errorf("suggestion : %v %v", got, err)
	}
	list := Starter(recipe)
	list[0].Hidden = true
	if _, err := f.svc.Update(f.ctx, "bob", recipe, list, false); err != nil {
		t.Fatal(err)
	}
	if got, _ := f.svc.Suggest(f.ctx, "alice", recipe, "Crumble aux pommes", "", nil); len(got) != 0 {
		t.Errorf("tag masqué suggéré : %v", got)
	}
}

// Carol, seule, ajoute des tags puis rejoint la tribu d'Alice et Bob.
func TestPersonalTagsJoinTheTribe(t *testing.T) {
	f := setup(t)
	if err := f.svc.Ensure(f.ctx, "carol", activity, Normalize([]string{"Saint-Martin"})); err != nil {
		t.Fatal(err)
	}
	if err := f.svc.Ensure(f.ctx, "carol", recipe, Normalize([]string{"Brunch"})); err != nil {
		t.Fatal(err)
	}
	if err := f.svc.Ensure(f.ctx, "alice", activity, Normalize([]string{"Halloween"})); err != nil {
		t.Fatal(err)
	}
	f.tribe["carol"] = "tribu-ab"
	act := f.set("carol", activity).Tags
	if find(act, "saint-martin") == nil || find(act, "halloween") == nil {
		t.Errorf("activités réunies : %v", Keys(act))
	}
	if find(f.set("bob", recipe).Tags, "brunch") == nil {
		t.Error("la liste de recettes de Carol n'a pas rejoint la tribu")
	}
	if n, _ := f.db.Collection(Collection).CountDocuments(f.ctx, bson.M{"tribe_id": "carol"}); n != 0 {
		t.Errorf("%d listes personnelles restent", n)
	}
}

func TestMigrateMatchesAndAddsOldTags(t *testing.T) {
	f := setup(t)
	// La reprise lit les tribus enregistrées
	tribeID := bson.NewObjectID()
	if _, err := f.db.Collection("tribes").InsertOne(f.ctx, bson.M{"_id": tribeID, "members": bson.A{bson.M{"user_id": "alice"}, bson.M{"user_id": "bob"}}}); err != nil {
		t.Fatal(err)
	}
	f.tribe["alice"], f.tribe["bob"] = tribeID.Hex(), tribeID.Hex()
	a := f.link("alice", activity, "Plein air", "pleinair", "#Pluie", "Saint-Martin")
	b := f.link("bob", activity, "saint-martin", "plein-air")
	c := f.link("alice", recipe, "Desserts", "Goûter")
	d := f.link("bob", gift, "Noël")
	e := f.link("carol", "LINK_CATEGORY_IDEE", "pluie")
	untouched := f.link("alice", recipe, "dessert")

	st, err := f.svc.Migrate(f.ctx)
	if err != nil {
		t.Fatal(err)
	}
	for id, want := range map[bson.ObjectID][]string{
		a:         {"dehors", "jour-de-pluie", "saint-martin"},
		b:         {"saint-martin", "dehors"},
		c:         {"dessert", "gouter"},
		d:         {"noel"},
		e:         {"jour-de-pluie"},
		untouched: {"dessert"},
	} {
		if got := f.tagsOf(id); !slices.Equal(got, want) {
			t.Errorf("idée %s : %v, want %v", id.Hex(), got, want)
		}
	}
	if st.Links != 5 {
		t.Errorf("%d idées reprises, want 5", st.Links)
	}
	act := f.set("bob", activity)
	if sm := find(act.Tags, "saint-martin"); sm == nil || sm.Hidden || sm.Label != "Saint-Martin" {
		t.Errorf("saint-martin (2 idées) : %+v", sm)
	}
	// pleinair, plein-air, pluie rapprochés ; saint-martin ajouté
	if act.ImportedMatched != 3 || act.ImportedAdded != 1 {
		t.Errorf("bilan activités : %d retrouvés, %d ajoutés", act.ImportedMatched, act.ImportedAdded)
	}
	// Noël, sur un seul cadeau : ajouté mais masqué
	if n := find(f.set("bob", gift).Tags, "noel"); n == nil || !n.Hidden || n.Label != "Noël" {
		t.Errorf("noël : %+v", n)
	}
	// Recettes : tout est retrouvé (Desserts et dessert ne font qu'un), la liste reste celle de départ
	if r := f.set("alice", recipe); r.ImportedMatched != 2 || r.ImportedAdded != 0 || len(r.Tags) != len(Starter(recipe)) {
		t.Errorf("recettes : %+v", r)
	}
	// Une seule fois
	f.db.Collection("links").UpdateOne(f.ctx, bson.M{"_id": untouched}, bson.M{"$set": bson.M{"tags": []string{"Desserts"}}})
	if st, err := f.svc.Migrate(f.ctx); err != nil || st.Links != 0 {
		t.Errorf("seconde reprise : %+v %v", st, err)
	}
}

func TestCommunityTagsCountOnlyStarterTagsOfPublicIdeas(t *testing.T) {
	f := setup(t)
	pub := func(cat string, tags ...string) {
		if _, err := f.db.Collection("links").InsertOne(f.ctx, bson.M{"owner_id": "x", "category": cat, "tags": tags, "visibility": "public"}); err != nil {
			t.Fatal(err)
		}
	}
	pub(recipe, "dessert", "gouter")
	pub(recipe, "gouter", "secret-de-famille")
	pub(recipe, "gouter")
	pub(gift, "dessert")
	f.link("alice", recipe, "dessert", "dessert")
	got, err := f.svc.CommunityTags(f.ctx, recipe)
	if err != nil {
		t.Fatal(err)
	}
	want := []CommunityTag{{Key: "gouter", Label: "goûter", Count: 3}, {Key: "dessert", Label: "dessert", Count: 1}}
	if !slices.Equal(got, want) {
		t.Errorf("compteurs : %+v", got)
	}
}
