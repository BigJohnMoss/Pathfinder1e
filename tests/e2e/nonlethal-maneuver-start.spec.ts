import { expect, test } from "@playwright/test";

test("nonlethal knockout blocks new maneuvers but not the opponent's escape", async ({ page }) => {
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
  const condition = page.getByRole("combobox", { name: "Current grapple condition", exact: true });
  const panel = page.locator("details.maneuver-controls").filter({ has: page.locator("summary", { hasText: /^Combat maneuvers$/ }) });
  await panel.locator("summary").click();
  const maneuver = panel.getByRole("combobox", { name: "Maneuver", exact: true });
  const action = panel.getByRole("combobox", { name: "Maneuver action", exact: true });
  const trip = button(/^Roll trip \(/);
  const grapple = button(/^Roll grapple \(/);
  const tripLog = page.getByLabel("Trip maneuver total", { exact: true });
  const grappleLog = page.getByLabel("Grapple maneuver total", { exact: true });
  await hp.fill("12");
  for (const damage of ["11", "12"]) {
    await nonlethal.fill(damage);
    await maneuver.selectOption("trip");
    await expect(trip).toBeEnabled();
    await maneuver.selectOption("grapple");
    await expect(grapple).toBeEnabled();
  }

  await nonlethal.fill("13");
  await expect(page.getByText("Nonlethal damage exceeds current HP: unconscious.")).toBeVisible();
  await expect(grapple).toBeDisabled();
  await expect(grappleLog).toHaveCount(0);
  await expect(condition).toHaveValue("none");
  await maneuver.selectOption("trip");
  await expect(trip).toBeDisabled();
  await expect(panel.getByText(/unconscious.*start.*maneuver/i)).toBeVisible();
  await expect(tripLog).toHaveCount(0);

  await action.selectOption("sweeping");
  await panel.getByLabel("Sweeping target 1 name", { exact: true }).fill("Guard");
  await expect(trip).toBeDisabled();
  await expect(tripLog).toHaveCount(0);

  // The opponent, not the unconscious character, makes this roll.
  await action.selectOption("single");
  await maneuver.selectOption("grapple");
  await condition.selectOption("pinning");
  await panel.getByLabel("Opponent escape modifier before magic", { exact: true }).fill("99");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Roll opponent escape").click();
  await expect(page.getByLabel("Opponent grapple escape total", { exact: true })).toHaveCount(1);
  await expect(condition).toHaveValue("none");

  await nonlethal.fill("12");
  await maneuver.selectOption("trip");
  await action.selectOption("sweeping");
  await expect(panel.getByText("Sweeping Maneuver check 1 of 2 against Guard.")).toBeVisible();
  await trip.click();
  await expect(tripLog).toHaveCount(1);
  await expect(tripLog.locator("..")).toContainText("Sweeping Maneuver 1");
});
