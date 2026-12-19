import { expect, test } from "@playwright/test";

test("nonlethal knockout blocks new weapon attacks but not prior damage or healing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Character & levels").click();
  await page.getByLabel("Class", { exact: true }).selectOption("monk");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("15");
  await button("Close").click();
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const hp = page.getByLabel("Current HP", { exact: true });
  const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
  const strike = button("Roll Unarmed strike attack");
  const stunning = button("Roll Stunning Fist attack");
  const palm = button("Roll Quivering Palm attack");
  await page.getByLabel("Quivering Palm target name", { exact: true }).fill("Guard");
  await hp.fill("12");
  await nonlethal.fill("11");
  for (const action of [strike, stunning, palm]) await expect(action).toBeEnabled();

  await nonlethal.fill("12");
  await expect(page.getByText("Nonlethal damage equals current HP: staggered.")).toBeVisible();
  for (const action of [strike, stunning, palm]) await expect(action).toBeEnabled();
  await page.evaluate(() => { Math.random = () => 0.5; });
  await strike.click();
  const attackRolls = page.getByLabel("Unarmed strike attack total", { exact: true });
  await expect(attackRolls).toHaveCount(1);

  await nonlethal.fill("13");
  await expect(page.getByText("Nonlethal damage exceeds current HP: unconscious.")).toBeVisible();
  for (const action of [strike, stunning, palm]) await expect(action).toBeDisabled();
  await expect(page.getByRole("region", { name: "Equipped attacks" }).getByText(/unconscious.*start.*attack/i)).toBeVisible();
  await expect(attackRolls).toHaveCount(1);
  await button("Roll Unarmed strike damage").click();
  await expect(page.getByLabel("Unarmed strike damage total", { exact: true })).toHaveCount(1);

  await page.getByLabel("Hit point adjustment", { exact: true }).fill("2");
  await button("Heal 2 HP").click();
  await expect(hp).toHaveValue("14");
  for (const action of [strike, stunning, palm]) await expect(action).toBeEnabled();
});
