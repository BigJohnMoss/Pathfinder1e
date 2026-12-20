import { expect, test } from "@playwright/test";

for (const maneuverMaster of [false, true]) {
  test(`${maneuverMaster ? "Maneuver Master flurry" : "Core Monk flurry"} respects current HP and nonlethal damage`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const button = (name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
    await button("Character & levels").click();
    await page.getByLabel("Class", { exact: true }).selectOption("monk");
    if (maneuverMaster) await page.getByLabel("Archetype", { exact: true }).selectOption("monk-maneuver-master");
    await page.locator('input[type="number"][min="1"][max="20"]').fill("8");
    await button("Close").click();
    await page.getByRole("tab", { name: "Actions", exact: true }).click();

    const hp = page.getByLabel("Current HP", { exact: true });
    const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
    await hp.fill("12");
    await nonlethal.fill("11");
    const panel = page.locator("details").filter({ has: page.locator("summary", {
      hasText: maneuverMaster ? /^Combat maneuvers$/ : /^Flurry of Blows$/,
    }) });
    await panel.locator("summary").click();
    const action = panel.getByRole("combobox", { name: "Maneuver action", exact: true });
    if (maneuverMaster) await action.selectOption("flurry-bonus");
    const roll = button(maneuverMaster ? /^Roll trip \(/ : /^Roll flurry attack 1 of 4/);
    await expect(roll).toBeEnabled();

    for (const [damage, condition] of [["12", "staggered"], ["13", "unconscious"]]) {
      await nonlethal.fill(damage);
      const restriction = maneuverMaster && condition === "unconscious"
        ? "You are unconscious from nonlethal damage and cannot take a full-round action."
        : new RegExp(`\\b${condition}\\b`, "i");
      await expect(panel.getByText(restriction, { exact: typeof restriction === "string" })).toBeVisible();
      if (maneuverMaster) {
        await expect(roll).toBeDisabled();
        await action.selectOption("flurry-replacement");
        await expect(roll).toBeDisabled();
        await action.selectOption("flurry-bonus");
      } else {
        await expect(roll).toHaveCount(0);
        await expect(panel.getByLabel("Spend 1 ki and a swift action for an extra flurry attack")).toHaveCount(0);
        await expect(panel.getByRole("combobox", { name: "Flurry unarmed substitution" })).toHaveCount(0);
      }
    }

    await nonlethal.fill("12");
    if (maneuverMaster) {
      await action.selectOption("single");
      await panel.getByRole("combobox", { name: "Maneuver", exact: true }).selectOption("dirty-trick");
      await expect(button(/^Roll dirty trick \(/)).toBeEnabled();
      await panel.getByRole("combobox", { name: "Maneuver", exact: true }).selectOption("trip");
      await action.selectOption("flurry-bonus");
    }
    await hp.fill("13");
    await expect(roll).toBeEnabled();

    await button("Next round").click();
    if (maneuverMaster) await action.selectOption("flurry-bonus");
    await nonlethal.fill("0");
    await hp.fill("0");
    await expect(panel.getByText(/disabled at 0 HP/i)).toBeVisible();
    if (maneuverMaster) await expect(roll).toBeDisabled();
    else await expect(roll).toHaveCount(0);
  });
}
