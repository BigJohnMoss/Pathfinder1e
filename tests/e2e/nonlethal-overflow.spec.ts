import { expect, test } from "@playwright/test";

test("Softstrike Resilient Body sends only converted damage over maximum HP to current HP", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });
  const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
  const precision = page.getByLabel("Incoming precision damage", { exact: true });

  await button("Character & levels").click();
  await page.getByLabel("Class", { exact: true }).selectOption("monk");
  await page.getByLabel("Archetype", { exact: true }).selectOption("monk-softstrike-monk");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("19");
  await button("Close").click();
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const maxHp = Number(await hp.inputValue());
  expect(maxHp).toBeGreaterThan(12);
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("4");

  for (const [alreadyNonlethal, expectedNonlethal, expectedHp] of [
    [maxHp - 1, maxHp, 9], [maxHp - 4, maxHp, 12], [maxHp + 2, maxHp + 2, 8],
  ]) {
    await hp.fill("12");
    await nonlethal.fill(String(alreadyNonlethal));
    await precision.fill("4");
    await button("Take 4 damage").click();
    await expect(hp).toHaveValue(String(expectedHp));
    await expect(nonlethal).toHaveValue(String(expectedNonlethal));
  }
});
