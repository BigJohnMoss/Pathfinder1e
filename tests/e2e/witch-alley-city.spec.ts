import { expect, test } from "@playwright/test";

test("Alley Witch learns its crowd spells and gains city bonuses only within its bonded settlement", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const city = page.getByRole("region", { name: "Speak to the City", exact: true });
  const initiative = page.locator(".combat-panel").getByText("Initiative", { exact: true }).locator("..").locator("dd");
  const skill = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");
  const search = page.getByLabel("Search spells", { exact: true });
  const skillRolls = combo("Skill to roll");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-alley-witch");
  await combo("Human +2").selectOption("charisma");
  await page.getByLabel("Dexterity base score").fill("10");
  await page.getByLabel("Wisdom base score").fill("10");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("6");
  await tab("Features");
  await expect(combo("Patron level 1")).toHaveCount(0);
  await expect(combo("Witch's Familiar level 1")).toBeVisible();
  await expect(combo("Hex level 1")).toHaveCount(0);
  await expect(combo("Hex level 6")).toHaveCount(0);
  await expect(combo("Hex level 4")).toBeVisible();

  await tab("Skills");
  for (const name of ["Bluff", "Knowledge (local)"]) await expect(skill(name)).toContainText("Class skill");
  for (const name of ["Knowledge (nature)", "Knowledge (planes)"]) await expect(skill(name).getByText("Class skill", { exact: true })).toHaveCount(0);

  await tab("Spells");
  for (const name of ["Ears of the City", "Alter Self", "Witness"]) {
    await search.fill(name);
    await expect(button(`Add ${name}`)).toBeEnabled();
  }

  await tab("Actions");
  await expect(initiative).toHaveText("+0");
  await city.getByLabel("Settlement name").fill("Riddleport");
  await expect(button("Enter settlement")).toBeDisabled();
  await city.getByLabel("This settlement is a large town or larger").check();
  await button("Enter settlement").click();
  await button("Bond with current settlement").click();
  await expect(initiative).toHaveText("+4");
  await expect(skillRolls.getByRole("option", { name: "Perception (+4)", exact: true })).toHaveCount(1);

  await button("Leave settlement").click();
  await expect(initiative).toHaveText("+0");
  await city.getByLabel("Settlement name").fill("Magnimar");
  await city.getByLabel("This settlement is a large town or larger").check();
  await button("Enter settlement").click();
  await city.getByLabel("Days spent here").fill("29");
  await button("Record stay").click();
  await expect(button("Bond with current settlement")).toBeDisabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(city.getByLabel("Settlement residence")).toHaveText("29 of 30 days");
  await button("Record stay").click();
  await button("Bond with current settlement").click();
  await expect(city.getByLabel("Bonded settlement")).toHaveText("Magnimar");
  await level.fill("11");
  await expect(initiative).toHaveText("+6");
});
