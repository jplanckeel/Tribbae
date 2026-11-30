import { describe, expect, it } from "vitest";
import {
  carryTags, cleanLabel, withSuggested, importMessage, otherTagKey, pickerTags, setFor, starterSet, STARTER, tagFilter,
  tagKey, tagLabel, toggleTag, untagged, type TagSet,
} from "./tagSets";
import type { CategoryKey } from "./types";

// Mêmes cas que backend/internal/tags/tags_test.go et TagSetsTest.kt
describe("clé d'un tag", () => {
  const cases: [string, string][] = [
    ["Plein air", "plein-air"],
    ["plein-air", "plein-air"],
    ["#Pleinair", "pleinair"],
    ["Jeux d'eau", "jeu-d-eau"],
    ["desserts", "dessert"],
    ["Gâteaux", "gateau"],
    ["animaux", "animal"],
    ["Noël", "noel"],
    ["petit-déjeuner", "petit-dejeuner"],
    ["sans four", "sans-four"],
    ["avec les enfants", "avec-les-enfant"],
    ["  BD  ", "bd"],
    ["Pâques", "paque"],
    ["repas", "repas"],
    ["Œufs", "oeuf"],
    ["jeu  -  vidéo !", "jeu-video"],
    ["#", ""],
    ["", ""],
    ["3 ans", "3-ans"],
    ["dehors", "dehors"],
    ["Saint-Martin", "saint-martin"],
    ["lumières", "lumiere"],
  ];
  it.each(cases)("%s → %s", (input, key) => expect(tagKey(input)).toBe(key));

  it("est stable", () => {
    for (const cat of Object.keys(STARTER) as CategoryKey[]) {
      for (const t of starterSet(cat).tags) expect(tagKey(t.key)).toBe(t.key);
    }
  });
});

describe("listes de départ", () => {
  it("a 12 à 16 tags par catégorie, sans doublon", () => {
    const sizes: Partial<Record<CategoryKey, number>> = {
      LINK_CATEGORY_RECETTE: 16, LINK_CATEGORY_ACTIVITE: 16, LINK_CATEGORY_EVENEMENT: 16,
      LINK_CATEGORY_LIVRE: 13, LINK_CATEGORY_CADEAU: 14, LINK_CATEGORY_DECORATION: 12,
    };
    for (const [cat, n] of Object.entries(sizes)) {
      const keys = starterSet(cat as CategoryKey).tags.map((t) => t.key);
      expect(keys).toHaveLength(n);
      expect(new Set(keys).size).toBe(n);
    }
    expect(starterSet("LINK_CATEGORY_RECETTE").tags.slice(0, 3).map((t) => t.key)).toEqual(["dessert", "plat", "gouter"]);
  });

  it("nettoie un tag tapé et retrouve son libellé", () => {
    expect(cleanLabel("  #un   tag   beaucoup   trop   long   pour   la   liste  ")).toBe("un tag beaucoup trop long pour");
    expect(cleanLabel(" # ")).toBe("");
    expect(otherTagKey("#Saint Martin")).toBe("saint-martin");
    expect(tagLabel(undefined, "LINK_CATEGORY_RECETTE", "gouter")).toBe("goûter");
    expect(tagLabel(undefined, "LINK_CATEGORY_RECETTE", "saint-martin")).toBe("saint martin");
    const sets: TagSet[] = [{ category: "LINK_CATEGORY_RECETTE", tags: [{ key: "gouter", label: "Goûter du mercredi" }] }];
    expect(tagLabel(sets, "LINK_CATEGORY_RECETTE", "gouter")).toBe("Goûter du mercredi");
    expect(setFor(sets, "LINK_CATEGORY_LIVRE").tags).toHaveLength(13);
  });
});

