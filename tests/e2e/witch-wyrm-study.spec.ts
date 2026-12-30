import { expect, test } from "@playwright/test";

test("Wyrm Witch studies a wizard spellbook, erases the entry, and prepares a copied spell", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.05; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const book = page.getByLabel("Wizard spellbook name");
  const find = page.getByLabel("Find a spell in the wizard’s book");
  const start = button("Start spellbook study");
  const night = button("Record a night on this spellbook");
  const roll = button("Roll Spellcraft (DC 16)");
  const result = page.getByLabel("Spellbook study result");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-wyrm-witch");
  await combo("Human +2").selectOption("charisma");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Skills");
  await page.getByLabel("Spellcraft ranks", { exact: true }).fill("2");
  await tab("Spells");
  await page.getByLabel("Eligible treasure value in gp").fill("350");
  await page.getByText("Study a wizard’s spellbook", { exact: true }).click();
  await book.fill("Primer");
  await find.fill("Mage Armor");
  await combo("Spell to study").selectOption("mage-armor");
  await expect(start).toBeDisabled();
  await page.getByLabel("The spellbook is in the hoard").check();
  await start.click();
  await expect(roll).toBeDisabled();
  await night.click();
  await expect(page.getByLabel("Study nights for Mage Armor in Primer")).toHaveText("1 of 1 nights recorded");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await page.getByText("Study a wizard’s spellbook", { exact: true }).click();
  await roll.click();
  await expect(result).toHaveText("Mage Armor · Spellcraft 11 (rolled 2) vs. DC 16. Erased from the wizard’s spellbook.");
  await book.fill(" primer ");
  await find.fill("Mage Armor");
  await combo("Spell to study").selectOption("mage-armor");
  await page.getByLabel("The spellbook is in the hoard").check();
  await expect(start).toBeDisabled();

  await book.fill("Archive copy");
  await page.getByLabel("The spellbook is in the hoard").check();
  await start.click();
  await night.click();
  await page.evaluate(() => { Math.random = () => 0.75; });
  await roll.click();
  await expect(result).toHaveText("Mage Armor · Spellcraft 25 (rolled 16) vs. DC 16. Added to the hoard and erased from the wizard’s spellbook.");
  await page.getByLabel("Search spells", { exact: true }).fill("Mage Armor");
  await expect(button("Add Mage Armor")).toBeEnabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await page.getByLabel("Search spells", { exact: true }).fill("Mage Armor");
  await button("Add Mage Armor").click();
  await expect(button("Quick cast Mage Armor")).toBeEnabled();
});
