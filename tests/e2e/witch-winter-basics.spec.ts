import { expect, test } from "@playwright/test";

test("Winter Witch keeps only eligible patrons and familiars, learns Ray of Frost separately, and excludes fire spells", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-winter-witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");

  await tab("Features");
  const patron = combo("Patron level 1");
  const familiar = combo("Witch's Familiar level 1");
  await expect(patron.locator("option[value='patron-agility']")).toHaveCount(0);
  await expect(familiar.locator("option[value='wizard-familiar-lizard']")).toHaveCount(0);
  await patron.selectOption("patron-ancestors");
  await familiar.selectOption("witch-familiar-fox");
  await expect(combo("Hex level 4")).toHaveCount(0);

  await tab("Spells");
  const search = page.getByLabel("Search spells", { exact: true });
  const sourceSearch = page.getByLabel("Search Familiar spellbook", { exact: true });
  await search.fill("Ray of Frost");
  await expect(button("Add Ray of Frost")).toHaveCount(0);
  await sourceSearch.fill("Ray of Frost");
  await page.getByRole("checkbox", { name: "Ray of Frost level 0", exact: true }).check();
  await expect(button("Add Ray of Frost")).toBeEnabled();
  await button("Add Ray of Frost").click();

  await search.fill("Burning Hands");
  await sourceSearch.fill("Burning Hands");
  await expect(page.getByRole("checkbox", { name: "Burning Hands level 1", exact: true })).toHaveCount(0);
  await expect(button("Add Burning Hands")).toHaveCount(0);
  await search.fill("Ice Slick");
  await sourceSearch.fill("Ice Slick");
  await page.getByRole("checkbox", { name: "Ice Slick level 2", exact: true }).check();
  await expect(page.locator(".spell-list article").filter({ has: page.getByText("Ice Slick", { exact: true }) })).toContainText("DC 17");

  await tab("Actions");
  await expect(page.getByText("Cold resistance 5", { exact: true })).toBeVisible();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(button("Quick cast Ray of Frost")).toBeEnabled();
});
