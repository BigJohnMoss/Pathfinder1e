import { expect, test } from "@playwright/test";

test("Invulnerability doubles against nonlethal damage and Extreme Endurance resists the chosen element", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await combo("Ancestry").selectOption("human");
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-invulnerable-rager");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("9");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("Extreme Endurance level 3").selectOption("invulnerable-rager-endurance-cold");
  await combo("Rage Power level 8").selectOption("increased-damage-reduction");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const defenses = page.getByRole("region", { name: "Special defenses", exact: true });
  await expect(defenses).toContainText("Immune to environmental cold");
  await expect(defenses).toContainText("Cold resistance 2");
  const hitPoints = page.getByLabel("Current HP", { exact: true });
  const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
  const initialHitPoints = Number(await hitPoints.inputValue());
  const adjust = page.getByLabel("Hit point adjustment", { exact: true });
  await adjust.fill("9");
  await expect(page.getByText("Current DR: 4.", { exact: false })).toBeVisible();
  await button("Take 9 damage").click();
  await expect(hitPoints).toHaveValue(String(initialHitPoints - 5));

  const incomingNonlethal = page.getByRole("checkbox", { name: "Incoming damage is nonlethal", exact: true });
  await incomingNonlethal.check();
  await expect(page.getByText("Current DR: 8.", { exact: false })).toBeVisible();
  await button("Take 9 damage").click();
  await expect(hitPoints).toHaveValue(String(initialHitPoints - 5));
  await expect(nonlethal).toHaveValue("1");

  await incomingNonlethal.uncheck();
  await combo("Incoming damage type").selectOption("cold");
  await adjust.fill("5");
  await button("Take 5 damage").click();
  await expect(hitPoints).toHaveValue(String(initialHitPoints - 8));
  await combo("Incoming damage type").selectOption("physical");
  await button("Start Barbarian Rage").click();
  await expect(page.getByText("Current DR: 4.", { exact: false })).toBeVisible();
});
