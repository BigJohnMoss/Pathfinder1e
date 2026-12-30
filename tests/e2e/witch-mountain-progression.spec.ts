import { expect, test } from "@playwright/test";

test("Mountain Witch keeps hex progression and prepares its replacement patron spells", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-mountain-witch");
  await combo("Human +2").selectOption("intelligence");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByLabel("Charisma base score").fill("14");
  await level.fill("6");
  await tab("Features");
  await combo("Patron level 1").selectOption("patron-agility");
  await expect(combo("Hex level 2")).toHaveCount(0);
  await expect(combo("Hex level 1").locator("option").filter({ hasText: /^(Crystal Sight|Lodestone|Metal Curse|Stone Stability|Ward of Stone)$/ })).toHaveCount(5);
  await expect(combo("Hex level 1").locator("option[value='shaman-spirit-hex-cinder-dance']")).toHaveCount(0);
  await combo("Hex level 1").selectOption("shaman-spirit-hex-stone-stability");
  await combo("Hex level 4").selectOption("hex-healing");
  await expect(combo("Hex level 6").locator("option[value='shaman-spirit-hex-stone-stability']")).toHaveCount(0);
  await combo("Hex level 6").selectOption("shaman-spirit-hex-crystal-sight");

  await tab("Actions");
  await expect(button("Wild Empathy - mountain-dwelling animals roll, modifier +8")).toBeVisible();
  await page.locator("details.maneuver-controls > summary").filter({ hasText: /^Combat maneuvers$/ }).click();
  await combo("Maneuver").selectOption("trip");
  const defense = page.getByText(/Your CMD against trip is/);
  const grounded = page.getByRole("checkbox", { name: "You stand on the ground", exact: true });
  const groundedCmd = Number((await defense.textContent())?.match(/is (\d+)/)?.[1]);
  await expect(defense).toContainText("Stone Stability adds +4 CMD");
  await grounded.uncheck();
  await expect(defense).toContainText(`is ${groundedCmd - 4}.`);

  await tab("Spells");
  const search = page.getByLabel("Search spells", { exact: true });
  await search.fill("Meld into Stone");
  await expect(button("Add Meld into Stone")).toBeEnabled();
  await search.fill("Haste");
  await expect(button("Add Haste")).toHaveCount(0);
  await level.fill("18");
  await tab("Features");
  await expect(combo("Major Hex level 10")).toBeVisible();
  await expect(combo("Grand Hex level 18")).toBeVisible();
  await tab("Spells");
  await search.fill("Clashing Rocks");
  await expect(button("Add Clashing Rocks")).toBeEnabled();
});
