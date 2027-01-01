import { expect, test } from "@playwright/test";

test("Giant Stalker Rage powers change defenses and trip eligibility only against giants", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("barbarian");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  const second = combo("Rage Power level 2");
  await expect(second.locator('option[value="giant-stalker-defense"]')).toHaveCount(0);
  await expect(second.locator('option[value="topple-giant"]')).toHaveCount(0);
  await combo("Archetype").selectOption("barbarian-giant-stalker");
  await second.selectOption("giant-stalker-defense");
  await combo("Rage Power level 4").selectOption("topple-giant");
  await tab("Actions");

  const ac = page.getByText("AC / touch / flat-footed", { exact: true }).locator("xpath=following-sibling::dd");
  const baseline = Number((await ac.textContent())?.split("/")[0]);
  const giantAc = page.getByLabel("AC against giant attacks", { exact: true });
  await expect(giantAc).toHaveCount(0);
  await button("Start Barbarian Rage").click();
  await expect(ac).toContainText((baseline - 2) + " /");
  await expect(giantAc).toHaveText(String(baseline));

  await page.getByText("Combat maneuvers", { exact: true }).click();
  await combo("Maneuver").selectOption("trip");
  const targetSize = combo("Trip target size");
  const target = combo("Opponent type");
  const trip = page.getByRole("button", { name: /^Roll trip \(/ });
  await targetSize.selectOption("huge");
  await expect(trip).toBeDisabled();
  await target.selectOption("giant");
  await expect(trip).toBeEnabled();
  await expect(page.getByText(/Topple Giant prevents provoking/)).toBeVisible();
  await targetSize.selectOption("gargantuan");
  await expect(trip).toBeDisabled();
  await targetSize.selectOption("huge");
  await trip.click();

  await button("End Barbarian Rage").click();
  await expect(giantAc).toHaveCount(0);
  await expect(trip).toBeDisabled();
});
