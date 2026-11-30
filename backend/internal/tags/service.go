package tags

import (
	"context"
	"errors"
	"fmt"
	"slices"
	"sync"
	"time"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

var (
	ErrInvalidInput = errors.New("invalid input")
	ErrNotFound     = errors.New("tag not found")
)

func invalid(msg string) error { return errors.Join(ErrInvalidInput, errors.New(msg)) }

const (
	// Collection : listes modifiées par une tribu (une par catégorie), créées à
	// la première modification
	Collection = "tribe_tag_sets"
	// communityTTL : les compteurs d'Explorer changent lentement
	communityTTL = 10 * time.Minute
)

// setDoc : la liste d'une catégorie pour une tribu (ou un compte seul).
type setDoc struct {
	ID       bson.ObjectID `bson:"_id,omitempty"`
	TribeID  string        `bson:"tribe_id"`
	Category string        `bson:"category"`
	Tags     []Tag         `bson:"tags"`
	// Reprise des anciens tags : rapprochés de la liste de départ, ajoutés
	ImportedMatched int       `bson:"imported_matched,omitempty"`
	ImportedAdded   int       `bson:"imported_added,omitempty"`
	UpdatedAt       time.Time `bson:"updated_at"`
}

// Set : la liste d'une catégorie telle que la voit la tribu.
type Set struct {
	Category        string
	Tags            []Tag
	Customized      bool
	ImportedMatched int
	ImportedAdded   int
}

// CommunityTag : un tag de départ et le nombre d'idées publiques qui le portent.
type CommunityTag struct {
	Key, Label string
	Count      int
}

type Service struct {
	sets, links, migrations *mongo.Collection
	// household : clé du contenu commun de la tribu de userID (ou le compte seul)
	household func(ctx context.Context, userID string) (key string, personal bool, err error)
	// peers : userID et les membres de sa tribu qui partagent leurs idées
	peers func(ctx context.Context, userID string) []string
	now   func() time.Time

	mu        sync.Mutex
	community map[string]cached
}

type cached struct {
	at   time.Time
	tags []CommunityTag
}

func NewService(db *mongo.Database,
	household func(ctx context.Context, userID string) (string, bool, error),
	peers func(ctx context.Context, userID string) []string) *Service {
	return &Service{
		sets: db.Collection(Collection), links: db.Collection("links"), migrations: db.Collection("migrations"),
		household: household, peers: peers, now: time.Now, community: map[string]cached{},
	}
}

// maxFilter : condition « la liste a encore de la place » (moins de MaxPerSet tags)
var maxFilter = fmt.Sprintf("tags.%d", MaxPerSet-1)

func validCategory(c string) bool { return slices.Contains(Categories, c) }

// key retourne la clé des listes de userID. À son arrivée dans une tribu, les
// tags ajoutés quand il était seul rejoignent ceux de la tribu.
func (s *Service) key(ctx context.Context, userID string) (string, error) {
	key, personal, err := s.household(ctx, userID)
	if err != nil {
		return "", err
	}
	if !personal {
		if err := s.adoptPersonal(ctx, key, userID); err != nil {
			return "", err
		}
	}
	return key, nil
}

func (s *Service) load(ctx context.Context, key, category string) (*setDoc, error) {
	var d setDoc
	err := s.sets.FindOne(ctx, bson.M{"tribe_id": key, "category": category}).Decode(&d)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &d, nil
}

func toSet(category string, d *setDoc) *Set {
	if d == nil {
		return &Set{Category: category, Tags: Starter(category)}
	}
	return &Set{Category: category, Tags: d.Tags, Customized: true, ImportedMatched: d.ImportedMatched, ImportedAdded: d.ImportedAdded}
}

// Sets retourne les listes de toutes les catégories pour la tribu de userID.
func (s *Service) Sets(ctx context.Context, userID string) ([]*Set, error) {
	key, err := s.key(ctx, userID)
	if err != nil {
		return nil, err
	}
	cur, err := s.sets.Find(ctx, bson.M{"tribe_id": key})
	if err != nil {
		return nil, err
	}
	var docs []setDoc
	if err := cur.All(ctx, &docs); err != nil {
		return nil, err
	}
	out := make([]*Set, 0, len(Categories))
	for _, c := range Categories {
		var d *setDoc
		for i := range docs {
			if docs[i].Category == c {
				d = &docs[i]
			}
		}
		out = append(out, toSet(c, d))
	}
	return out, nil
}

func (s *Service) list(ctx context.Context, key, category string) ([]Tag, error) {
	d, err := s.load(ctx, key, category)
	if err != nil {
		return nil, err
	}
	return toSet(category, d).Tags, nil
}

func (s *Service) save(ctx context.Context, key, category string, list []Tag) error {
	_, err := s.sets.UpdateOne(ctx, bson.M{"tribe_id": key, "category": category},
		bson.M{"$set": bson.M{"tags": list, "updated_at": s.now()}}, options.UpdateOne().SetUpsert(true))
	return err
}

// Update remplace la liste d'une catégorie (ordre, libellés, masqués, ajouts).
// Une entrée garde sa clé : changer de mot passe par Rename. reset revient aux
// tags de départ ; les idées gardent leurs tags.
func (s *Service) Update(ctx context.Context, userID, category string, in []Tag, reset bool) (*Set, error) {
	if !validCategory(category) {
		return nil, invalid("unknown category")
	}
	key, err := s.key(ctx, userID)
	if err != nil {
		return nil, err
	}
	if reset {
		if _, err := s.sets.DeleteOne(ctx, bson.M{"tribe_id": key, "category": category}); err != nil {
			return nil, err
		}
		return toSet(category, nil), nil
	}
	if len(in) > MaxPerSet {
		return nil, invalid("too many tags")
	}
	current, err := s.list(ctx, key, category)
	if err != nil {
		return nil, err
	}
	known := map[string]Tag{}
	for _, t := range current {
		known[t.Key] = t
	}
	list := make([]Tag, 0, len(in))
	seen := map[string]bool{}
	for _, t := range in {
		label := CleanLabel(t.Label)
		k := Key(label)
		if k == "" {
			return nil, invalid("empty tag")
		}
		if t.Key != "" && t.Key != k {
			return nil, invalid("changing a tag's word goes through rename")
		}
		if seen[k] {
			return nil, invalid("duplicate tag: " + label)
		}
		seen[k] = true
		addedBy := known[k].AddedBy
		if _, ok := known[k]; !ok && !IsStarter(category, k) {
			addedBy = userID
		}
		list = append(list, Tag{Key: k, Label: label, Hidden: t.Hidden, AddedBy: addedBy})
	}
	if err := s.save(ctx, key, category, list); err != nil {
		return nil, err
	}
	d, err := s.load(ctx, key, category)
	if err != nil {
		return nil, err
	}
	return toSet(category, d), nil
}

// Rename change le mot d'un tag dans la liste et sur les idées de la tribu.
// Si le nouveau mot existe déjà, les deux tags sont réunis (merged).
func (s *Service) Rename(ctx context.Context, userID, category, from, to string) (set *Set, merged bool, updated int, err error) {
	if !validCategory(category) {
		return nil, false, 0, invalid("unknown category")
	}
	from = Key(from)
	label := CleanLabel(to)
	toKey := Key(label)
	if from == "" || toKey == "" {
		return nil, false, 0, invalid("empty tag")
	}
	key, err := s.key(ctx, userID)
	if err != nil {
		return nil, false, 0, err
	}
	list, err := s.list(ctx, key, category)
	if err != nil {
		return nil, false, 0, err
	}
	i := slices.IndexFunc(list, func(t Tag) bool { return t.Key == from })
	if i < 0 {
		return nil, false, 0, ErrNotFound
	}
	list = slices.Clone(list)
	switch j := slices.IndexFunc(list, func(t Tag) bool { return t.Key == toKey }); {
	case toKey == from:
		list[i].Label = label
	case j >= 0:
		merged = true
		list = slices.Delete(list, i, i+1)
	default:
		list[i].Key, list[i].Label = toKey, label
	}
	if toKey != from {
		// Sur les idées de la tribu : l'ancien tag laisse la place au nouveau, sans doublon
		res, err := s.links.UpdateMany(ctx,
			bson.M{"owner_id": bson.M{"$in": s.peers(ctx, userID)}, "category": category, "tags": from},
			mongo.Pipeline{{{Key: "$set", Value: bson.M{"tags": bson.M{"$concatArrays": bson.A{
				bson.M{"$filter": bson.M{"input": "$tags", "cond": bson.M{"$and": bson.A{
					bson.M{"$ne": bson.A{"$$this", from}}, bson.M{"$ne": bson.A{"$$this", toKey}},
				}}}},
				bson.A{toKey},
			}}}}}})
		if err != nil {
			return nil, false, 0, err
		}
		updated = int(res.ModifiedCount)
	}
	if err := s.save(ctx, key, category, list); err != nil {
		return nil, false, 0, err
	}
	d, err := s.load(ctx, key, category)
	if err != nil {
		return nil, false, 0, err
	}
	return toSet(category, d), merged, updated, nil
}

// Suggest choisit au plus deux tags de la liste de la tribu pour une idée.
func (s *Service) Suggest(ctx context.Context, userID, category, title, description string, hints []string) ([]string, error) {
	if !validCategory(category) {
		return []string{}, nil
	}
	key, err := s.key(ctx, userID)
	if err != nil {
		return nil, err
	}
	list, err := s.list(ctx, key, category)
	if err != nil {
		return nil, err
	}
	return Suggest(category, title, description, hints, list), nil
}

// Ensure ajoute à la liste de la tribu de userID les tags posés sur une idée
// qui n'y sont pas encore (« Autre » à l'ajout, application hors ligne,
// anciennes versions). Les tags déjà connus, même masqués, ne changent pas.
func (s *Service) Ensure(ctx context.Context, userID, category string, ts []Tag) error {
	if !validCategory(category) || len(ts) == 0 {
		return nil
	}
	key, err := s.key(ctx, userID)
	if err != nil {
		return err
	}
	d, err := s.load(ctx, key, category)
	if err != nil {
		return err
	}
	known := map[string]bool{}
	current := Starter(category)
	if d != nil {
		current = d.Tags
	}
	for _, t := range current {
		known[t.Key] = true
	}
	var missing []Tag
	for _, t := range ts {
		if !known[t.Key] {
			known[t.Key] = true
			missing = append(missing, Tag{Key: t.Key, Label: t.Label, AddedBy: userID})
		}
	}
	if len(missing) == 0 {
		return nil
	}
	if d == nil {
		list := append(current, missing...)
		_, err := s.sets.InsertOne(ctx, setDoc{TribeID: key, Category: category, Tags: list[:min(len(list), MaxPerSet)], UpdatedAt: s.now()})
		if err == nil || !mongo.IsDuplicateKeyError(err) {
			return err
		}
		// Créée au même moment par un autre appareil : on ajoute à la sienne
	}
	for _, t := range missing {
		_, err := s.sets.UpdateOne(ctx,
			bson.M{"tribe_id": key, "category": category, "tags.key": bson.M{"$ne": t.Key}, maxFilter: bson.M{"$exists": false}},
			bson.M{"$push": bson.M{"tags": t}, "$set": bson.M{"updated_at": s.now()}})
		if err != nil {
			return err
		}
	}
	return nil
}

// adoptPersonal : les listes modifiées quand userID était seul rejoignent
// celles de sa tribu (ses ajouts s'ajoutent à la fin), puis disparaissent.
func (s *Service) adoptPersonal(ctx context.Context, tribeKey, userID string) error {
	if tribeKey == userID {
		return nil
	}
	cur, err := s.sets.Find(ctx, bson.M{"tribe_id": userID})
	if err != nil {
		return err
	}
	var docs []setDoc
	if err := cur.All(ctx, &docs); err != nil {
		return err
	}
	for _, d := range docs {
		tribe, err := s.load(ctx, tribeKey, d.Category)
		if err != nil {
			return err
		}
		if tribe == nil {
			_, err = s.sets.UpdateOne(ctx, bson.M{"_id": d.ID}, bson.M{"$set": bson.M{"tribe_id": tribeKey}})
			if err == nil {
				continue
			}
			if !mongo.IsDuplicateKeyError(err) {
				return err
			}
		}
		// La tribu a déjà sa liste : on y ajoute ce qui manque
		var extra []Tag
		for _, t := range d.Tags {
			if !IsStarter(d.Category, t.Key) {
				extra = append(extra, t)
			}
		}
		for _, t := range extra {
			if _, err := s.sets.UpdateOne(ctx,
				bson.M{"tribe_id": tribeKey, "category": d.Category, "tags.key": bson.M{"$ne": t.Key}, maxFilter: bson.M{"$exists": false}},
				bson.M{"$push": bson.M{"tags": t}}); err != nil {
				return err
			}
		}
		if _, err := s.sets.DeleteOne(ctx, bson.M{"_id": d.ID}); err != nil {
			return err
		}
	}
	return nil
}

// CommunityTags compte les tags de départ d'une catégorie sur les idées
// publiques (Explorer). Les tags propres aux tribus ne sont pas proposés.
func (s *Service) CommunityTags(ctx context.Context, category string) ([]CommunityTag, error) {
	if !validCategory(category) {
		return []CommunityTag{}, nil
	}
	s.mu.Lock()
	c, ok := s.community[category]
	s.mu.Unlock()
	if ok && s.now().Sub(c.at) < communityTTL {
		return c.tags, nil
	}
	starter := Keys(Starter(category))
	cur, err := s.links.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: bson.M{"visibility": "public", "category": category, "tags": bson.M{"$in": starter}}}},
		{{Key: "$project", Value: bson.M{"tags": 1}}},
		{{Key: "$unwind", Value: "$tags"}},
		{{Key: "$match", Value: bson.M{"tags": bson.M{"$in": starter}}}},
		{{Key: "$group", Value: bson.M{"_id": "$tags", "n": bson.M{"$sum": 1}}}},
	})
	if err != nil {
		return nil, err
	}
	var rows []struct {
		Key string `bson:"_id"`
		N   int    `bson:"n"`
	}
	if err := cur.All(ctx, &rows); err != nil {
		return nil, err
	}
	out := make([]CommunityTag, 0, len(rows))
	for _, r := range rows {
		out = append(out, CommunityTag{Key: r.Key, Label: FallbackLabel(category, r.Key), Count: r.N})
	}
	// Du plus utilisé au moins utilisé ; à égalité, l'ordre de la liste de départ
	slices.SortStableFunc(out, func(a, b CommunityTag) int {
		if a.Count != b.Count {
			return b.Count - a.Count
		}
		return slices.Index(starter, a.Key) - slices.Index(starter, b.Key)
	})
	s.mu.Lock()
	s.community[category] = cached{at: s.now(), tags: out}
	s.mu.Unlock()
	return out, nil
}
