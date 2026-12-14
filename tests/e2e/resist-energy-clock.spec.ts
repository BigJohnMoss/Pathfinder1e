import { expect, test } from "@playwright/test";

test("deduct minutes from Resist Energy without advancing combat or other effects", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const effect = (name: string) => page.locator(".active-effect-list li").filter({ hasText: name });
  const apply = button("Deduct from Resist Energy");
  const minutes = page.getByLabel("Minutes elapsed for Resist Energy only", { exact: true });
  await tab("Actions");
  await expect(apply).toHaveCount(0);

  const draft = {
    version: 1, name: "Separate Resist Energy timers", classId: "arcanist", ancestryId: "human", level: 6,
    baseAbilities: { strength: 10, dexterity: 12, constitution: 12, intelligence: 18, wisdom: 10, charisma: 10 },
    arcaneReservoir: 2, spellSlotUses: { 2: 1 },
    activeEffects: [
      { id: "spell-resist-energy-1", name: "Resist Energy (fire)", target: "self", bonus: 0,
        description: "20 fire resistance", resistEnergy: { energy: "fire", value: 20 }, roundsRemaining: 700 },
      { id: "spell-resist-energy-2", name: "Resist Energy (fire)", target: "self", bonus: 0,
        description: "10 fire resistance", resistEnergy: { energy: "fire", value: 10 }, roundsRemaining: 850 },
      { id: "spell-haste-attacks", name: "Haste", target: "attackRolls", bonus: 1, roundsRemaining: 6 },
    ],
  };
  await page.getByLabel("Import character file").setInputFiles({
    name: "resist-energy-clock.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(draft)),
  });
  await expect(page.getByText("Imported character")).toBeVisible();
  await tab("Actions");
  const strong = effect("20 fire resistance");
  const weak = effect("10 fire resistance");
  const haste = effect("Haste");
  const hp = page.getByLabel("Current HP", { exact: true });
  const temp = page.getByLabel("Temporary HP", { exact: true });
  const round = (n: number) => page.getByLabel(`Combat round ${n}`, { exact: true });
  const deduct = async (value: string) => {
    await minutes.fill(value);
    await apply.click();
  };
  await expect(strong).toContainText("700 rounds (70 min)");
  await expect(weak).toContainText("Overlapped");
  await expect(apply).toBeDisabled();
  await minutes.fill("1.5");
  await expect(apply).toBeDisabled();
  await hp.fill("22");
  await temp.fill("3");
  await deduct("20");
  await expect(strong).toContainText("500 rounds (50 min)");
  await expect(weak).toContainText("650 rounds (65 min)");
  await expect(haste).toContainText("6 rounds");
  await expect(round(1)).toBeVisible();
  await expect(hp).toHaveValue("22");
  await expect(temp).toHaveValue("3");
  await button("Next round").click();
  await expect(strong).toContainText("499 rounds (49 min 54 sec)");
  await expect(weak).toContainText("649 rounds (64 min 54 sec)");
  await expect(haste).toContainText("5 rounds");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(strong).toContainText("499 rounds (49 min 54 sec)");
  await deduct("50");
  await expect(strong).toHaveCount(0);
  await expect(weak).toContainText("149 rounds (14 min 54 sec)");
  await expect(weak).not.toContainText("Overlapped");
  await expect(haste).toContainText("5 rounds");
  await expect(round(1)).toBeVisible();

  await hp.fill("30");
  await temp.fill("0");
  await page.getByRole("combobox", { name: "Incoming damage type", exact: true }).selectOption("fire");
  await page.getByLabel("Hit point adjustment").fill("25");
  await button("Take 25 damage").click();
  await expect(hp).toHaveValue("15");
  await deduct("15");
  await expect(weak).toHaveCount(0);
  await expect(apply).toHaveCount(0);
  await expect(haste).toContainText("5 rounds");
  await tab("Spells");
  await expect(page.getByLabel("Arcane Reservoir points")).toHaveText("2/9 reservoir");
  await expect(page.getByText(/^Arcanist slots:/)).toContainText("4/5 2nd-level");
});
