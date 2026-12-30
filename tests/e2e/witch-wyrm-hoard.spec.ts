import { expect, test } from "@playwright/test";

test("Wyrm Witch chooses a draconic patron and prepares and casts through its hoard", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Wyrm Witch hoard", exact: true });
  const rest = panel.getByLabel("You rested eight hours atop the hoard before preparation");
  const sourceSearch = page.getByLabel("Search Hoard spellbook", { exact: true });
  const search = page.getByLabel("Search spells", { exact: true });
  const concentration = page.getByLabel("Wyrmwitch hoard concentration result");

  await combo("Class").selectOption("witch");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  await expect(combo("Patron level 1").locator("option[value='patron-wyrm-chromatic']")).toHaveCount(0);
  await combo("Archetype").selectOption("witch-wyrm-witch");
  await expect(combo("Witch's Familiar level 1")).toHaveCount(0);
  const patron = combo("Draconic Patronage level 1");
  await expect(patron.locator("option[value^='patron-wyrm-']")).toHaveCount(6);
  await patron.selectOption("patron-wyrm-chromatic");

  await tab("Spells");
  await expect(panel.getByLabel("Hoard value requirement")).toHaveText("Required for this character level: 350 gp");
  await panel.getByLabel("Eligible treasure value in gp").fill("349");
  await expect(rest).toBeDisabled();
  await sourceSearch.fill("Mage Armor");
  await expect(page.getByRole("checkbox", { name: "Mage Armor level 1", exact: true })).toBeDisabled();
  await search.fill("Cause Fear");
  await button("Add Cause Fear").click();
  await button("Quick cast Cause Fear").click();
  await expect(concentration).toContainText("DC 21 · Spell lost");

  await panel.getByLabel("Eligible treasure value in gp").fill("350");
  await expect(page.getByRole("checkbox", { name: "Mage Armor level 1", exact: true })).toBeEnabled();
  await rest.check();
  await button("Refresh day").click();
  await expect(panel.getByLabel("Hoard spell preparation")).toHaveText("Prepared after resting on the hoard.");
  await expect(concentration).toHaveCount(0);
  await search.fill("Hold Person");
  await expect(button("Quick cast Hold Person")).toHaveCount(0);
  await button("Cast Hold Person with Hoard spell").click();
  await expect(page.getByLabel("Hoard spell result")).toContainText("Cast Hold Person from the hoard without preparing it or consuming a spell slot.");
  await expect(button("Cast Hold Person with Hoard spell")).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await search.fill("Hold Person");
  await expect(button("Cast Hold Person with Hoard spell")).toBeDisabled();
  await button("Refresh day").click();
  await expect(button("Cast Hold Person with Hoard spell")).toHaveCount(0);
});
