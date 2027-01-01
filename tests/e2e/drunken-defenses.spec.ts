import { expect, test } from "@playwright/test";

test("Drunken Rager applies Tolerance and both evasion tiers only with enough points", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-drunken-rager");
  await page.getByLabel("Constitution base score", { exact: true }).fill("10");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const resolveDamage = button("Resolve Reflex half-damage");
  const tolerance = button("Fortitude save with Tolerance roll, modifier +9");
  const baseSave = button("Fortitude roll, modifier +7");
  const serving = page.getByRole("checkbox", { name: "I have a serving of ale or strong alcohol available", exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });
  await expect(resolveDamage).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Fortitude save with Tolerance roll/ })).toHaveCount(0);
  await button("Start Barbarian Rage").click();
  await hp.fill("45");
  await serving.check();
  await button("Drink for Drunken Rage").click();
  await expect(baseSave).toBeVisible();
  await expect(tolerance).toBeVisible();
  await button("Next round").click();
  await serving.check();
  await button("Drink for Drunken Rage").click();

  await page.getByLabel("Hit point adjustment").fill("20");
  await page.getByLabel("Incoming Reflex DC").fill("20");
  await page.evaluate(() => { Math.random = () => 0; });
  await resolveDamage.click();
  await expect(hp).toHaveValue("35");
  await expect(page.getByText(/Improved Evasion halves the damage/)).toBeVisible();

  await button("Spend 1 point for an extra Rage round").click();
  await resolveDamage.click();
  await expect(hp).toHaveValue("15");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await resolveDamage.click();
  await expect(hp).toHaveValue("15");
  await expect(page.getByText(/Evasion avoids all damage/)).toBeVisible();

  await button("End Barbarian Rage").click();
  await expect(resolveDamage).toBeVisible();
  await expect(button("Fortitude save with Tolerance roll, modifier +7")).toBeVisible();
  await page.getByLabel("Minutes elapsed for Drunken Rage").fill("60");
  await button("Deduct from Drunken Rage").click();
  await expect(resolveDamage).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Fortitude save with Tolerance roll/ })).toHaveCount(0);
});
