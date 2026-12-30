import { expect, test } from "@playwright/test";

test("Rhetorician stores Eldritch Glibness in its familiar and resolves opposed Diplomacy", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-rhetorician");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByLabel("Charisma base score").fill("14");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");

  await tab("Features");
  await combo("Patron level 1").selectOption("patron-agility");
  await expect(combo("Hex level 1")).toHaveCount(0);
  await tab("Spells");
  const search = page.getByLabel("Search spells", { exact: true });
  await search.fill("Glibness");
  await expect(button("Add Glibness")).toBeEnabled();
  await button("Add Glibness").click();
  await search.fill("Haste");
  await expect(button("Add Haste")).toHaveCount(0);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(button("Quick cast Glibness")).toBeEnabled();

  await tab("Skills");
  await expect(page.getByLabel("Perform ranks", { exact: true }).locator("xpath=ancestor::label").locator(".skill-total strong")).toHaveText("+2 class");
  await page.getByLabel("Diplomacy ranks", { exact: true }).fill("2");
  await tab("Actions");
  const panel = page.getByRole("region", { name: "Witch Rhetorician" });
  const counterargument = button("Counterargument (immediate action)");
  const verdict = panel.getByLabel("Debater result");
  await expect(panel.getByLabel("Public Speaker listening DC")).toContainText("DC 5 to hear you · reduced by 10");
  await panel.getByLabel("Opponent’s Diplomacy result").fill("10");
  await expect(counterargument).toBeDisabled();
  await panel.getByLabel("The listener can see and hear you").check();
  await counterargument.click();
  await expect(verdict).toHaveText("Diplomacy 10 (rolled 6) vs. DC 10. The opponent’s Diplomacy check fails.");
  await panel.getByLabel("Opponent’s Diplomacy result").fill("11");
  await counterargument.click();
  await expect(verdict).toHaveText("Diplomacy 10 (rolled 6) vs. DC 11. The opponent’s check stands.");
});