// Mêmes cas que TagSetsTest.kt
describe("poser des tags", () => {
  const recipes: TagSet = {
    category: "LINK_CATEGORY_RECETTE",
    tags: [
      { key: "dessert", label: "dessert" }, { key: "plat", label: "plat" }, { key: "gouter", label: "goûter" },
      { key: "entree", label: "entrée", hidden: true }, { key: "brunch", label: "Brunch" },
    ],
  };
  const links = [
    { category: "LINK_CATEGORY_RECETTE" as CategoryKey, tags: ["gouter"] },
    { category: "LINK_CATEGORY_RECETTE" as CategoryKey, tags: ["gouter", "brunch"] },
    { category: "LINK_CATEGORY_ACTIVITE" as CategoryKey, tags: ["plat", "plat"] },
  ];

  it("propose les plus utilisés en tête, sans les masqués, puis les cochés absents", () => {
    expect(pickerTags(recipes, links).map((t) => t.key)).toEqual(["gouter", "brunch", "dessert", "plat"]);
    expect(pickerTags(recipes, links, ["entree", "saint-martin"]).map((t) => t.key)).toEqual(["gouter", "brunch", "dessert", "plat", "entree", "saint-martin"]);
  });

  it("coche les suggestions tant qu'on n'a pas touché aux tags", () => {
    expect(withSuggested(["Saint-Martin"], ["dessert", "saint-martin"], false)).toEqual(["Saint-Martin", "dessert"]);
    expect(withSuggested(["plat"], ["dessert"], true)).toEqual(["plat"]);
  });

  it("coche, décoche, et garde ce qui existe dans la nouvelle catégorie", () => {
    expect(toggleTag(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleTag(["a", "b"], "a")).toEqual(["b"]);
    expect(carryTags(["fete", "dessert", "pique-nique"], starterSet("LINK_CATEGORY_EVENEMENT"))).toEqual(["fete"]);
    expect(carryTags(["entree", "plat"], recipes)).toEqual(["plat"]);
  });
});

// Mêmes cas que TagSetsTest.kt
describe("filtrer par tags", () => {
  const R = "LINK_CATEGORY_RECETTE" as CategoryKey;
  const S = "LINK_CATEGORY_EVENEMENT" as CategoryKey;
  const recipes = [
    { id: "1", category: R, tags: ["dessert", "gouter"] },
    { id: "2", category: R, tags: ["dessert", "gouter", "rapide"] },
    { id: "3", category: R, tags: ["dessert"] },
    { id: "4", category: R, tags: ["plat"] },
    { id: "5", category: R, tags: [] },
    { id: "6", category: R, tags: ["secret"] },
  ];
  const sets: TagSet[] = [{ category: R, tags: [...starterSet(R).tags, { key: "secret", label: "Secret de famille", hidden: true }] }];

  it("montre les tags présents dans l'ordre de la tribu, avec leur nombre", () => {
    const f = tagFilter(recipes, [], sets);
    expect(f.list).toHaveLength(6);
    expect(f.mixed).toBe(false);
    expect(f.chips.map((c) => `${c.label} ${c.count}`)).toEqual(["dessert 3", "plat 1", "goûter 2", "rapide 1"]);
  });

  it("cumule les tags : il faut les avoir tous ; un tag qui ne laisserait rien disparaît", () => {
    const f = tagFilter(recipes, ["LINK_CATEGORY_RECETTE|dessert", "LINK_CATEGORY_RECETTE|gouter"], sets);
    expect(f.list.map((l) => l.id)).toEqual(["1", "2"]);
    expect(f.chips.map((c) => `${c.label} ${c.count} ${c.active}`)).toEqual(["dessert 2 true", "goûter 2 true", "rapide 1 false"]);
  });

  it("oublie un tag qui n'est sur aucune de ces idées", () => {
    const f = tagFilter(recipes, ["LINK_CATEGORY_RECETTE|noel"], sets);
    expect(f.active).toEqual([]);
    expect(f.list).toHaveLength(6);
  });

  it("dans un dossier mêlé, distingue les catégories et met les plus présents d'abord", () => {
    const folder = [
      ...recipes.slice(0, 3),
      { id: "7", category: S, tags: ["fete", "parc"] },
      { id: "8", category: S, tags: ["parc"] },
      { id: "9", category: R, tags: ["fete"] },
    ];
    const f = tagFilter(folder, [], sets);
    expect(f.mixed).toBe(true);
    // À égalité, la place du tag dans la liste de sa catégorie (parc est 1er des sorties)
    expect(f.chips.map((c) => `${c.id} ${c.count}`)).toEqual([
      "LINK_CATEGORY_RECETTE|dessert 3", "LINK_CATEGORY_EVENEMENT|parc 2", "LINK_CATEGORY_RECETTE|gouter 2",
      "LINK_CATEGORY_EVENEMENT|fete 1", "LINK_CATEGORY_RECETTE|rapide 1", "LINK_CATEGORY_RECETTE|fete 1",
    ]);
    const parc = tagFilter(folder, ["LINK_CATEGORY_EVENEMENT|parc"], sets);
    expect(parc.list.map((l) => l.id)).toEqual(["7", "8"]);
    expect(parc.chips.map((c) => c.id)).toEqual(["LINK_CATEGORY_EVENEMENT|parc", "LINK_CATEGORY_EVENEMENT|fete"]);
  });
});

describe("reprise des anciens tags", () => {
  it("résume ce qui a été retrouvé, ajouté, et ce qui reste à ranger", () => {
    const sets: TagSet[] = [
      { category: "LINK_CATEGORY_RECETTE", tags: [], importedMatched: 10, importedAdded: 1 },
      { category: "LINK_CATEGORY_ACTIVITE", tags: [], importedMatched: 4, importedAdded: 2 },
    ];
    expect(importMessage(sets, 23)).toBe("14 tags retrouvés, 3 ajoutés. 23 idées sans tag : les ranger en 2 minutes ?");
    expect(importMessage([{ category: "LINK_CATEGORY_RECETTE", tags: [], importedMatched: 1 }], 0)).toBe("1 tag retrouvé.");
    expect(importMessage([{ category: "LINK_CATEGORY_RECETTE", tags: [], importedAdded: 1 }], 1)).toBe("1 ajouté. 1 idée sans tag : les ranger en 1 minute ?");
    expect(importMessage([starterSet("LINK_CATEGORY_RECETTE")], 5)).toBeNull();
    expect(untagged([{ tags: [] }, { tags: ["a"] }, {}])).toHaveLength(2);
  });
});
