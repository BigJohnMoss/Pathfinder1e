import { expect, test } from "@playwright/test";

test("Planar Sneak halves sneak attack and can lose a confirmed critical against an elemental", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("rogue");
  await combo("Archetype").selectOption("rogue-planar-sneak");
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await level.fill("3");
  await tab("Actions");
  const target = combo("Elemental Execution target");
  await expect(target).toHaveCount(0);
  await level.fill("4");
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("dagger");
  await page.locator("article").filter({ has: page.getByText("Dagger", { exact: true }) })
    .getByRole("checkbox", { name: "Equipped", exact: true }).check();
  await tab("Actions");
  await target.selectOption("elemental");
  await expect(target.locator('option[value="immune-outsider"]')).toHaveCount(0);
  await page.getByRole("checkbox", { name: /Apply Sneak Attack from Rogue/ }).check();
  await page.getByLabel("Target Armor Class").fill("10");
  await page.evaluate(() => {
    const rolls = [0.99, 0.99, 0.49];
    Math.random = () => rolls.shift() ?? 0.99;
  });
  await button("Roll Dagger attack").click();
  const crit = page.getByLabel("Elemental Execution critical check total", { exact: true });
  await expect(crit).toHaveText("50");
  await expect(crit.locator("..")).toContainText("The critical is negated");
  await target.selectOption("ordinary");
  await button("Roll Dagger damage").click();
  const damage = page.getByLabel("Dagger damage total", { exact: true });
  await expect(damage.locator("..")).toContainText("Elemental Execution halves sneak attack damage to 6");
  await expect(damage.locator("..")).toContainText("1d4 + 2d6 precision (halved)");
  await level.fill("8");
  await target.selectOption("immune-outsider");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await button("Roll Dagger attack").click();
  await expect(crit.first().locator("..")).toContainText("The confirmed critical applies.");
  await button("Roll Dagger damage").click();
  await expect(damage.first().locator("..")).toContainText("Critical damage ×2");
});
