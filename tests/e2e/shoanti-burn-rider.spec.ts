import { expect, test } from "@playwright/test";

test("Cinder Sight bypasses concealment from fire, fog, and smoke in sufficient light", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-shoanti-burn-rider");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("5");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await page.getByLabel("Target Armor Class").fill("10");
  await combo("Target concealment").selectOption("total");
  await button("Roll Unarmed strike attack").click();
  await expect(page.getByText(/Miss from concealment/).first()).toBeVisible();

  await button("Clear rolls").click();
  await page.getByRole("checkbox", { name: /Only fire, fog, or smoke conceals the target/ }).check();
  await button("Roll Unarmed strike attack").click();
  await expect(page.getByText(/Hit against AC 10/).first()).toBeVisible();
  await expect(page.getByText(/Miss from concealment/)).toHaveCount(0);
});

test("Shoanti Burn Rider chooses a mount and recovers Rage only on fire damage taken", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const features = page.getByRole("tab", { name: "Features", exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-shoanti-burn-rider");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("5");
  await features.click();
  const mount = combo("Mount level 4");
  await expect(mount.getByRole("option", { name: "Horse", exact: true })).toHaveCount(1);
  await mount.selectOption("shoanti-burn-rider-pony");
  const companion = page.locator(".companion-card");
  await expect(companion).toContainText("Pony burn rider mount");
  await expect(companion).toContainText("effective level 2");

  await actions.click();
  const remaining = page.getByLabel("Daily Rage rounds remaining", { exact: true });
  const fullPool = Number(await remaining.textContent());
  await button("Start Barbarian Rage").click();
  await expect(remaining).toHaveText(String(fullPool - 1));
  await button("Next round").click();
  await expect(remaining).toHaveText(String(fullPool - 2));
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("3");
  const takeDamage = button("Take 3 damage");
  await combo("Incoming damage type").selectOption("cold");
  await takeDamage.click();
  await expect(remaining).toHaveText(String(fullPool - 2));
  await combo("Incoming damage type").selectOption("fire");
  await page.getByLabel("Temporary HP", { exact: true }).fill("3");
  await takeDamage.click();
  await expect(remaining).toHaveText(String(fullPool - 2));
  await takeDamage.click();
  await expect(remaining).toHaveText(String(fullPool - 1));
  await takeDamage.click();
  await expect(remaining).toHaveText(String(fullPool - 1));

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(page.getByText("Give Me Fire restored a round of Rage this round.")).toBeVisible();
  await expect(remaining).toHaveText(String(fullPool - 1));
  await combo("Incoming damage type").selectOption("fire");
  await button("Take 1 damage").click();
  await expect(remaining).toHaveText(String(fullPool - 1));
  await button("Next round").click();
  await expect(remaining).toHaveText(String(fullPool - 2));
  await button("Take 1 damage").click();
  await expect(remaining).toHaveText(String(fullPool - 1));
});
