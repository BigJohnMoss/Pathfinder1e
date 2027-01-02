import { expect, test } from "@playwright/test";

test("Swift Foot, Increased Damage Reduction, and Quick Reflexes apply only during Rage", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-mad-dog");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("16");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("War Beast level 1").selectOption("ranger-animal-companion-wolf");
  await combo("Rage Power level 4").selectOption("swift-foot");
  await combo("Rage Power level 8").selectOption("swift-foot");
  await combo("Rage Power level 12").selectOption("increased-damage-reduction");
  await combo("Rage Power level 16").selectOption("quick-reflexes");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const speed = page.getByLabel("Land speed calculation", { exact: true });
  const remaining = page.getByLabel("Throat Cutter attacks of opportunity remaining", { exact: true });
  await expect(speed).not.toContainText("Swift Foot");
  await expect(page.getByText("Current DR: 3.", { exact: false })).toBeVisible();
  await expect(remaining).toHaveText("1");
  await button("Start Barbarian Rage").click();
  await expect(speed).toContainText("Swift Foot: +10 ft.");
  await expect(page.getByText("Current DR: 4.", { exact: false })).toBeVisible();
  await expect(remaining).toHaveText("2");
  const hitPoints = page.getByLabel("Current HP", { exact: true });
  const before = Number(await hitPoints.inputValue());
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("8");
  await button("Take 8 damage").click();
  await expect(hitPoints).toHaveValue(String(before - 4));
  await button("End Barbarian Rage").click();
  await expect(speed).not.toContainText("Swift Foot");
  await expect(page.getByText("Current DR: 3.", { exact: false })).toBeVisible();
  await expect(remaining).toHaveText("1");
});
