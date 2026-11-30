package tags

import (
	"context"
	"errors"
	"slices"
	"strings"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

// migrationID : marqueur de la reprise des anciens tags (collection migrations).
const migrationID = "tags_by_category"

// legacyCategories : catégories fusionnées dans Activité (link.MigrateIdeaCategory
// peut passer après cette reprise).
var legacyCategories = map[string]bool{"LINK_CATEGORY_IDEE": true, "LINK_CATEGORY_UNSPECIFIED": true, "": true}

// MigrationStats : bilan de la reprise.
type MigrationStats struct {
	Links, Matched, Added int
}

// Migrate reprend une seule fois les tags d'avant les listes par catégorie.
// Chaque tag est rapproché de la liste de départ de la catégorie de son idée
// (normalisation + synonymes) ; sinon il est ajouté à la liste de la tribu,
// masqué s'il n'était posé que sur une idée. Les idées gardent des clés
// normalisées. Rien n'est perdu ; relancée, elle ne refait rien.
func (s *Service) Migrate(ctx context.Context) (*MigrationStats, error) {
	if err := s.migrations.FindOne(ctx, bson.M{"_id": migrationID}).Err(); err == nil {
		return &MigrationStats{}, nil
	} else if !errors.Is(err, mongo.ErrNoDocuments) {
		return nil, err
	}

	// Tribu de chaque compte (les listes sont celles de la tribu)
	tribeOf := map[string]string{}
	tcur, err := s.sets.Database().Collection("tribes").Find(ctx, bson.M{})
	if err != nil {
		return nil, err
	}
	var tribes []struct {
		ID      bson.ObjectID `bson:"_id"`
		Members []struct {
			UserID string `bson:"user_id"`
		} `bson:"members"`
	}
	if err := tcur.All(ctx, &tribes); err != nil {
		return nil, err
	}
	for _, t := range tribes {
		for _, m := range t.Members {
			tribeOf[m.UserID] = t.ID.Hex()
		}
	}

	type custom struct {
		label string
		ideas int
	}
	type group struct {
		key, category string
		matched       map[string]bool
		custom        map[string]*custom
	}
	groups := map[string]*group{}
	var writes []mongo.WriteModel
	stats := &MigrationStats{}

	cur, err := s.links.Find(ctx, bson.M{"tags.0": bson.M{"$exists": true}})
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	for cur.Next(ctx) {
		var l struct {
			ID       bson.ObjectID `bson:"_id"`
			OwnerID  string        `bson:"owner_id"`
			Category string        `bson:"category"`
			Tags     []string      `bson:"tags"`
		}
		if err := cur.Decode(&l); err != nil {
			return nil, err
		}
		cat := l.Category
		if legacyCategories[cat] {
			cat = "LINK_CATEGORY_ACTIVITE"
		}
		if !validCategory(cat) {
			continue
		}
		hh := tribeOf[l.OwnerID]
		if hh == "" {
			hh = l.OwnerID
		}
		g := groups[hh+"|"+cat]
		if g == nil {
			g = &group{key: hh, category: cat, matched: map[string]bool{}, custom: map[string]*custom{}}
			groups[hh+"|"+cat] = g
		}
		var keys []string
		for _, raw := range l.Tags {
			k := Key(raw)
			if k == "" {
				continue
			}
			if m := Match(cat, raw); m != "" {
				g.matched[k] = true
				k = m
			} else if c := g.custom[k]; c == nil {
				g.custom[k] = &custom{label: CleanLabel(raw)}
			}
			if !slices.Contains(keys, k) {
				keys = append(keys, k)
				if c := g.custom[k]; c != nil {
					c.ideas++
				}
			}
		}
		if !slices.Equal(keys, l.Tags) {
			if keys == nil {
				keys = []string{}
			}
			writes = append(writes, mongo.NewUpdateOneModel().SetFilter(bson.M{"_id": l.ID}).SetUpdate(bson.M{"$set": bson.M{"tags": keys}}))
			stats.Links++
		}
	}
	if err := cur.Err(); err != nil {
		return nil, err
	}
	for i := 0; i < len(writes); i += 500 {
		if _, err := s.links.BulkWrite(ctx, writes[i:min(i+500, len(writes))]); err != nil {
			return nil, err
		}
	}

	for _, g := range groups {
		if len(g.matched) == 0 && len(g.custom) == 0 {
			continue
		}
		// Les plus utilisés d'abord, puis par ordre alphabétique
		added := make([]Tag, 0, len(g.custom))
		for k, c := range g.custom {
			added = append(added, Tag{Key: k, Label: c.label, Hidden: c.ideas <= 1})
		}
		slices.SortFunc(added, func(a, b Tag) int {
			if d := g.custom[b.Key].ideas - g.custom[a.Key].ideas; d != 0 {
				return d
			}
			return strings.Compare(a.Key, b.Key)
		})
		stats.Matched += len(g.matched)
		stats.Added += len(added)
		d, err := s.load(ctx, g.key, g.category)
		if err != nil {
			return nil, err
		}
		if d == nil {
			list := append(Starter(g.category), added...)
			if _, err := s.sets.InsertOne(ctx, setDoc{
				TribeID: g.key, Category: g.category, Tags: list[:min(len(list), MaxPerSet)],
				ImportedMatched: len(g.matched), ImportedAdded: len(added), UpdatedAt: s.now(),
			}); err != nil && !mongo.IsDuplicateKeyError(err) {
				return nil, err
			} else if err == nil {
				continue
			}
		}
		// Liste déjà créée (tags posés depuis la mise à jour) : on complète
		for _, t := range added {
			if _, err := s.sets.UpdateOne(ctx, bson.M{"tribe_id": g.key, "category": g.category, "tags.key": bson.M{"$ne": t.Key}, maxFilter: bson.M{"$exists": false}},
				bson.M{"$push": bson.M{"tags": t}}); err != nil {
				return nil, err
			}
		}
		if _, err := s.sets.UpdateOne(ctx, bson.M{"tribe_id": g.key, "category": g.category},
			bson.M{"$set": bson.M{"imported_matched": len(g.matched), "imported_added": len(added)}}); err != nil {
			return nil, err
		}
	}
	if _, err := s.migrations.InsertOne(ctx, bson.M{"_id": migrationID, "done_at": s.now(), "links": stats.Links}); err != nil && !mongo.IsDuplicateKeyError(err) {
		return nil, err
	}
	return stats, nil
}
