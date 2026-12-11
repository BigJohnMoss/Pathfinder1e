import { expect, test } from "@playwright/test";

test("consumes Arcanist slots without casting, preserves uses on load, and refreshes the day", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await page.getByLabel("Class", { exact: true }).selectOption("arcanist");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByLabel("Charisma base score").fill("14");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await tab("Spells");
  await button("Refresh day").click();
  const reservoir = page.getByLabel("Arcane Reservoir points");
  await expect(reservoir).toHaveText("6/9 reservoir");
  const slots = page.getByText(/^Arcanist slots:/);
  const remaining = async (label: string) => {
    const text = await slots.textContent();
    return Number(text?.split(label)[0].match(/(\d+)\/\d+\s*$/)?.[1]);
  };
  await page.getByLabel("Search spells").fill("Haste");
  await button("Add Haste").click();
  const start = await remaining("3rd-level");
  expect(start).toBe(3);
  const toggle = page.getByText("Consume Spells", { exact: true }).filter({ visible: true });
  await toggle.click();
  const select = page.getByLabel("Arcanist spell slot to consume");
  await expect(select.getByRole("option", { name: /cantrip|level 0|level 4/i })).toHaveCount(0);
  await select.selectOption("3");
  const consume = button("Consume slot (move action)");
  await consume.click();
  await expect(reservoir).toHaveText("9/9 reservoir");
  expect(await remaining("3rd-level")).toBe(start - 1);
  await expect(page.getByLabel("Haste prepared")).toHaveText("1");
  await tab("Actions");
  await expect(page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) })).toHaveCount(0);
  await tab("Spells");
  await toggle.click();
  await expect(page.getByText("1/2 uses left", { exact: true })).toBeVisible();

  await button("Save").click();
  await button("Refresh day").click();
  await button("Load").click();
  await expect(page.getByText("1/2 uses left", { exact: true })).toBeVisible();
  expect(await remaining("3rd-level")).toBe(start - 1);
  await expect(reservoir).toHaveText("9/9 reservoir");

  // A full reservoir does not refund the slot or daily use.
  await select.selectOption("3");
  await expect(page.getByText(/Only 0 points fit/)).toBeVisible();
  await consume.click();
  await expect(consume).toBeDisabled();
  expect(await remaining("3rd-level")).toBe(start - 2);
  await expect(reservoir).toHaveText("9/9 reservoir");

  await button("Refresh day").click();
  await expect(consume).toBeEnabled();
  expect(await remaining("3rd-level")).toBe(start);
  await expect(reservoir).toHaveText("6/9 reservoir");
});

test("uses the Arcanist class pool and respects Swift Consume and replacement archetypes", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await page.getByLabel("Class", { exact: true }).selectOption("wizard");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await page.getByLabel("Additional class", { exact: true }).selectOption("arcanist");
  await page.getByLabel("Additional class levels", { exact: true }).fill("1");
  await page.getByLabel("Charisma base score").fill("8");

  const toggle = page.getByText("Consume Spells", { exact: true }).filter({ visible: true });
  const arcanistSpells = () => page.getByLabel("Spellcasting class", { exact: true }).selectOption("arcanist");
  await tab("Spells");
  const wizardSlots = page.getByText(/^Wizard slots:/);
  await expect(wizardSlots).toBeVisible();
  const wizardSlotsBefore = await wizardSlots.textContent();
  await expect(toggle).toHaveCount(0);
  await arcanistSpells();
  await button("Refresh day").click();
  await expect(page.getByText("1/1 uses left", { exact: true })).toBeVisible();
  await tab("Features");
  await page.getByLabel("Arcanist Exploit level 1").selectOption("swift-consume");
  await tab("Spells");
  await arcanistSpells();
  await toggle.click();
  const checkbox = page.getByRole("checkbox", { name: "Use Swift Consume", exact: true });
  await checkbox.check();
  await button("Consume slot (swift action)").click();
  await expect(page.getByText("0/1 uses left", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Arcane Reservoir points")).toHaveText("4/4 reservoir");
  await page.getByLabel("Spellcasting class", { exact: true }).selectOption("wizard");
  await expect(wizardSlots).toHaveText(wizardSlotsBefore!);

  await tab("Basic info");
  const archetype = page.getByLabel("Arcanist archetype", { exact: true });
  for (const id of ["arcanist-twilight-sage", "arcanist-harrowed-society-student"]) {
    await archetype.selectOption(id);
    await tab("Spells");
    await arcanistSpells();
    await expect(toggle).toHaveCount(0);
    await tab("Basic info");
  }
  await archetype.selectOption("arcanist-unlettered-arcanist");
  await tab("Spells");
  await arcanistSpells();
  await expect(toggle).toBeVisible();
});

test("does not offer an Arcanist bonus slot before its spell level unlocks", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Class", { exact: true }).selectOption("arcanist");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("5");
  await page.getByRole("tab", { name: "Spells", exact: true }).click();
  await page.getByText("Consume Spells", { exact: true }).filter({ visible: true }).click();
  const select = page.getByLabel("Arcanist spell slot to consume");
  await expect(select.getByRole("option")).toHaveCount(2);
  await expect(select.getByRole("option", { name: /Level 2/ })).toHaveText("Level 2 (4 left)");
  await expect(select.getByRole("option", { name: /Level [34]/ })).toHaveCount(0);
});
