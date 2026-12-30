import { expect, test } from "@playwright/test";

test("Dimensional Occultist spends only Witch augmentation uses and reports caster level and casting time", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const search = page.getByLabel("Search spells", { exact: true });
  const ready = page.getByRole("checkbox", { name: "Augment the next Witch spell", exact: true });
  const uses = page.getByLabel("Dimensional Augmentation uses");
  const result = page.getByLabel("Dimensional Augmentation result");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-dimensional-occultist");
  await combo("Human +2").selectOption("intelligence");
  await page.getByLabel("Intelligence base score").fill("18");
  await tab("Spells");
  await expect(ready).toHaveCount(0);
  await level.fill("6");
  await expect(uses).toHaveText("3 of 3 uses remaining");
  await search.fill("Blink");
  await button("Add Blink").click();
  await button("Quick cast Blink").click();
  await expect(uses).toHaveText("3 of 3 uses remaining");

  await ready.check();
  await button("Quick cast Blink").click();
  await expect(result).toHaveText("Blink cast at caster level 7. Casting time: 3 rounds.");
  await expect(uses).toHaveText("2 of 3 uses remaining");
  await expect(ready).not.toBeChecked();

  await search.fill("Detect Magic");
  await button("Add Detect Magic").click();
  await ready.check();
  await button("Quick cast Detect Magic").click();
  await expect(result).toContainText("Casting time: 1 round.");
  await expect(uses).toHaveText("1 of 3 uses remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(uses).toHaveText("1 of 3 uses remaining");
  await page.getByLabel("Search Familiar spellbook", { exact: true }).fill("Augury");
  await page.getByRole("checkbox", { name: "Augury level 2", exact: true }).check();
  await search.fill("Augury");
  await button("Add Augury").click();
  await ready.check();
  await button("Quick cast Augury").click();
  await expect(result).toHaveText("Augury cast at caster level 7. Casting time: 1 minute.");
  await expect(ready).toBeDisabled();
  await expect(uses).toHaveText("0 of 3 uses remaining");
  await button("Refresh day").click();
  await expect(uses).toHaveText("3 of 3 uses remaining");
});
