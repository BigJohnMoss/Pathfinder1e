import { expect, test } from "@playwright/test";

test("Sun Walker scales light defenses and reduces entered bright-light penalties", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-cave-dweller");
  await level.fill("6");
  await actions.click();

  const ac = page.getByLabel("AC against light effects", { exact: true });
  const touch = page.getByLabel("Touch AC against light effects", { exact: true });
  await expect(ac).toHaveCount(0);
  await level.fill("7");
  const regularAc = page.getByText("AC / touch / flat-footed", { exact: true }).locator("xpath=following-sibling::dd");
  const [baseAc, baseTouch] = (await regularAc.textContent() ?? "").split("/").map(Number);
  await expect(ac).toHaveText(String(baseAc + 1));
  await expect(touch).toHaveText(String(baseTouch + 1));

  await level.fill("10");
  const will = page.getByRole("button", { name: /^Will roll, modifier / });
  const lightWill = page.getByRole("button", { name: /^Will save against light effects roll, modifier / });
  const willBonus = async () => Number((await will.getAttribute("aria-label"))?.split(" ").at(-1));
  const lightWillBonus = async () => Number((await lightWill.getAttribute("aria-label"))?.split(" ").at(-1));
  const attack = async () => {
    await button("Roll Unarmed strike attack").click();
    return Number(await page.getByLabel("Unarmed strike attack total", { exact: true }).first().textContent());
  };
  const perception = async () => {
    await button("Roll selected skill").click();
    return Number(await page.getByLabel("Perception total", { exact: true }).first().textContent());
  };
  await combo("Skill to roll").selectOption("Perception");
  const originalAttack = await attack();
  const originalWill = await willBonus();
  const originalPerception = await perception();
  expect(await lightWillBonus()).toBe(originalWill + 2);

  const attackPenalty = page.getByLabel("Bright-light penalty on attack rolls", { exact: true });
  const savePenalty = page.getByLabel("Bright-light penalty on saving throws", { exact: true });
  const skillPenalty = page.getByLabel("Bright-light penalty on skill checks", { exact: true });
  await attackPenalty.fill("4");
  await savePenalty.fill("3");
  await skillPenalty.fill("6");
  expect(await attack()).toBe(originalAttack - 2);
  expect(await willBonus()).toBe(originalWill - 1);
  expect(await lightWillBonus()).toBe(originalWill + 1);
  expect(await perception()).toBe(originalPerception - 4);
  await expect(ac).toHaveText(String(baseAc + 2));

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(attackPenalty).toHaveValue("4");
  await expect(savePenalty).toHaveValue("3");
  await expect(skillPenalty).toHaveValue("6");
  await level.fill("19");
  await expect(ac).toHaveText(String(baseAc + 5));
  expect(await lightWillBonus()).toBe(await willBonus() + 5);
  await combo("Skill to roll").selectOption("Perception");
  expect(await perception()).toBe(originalPerception - 1);
});

test("Sun Walker offsets an Orc Cave Dweller's Light Sensitivity roll penalties", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Ancestry").selectOption("orc");
  await combo("Archetype").selectOption("barbarian-cave-dweller");
  await level.fill("6");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const light = page.getByRole("checkbox", { name: "In bright sunlight or a Daylight spell", exact: true });
  const attack = async () => {
    await button("Roll Unarmed strike attack").click();
    return Number(await page.getByLabel("Unarmed strike attack total", { exact: true }).first().textContent());
  };
  const normal = await attack();
  await light.check();
  expect(await attack()).toBe(normal - 1);
  await combo("Skill to roll").selectOption("Perception");
  await expect(page.getByText("Sight-based Perception (Light Sensitivity)", { exact: true })).toBeVisible();
  await level.fill("7");
  await expect(light).toBeChecked();
  await expect(page.getByText("Sight-based Perception (Light Sensitivity)", { exact: true })).toHaveCount(0);
  expect(await attack()).toBe(normal + 1);
});
