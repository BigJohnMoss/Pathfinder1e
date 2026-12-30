import { expect, test } from "@playwright/test";

test("Flood Walker keeps its replaced hexes unavailable when alignment suspends patron spells and River Stride", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const river = page.getByRole("region", { name: "River Stride", exact: true });
  const archetype = combo("Archetype");
  const search = page.getByLabel("Search spells", { exact: true });
  const skill = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");

  await combo("Class").selectOption("witch");
  await expect(archetype.locator('option[value="witch-flood-walker"]')).toHaveAttribute("disabled", "");
  await combo("Alignment").selectOption("neutral-evil");
  await archetype.selectOption("witch-flood-walker");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("6");
  await tab("Features");
  await combo("Patron level 1").selectOption("patron-endurance");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-crab");
  await expect(combo("Hex level 1")).toHaveCount(0);
  await expect(combo("Hex level 6")).toHaveCount(0);
  await tab("Skills");
  for (const name of ["Survival", "Swim"]) await expect(skill(name)).toContainText("Class skill");
  for (const name of ["Fly", "Heal"]) await expect(skill(name).getByText("Class skill", { exact: true })).toHaveCount(0);

  await tab("Spells");
  await search.fill("Aboleth's Lung");
  await expect(button("Add Aboleth's Lung")).toBeEnabled();
  await search.fill("Endure Elements");
  await expect(button("Add Endure Elements")).toBeEnabled();

  await tab("Actions");
  await river.getByLabel("Familiar walks on liquids next turn").check();
  await expect(river.getByLabel("Familiar River Stride")).toHaveText("Familiar can swim");
  await button("Next round").click();
  await expect(river.getByLabel("Familiar River Stride")).toHaveText("Familiar walks on liquids");
  await expect(river.getByLabel("Witch River Stride")).toHaveText("Witch can swim");

  await combo("Alignment").selectOption("neutral");
  await expect(archetype).toHaveValue("witch-flood-walker");
  await expect(river).toHaveCount(0);
  await tab("Features");
  await expect(combo("Hex level 6")).toHaveCount(0);
  await tab("Spells");
  await search.fill("Aboleth's Lung");
  await expect(button("Add Aboleth's Lung")).toHaveCount(0);
  await combo("Alignment").selectOption("lawful-evil");
  await expect(button("Add Aboleth's Lung")).toBeEnabled();
});
