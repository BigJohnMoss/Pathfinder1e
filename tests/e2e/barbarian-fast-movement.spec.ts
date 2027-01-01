import { expect, test } from "@playwright/test";

test("Barbarian Fast Movement precedes armor and load adjustments and respects archetype replacements", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const equip = (name: string) => page.getByRole("article").filter({ hasText: name }).getByRole("checkbox", { name: "Equipped", exact: true });
  const strength = page.getByLabel("Strength base score", { exact: true });
  await combo("Class").selectOption("barbarian");
  await strength.fill("18");
  await tab("Actions");
  const speed = page.getByText("Land speed", { exact: true }).locator("xpath=following-sibling::dd");
  const calculation = page.getByLabel("Land speed calculation", { exact: true });
  await expect(speed).toHaveText("40 ft.");
  await expect(calculation).toContainText("Barbarian Fast Movement: +10 ft.");

  await tab("Storage");
  await combo("Equipment catalogue").selectOption("chainmail");
  await equip("Chainmail").check();
  await tab("Actions");
  await expect(speed).toHaveText("30 ft.");
  await expect(calculation).toContainText("Barbarian Fast Movement: +10 ft.");

  await tab("Storage");
  await combo("Equipment catalogue").selectOption("full-plate");
  await equip("Full plate").check();
  await tab("Actions");
  await expect(speed).toHaveText("20 ft.");
  await expect(calculation).not.toContainText("Barbarian Fast Movement");

  await tab("Storage");
  await equip("Chainmail").check();
  await tab("Basic info");
  await strength.fill("10");
  await tab("Actions");
  await expect(calculation).toContainText("heavy load");
  await expect(speed).toHaveText("20 ft.");
  await expect(calculation).not.toContainText("Barbarian Fast Movement");

  await tab("Basic info");
  await strength.fill("18");
  await tab("Storage");
  await equip("Chainmail").uncheck();
  await tab("Actions");
  await expect(speed).toHaveText("40 ft.");
  await combo("Archetype").selectOption("barbarian-urban-barbarian");
  await expect(speed).toHaveText("30 ft.");
  await expect(calculation).not.toContainText("Barbarian Fast Movement");
});
