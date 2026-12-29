import { describe, expect, it } from "vitest";
import { shouldDismiss } from "./sheetDrag";

describe("shouldDismiss", () => {
  it.each([
    ["tirée loin, lentement", 150, 2000, 600, true],
    ["un tiers d'une petite feuille", 70, 2000, 200, true],
    ["geste vif et court", 60, 80, 600, true],
    ["petit déplacement lent", 60, 800, 600, false],
    ["tremblement rapide", 12, 10, 600, false],
    ["vers le haut", -80, 50, 600, false],
  ])("%s", (_, dy, ms, height, want) => {
    expect(shouldDismiss(dy, ms, height)).toBe(want);
  });
});
