import { expect, test } from "@playwright/test";

test("Ley Line Guardian surges on a patron spell and tracks the boosted duration and backlash", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-ley-line-guardian");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByLabel("Charisma base score").fill("16");
  await page.getByLabel("Constitution base score").fill("10");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");

  await tab("Features");
  await combo("Patron level 1").selectOption("patron-agility");
  await expect(combo("Hex level 1")).toHaveCount(0);
  await expect(combo("Hex level 8")).toHaveCount(0);
  await tab("Spells");
  await expect(page.getByRole("heading", { name: "Spontaneous spells", exact: true })).toBeVisible();
  await expect(page.getByLabel("Witch (Ley Line Guardian) caster level", { exact: true })).toHaveText("8");
  await page.getByLabel("Search spells", { exact: true }).fill("Haste");
  await expect(page.getByLabel("Haste known", { exact: true })).toHaveText("Patron");
  await expect(page.getByLabel("Conduit Surge remaining")).toHaveText("6 of 6 daily uses");

  const surge = button("Use Conduit Surge (swift action)");
  await surge.click();
  await expect(page.getByLabel("Conduit Surge active")).toContainText("+2 caster level");
  await button("Cast Haste including self").click();
  await expect(page.getByLabel("Conduit Surge result")).toHaveText("Haste at caster level 10 (+2). Fortitude 8 (rolled 6) vs. DC 15. Failed. Staggered for 3 minutes.");
  await expect(page.getByLabel("Conduit Surge remaining")).toHaveText("5 of 6 daily uses");
  await expect(surge).toBeDisabled();

  await tab("Actions");
  const effects = page.locator(".active-effect-list li");
  const haste = effects.filter({ has: page.getByText("Haste", { exact: true }) });
  const backlash = effects.filter({ has: page.getByText("Staggered · Conduit Surge", { exact: true }) });
  await expect(haste).toContainText("10 rounds");
  await expect(backlash).toContainText("30 rounds");
  await button("Next round").click();
  await expect(haste).toContainText("9 rounds");
  await expect(backlash).toContainText("29 rounds");
  await expect(surge).toBeEnabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(backlash).toContainText("29 rounds");
  await expect(page.getByLabel("Conduit Surge remaining")).toHaveText("5 of 6 daily uses");
});

test("An unused Conduit Surge expires at the next round and a zero boost still calls for its save", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.01; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-ley-line-guardian");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("14");
  await page.getByLabel("Charisma base score").fill("10");
  await page.getByLabel("Constitution base score").fill("10");

  await tab("Actions");
  const surge = button("Use Conduit Surge (swift action)");
  await surge.click();
  await expect(page.getByLabel("Conduit Surge active")).toContainText("+0 caster level");
  await button("Next round").click();
  await expect(page.getByLabel("Conduit Surge active")).toHaveCount(0);
  await expect(page.getByLabel("Conduit Surge remaining")).toHaveText("2 of 3 daily uses");

  await tab("Spells");
  await page.getByLabel("Search spells", { exact: true }).fill("Mage Armor");
  await button("Learn Mage Armor").click();
  await button("Cast Mage Armor").click();
  await expect(page.getByLabel("Conduit Surge result")).toHaveCount(0);
  await surge.click();
  await button("Cast Mage Armor").click();
  await expect(page.getByLabel("Conduit Surge result")).toHaveText("Mage Armor at caster level 1 (+0). Fortitude 1 (rolled 1) vs. DC 11. Failed. Staggered for 1 minute.");
  await button("Refresh day").click();
  await expect(page.getByLabel("Conduit Surge remaining")).toHaveText("3 of 3 daily uses");
});
