import { expect, test } from "@playwright/test";

test("Bonded Witch learns through a ring, spends its daily spell, and rolls concentration without the ring", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Ancestry").selectOption("half-elf");
  await combo("Archetype").selectOption("witch-bonded-witch");
  await page.getByLabel("Intelligence base score").fill("14");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");

  await tab("Features");
  await combo("Bonded Item level 1").selectOption("witch-bonded-ring");
  await tab("Spells");
  const ring = page.getByLabel("The bonded ring is worn");
  const shield = button("Cast Shield from bonded ring");
  await expect(page.getByText("Bonded item spellbook", { exact: true })).toBeVisible();
  await expect(shield).toBeEnabled();
  await expect(button("Add Shield")).toHaveCount(0);
  await shield.click();
  await expect(page.getByLabel("Witch Bonded Item result")).toContainText("Cast Shield from the bonded ring without preparing it or consuming a spell slot.");
  await expect(button("Cast Ablative Barrier from bonded ring")).toBeDisabled();
  await button("Refresh day").click();
  await expect(shield).toBeEnabled();

  await page.getByLabel("Search Bonded item spellbook", { exact: true }).fill("Mage Armor");
  await page.getByRole("checkbox", { name: "Mage Armor level 1", exact: true }).check();
  await page.getByLabel("Search spells", { exact: true }).fill("Mage Armor");
  await button("Add Mage Armor").click();
  await ring.uncheck();
  await expect(button("Refresh day")).toBeDisabled();
  await expect(shield).toHaveCount(0);
  await button("Quick cast Mage Armor").click();
  await expect(page.getByLabel("Witch Bonded Item concentration result")).toContainText("DC 21 · Spell lost");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(ring).not.toBeChecked();
  await ring.check();
  await expect(shield).toBeEnabled();
});

test("Bonded wand unlocks its printed metamagic variants without adding them to ordinary preparation", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Ancestry").selectOption("half-elf");
  await combo("Archetype").selectOption("witch-bonded-witch");
  await page.getByLabel("Intelligence base score").fill("20");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("10");
  await tab("Features");
  await combo("Bonded Item level 1").selectOption("witch-bonded-wand");
  await tab("Spells");
  const spells = page.getByRole("region", { name: "Bonded Item spells", exact: true });
  await expect(spells).toContainText("Each ray deals 24 fire damage on a hit.");
  await expect(button("Cast Maximized Scorching Ray from bonded wand")).toBeEnabled();
  await expect(button("Cast Empowered and Maximized Fireball from bonded wand")).toHaveCount(0);
  await button("Cast Maximized Scorching Ray from bonded wand").click();
  await expect(button("Cast Fireball from bonded wand")).toBeDisabled();
});

test("All five bonded item types have nine distinct spells at level 18", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Ancestry").selectOption("half-elf");
  await combo("Archetype").selectOption("witch-bonded-witch");
  await page.getByLabel("Intelligence base score").fill("20");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("18");
  for (const kind of ["amulet", "ring", "staff", "wand", "weapon"]) {
    await tab("Features");
    await combo("Bonded Item level 1").selectOption("witch-bonded-" + kind);
    await tab("Spells");
    const itemSpells = page.getByRole("region", { name: "Bonded Item spells", exact: true });
    const names = await itemSpells.getByRole("button", { name: /^Cast .* from bonded/ }).allTextContents();
    expect(new Set(names.map((name) => name.trim())).size).toBe(9);
  }
});
