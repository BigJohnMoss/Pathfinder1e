import { expect, test } from "@playwright/test";

test("Sea Witch learns the sea patron spells, finds north near water, and stacks Sea Creature Empathy", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const direction = page.getByRole("region", { name: "Sea Witch Know Direction", exact: true });
  const useDirection = button("Use Know Direction (standard action)");
  const seaEmpathy = button("Sea Creature Empathy - aquatic and coastal animals roll, modifier +8");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-sea-witch");
  await combo("Human +2").selectOption("intelligence");
  await page.getByLabel("Charisma base score").fill("14");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("6");
  await tab("Features");
  const patron = combo("Patron level 1");
  for (const id of ["patron-elements", "patron-mountain", "patron-summer"]) await expect(patron.locator(`option[value="${id}"]`)).toHaveCount(0);
  await patron.selectOption("patron-healing");
  await expect(combo("Witch's Familiar level 1")).toBeVisible();
  await expect(combo("Hex level 1")).toHaveCount(0);
  await tab("Spells");
  const search = page.getByLabel("Search spells", { exact: true });
  for (const name of ["Touch of the Sea", "Gust of Wind", "Water Breathing"]) {
    await search.fill(name);
    await expect(button(`Add ${name}`)).toBeEnabled();
  }
  await search.fill("Endure Elements");
  await expect(button("Add Endure Elements")).toHaveCount(0);

  await tab("Actions");
  await expect(useDirection).toBeDisabled();
  await direction.getByLabel("Near a body of water at least 1 mile across").check();
  await useDirection.click();
  await expect(direction.getByLabel("Know Direction result")).toContainText("You know the direction of north");
  await direction.getByLabel("North exists here").uncheck();
  await useDirection.click();
  await expect(direction.getByLabel("Know Direction result")).toContainText("has no north");
  await expect(seaEmpathy).toBeEnabled();
  await combo("Additional class").selectOption("druid");
  await page.getByLabel("Additional class levels", { exact: true }).fill("2");
  await expect(button("Wild Empathy - animals roll, modifier +4")).toBeEnabled();
  await seaEmpathy.click();
  await expect(page.getByLabel("Sea Creature Empathy - aquatic and coastal animals total")).toHaveText("11");
});
