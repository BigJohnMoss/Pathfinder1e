import { expect, test } from "@playwright/test";

test("Sea Reaver resolves partial water cover and distinguishes partial weather concealment from total concealment", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-sea-reaver");
  await page.getByLabel("Strength base score", { exact: true }).fill("10");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const concealment = combo("Target concealment");
  const attack = button("Roll Unarmed strike attack");
  const history = page.getByRole("region", { name: "Roll history" });
  await expect(concealment).toHaveCount(0);
  await level.fill("6");
  await page.getByLabel("Target Armor Class", { exact: true }).fill("21");
  await attack.click();
  await expect(history.getByText("Miss against AC 21", { exact: true })).toBeVisible();
  await combo("Water cover included in target AC").selectOption("4");
  await expect(page.getByLabel("Effective target Armor Class", { exact: true })).toHaveText("AC 17");
  await attack.click();
  await expect(history.getByText("Hit against AC 17", { exact: true })).toBeVisible();
  await combo("Water cover included in target AC").selectOption("0");

  await page.getByLabel("Target Armor Class", { exact: true }).fill("8");
  await page.evaluate(() => { Math.random = () => 0.15; });
  await concealment.selectOption("partial");
  await attack.click();
  await expect(history.getByText("Miss from concealment (rolled 16 against 20%)", { exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: "Only weather conceals this target", exact: true }).check();
  await attack.click();
  await expect(history.getByText("Hit against AC 8", { exact: true })).toBeVisible();
  await concealment.selectOption("total");
  await attack.click();
  await expect(history.getByText("Miss from concealment (rolled 16 against 50%)", { exact: true })).toBeVisible();
});

test("Sea Reaver uses normal movement across its favored surfaces and rolls situational skill adjustments", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-sea-reaver");
  await level.fill("6");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const movement = page.getByLabel("Sea Reaver movement check", { exact: true });
  await page.getByLabel("Distance to cross in feet", { exact: true }).fill("30");
  await expect(movement).toHaveText("30 ft. within one move (30 ft. available)");
  await combo("Terrain").selectOption("slick");
  await expect(page.getByText(/Sure-Footed keeps your normal speed/)).toBeVisible();
  await page.getByLabel("Distance to cross in feet", { exact: true }).fill("35");
  await expect(movement).toHaveText("35 ft. exceeds one move (30 ft. available)");

  await combo("Skill to roll").selectOption("Perception");
  await button("Roll selected skill").click();
  const perception = page.getByLabel("Perception total", { exact: true });
  const unpenalized = Number(await perception.first().textContent());
  await page.getByRole("spinbutton", { name: /^Weather penalty to Perception/ }).fill("5");
  await button("Roll selected skill").click();
  await expect(perception.first()).toHaveText(String(unpenalized - 2));

  await combo("Skill to roll").selectOption("Swim");
  await button("Roll selected skill").click();
  const swim = Number(await page.getByLabel("Swim total", { exact: true }).first().textContent());
  await button("Roll with +2").click();
  await expect(page.getByLabel("Swim — Savage Sailor total", { exact: true })).toHaveText(String(swim + 2));
  await combo("Skill to roll").selectOption("Profession (sailor)");
  await expect(button("Roll with +2")).toBeDisabled();
});
