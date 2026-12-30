import { expect, test } from "@playwright/test";

test("Coral Witch Fluid Magic prepares existing Shaman Spirit Magic in ordinary slots", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const search = page.getByLabel("Search spells", { exact: true });
  const prepare = button("Add Enlarge Person (Fluid Magic)");
  const prepared = page.getByLabel("Enlarge Person (Fluid Magic) prepared", { exact: true });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-coral-witch");
  await page.getByLabel("Intelligence base score").fill("16");
  await page.getByLabel("Wisdom base score").fill("16");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("5");
  await tab("Features");
  await combo("Hex level 1").selectOption("shaman-spirit-hex-fluid-magic");
  await tab("Spells");
  await expect(page.getByLabel("Fluid Magic status")).toContainText("This character has none available.");
  await expect(magic).toHaveCount(0);

  await combo("Additional class").selectOption("shaman");
  await page.getByLabel("Additional class levels", { exact: true }).fill("4");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-battle");
  await expect(combo("Hex level 1")).toHaveValue("shaman-spirit-hex-fluid-magic");
  await tab("Spells");
  await expect(page.getByLabel("Fluid Magic status")).toContainText("ordinary Shaman slots.");
  await combo("Spellcasting class").selectOption("shaman");
  await search.fill("Enlarge Person");
  await prepare.click();
  await expect(prepared).toHaveText("1");
  await expect(magic).toContainText("1/1 1st-level");
  await button("Quick cast Enlarge Person (Fluid Magic)").click();
  await expect(magic).toContainText("1/1 1st-level");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await combo("Spellcasting class").selectOption("shaman");
  await search.fill("Enlarge Person");
  await expect(prepared).toHaveText("1");

  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-bones");
  await tab("Spells");
  await search.fill("Enlarge Person");
  await expect(prepare).toHaveCount(0);
  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-battle");
  await tab("Spells");
  await search.fill("Enlarge Person");
  await expect(prepared).toHaveText("0");
});
