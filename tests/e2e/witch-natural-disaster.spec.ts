import { expect, test } from "@playwright/test";

test("Natural Disaster tracks the published sequence, shared acid, terrain, and distinct lightning targets", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Witch Natural Disaster", exact: true });
  const start = button("Call Natural Disaster");
  const maintain = button("Maintain concentration for next round");
  const round = hex.getByLabel("Natural Disaster round");
  const results = hex.getByLabel("Natural Disaster results");
  const target = hex.getByLabel("Creature under the storm");
  const resolve = button("Resolve storm for creature");
  const next = async () => {
    await maintain.click();
    await button("Next round").click();
  };
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("18");
  await tab("Features");
  await combo("Grand Hex level 18").selectOption("grand-hex-natural-disaster");
  await tab("Actions");
  await hex.getByLabel("Storm location").fill("Old Quarry");
  await hex.getByLabel("Distance to storm center in feet").fill("1121");
  await expect(start).toBeDisabled();
  await hex.getByLabel("Distance to storm center in feet").fill("1120");
  await start.click();
  await expect(round).toHaveText("Natural Disaster · Old Quarry · Round 1 of 10");
  await target.fill("Warden");
  await resolve.click();
  await expect(results).toContainText("Warden · Fortitude 6 vs. 23. Deafened for 20 minutes.");
  await expect(resolve).toBeDisabled();

  await next();
  await expect(round).toContainText("Round 2 of 10");
  await target.fill("Warden");
  await hex.getByLabel("Creature is in the earthquake area and on affected terrain").check();
  await combo("Earthquake terrain").selectOption("cave");
  await hex.getByLabel("Target Reflex modifier").fill("9");
  await resolve.click();
  await expect(results).toContainText("Warden · 2 acid damage. Quake Reflex 15 vs. 15. 8 damage from collapse. Pinned beneath rubble.");
  await target.fill("Scout");
  await resolve.click();
  await expect(results).toContainText("Scout · 2 acid damage. Outside the quake area.");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(round).toContainText("Round 2 of 10");
  await expect(results).toContainText("Scout · 2 acid damage");
  await next();

  const bolt = button("Resolve lightning bolt");
  await target.fill("Warden");
  await hex.getByLabel("Target Reflex modifier").fill("17");
  await bolt.click();
  await expect(results).toContainText("Warden · Reflex 23 vs. 23. 10 electricity damage.");
  await expect(bolt).toBeDisabled();
  for (const name of ["Scout", "Acolyte", "Watchman", "Guide", "Seer"]) {
    await target.fill(name);
    await bolt.click();
  }
  await expect(hex).toContainText("0 lightning bolts remaining.");
  await target.fill("Sentry");
  await expect(bolt).toBeDisabled();

  await next();
  await expect(round).toContainText("Round 4 of 10");
  await resolve.click();
  await expect(results).toContainText("Sentry · 10 bludgeoning damage.");
  await next();
  await expect(hex).toContainText("one-quarter speed");
  await hex.getByLabel("Level of spell being cast").fill("4");
  await hex.getByLabel("Concentration modifier").fill("20");
  await button("Roll storm concentration check").click();
  await expect(hex.getByLabel("Storm concentration result")).toHaveText("Concentration 26 vs. DC 27. Spell disrupted.");

  await button("Next round").click();
  await expect(round).toHaveCount(0);
  await expect(hex).toContainText("already used today");
  await button("Advance day for active effects").click();
  await hex.getByLabel("Storm location").fill("New Quarry");
  await expect(start).toBeEnabled();
});

test("Natural Disaster stops after round ten and an interruption does not restore its daily use", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Witch Natural Disaster", exact: true });
  const round = hex.getByLabel("Natural Disaster round");
  await combo("Class").selectOption("witch");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("18");
  await tab("Features");
  await combo("Grand Hex level 18").selectOption("grand-hex-natural-disaster");
  await tab("Actions");
  await hex.getByLabel("Storm location").fill("Crater");
  await button("Call Natural Disaster").click();
  for (let turn = 2; turn <= 10; turn++) {
    await button("Maintain concentration for next round").click();
    await button("Next round").click();
    await expect(round).toContainText(`Round ${turn} of 10`);
  }
  await button("Next round").click();
  await expect(round).toHaveCount(0);
  await expect(button("Call Natural Disaster")).toBeDisabled();
  await button("Advance day for active effects").click();
  await button("Call Natural Disaster").click();
  await button("End or disrupt concentration").click();
  await expect(round).toHaveCount(0);
  await expect(button("Call Natural Disaster")).toBeDisabled();
});
