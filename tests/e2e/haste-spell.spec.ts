import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

function defenseStats(page: Page) {
  const values = async (label: string) => (await page.locator(".combat-panel dl div")
    .filter({ has: page.getByText(label, { exact: true }) }).locator("dd").innerText())
    .split(" / ").map(Number);
  const modifier = async (label: string) => Number((await page.getByRole("button", {
    name: new RegExp(`^${label} roll, modifier `),
  }).getAttribute("aria-label"))?.split(" ").at(-1));
  return async () => ({
    ac: await values("AC / touch / flat-footed"),
    cmd: (await values("CMB / CMD"))[1],
    fortitude: await modifier("Fortitude"), reflex: await modifier("Reflex"), will: await modifier("Will"),
  });
}

function withHaste<T extends { ac: number[]; cmd: number; reflex: number }>(stats: T): T {
  const [normal, touch, flatFooted] = stats.ac;
  return { ...stats, ac: [normal + 1, touch + 1, flatFooted], cmd: stats.cmd + 1, reflex: stats.reflex + 1 };
}

test("tracks a level-six Arcanist's self-targeted Haste from both prepared cast controls", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const effect = page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) });
  await page.getByLabel("Class", { exact: true }).selectOption("arcanist");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Haste");
  await button("Add Haste").click();
  const slots = page.getByText(/^Arcanist slots:/);
  const remaining = async () => Number((await slots.textContent())?.match(/(\d+)\/\d+ 3rd-level/)?.[1]);
  const start = await remaining();
  expect(start).toBeGreaterThanOrEqual(3);
  await button("Cast Haste on others only").click();
  expect(await remaining()).toBe(start - 1);
  await tab("Actions");
  await expect(effect).toHaveCount(0);
  const land = page.locator(".combat-panel dl div")
    .filter({ has: page.getByText("Land speed", { exact: true }) }).locator("dd");
  await expect(land).toHaveText("30 ft.");
  const defenses = defenseStats(page);
  const baseline = await defenses();

  await tab("Spells");
  await button("Quick cast Haste including self").click();
  expect(await remaining()).toBe(start - 2);
  await tab("Actions");
  await expect(effect).toHaveCount(1);
  await expect(effect).toContainText("6 rounds");
  expect(await defenses()).toEqual(withHaste(baseline));
  await expect(land).toHaveText("60 ft.");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await page.getByRole("button", { name: /^Reflex roll, modifier / }).click();
  await expect(page.getByLabel("Reflex save total")).toHaveText(String(11 + baseline.reflex + 1));
  await button("Next round").click();
  await expect(effect).toContainText("5 rounds");
  await page.getByLabel("Target Armor Class").fill("19");

  await tab("Spells");
  await expect(button("Next round")).toHaveCount(0);
  await page.getByLabel("Search spells").fill("Haste");
  await button("Cast Haste including self").click();
  expect(await remaining()).toBe(start - 3);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await tab("Actions");
  await expect(effect).toHaveCount(1);
  await expect(effect).toContainText("6 rounds");
  await expect(page.getByLabel("Combat round 2")).toBeVisible();
  await expect(page.getByLabel("Reflex save total")).toHaveText(String(11 + baseline.reflex + 1));
  await expect(page.getByLabel("Target Armor Class")).toHaveValue("19");
  // Persistence is separate from the phone-width casting journey above.
  await page.setViewportSize({ width: 1100, height: 900 });
  await button("Save").click();
  // Simulate an existing save from the attacks-only version.
  await page.evaluate(() => {
    const key = "pf1e-character-library";
    const library = JSON.parse(localStorage.getItem(key)!);
    const draft = library.characters[0].draft;
    const haste = draft.activeEffects.find((effect: { id: string }) => effect.id === "spell-haste-attacks");
    haste.name = "Haste (attacks)";
    haste.description = "Only tracks attacks";
    localStorage.setItem(key, JSON.stringify(library));
  });
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(effect).toContainText("6 rounds");
  await expect(effect).toContainText("+1 dodge to AC, CMD and Reflex");
  expect(await defenses()).toEqual(withHaste(baseline));
  await expect(land).toHaveText("60 ft.");
  for (let round = 0; round < 6; round++) await button("Next round").click();
  await expect(effect).toHaveCount(0);
  expect(await defenses()).toEqual(baseline);
  await expect(land).toHaveText("30 ft.");
});

