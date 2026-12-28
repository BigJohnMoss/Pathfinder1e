import { expect, test } from "@playwright/test";

test("vibrant purple prisms retain independent spell capacity and let a noncaster release a stored spell", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Ioun stone spell storage", exact: true });
  const stone = panel.getByRole("combobox", { name: "Spell-storing stone", exact: true });
  const record = panel.getByRole("button", { name: "Record spell cast into stone", exact: true });
  const stored = panel.getByRole("list", { name: "Stored spells", exact: true });
  const chooseSpell = async (name: string, classId: string) => {
    await panel.getByLabel("Find a spell that was cast into the stone").fill(name);
    await panel.getByRole("combobox", { name: "Spell to store", exact: true }).selectOption({ label: name });
    await panel.getByRole("combobox", { name: "Source spell list", exact: true }).selectOption(classId);
  };
  await combo("Class").selectOption("fighter");
  await expect(page.getByRole("tab", { name: "Spells", exact: true })).toHaveCount(0);
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("ioun-stone-vibrant-purple-prism");
  await combo("Equipment catalogue").selectOption("ioun-stone-vibrant-purple-prism");
  await page.locator(".inventory-list article").filter({ hasText: "Ioun stone (vibrant purple prism)" })
    .getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Actions");

  await chooseSpell("Resist Energy", "cleric");
  await record.click();
  await expect(panel).toContainText("2/3 spell levels stored.");
  await expect(stored).toContainText("caster level 3");
  await chooseSpell("Shield", "wizard");
  await record.click();
  await expect(panel).toContainText("3/3 spell levels stored.");
  await chooseSpell("Haste", "wizard");
  await expect(record).toBeDisabled();
  await stone.selectOption({ label: "Your Ioun stone (vibrant purple prism) 2" });
  await record.click();
  await expect(stored).toContainText("Haste");
  await expect(stored).toContainText("caster level 5");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await stone.selectOption({ label: "Your Ioun stone (vibrant purple prism) 1" });
  await expect(stored).toContainText("Shield");
  await panel.getByRole("combobox", { name: "Resist Energy type", exact: true }).selectOption("fire");
  await panel.getByRole("button", { name: "Cast Resist Energy on self", exact: true }).click();
  const resistance = page.locator(".active-effect-list li").filter({ hasText: "Resist Energy (fire)" });
  await expect(resistance).toContainText("10 fire resistance");
  await expect(resistance).toContainText("300 rounds");
  await expect(panel).toContainText("1/3 spell levels stored.");
  await expect(stored).not.toContainText("Resist Energy");
  await stone.selectOption({ label: "Your Ioun stone (vibrant purple prism) 2" });
  await panel.getByRole("button", { name: "Cast stored Haste", exact: true }).click();
  await expect(page.locator(".active-effect-list li").filter({ hasText: "Haste" })).toContainText("5 rounds");
  await expect(panel).toContainText("0/3 spell levels stored.");
});

test("Crystal Tender releases a spell from the familiar’s prism using the shared capacity", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Ioun stone spell storage", exact: true });
  const caster = panel.getByRole("combobox", { name: "Use stored spell as", exact: true });
  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-crystal-tender");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Spirit Animal level 1").selectOption("wizard-familiar-cat");
  await tab("Actions");
  await combo("Spirit animal’s new ioun stone").selectOption("ioun-stone-vibrant-purple-prism");
  await button("Add orbiting stone to spirit animal").click();
  const distance = page.getByLabel("Spirit animal distance in feet");
  await distance.fill("101");
  await expect(caster).toHaveCount(0);
  await panel.getByLabel("Find a spell that was cast into the stone").fill("Bless");
  await combo("Spell to store").selectOption({ label: "Bless" });
  await combo("Source spell list").selectOption("cleric");
  await button("Record spell cast into stone").click();
  await expect(panel).toContainText("1/3 spell levels stored.");
  await distance.fill("100");
  await caster.selectOption("self");
  await button("Cast stored Bless").click();
  await expect(panel.getByRole("status")).toHaveText("Bless released from the stone.");
  await caster.selectOption("animal");
  await expect(panel).toContainText("0/3 spell levels stored.");
});
