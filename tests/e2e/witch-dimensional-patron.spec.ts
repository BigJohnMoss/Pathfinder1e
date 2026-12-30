import { expect, test } from "@playwright/test";

test("Dimensional Occultist learns Dimensions spells and exchanges the three printed hexes", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const search = page.getByLabel("Search spells", { exact: true });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-dimensional-occultist");
  await combo("Human +2").selectOption("intelligence");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("12");
  await tab("Features");
  await expect(combo("Witch's Familiar level 1")).toBeVisible();
  await expect(combo("Patron level 1")).toHaveCount(0);
  await expect(combo("Hex level 2")).toHaveCount(0);
  await expect(combo("Hex level 8")).toHaveCount(0);
  await expect(combo("Major Hex level 12")).toHaveCount(0);
  await expect(combo("Major Hex level 10")).toBeVisible();
  await tab("Spells");
  await search.fill("Hold Portal");
  await expect(button("Add Hold Portal")).toBeEnabled();
  await search.fill("Blink");
  await expect(button("Add Blink")).toBeEnabled();
  await search.fill("Gate");
  await expect(button("Add Gate")).toHaveCount(0);
  await level.fill("18");
  await search.fill("Gate");
  await expect(button("Add Gate")).toBeEnabled();
});
