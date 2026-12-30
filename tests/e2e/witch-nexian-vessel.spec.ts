import { expect, test } from "@playwright/test";

test("Nexian Spellspy routes divinations through its familiar and learns Nondetection at spell level four", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const search = page.getByLabel("Search spells", { exact: true });
  const familiarSearch = page.getByLabel("Search Familiar spellbook", { exact: true });
  const route = page.getByRole("checkbox", { name: "Cast the next divination through your familiar", exact: true });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-nexian-spellspy");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("2");
  await tab("Spells");
  await expect(route).toHaveCount(0);
  await level.fill("3");
  await expect(route).toBeDisabled();
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-crab");
  await tab("Spells");
  await route.check();
  await search.fill("Daze");
  await button("Add Daze").click();
  await button("Quick cast Daze").click();
  await expect(route).toBeChecked();
  await search.fill("Detect Magic");
  await button("Add Detect Magic").click();
  await button("Quick cast Detect Magic").click();
  await expect(route).not.toBeChecked();
  await expect(page.getByLabel("Infiltrating Vessel result")).toHaveText("Detect Magic originates at your familiar’s location for range and area. You receive its results.");

  await level.fill("6");
  await familiarSearch.fill("Nondetection");
  await expect(page.getByRole("checkbox", { name: "Nondetection level 4", exact: true })).toHaveCount(0);
  await level.fill("7");
  await page.getByRole("checkbox", { name: "Nondetection level 4", exact: true }).check();
  await search.fill("Nondetection");
  await expect(button("Add Nondetection")).toBeEnabled();
  await tab("Features");
  await expect(combo("Hex level 4")).toHaveCount(0);
});
