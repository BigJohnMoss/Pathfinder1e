import { expect, test } from "@playwright/test";

test("a third-class Arcanist shares one reservoir without gaining points from prestige casting", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const pool = page.getByLabel("Arcane Reservoir points");
  const slots = page.getByText(/^Arcanist slots:/);
  const draft = {
    version: 1, name: "Arcanist reservoir fixture", classId: "rogue", level: 12, alignment: "neutral-good", ancestryId: "human",
    classLevels: [{ classId: "rogue", level: 3 }, { classId: "fighter", level: 1 }, { classId: "arcanist", level: 6 }, { classId: "arcane-trickster", level: 2 }],
    baseAbilities: { strength: 10, dexterity: 14, constitution: 12, intelligence: 18, wisdom: 10, charisma: 10 },
    skillRanks: { "Disable Device": 4, "Escape Artist": 4, "Knowledge (arcana)": 4 },
    prestigeSpellcastingTargets: { "arcane-trickster": ["arcanist"] },
    preparedSpellsByClass: { arcanist: ["mage-hand", "invisibility", "haste"] },
    arcaneReservoir: 0, spellSlotUsesByClass: { arcanist: { 3: 1 } },
  };
  await page.getByLabel("Import character file").setInputFiles({
    name: "reservoir-fixture.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(draft)),
  });
  await expect(page.getByText("Imported character")).toBeVisible();
  await tab("Spells");
  await expect(pool).toHaveText("0/9 reservoir");
  await expect(slots).toContainText("4/5 3rd-level");
  await expect(slots).toContainText("3/3 4th-level");
  await button("Refresh day").click();
  await expect(pool).toHaveText("6/9 reservoir");

  await page.getByText("Consume Spells", { exact: true }).filter({ visible: true }).click();
  await page.getByLabel("Arcanist spell slot to consume").selectOption("3");
  await button("Consume slot (move action)").click();
  await expect(pool).toHaveText("9/9 reservoir");
  await expect(slots).toContainText("4/5 3rd-level");

  await page.getByLabel("Search spells").fill("Haste");
  await page.getByRole("checkbox", { name: "Boost Haste caster level", exact: true }).check();
  await button("Cast Haste including self").click();
  await expect(pool).toHaveText("8/9 reservoir");
  await expect(slots).toContainText("3/5 3rd-level");
  await tab("Actions");
  await expect(page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) })).toContainText("9 rounds");
  await tab("Features");
  await expect(page.getByLabel("Arcane Reservoir remaining")).toHaveText("8/9 point remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(pool).toHaveText("8/9 reservoir");
  await expect(slots).toContainText("3/5 3rd-level");
});
