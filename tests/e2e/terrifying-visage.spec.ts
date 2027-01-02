import { expect, test } from "@playwright/test";

test("Terrifying Visage applies its social bonus only to the appropriate targets", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-scarred-rager");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const skill = combo("Skill to roll");
  await skill.selectOption("Intimidate");
  await expect(page.getByText("against humanoids outside barbarian tribes", { exact: true })).toBeVisible();
  await button("Roll selected skill").click();
  const base = Number(await page.getByLabel("Intimidate total", { exact: true }).textContent());
  await button("Roll with +4").click();
  await expect(page.getByLabel(/^Intimidate . Terrifying Visage total$/)).toHaveText(String(base + 4));

  await skill.selectOption("Diplomacy");
  await expect(page.getByText("when dealing with barbarians", { exact: true })).toBeVisible();
  await button("Roll selected skill").click();
  const diplomacy = Number(await page.getByLabel("Diplomacy total", { exact: true }).textContent());
  await button("Roll with +4").click();
  await expect(page.getByLabel(/^Diplomacy . Terrifying Visage total$/)).toHaveText(String(diplomacy + 4));
  await page.getByLabel("Other fear effect base DC", { exact: true }).fill("15");
  await expect(page.getByLabel("Terrifying Visage fear DC", { exact: true })).toHaveText("16");
});

test("Terrifying Visage raises multiclass fear spell DCs without affecting other spells", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-scarred-rager");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("3");
  await combo("Additional class").selectOption("arcanist");
  await page.getByLabel("Additional class levels", { exact: true }).fill("1");
  await combo("Human +2").selectOption("strength");
  await page.getByLabel("Intelligence base score", { exact: true }).fill("16");
  await page.getByRole("tab", { name: "Spells", exact: true }).click();
  const search = page.getByLabel("Search spells", { exact: true });
  const spell = (name: string) => page.locator(".spell-list article").filter({ has: page.getByText(name, { exact: true }) });
  await search.fill("Cause Fear");
  await expect(spell("Cause Fear")).toContainText(/\bDC 15\b/);
  await search.fill("Burning Hands");
  await expect(spell("Burning Hands")).toContainText(/\bDC 14\b/);
  await combo("Archetype").selectOption("");
  await search.fill("Cause Fear");
  await expect(spell("Cause Fear")).toContainText(/\bDC 14\b/);
});
