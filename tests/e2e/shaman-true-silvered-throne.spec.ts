import { expect, test } from "@playwright/test";

test("True Silvered Throne keeps its primary spirit and replaces only the specified hexes", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const skill = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-true-silvered-throne");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("14");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await expect(combo("Spirit Animal level 1")).toHaveCount(0);
  await expect(combo("Wandering Spirit level 4")).toHaveCount(0);
  await expect(combo("Wandering Hex level 6")).toHaveCount(0);
  await expect(combo("Wandering Hex level 14")).toHaveCount(0);
  await expect(combo("Hex level 8")).toHaveCount(0);
  for (const level of [2, 4, 10, 12]) {
    await expect(combo(`Hex level ${level}`)).toBeVisible();
  }
  await combo("Hex level 2").selectOption("shaman-spirit-hex-flame-curse");

  await tab("Skills");
  for (const name of ["Knowledge (arcana)", "Knowledge (history)", "Knowledge (local)", "Linguistics", "Sense Motive"]) {
    await expect(skill(name)).toContainText("Class skill");
  }
  for (const name of ["Handle Animal", "Survival"]) {
    await expect(skill(name).getByText("Class skill", { exact: true })).toHaveCount(0);
  }
  await tab("Spells");
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  await expect(magic.getByRole("button", { name: "Cast Burning Hands", exact: true })).toBeEnabled();
  await tab("Actions");
  await expect(page.getByRole("button", { name: "Use Touch of Flame (standard action)", exact: true })).toBeEnabled();
});

test("Occult Grimoire prepares primary spirit spells and preserves prepared spells when lost", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const available = page.getByRole("checkbox", { name: "Occult Grimoire available", exact: true });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const spiritCast = magic.getByRole("button", { name: "Cast Enlarge Person", exact: true });
  const add = button("Add Enlarge Person (Occult Grimoire)");
  const search = page.getByLabel("Search spells");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-true-silvered-throne");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-battle");
  await expect(available).toBeChecked();
  await tab("Spells");
  await search.fill("Enlarge Person");
  await add.click();
  await expect(spiritCast).toBeEnabled();
  await expect(page.getByLabel("Enlarge Person (Occult Grimoire) prepared", { exact: true })).toHaveText("1");
  await tab("Features");
  await available.uncheck();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(available).not.toBeChecked();
  await tab("Spells");
  await search.fill("Enlarge Person");
  await expect(add).toBeDisabled();
  await expect(button("Refresh day").first()).toBeDisabled();
  await expect(spiritCast).toBeDisabled();
  await expect(page.getByLabel("Enlarge Person (Occult Grimoire) prepared", { exact: true })).toHaveText("1");
  await button("Cast Enlarge Person (Occult Grimoire)").last().click();
  await expect(spiritCast).toBeDisabled();
  await tab("Features");
  await available.check();
  await tab("Spells");
  await search.fill("Enlarge Person");
  await expect(add).toBeEnabled();
  await expect(spiritCast).toBeEnabled();
});

