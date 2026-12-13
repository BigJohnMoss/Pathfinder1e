import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("an Oread Cleric spends a slot to resist acid, without adding racial and spell resistance", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const effect = page.locator(".active-effect-list li").filter({ hasText: "Resist Energy (acid)" });
  await page.getByRole("combobox", { name: "Ancestry", exact: true }).selectOption("oread");
  await page.getByLabel("Class", { exact: true }).selectOption("cleric");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("3");
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Resist Energy");
  await button("Add Resist Energy").click();
  const slots = page.getByText(/^Cleric slots:/);
  const uses = async () => Number((await slots.textContent())?.match(/(\d+)\/\d+ 2nd-level/)?.[1]);
  const start = await uses();
  await button("Cast Resist Energy on another creature").click();
  expect(await uses()).toBe(start - 1);
  await tab("Actions");
  await expect(effect).toHaveCount(0);
  await tab("Spells");
  await button("Quick cast Resist Energy on self").click();
  expect(await uses()).toBe(start - 2);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tab("Actions");
  await expect(effect).toContainText("10 acid resistance");
  await expect(effect).toContainText("300 rounds");
  const hp = page.getByLabel("Current HP", { exact: true });
  const temp = page.getByLabel("Temporary HP", { exact: true });
  const damageType = page.getByRole("combobox", { name: "Incoming damage type", exact: true });
  const damage = async (type: string, remaining: string) => {
    await hp.fill("25");
    await page.getByLabel("Hit point adjustment").fill("12");
    await damageType.selectOption(type);
    await button("Take 12 damage").click();
    await expect(hp).toHaveValue(remaining);
  };
  await damage("acid", "23");
  await temp.fill("1");
  await damage("acid", "24");
  await expect(temp).toHaveValue("0");
  await damage("fire", "13");

  await page.setViewportSize({ width: 1100, height: 900 });
  const [download] = await Promise.all([page.waitForEvent("download"), button("Export").click()]);
  const draft = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(draft.activeEffects[0].roundsRemaining).toBe(300);
  expect(draft.activeEffects[0].resistEnergy).toEqual({ energy: "acid", value: 10 });
  draft.activeEffects[0].roundsRemaining = 1;
  await page.getByLabel("Import character file").setInputFiles({
    name: "resist-energy.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(draft)),
  });
  await expect(page.getByText("Imported character")).toBeVisible();
  await tab("Spells");
  expect(await uses()).toBe(start - 2);
  await tab("Actions");
  await expect(effect).toContainText("1 round");
  await damage("acid", "23");
  await button("Next round").click();
  await expect(effect).toHaveCount(0);
  await damage("acid", "18");

  await tab("Spells");
  await button("Refresh day").click();
  await page.getByLabel("Search spells").fill("Resist Energy");
  await page.getByLabel("Resist Energy type", { exact: true }).selectOption("fire");
  await button("Cast Resist Energy on self").click();
  expect(await uses()).toBe(start - 1);
  await tab("Actions");
  await expect(page.locator(".active-effect-list li").filter({ hasText: "Resist Energy (fire)" })).toContainText("300 rounds");
  await damage("fire", "23");
  await damage("acid", "18");

  await tab("Spells");
  await button("Quick cast Resist Energy on self").click();
  expect(await uses()).toBe(start - 2);
  await tab("Actions");
  await expect(effect).toContainText("300 rounds");
  await damage("acid", "23");
  await damage("fire", "23");
});

test("a spontaneous Resist Energy cast only grants resistance when the cast succeeds", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const effect = page.locator(".active-effect-list li").filter({ hasText: "Resist Energy (sonic)" });
  await page.getByLabel("Class", { exact: true }).selectOption("sorcerer");
  await page.getByLabel("Charisma base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("7");
  await tab("Actions");
  await page.getByLabel("Current grapple condition").selectOption("grappled");
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Resist Energy");
  await button("Learn Resist Energy").click();
  const cast = button("Cast Resist Energy on self");
  const slots = page.getByText(/^Sorcerer slots:/);
  const uses = async () => Number((await slots.textContent())?.match(/(\d+)\/\d+ 2nd-level/)?.[1]);
  const start = await uses();
  await page.getByLabel("Grappler CMB").fill("20");
  await page.getByLabel("Resist Energy type", { exact: true }).selectOption("sonic");
  await page.evaluate(() => { Math.random = () => 0; });
  await cast.click();
  await expect(page.getByLabel("Grapple concentration result")).toContainText("Spell lost");
  expect(await uses()).toBe(start - 1);
  await tab("Actions");
  await expect(effect).toHaveCount(0);
  const type = page.getByRole("combobox", { name: "Incoming damage type", exact: true });
  await expect(type).toHaveCount(0);
  await page.getByLabel("Current grapple condition").selectOption("none");

  await tab("Spells");
  await page.getByLabel("Search spells").fill("Resist Energy");
  await page.getByLabel("Resist Energy type", { exact: true }).selectOption("sonic");
  await cast.click();
  expect(await uses()).toBe(start - 2);
  await tab("Actions");
  await expect(effect).toContainText("20 sonic resistance");
  await expect(effect).toContainText("700 rounds");
  await type.selectOption("sonic");
  await page.getByLabel("Current HP", { exact: true }).fill("25");
  await page.getByLabel("Hit point adjustment").fill("25");
  await button("Take 25 damage").click();
  await expect(page.getByLabel("Current HP", { exact: true })).toHaveValue("20");
});

test("a Ranger's resistance uses spell caster level, not class level", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await page.getByLabel("Class", { exact: true }).selectOption("ranger");
  await page.getByLabel("Wisdom base score").fill("14");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("7");
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Resist Energy");
  await button("Add Resist Energy").click();
  await button("Cast Resist Energy on self").click();
  await tab("Actions");
  const effect = page.locator(".active-effect-list li").filter({ hasText: "Resist Energy (acid)" });
  await expect(effect).toContainText("10 acid resistance");
  await expect(effect).toContainText("400 rounds");
});