test("a spontaneous Haste cast changes the sheet only on success", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const effect = page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) });
  await page.getByLabel("Class", { exact: true }).selectOption("sorcerer");
  await page.getByLabel("Charisma base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await tab("Actions");
  await page.getByLabel("Current grapple condition").selectOption("grappled");
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Haste");
  await button("Learn Haste").click();
  await page.getByLabel("Grappler CMB").fill("20");
  await page.evaluate(() => { Math.random = () => 0; });
  await button("Cast Haste including self").click();
  await expect(page.getByLabel("Grapple concentration result")).toContainText("Spell lost");
  await tab("Actions");
  await expect(effect).toHaveCount(0);
  await page.getByLabel("Current grapple condition").selectOption("none");

  await tab("Storage");
  await page.getByLabel("Equipment catalogue").selectOption("chain-shirt");
  await page.locator("article").filter({ has: page.getByLabel("Chain shirt quantity") }).getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Haste");
  await button("Cast Haste including self").click();
  await expect(page.getByLabel("Arcane spell failure result")).toContainText("spell lost");
  await tab("Actions");
  await expect(effect).toHaveCount(0);

  await page.evaluate(() => { Math.random = () => 0.99; });
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Haste");
  await button("Cast Haste including self").click();
  await expect(page.getByLabel("Arcane spell failure result")).toContainText("spell cast");
  await tab("Actions");
  await expect(effect).toContainText("6 rounds");
  await expect(effect).toHaveCount(1);
  await expect(effect).toContainText("6 rounds");
});

for (const potent of [false, true]) {
  test(`an Arcanist spends one point per boosted Haste cast${potent ? " with Potent Magic" : ""}`, async ({ page }) => {
    await page.goto("/");
    const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const effect = page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) });
    const pool = page.getByLabel("Arcane Reservoir points");
    const normalBoost = page.getByRole("checkbox", { name: "Boost Haste caster level", exact: true });
    const quickBoost = page.getByRole("checkbox", { name: "Boost quick Haste caster level", exact: true });
    const slots = page.getByText(/^Arcanist slots:/);
    const remaining = async () => Number((await slots.textContent())?.match(/(\d+)\/\d+ 3rd-level/)?.[1]);

    await page.getByLabel("Class", { exact: true }).selectOption("arcanist");
    await page.getByLabel("Intelligence base score").fill("18");
    await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
    if (potent) {
      await tab("Features");
      await page.getByLabel("Arcanist Exploit level 1").selectOption("potent-magic");
    }
    await tab("Spells");
    await page.getByLabel("Search spells").fill("Haste");
    await button("Add Haste").click();
    await expect(pool).toHaveText(/^3\//);
    const total = await remaining();
    await button("Quick cast Haste including self").click();
    expect(await remaining()).toBe(total - 1);
    await expect(pool).toHaveText(/^3\//);
    await tab("Actions");
    await expect(effect).toContainText("6 rounds");

    await tab("Spells");
    await page.getByLabel("Search spells").fill("Haste");
    const boost = potent ? quickBoost : normalBoost;
    await expect(boost).toBeEnabled();
    if (!potent) {
      for (let point = 0; point < 3; point++) await button("Spend reservoir point").click();
      await expect(boost).toBeDisabled();
      for (let point = 0; point < 3; point++) await button("Gain reservoir point").click();
      await expect(boost).toBeEnabled();
    }
    await expect(boost).not.toBeChecked();
    await boost.check();
    await button(potent ? "Quick cast Haste including self" : "Cast Haste including self").click();
    expect(await remaining()).toBe(total - 2);
    await expect(pool).toHaveText(/^2\//);
    await expect(boost).not.toBeChecked();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await tab("Actions");
    await expect(effect).toHaveCount(1);
    await expect(effect).toContainText(potent ? "8 rounds" : "7 rounds");
    await button("Remove Haste").click();

    if (potent) {
      await page.getByLabel("Current grapple condition").selectOption("grappled");
    }
    await tab("Spells");
    await page.getByLabel("Search spells").fill("Haste");
    if (potent) {
      await expect(quickBoost).toBeDisabled();
      await expect(button("Quick cast Haste including self")).toBeDisabled();
      await expect(pool).toHaveText(/^2\//);
      await page.getByLabel("Grappler CMB").fill("20");
      await page.evaluate(() => { Math.random = () => 0; });
      await quickBoost.check();
      await button("Quick cast Haste including self").click();
      // 1 on the die + 6 caster levels + 5 Int (including Human bonus) + 2 Potent Magic.
      await expect(page.getByLabel("Grapple concentration result")).toContainText("Haste concentration 14 against DC 33 · Spell lost");
    } else {
      await normalBoost.check();
      await button("Cast Haste on others only").click();
    }
    expect(await remaining()).toBe(total - 3);
    await expect(pool).toHaveText(/^1\//);
    await expect(boost).not.toBeChecked();
    await tab("Actions");
    await expect(effect).toHaveCount(0);
  });
}

test("received Haste still grants dodge when armor caps Dexterity at zero", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await page.getByLabel("Dexterity base score").fill("16");
  await tab("Storage");
  await page.getByLabel("Equipment catalogue").selectOption("half-plate");
  await page.locator("article").filter({ has: page.getByLabel("Half-plate quantity") })
    .getByRole("checkbox", { name: "Equipped" }).check();

  await tab("Actions");
  await expect(page.getByLabel("Armor and load limits")).toContainText("Maximum Dexterity bonus to AC +0");
  const defenses = defenseStats(page);
  const baseline = await defenses();
  await button("Apply Haste").click();
  expect(await defenses()).toEqual(withHaste(baseline));
  await button("Next round").click();
  expect(await defenses()).toEqual(baseline);
});
