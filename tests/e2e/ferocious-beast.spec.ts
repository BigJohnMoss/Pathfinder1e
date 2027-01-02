import { expect, test } from "@playwright/test";

test("Ferocious Beast shares Rage and applies the correct cost and fatigue across save and load", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const features = page.getByRole("tab", { name: "Features", exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-mad-dog");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await features.click();
  await combo("War Beast level 1").selectOption("ranger-animal-companion-wolf");
  await combo("Rage Power level 4").selectOption("rage-power-ferocious-beast");
  const companion = page.locator(".companion-card");
  const hitPoints = companion.getByLabel("Current HP", { exact: true });
  const hitDice = Number(await companion.locator(".companion-stats b").first().textContent());
  await hitPoints.fill("20");

  await actions.click();
  const remaining = page.getByLabel("Daily Rage rounds remaining", { exact: true });
  const fullPool = Number(await remaining.textContent());
  const adjacent = page.getByRole("checkbox", { name: "Companion begins or ends its turn adjacent to you" });
  await expect(adjacent).toBeChecked();
  await button("Start Barbarian Rage").click();
  await expect(remaining).toHaveText(String(fullPool - 2));
  await features.click();
  await expect(companion).toContainText("Ferocious Beast Rage · +4 Strength and Constitution · +2 Will · −2 AC");
  await expect(hitPoints).toHaveValue(String(20 + 2 * hitDice));
  await hitPoints.fill(String(15 + 2 * hitDice));

  await actions.click();
  await adjacent.uncheck();
  await button("Next round").click();
  await expect(remaining).toHaveText(String(fullPool - 5));
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(adjacent).not.toBeChecked();
  await expect(remaining).toHaveText(String(fullPool - 5));
  await features.click();
  await expect(hitPoints).toHaveValue(String(15 + 2 * hitDice));

  await actions.click();
  await button("End Barbarian Rage").click();
  await features.click();
  await expect(hitPoints).toHaveValue("15");
  await expect(companion).toContainText("Fatigued for 4 more rounds");
  await expect(companion).not.toContainText("Ferocious Beast Rage");
});
