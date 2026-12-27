import { expect, test } from "@playwright/test";

test("True Silvered Throne keeps its primary spirit and replaces only the specified hexes", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const skill = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-true-silvered-throne");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("14");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await expect(combo("Spirit Animal level 1")).toHaveCount(0);
  await expect(combo("Wandering Spirit level 4")).toHaveCount(0);
  await expect(combo("Wandering Hex level 6")).toHaveCount(0);
  await expect(combo("Wandering Hex level 14")).toHaveCount(0);
  await expect(combo("Hex level 8")).toHaveCount(0);
  for (const level of [2, 4, 10, 12]) {
    await expect(combo(`Hex level ${level}`)).toBeVisible();
  }
  await combo("Hex level 2").selectOption("shaman-spirit-hex-flame-curse");

  await tab("Skills");
  for (const name of ["Knowledge (arcana)", "Knowledge (history)", "Knowledge (local)", "Linguistics", "Sense Motive"]) {
    await expect(skill(name)).toContainText("Class skill");
  }
  for (const name of ["Handle Animal", "Survival"]) {
    await expect(skill(name).getByText("Class skill", { exact: true })).toHaveCount(0);
  }
  await tab("Spells");
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  await expect(magic.getByRole("button", { name: "Cast Burning Hands", exact: true })).toBeEnabled();
  await tab("Actions");
  await expect(page.getByRole("button", { name: "Use Touch of Flame (standard action)", exact: true })).toBeEnabled();
});
