import { expect, test } from "@playwright/test";

for (const potent of [false, true]) {
  test(`Resist Energy uses the Arcanist's ${potent ? "Potent Magic" : "ordinary"} reservoir boost`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const check = (name: string) => page.getByRole("checkbox", { name, exact: true });
    const search = () => page.getByLabel("Search spells").fill("Resist Energy");
    const pool = page.getByLabel("Arcane Reservoir points");
    const slots = page.getByText(/^Arcanist slots:/);
    const remaining = async () => Number((await slots.textContent())?.match(/(\d+)\/\d+ 2nd-level/)?.[1]);
    const effect = page.locator(".active-effect-list li").filter({ hasText: "Resist Energy (fire)" });
    const fireDamage = async (result: string) => {
      const currentHp = page.getByLabel("Current HP", { exact: true });
      await currentHp.fill("30");
      await page.getByRole("combobox", { name: "Incoming damage type", exact: true }).selectOption("fire");
      await page.getByLabel("Hit point adjustment").fill("25");
      await button("Take 25 damage").click();
      await expect(currentHp).toHaveValue(result);
    };

    await page.getByLabel("Class", { exact: true }).selectOption("arcanist");
    await page.getByLabel("Intelligence base score").fill("18");
    await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
    if (potent) {
      await tab("Features");
      await page.getByLabel("Arcanist Exploit level 1").selectOption("potent-magic");
    }
    await tab("Spells");
    await search();
    await button("Add Resist Energy").click();
    const catalogueBoost = check("Boost Resist Energy caster level");
    const quickBoost = check("Boost quick Resist Energy caster level");
    const quickType = page.getByLabel("Quick Resist Energy type", { exact: true });
    const normalType = page.getByLabel("Resist Energy type", { exact: true });
    const catalogue = page.locator(".spell-list article").filter({ has: catalogueBoost });
    const quick = page.locator("li").filter({ has: quickBoost });
    const startingSlots = await remaining();
    await expect(pool).toHaveText("3/9 reservoir");
    await expect(quick).toContainText("10 resistance · 60 min");
    await expect(catalogue).toContainText("10 resistance · 60 min");

    if (!potent) {
      await normalType.selectOption("fire");
      await button("Cast Resist Energy on self").click();
      expect(await remaining()).toBe(startingSlots - 1);
      await expect(pool).toHaveText("3/9 reservoir");
      await tab("Actions");
      await expect(effect).toContainText("600 rounds");
      await fireDamage("15");
      await button("Remove Resist Energy (fire)").click();
      await tab("Spells");
      await search();
      // A checked quick-cast boost neither changes nor charges a catalogue cast.
      await quickBoost.check();
      await expect(quick).toContainText("20 resistance · 70 min");
      await expect(catalogue).toContainText("10 resistance · 60 min");
      await button("Cast Resist Energy on another creature").click();
      await expect(pool).toHaveText("3/9 reservoir");
      await expect(quickBoost).not.toBeChecked();
      await tab("Actions");
      await expect(page.locator(".active-effect-list li")).toHaveCount(0);
      await tab("Spells");
      await search();
    }

    const beforeBoost = await remaining();
    if (potent) {
      await normalType.selectOption("fire");
      await catalogueBoost.check();
      await expect(catalogue).toContainText("20 resistance · 80 min");
      await button("Cast Resist Energy on self").click();
      await expect(catalogueBoost).not.toBeChecked();
    } else {
      await quickType.selectOption("fire");
      await quickBoost.check();
      await expect(quick).toContainText("20 resistance · 70 min");
      await button("Quick cast Resist Energy on self").click();
      await expect(quickBoost).not.toBeChecked();
    }
    expect(await remaining()).toBe(beforeBoost - 1);
    await expect(pool).toHaveText("2/9 reservoir");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await tab("Actions");
    await expect(effect).toContainText("20 fire resistance");
    await expect(effect).toContainText(potent ? "800 rounds" : "700 rounds");
    await fireDamage("25");
    await button("Remove Resist Energy (fire)").click();

    if (potent) {
      await page.getByLabel("Current grapple condition").selectOption("grappled");
      await tab("Spells");
      await expect(quickBoost).toBeDisabled();
      await page.getByLabel("Grappler CMB").fill("20");
      await quickType.selectOption("fire");
      await page.evaluate(() => { Math.random = () => 0; });
      await quickBoost.check();
      await button("Quick cast Resist Energy on self").click();
      await expect(page.getByLabel("Grapple concentration result")).toContainText("Spell lost");
      expect(await remaining()).toBe(beforeBoost - 2);
      await expect(pool).toHaveText("1/9 reservoir");
      await tab("Actions");
      await expect(effect).toHaveCount(0);
    } else {
      await tab("Spells");
      await button("Spend reservoir point").click();
      await button("Spend reservoir point").click();
      await expect(quickBoost).toBeDisabled();
      await expect(quick).toContainText("10 resistance · 60 min");
      await expect(button("Quick cast Resist Energy on self")).toBeEnabled();
    }
  });
}

test("a multiclass Arcanist cannot boost another class's Resist Energy", async ({ page }) => {
  await page.goto("/");
  const draft = {
    version: 1, name: "Resist Energy multiclass fixture", ancestryId: "human", classId: "arcanist", level: 9,
    classLevels: [{ classId: "arcanist", level: 6 }, { classId: "cleric", level: 3 }],
    baseAbilities: { strength: 10, dexterity: 12, constitution: 12, intelligence: 18, wisdom: 18, charisma: 10 },
    preparedSpellsByClass: { arcanist: ["resist-energy"], cleric: ["resist-energy"] },
    arcaneReservoir: 3,
  };
  await page.getByLabel("Import character file").setInputFiles({
    name: "multiclass.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(draft)),
  });
  await expect(page.getByText("Imported character")).toBeVisible();
  await page.getByRole("tab", { name: "Spells", exact: true }).click();
  const panel = (className: string) => page.locator("section.spell-panel").filter({ has: page.getByText(new RegExp(`^${className} slots:`)) });
  const arcanist = panel("Arcanist");
  const cleric = panel("Cleric");
  const pool = page.getByLabel("Arcane Reservoir points");
  const classSelect = page.getByLabel("Spellcasting class", { exact: true });
  await classSelect.selectOption("arcanist");
  await arcanist.getByRole("checkbox", { name: "Boost quick Resist Energy caster level", exact: true }).check();
  await classSelect.selectOption("cleric");
  await expect(cleric.getByRole("checkbox", { name: /Boost.*Resist Energy caster level/ })).toHaveCount(0);
  await cleric.getByRole("button", { name: "Quick cast Resist Energy on self", exact: true }).click();
  await classSelect.selectOption("arcanist");
  await expect(pool).toHaveText("3/9 reservoir");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await expect(page.locator(".active-effect-list li").filter({ hasText: "Resist Energy (acid)" })).toContainText("300 rounds");
});