test("Wandering Ritual adds a temporary spirit with level-based uses and powers", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const ritual = page.getByRole("region", { name: "Wandering Ritual", exact: true });
  const start = button("Complete Wandering Ritual (1 minute)");
  const dismiss = button("Dismiss wandering spirit (free action)");
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const burningHands = magic.getByRole("button", { name: "Cast Burning Hands", exact: true });
  const fierySoul = button("Use Fiery Soul (standard action)");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-true-silvered-throne");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("6");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-battle");
  await expect(ritual).toContainText("1 of 1 uses remaining");
  const nearby = combo("Nearby spirit");
  await expect(nearby.locator('option[value="shaman-spirit-battle"]')).toHaveCount(0);
  await nearby.selectOption("shaman-spirit-flame");
  await start.click();
  await expect(ritual).toContainText("0 of 1 uses remaining");
  await expect(ritual).toContainText("60 minutes remaining");
  await tab("Spells");
  await expect(burningHands).toBeEnabled();
  await tab("Actions");
  await expect(button("Use Touch of Flame (standard action)")).toBeEnabled();
  await expect(fierySoul).toHaveCount(0);
  await level.fill("12");
  await expect(fierySoul).toBeEnabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(ritual).toContainText("1 of 2 uses remaining");
  await expect(dismiss).toBeEnabled();
  await page.getByLabel("Wandering Ritual minutes elapsed").fill("60");
  await button("Advance Wandering Ritual time").click();
  await expect(dismiss).toHaveCount(0);
  await tab("Spells");
  await expect(burningHands).toHaveCount(0);

  await level.fill("14");
  await tab("Features");
  await expect(ritual).toContainText("2 of 3 uses remaining");
  await nearby.selectOption("shaman-spirit-flame");
  await start.click();
  await dismiss.click();
  await expect(ritual).toContainText("1 of 3 uses remaining");
  await tab("Spells");
  await button("Refresh day").first().click();
  await tab("Features");
  await expect(ritual).toContainText("3 of 3 uses remaining");
});

test("Esoteric Rites lists its level-based skill and primary caster bonuses", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-true-silvered-throne");
  await level.fill("7");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await expect(page.getByText(/^\+\d Esoteric Rites/)).toHaveCount(0);
  for (const [shamanLevel, bonus] of [[8, 1], [12, 2], [16, 3], [20, 4]]) {
    await level.fill(String(shamanLevel));
    const skill = page.getByText(`+${bonus} Esoteric Rites (skill checks)`, { exact: true });
    const caster = page.getByText(`+${bonus} Esoteric Rites (ritual caster level)`, { exact: true });
    await expect(skill.locator("..")).toContainText("insight bonus");
    await expect(caster.locator("..")).toContainText("primary caster");
  }
});

test("the golden scarab tracks conditional armor, damage and paid replacement", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const scarab = page.getByRole("region", { name: "Scarab of the Second Throne", exact: true });
  const worn = page.getByRole("checkbox", { name: "Scarab worn in amulet slot", exact: true });
  const hp = page.getByLabel("Scarab hit points", { exact: true });
  const situationalArmor = page.locator(".conditional-modifiers li").filter({ hasText: "Scarab of the Second Throne" });
  const replace = button("Begin replacement (250 gp)");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-true-silvered-throne");
  await level.fill("3");
  await tab("Features");
  await expect(scarab).toHaveCount(0);
  await level.fill("4");
  await expect(hp).toContainText(/\d+ \/ \d+ HP/);
  const maximumHp = Number((await hp.innerText()).match(/\/ (\d+)/)?.[1]);
  await worn.check();
  await tab("Actions");
  await expect(situationalArmor).toContainText("+4 Armor Class");
  await expect(situationalArmor).toContainText("sneak attacks or attacks of opportunity");
  await tab("Features");
  await button("Record scarab damage").click();
  await expect(hp).toHaveText(`${maximumHp - 1} / ${maximumHp} HP`);
  await button("Repair scarab HP").click();
  await expect(hp).toHaveText(`${maximumHp} / ${maximumHp} HP`);
  await page.getByLabel("Scarab HP adjustment").fill(String(maximumHp));
  await button("Record scarab damage").click();
  await expect(hp).toHaveText(`0 / ${maximumHp} HP`);
  await expect(replace).toBeDisabled();
  await tab("Actions");
  await expect(situationalArmor).toHaveCount(0);

  await tab("Storage");
  const wallet = page.getByLabel("Coin purse");
  const pp = wallet.getByRole("spinbutton", { name: "PP", exact: true });
  const sp = wallet.getByRole("spinbutton", { name: "SP", exact: true });
  await pp.fill("24");
  await sp.fill("112");
  await tab("Features");
  await replace.click();
  await expect(scarab).toContainText("7 days until the replacement is ready");
  await page.getByLabel("Scarab replacement days worked").fill("3");
  await button("Advance scarab replacement").click();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(scarab).toContainText("4 days until the replacement is ready");
  await page.getByLabel("Scarab replacement days worked").fill("4");
  await button("Advance scarab replacement").click();
  await expect(hp).toHaveText(`${maximumHp} / ${maximumHp} HP`);
  await expect(worn).not.toBeChecked();
  await tab("Storage");
  await expect(pp).toHaveValue("0");
  await expect(sp).toHaveValue("12");
});

