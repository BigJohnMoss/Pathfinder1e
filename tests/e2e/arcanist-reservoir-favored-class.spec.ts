import { expect, test } from "@playwright/test";

test("Arcanist favored-class choices distinguish capacity from daily recovery and survive saves", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const pool = page.getByLabel("Arcane Reservoir points");
  const slots = page.getByText(/^Arcanist slots:/);
  const capacity = page.getByLabel("Arcane Reservoir capacity favored class allocation");
  const recovery = page.getByLabel("Arcane Reservoir daily recovery favored class allocation");
  const importDraft = async (ancestryId: string, arcaneReservoir: number, extra: object = {}) => {
    const draft = {
      version: 1, name: "Arcanist reservoir fixture", classId: "arcanist", ancestryId, level: 6, arcaneReservoir,
      baseAbilities: { strength: 10, dexterity: 14, constitution: 12, intelligence: 18, wisdom: 10, charisma: 14 },
      preparedSpells: ["haste"], ...extra,
    };
    await page.getByLabel("Import character file").setInputFiles({
      name: "reservoir-fixture.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(draft)),
    });
    await expect(page.getByText("Imported character")).toBeVisible();
    await tab("Basic info");
  };

  await importDraft("elf", 6);
  await capacity.fill("2");
  await tab("Spells");
  await expect(pool).toHaveText("6/11 reservoir");
  await button("Refresh day").click();
  await expect(pool).toHaveText("6/11 reservoir");
  await page.getByText("Consume Spells", { exact: true }).filter({ visible: true }).click();
  const consume = page.getByLabel("Arcanist spell slot to consume");
  await consume.selectOption("3");
  await button("Consume slot (move action)").click();
  await consume.selectOption("2");
  await button("Consume slot (move action)").click();
  await expect(pool).toHaveText("11/11 reservoir");
  await expect(slots).toContainText("2/3 3rd-level");
  await expect(slots).toContainText("4/5 2nd-level");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(pool).toHaveText("11/11 reservoir");
  await expect(slots).toContainText("2/3 3rd-level");
  await expect(slots).toContainText("4/5 2nd-level");
  await page.getByLabel("Search spells").fill("Haste");
  await page.getByRole("checkbox", { name: "Boost Haste caster level", exact: true }).check();
  await button("Cast Haste including self").click();
  await expect(pool).toHaveText("10/11 reservoir");
  await tab("Actions");
  await expect(page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) })).toContainText("7 rounds");
  await tab("Basic info");
  await capacity.fill("0");
  await tab("Spells");
  await expect(pool).toHaveText("9/9 reservoir");

  await importDraft("half-elf", 0, {
    favoredClassAlternateBonuses: { "elf-arcanist-reservoir-capacity": 2 },
    spellSlotUses: { 3: 1 },
  });
  await expect(capacity).toHaveValue("2");
  await tab("Spells");
  await expect(pool).toHaveText("0/11 reservoir");
  await expect(slots).toContainText("2/3 3rd-level");
  await button("Refresh day").click();
  await expect(pool).toHaveText("6/11 reservoir");

  await importDraft("gnome", 6);
  await recovery.fill("5");
  await tab("Spells");
  await button("Refresh day").click();
  await expect(pool).toHaveText("6/9 reservoir");
  await tab("Basic info");
  await recovery.fill("6");
  await tab("Spells");
  await expect(pool).toHaveText("6/9 reservoir");
  await button("Refresh day").click();
  await expect(pool).toHaveText("7/9 reservoir");
});
