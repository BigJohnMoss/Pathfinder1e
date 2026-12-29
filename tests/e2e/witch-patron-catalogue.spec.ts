import { expect, test } from "@playwright/test";

test("Season Witch learns the chosen patron spells and Winter can only use cold Resist Energy", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const search = page.getByLabel("Search spells", { exact: true });
  const spell = (name: string) => page.locator(".spell-list article").filter({ has: page.getByText(name, { exact: true }) });
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Archetype").selectOption("witch-season-witch");
  await combo("Season level 1").selectOption("witch-season-spring");
  await tab("Spells");
  await search.fill("Feather Fall");
  await expect(spell("Feather Fall")).toContainText("level 1");
  await expect(button("Add Feather Fall")).toBeEnabled();

  await tab("Features");
  await combo("Season level 1").selectOption("witch-season-summer");
  await tab("Spells");
  await search.fill("Flaming Sphere");
  await expect(spell("Flaming Sphere")).toContainText("level 2 · DC 17");
  await expect(spell("Flaming Sphere, Greater")).toContainText("level 4 · DC 19");

  await tab("Features");
  await combo("Season level 1").selectOption("witch-season-autumn");
  await tab("Spells");
  await search.fill("Create Pit");
  await expect(spell("Create Pit")).toContainText("level 2 · DC 16");

  await tab("Features");
  await combo("Season level 1").selectOption("witch-season-winter");
  await tab("Spells");
  await search.fill("Resist Energy");
  const resist = spell("Resist Energy");
  await expect(resist).toContainText("Cold energy only.");
  const energy = resist.getByRole("combobox", { name: "Resist Energy type", exact: true });
  await expect(energy.getByRole("option")).toHaveText(["Cold"]);
  await button("Add Resist Energy").click();
  await resist.getByRole("button", { name: "Cast Resist Energy on self", exact: true }).click();
  await tab("Actions");
  await expect(page.getByText("Resist Energy (cold)", { exact: true })).toBeVisible();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await search.fill("Resist Energy");
  await expect(energy).toHaveValue("cold");
});

test("The Jynx patron adds new spells to the familiar as its Witch level increases", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const search = page.getByLabel("Search spells", { exact: true });
  const spell = (name: string) => page.locator(".spell-list article").filter({ has: page.getByText(name, { exact: true }) });
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("6");
  await tab("Features");
  await combo("Patron level 1").selectOption("patron-jynx");
  await tab("Spells");
  await search.fill("Bestow Curse");
  await expect(spell("Bestow Curse")).toContainText("level 3");
  await search.fill("Retribution");
  await expect(spell("Retribution")).toHaveCount(0);
  await level.fill("8");
  await expect(spell("Retribution")).toContainText("level 4");
});
