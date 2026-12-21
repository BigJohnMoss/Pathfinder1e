import { expect, test } from "@playwright/test";

test("nonlethal knockout blocks Healing Ki but not healing received", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Character & levels").click();
  await page.getByLabel("Class", { exact: true }).selectOption("monk");
  await page.getByLabel("Archetype", { exact: true }).selectOption("monk-disciple-of-wholeness");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("7");
  await page.getByLabel("Wisdom base score", { exact: true }).fill("14");
  await button("Close").click();
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const hp = page.getByLabel("Current HP", { exact: true });
  const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
  const panel = page.getByRole("group", { name: "Healing Ki", exact: true });
  const recipient = panel.getByRole("combobox", { name: "Healing Ki recipient", exact: true });
  const normal = button("Heal 1d4 + 3 HP (1 ki, swift)");
  const enhanced = button("Heal 1d8 + 7 HP (2 ki, swift)");
  const roll = page.getByLabel("Healing Ki total", { exact: true });
  const ki = page.getByText(/^\d+ ki available$/);
  await hp.fill("12");
  await nonlethal.fill("13");
  await expect(page.getByText("Nonlethal damage exceeds current HP: unconscious.")).toBeVisible();
  await expect(ki).toHaveText("5 ki available");
  await expect(normal).toBeDisabled();
  await expect(enhanced).toBeDisabled();
  await recipient.selectOption("other");
  await panel.getByLabel("Healing Ki recipient name", { exact: true }).fill("Iria");
  await expect(normal).toBeDisabled();
  await expect(enhanced).toBeDisabled();
  await expect(panel.getByText(/unconscious.*use Healing Ki/)).toBeVisible();
  await expect(roll).toHaveCount(0);

  await page.getByRole("button", { name: /^Receive magical healing \(/ }).click();
  await expect(page.getByText("Nonlethal damage exceeds current HP: unconscious.")).toHaveCount(0);
  await expect(ki).toHaveText("5 ki available");
  await expect(enhanced).toBeEnabled();

  await recipient.selectOption("self");
  await hp.fill("12");
  await nonlethal.fill("12");
  await expect(page.getByText("Nonlethal damage equals current HP: staggered.")).toBeVisible();
  await page.evaluate(() => { Math.random = () => 0.5; });
  await normal.click();
  await expect(hp).toHaveValue("18");
  await expect(nonlethal).toHaveValue("6");
  await expect(roll).toHaveCount(1);
  await expect(ki).toHaveText("4 ki available");
  await expect(enhanced).toBeDisabled();
});
