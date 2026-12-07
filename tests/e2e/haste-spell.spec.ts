import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("tracks a level-six Arcanist's self-targeted Haste from both prepared cast controls", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const effect = page.locator(".active-effect-list li").filter({ hasText: "Haste (attacks)" });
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

  await tab("Spells");
  await button("Quick cast Haste including self").click();
  expect(await remaining()).toBe(start - 2);
  await tab("Actions");
  await expect(effect).toHaveCount(1);
  await expect(effect).toContainText("6 rounds");
  await button("Next round").click();
  await expect(effect).toContainText("5 rounds");

  await tab("Spells");
  await page.getByLabel("Search spells").fill("Haste");
  await button("Cast Haste including self").click();
  expect(await remaining()).toBe(start - 3);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await tab("Actions");
  await expect(effect).toHaveCount(1);
  await expect(effect).toContainText("6 rounds");
  // Persistence is separate from the phone-width casting journey above.
  await page.setViewportSize({ width: 1100, height: 900 });
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(effect).toContainText("6 rounds");
  for (let round = 0; round < 6; round++) await button("Next round").click();
  await expect(effect).toHaveCount(0);
});

test("a spontaneous Haste cast changes the sheet only on success", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const effect = page.locator(".active-effect-list li").filter({ hasText: "Haste (attacks)" });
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
