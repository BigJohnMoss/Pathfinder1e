import { expect, test } from "@playwright/test";

test("a Fighter can receive an ally's Resist Energy and save its exact timer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const effect = (name: string) => page.locator(".active-effect-list li").filter({ hasText: name });
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await tab("Actions");
  const damageType = page.getByRole("combobox", { name: "Incoming damage type", exact: true });
  await expect(damageType).toHaveCount(0);
  await page.getByText("Receive Resist Energy", { exact: true }).click();
  const apply = button("Apply received Resist Energy");
  const energy = page.getByLabel("Received Resist Energy type");
  const strength = page.getByLabel("Received Resist Energy strength");
  const time = page.getByLabel("Received Resist Energy time left");
  const unit = page.getByLabel("Received Resist Energy time unit");
  await expect(apply).toBeDisabled();
  for (const invalid of ["0", "1.5", "10000"]) {
    await time.fill(invalid);
    await expect(apply).toBeDisabled();
  }
  await energy.selectOption("fire");
  await strength.selectOption("20");
  await time.fill("70");
  await apply.click();
  const strong = effect("20 fire resistance");
  await expect(strong).toContainText("700 rounds (70 min)");
  await expect(apply).toBeDisabled();
  await expect(page.getByLabel("Combat round 1", { exact: true })).toBeVisible();

  await strength.selectOption("10");
  await unit.selectOption("rounds");
  await time.fill("800");
  await apply.click();
  const weak = effect("10 fire resistance");
  await expect(weak).toContainText("800 rounds (80 min)");
  await expect(weak).toContainText("Overlapped");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const hp = page.getByLabel("Current HP", { exact: true });
  const takeDamage = async (remaining: string, type?: string) => {
    await hp.fill("30");
    if (type) await damageType.selectOption(type);
    await page.getByLabel("Hit point adjustment").fill("25");
    await button("Take 25 damage").click();
    await expect(hp).toHaveValue(remaining);
  };
  await takeDamage("25", "fire");
  await takeDamage("5", "cold");

  const deduct = async (minutes: string) => {
    await page.getByLabel("Minutes elapsed for Resist Energy only").fill(minutes);
    await button("Deduct from Resist Energy").click();
  };
  await deduct("20");
  await expect(strong).toContainText("500 rounds (50 min)");
  await button("Next round").click();
  await expect(strong).toContainText("499 rounds (49 min 54 sec)");

  await page.setViewportSize({ width: 1100, height: 900 });
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(strong).toContainText("499 rounds (49 min 54 sec)");
  await expect(weak).toContainText("599 rounds (59 min 54 sec)");
  await deduct("50");
  await expect(strong).toHaveCount(0);
  await expect(weak).toContainText("99 rounds (9 min 54 sec)");
  await takeDamage("15", "fire");
  await deduct("10");
  await expect(weak).toHaveCount(0);
  await expect(damageType).toHaveCount(0);
  await takeDamage("5");
});
