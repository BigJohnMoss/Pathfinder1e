import { expect, test } from "@playwright/test";

test("Crowd Control applies its combat bonuses only when adjacent to at least two enemies", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-urban-barbarian");
  await level.fill("6");
  await actions.click();
  const adjacent = page.getByRole("checkbox", { name: "Adjacent to two or more enemies", exact: true });
  const ac = page.getByText("AC / touch / flat-footed", { exact: true }).locator("xpath=following-sibling::dd");
  const maneuver = page.getByText("CMB / CMD", { exact: true }).locator("xpath=following-sibling::dd");
  const attack = async () => {
    await button("Roll Unarmed strike attack").click();
    return Number(await page.getByLabel("Unarmed strike attack total", { exact: true }).first().textContent());
  };
  await expect(adjacent).toBeVisible();
  const [baseAc, touch, flat] = (await ac.textContent() ?? "").split("/").map(Number);
  const [cmb, cmd] = (await maneuver.textContent() ?? "").split("/").map(Number);
  const baseAttack = await attack();
  await adjacent.check();
  await expect(ac).toHaveText((baseAc + 1) + " / " + (touch + 1) + " / " + flat);
  await expect(maneuver).toHaveText("+" + (cmb + 1) + " / " + (cmd + 1));
  expect(await attack()).toBe(baseAttack + 1);

  const distance = page.getByLabel("Crowd distance in feet", { exact: true });
  const crossing = page.getByLabel("Crowd Control movement check", { exact: true });
  await expect(crossing).toHaveText("20 ft. within one move (30 ft. available)");
  await distance.fill("35");
  await expect(crossing).toHaveText("35 ft. exceeds one move (30 ft. available)");

  await combo("Skill to roll").selectOption("Intimidate");
  await button("Roll selected skill").click();
  const ordinary = Number(await page.getByLabel("Intimidate total", { exact: true }).first().textContent());
  const intimidation = page.getByRole("article").filter({ has: page.getByText("Crowd Control", { exact: true }) });
  await intimidation.getByRole("button", { name: "Roll with +3", exact: true }).click();
  await expect(page.getByLabel(/^Intimidate . Crowd Control total$/)).toHaveText(String(ordinary + 3));

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(adjacent).toBeChecked();
  await adjacent.uncheck();
  await expect(ac).toHaveText(baseAc + " / " + touch + " / " + flat);
  expect(await attack()).toBe(baseAttack);
});
