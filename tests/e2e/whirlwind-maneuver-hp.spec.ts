import { expect, test } from "@playwright/test";

test("Whirlwind requires a full-round action and preserves its daily use when blocked", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
  await button("Character & levels").click();
  await page.getByLabel("Class", { exact: true }).selectOption("monk");
  await page.getByLabel("Archetype", { exact: true }).selectOption("monk-maneuver-master");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("15");
  await button("Close").click();
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const hp = page.getByLabel("Current HP", { exact: true });
  const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
  await hp.fill("12");
  await nonlethal.fill("11");
  const panel = page.locator("details.maneuver-controls").filter({ has: page.locator("summary", { hasText: /^Combat maneuvers$/ }) });
  await panel.locator("summary").click();
  const action = panel.getByRole("combobox", { name: "Maneuver action", exact: true });
  const whirlwind = button(/^Roll Whirlwind trip/);
  const whirlwindLog = page.getByLabel("Whirlwind Trip maneuver total", { exact: true });
  await action.selectOption("whirlwind");
  await panel.getByLabel("Whirlwind opponent 1 name", { exact: true }).fill("Guard");
  await expect(whirlwind).toBeEnabled();

  await nonlethal.fill("12");
  await expect(whirlwind).toBeDisabled();
  await expect(panel.getByText(/staggered.*full-round action/i)).toBeVisible();
  await expect(whirlwindLog).toHaveCount(0);
  await action.selectOption("sweeping");
  await panel.getByLabel("Sweeping target 1 name", { exact: true }).fill("Guard");
  await expect(button(/^Roll trip \(/)).toBeEnabled();
  await action.selectOption("whirlwind");

  await nonlethal.fill("13");
  await expect(whirlwind).toBeDisabled();
  await expect(panel.getByText(/unconscious.*full-round action/i)).toBeVisible();
  await nonlethal.fill("0");
  await hp.fill("0");
  await expect(whirlwind).toBeDisabled();
  await expect(panel.getByText(/disabled at 0 HP.*full-round action/i)).toBeVisible();
  await expect(whirlwindLog).toHaveCount(0);

  await hp.fill("12");
  await nonlethal.fill("11");
  await expect(panel.getByText("1 / 1 daily use remaining.")).toBeVisible();
  await expect(whirlwind).toBeEnabled();
  await whirlwind.click();
  await expect(whirlwindLog).toHaveCount(1);
  await button("Next round").click();
  await action.selectOption("whirlwind");
  await expect(whirlwind).toBeDisabled();
  await expect(panel.getByText("The daily use of Whirlwind Maneuver is spent.")).toBeVisible();
});
