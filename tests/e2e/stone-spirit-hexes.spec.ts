import { expect, test } from "@playwright/test";

test("Mountain Witch tracks Stone hex rounds, load, metal-specific AC, and warded melee hits", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Witch Stone spirit hexes", exact: true });
  const applyWard = button("Apply Ward of Stone");
  const protection = panel.getByLabel("Ward of Stone protection");
  const hp = page.getByLabel("Current HP", { exact: true });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-mountain-witch");
  await combo("Human +2").selectOption("intelligence");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Hex level 1").selectOption("shaman-spirit-hex-crystal-sight");
  await combo("Hex level 4").selectOption("shaman-spirit-hex-lodestone");
  await combo("Hex level 6").selectOption("shaman-spirit-hex-metal-curse");
  await combo("Hex level 8").selectOption("shaman-spirit-hex-ward-of-stone");
  await tab("Actions");

  await expect(panel).toContainText("8 ft. of earth, stone, or sand, or 8 in. of metal.");
  await button("Use one round of Crystal Sight").click();
  await expect(panel.getByLabel("Crystal Sight daily rounds")).toHaveText("7 of 8 rounds available today");

  await panel.getByLabel("Lodestone target", { exact: true }).fill("Ogre");
  await panel.getByLabel("Lodestone distance in feet").fill("31");
  await expect(button("Use Lodestone")).toBeDisabled();
  await panel.getByLabel("Lodestone distance in feet").fill("30");
  await combo("Target’s current load").selectOption("heavy");
  await button("Use Lodestone").click();
  await expect(panel.getByLabel("Lodestone result")).toContainText("Will 6 (rolled 6) vs. DC 19");
  await expect(panel.getByLabel("Lodestone result")).toContainText("max Dex +0 · armor check penalty −9 · 5 ft.");
  await expect(button("Use Lodestone")).toBeDisabled();
  await panel.getByLabel("Lodestone target", { exact: true }).fill("Guard");
  await panel.getByLabel("Lodestone target Will modifier").fill("20");
  await button("Use Lodestone").click();
  await expect(panel.getByLabel("Lodestone result")).toContainText("Lodestone negated.");
  await expect(button("Use Lodestone")).toBeDisabled();

  await panel.getByLabel("Metal Curse target", { exact: true }).fill("Ogre");
  await button("Use Metal Curse").click();
  await expect(panel).toContainText("−4 AC against attacks with primarily metal weapons. 3 rounds remaining.");
  await panel.getByLabel("Target AC before Metal Curse").fill("21");
  await expect(panel.getByLabel("AC against this weapon")).toHaveText("AC 17");
  await panel.getByLabel("Weapon is primarily metal").uncheck();
  await expect(panel.getByLabel("AC against this weapon")).toHaveText("AC 21");
  await button("Next round").click();
  await expect(panel).toContainText("−4 AC against attacks with primarily metal weapons. 2 rounds remaining.");

  await applyWard.click();
  await expect(protection).toHaveText("DR 5/adamantine for 2 more melee hits. 10 rounds remaining.");
  await hp.fill("40");
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("8");
  await button("Take 8 damage").click();
  await expect(hp).toHaveValue("32");
  await expect(protection).toContainText("2 more melee hits");
  await page.getByRole("checkbox", { name: "Incoming attack is melee", exact: true }).check();
  await button("Take 8 damage").click();
  await expect(hp).toHaveValue("29");
  await expect(protection).toContainText("1 more melee hit");
  await page.getByRole("checkbox", { name: "Incoming attack is adamantine", exact: true }).check();
  await button("Take 8 damage").click();
  await expect(hp).toHaveValue("21");
  await expect(protection).toHaveCount(0);
  await expect(applyWard).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(panel.getByLabel("Crystal Sight daily rounds")).toHaveText("7 of 8 rounds available today");
  await expect(applyWard).toBeDisabled();
  await button("Advance day for active effects").click();
  await expect(panel.getByLabel("Crystal Sight daily rounds")).toHaveText("8 of 8 rounds available today");
  await expect(applyWard).toBeEnabled();

  await panel.getByRole("checkbox", { name: "Ward yourself", exact: true }).uncheck();
  await panel.getByLabel("Ward recipient", { exact: true }).fill("Scout");
  await expect(applyWard).toBeDisabled();
  await panel.getByLabel("Recipient is willing and within touch range").check();
  await applyWard.click();
  await button("Record recipient’s melee hit").click();
  await expect(protection).toContainText("1 more melee hit");
  for (let round = 0; round < 10; round += 1) await button("Next round").click();
  await expect(protection).toHaveCount(0);
  await expect(applyWard).toBeDisabled();
});

test("Shaman and Spirit Guide use the same Stone hex controls with their own save abilities", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });

  await combo("Class").selectOption("shaman");
  await level.fill("6");
  await page.getByLabel("Wisdom base score").fill("18");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-stone");
  await combo("Hex level 2").selectOption("shaman-spirit-hex-lodestone");
  await tab("Actions");
  await expect(page.getByRole("region", { name: "Shaman Stone spirit hexes", exact: true })).toContainText("Will DC 17 negates");

  await page.goto("/");
  await combo("Class").selectOption("oracle");
  await combo("Archetype").selectOption("oracle-spirit-guide");
  await page.getByLabel("Charisma base score").fill("14");
  await page.getByLabel("Wisdom base score").fill("8");
  await level.fill("6");
  await tab("Features");
  await combo("Bonded Spirit level 3").selectOption("shaman-spirit-stone");
  await combo("Bonded Hex level 3").selectOption("shaman-spirit-hex-lodestone");
  await tab("Actions");
  await expect(page.getByRole("region", { name: "Oracle Stone spirit hexes", exact: true })).toContainText("Will DC 15 negates");
});