test("Ritual Hex reveals secret outcomes and tracks temporary hexes and spell failure", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const ritual = page.getByRole("region", { name: "Beseeching the Patron", exact: true });
  const focus = ritual.getByRole("checkbox", { name: "Occult lore book worth at least 150 gp", exact: true });
  const complete = button("Complete ritual (40 minutes)");
  const reveal = button("Attempt ritual hex");
  const difficultTerrain = page.getByLabel("Difficult terrain allowance");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-true-silvered-throne");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await combo("Hex level 2").selectOption("shaman-spirit-hex-flame-curse");
  await combo("Ritual hex").selectOption("shaman-spirit-hex-cinder-dance");
  await expect(combo("Ritual hex").locator('option[value="shaman-spirit-hex-flame-curse"]')).toHaveCount(0);
  await focus.check();
  await expect(complete).toBeDisabled();
  await tab("Skills");
  await page.getByLabel("Knowledge (arcana) ranks").fill("4");
  await page.getByLabel("Knowledge (history) ranks").fill("4");
  await tab("Features");
  await combo("Ritual hex").selectOption("shaman-spirit-hex-cinder-dance");
  await focus.check();
  await page.evaluate(() => { Math.random = () => 0.99; });
  await complete.click();
  await expect(ritual.getByLabel("Ritual Hex result")).not.toContainText("Cinder Dance is available");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(difficultTerrain).toHaveCount(0);
  await tab("Features");
  await reveal.click();
  await expect(ritual).toContainText("Extra hex: Cinder Dance");
  await tab("Actions");
  await expect(difficultTerrain).toContainText("5 feet");

  await tab("Features");
  await combo("Ritual hex").selectOption("shaman-hex-healing");
  await focus.check();
  await page.evaluate(() => { Math.random = () => 0; });
  await complete.click();
  await expect(ritual).not.toContainText("10% failure chance");
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Bless");
  await button("Add Bless").click();
  await button("Cast Bless").last().click();
  await expect(page.getByLabel("Spell failure result")).toHaveText("Bless was lost during casting.");
  await tab("Features");
  await reveal.click();
  await expect(ritual).toContainText("10% failure chance");
  await expect(ritual).toContainText("Extra hex: Cinder Dance");
  await tab("Actions");
  await button("Advance day for active effects").click();
  await expect(difficultTerrain).toHaveCount(0);
  await tab("Features");
  await expect(ritual).not.toContainText("10% failure chance");
  await expect(ritual).not.toContainText("Extra hex: Cinder Dance");
});

test("replacing a missing occult grimoire restores preparation after one week of work", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const book = page.getByRole("region", { name: "Occult Grimoire", exact: true });
  const available = book.getByRole("checkbox", { name: "Occult Grimoire available", exact: true });
  const work = page.getByLabel("Grimoire replacement days worked", { exact: true });
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("shaman");
  await page.getByRole("combobox", { name: "Archetype", exact: true }).selectOption("shaman-true-silvered-throne");
  await tab("Features");
  await available.uncheck();
  await button("Begin grimoire replacement").click();
  await expect(book).toContainText("7 days of work remain");
  await work.fill("6");
  await button("Advance grimoire replacement").click();
  await expect(book).toContainText("1 day of work remain");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(button("Refresh day").first()).toBeDisabled();
  await tab("Features");
  await expect(available).not.toBeChecked();
  await expect(book).toContainText("1 day of work remain");
  await button("Advance grimoire replacement").click();
  await expect(available).toBeChecked();
  await tab("Spells");
  await expect(button("Refresh day").first()).toBeEnabled();
});
