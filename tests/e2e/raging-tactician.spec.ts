import { expect, test } from "@playwright/test";

test("Pack Rager locks known teamwork feats at Rage activation and checks the ally range", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-pack-rager");
  await level.fill("7");
  await tab("Feats");
  for (const [slot, feat] of [
    ["Human bonus feat", "Lookout"],
    ["Feat 1", "Coordinated Maneuvers"],
    ["Feat 2", "Duck and Cover"],
    ["Feat 3", "Escape Route"],
  ]) {
    await button("Choose " + slot).click();
    await page.getByRole("searchbox", { name: "Search feats" }).fill(feat);
    await page.locator(".feat-card").filter({ has: page.locator("summary strong").filter({ hasText: new RegExp("^" + feat + "$") }) }).locator("summary").click();
    await button("Choose for " + slot).click();
  }

  await tab("Actions");
  const shared = page.getByLabel("Raging Tactician shared feats", { exact: true });
  const allyFeats = page.getByLabel("Raging Tactician ally feats", { exact: true });
  const distance = page.getByLabel("Ally distance in feet", { exact: true });
  const senses = page.getByRole("checkbox", { name: "This ally can see and hear you", exact: true });
  const start = button("Start Barbarian Rage");
  const end = button("End Barbarian Rage");
  await combo("Raging Tactician feat 1").selectOption("escape-route");
  await expect(combo("Raging Tactician feat 2")).toHaveCount(0);
  await start.click();
  await expect(shared).toHaveText("Escape Route");
  await expect(combo("Raging Tactician feat 1")).toHaveCount(0);
  await expect(allyFeats).toHaveText("Awaiting sight and hearing confirmation");
  await senses.check();
  await expect(allyFeats).toHaveText("Escape Route");
  await distance.fill("31");
  await expect(allyFeats).toHaveText("Outside sharing range");
  await distance.fill("30");
  await expect(allyFeats).toHaveText("Escape Route");
  await end.click();
  await expect(shared).toHaveCount(0);
  await button("Next round").click();
  await button("Next round").click();

  await level.fill("13");
  await expect(combo("Raging Tactician feat 2")).toBeVisible();
  await expect(combo("Raging Tactician feat 3")).toHaveCount(0);
  await level.fill("19");
  await combo("Raging Tactician feat 3").selectOption("duck-and-cover");
  await combo("Raging Tactician feat 2").selectOption("coordinated-maneuvers");
  await start.click();
  await expect(shared).toHaveText("Escape Route, Coordinated Maneuvers, Duck and Cover");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(shared).toHaveText("Escape Route, Coordinated Maneuvers, Duck and Cover");
  await senses.check();
  await distance.fill("60");
  await expect(allyFeats).toHaveText("Escape Route, Coordinated Maneuvers, Duck and Cover");
  await distance.fill("61");
  await expect(allyFeats).toHaveText("Outside sharing range");
});
