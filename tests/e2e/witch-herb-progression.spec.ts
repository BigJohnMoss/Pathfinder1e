import { expect, test } from "@playwright/test";

test("Herb Witch keeps a restricted patron and grants Cauldron instead of a second-level hex choice", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("12");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await combo("Archetype").selectOption("witch-herb-witch");

  await tab("Features");
  await expect(combo("Patron level 1").locator("option[value='patron-agility']")).toHaveCount(0);
  await combo("Patron level 1").selectOption("patron-ancestors");
  await expect(combo("Hex level 1")).toHaveCount(0);
  await expect(combo("Hex level 2")).toHaveCount(0);
  await expect(combo("Hex level 4").locator("option[value='hex-cauldron']")).toHaveCount(0);

  await tab("Skills");
  const alchemy = page.getByLabel("Craft (alchemy) ranks", { exact: true });
  await expect(alchemy.locator("xpath=ancestor::label").locator(".skill-total strong")).toHaveText("+5 class");

  await tab("Spells");
  await page.getByLabel("Search spells", { exact: true }).fill("Bless");
  await expect(page.locator(".spell-list article").filter({ has: page.getByText("Bless", { exact: true }) })).toContainText("level 1");
});
