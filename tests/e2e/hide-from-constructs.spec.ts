import { expect, test } from "@playwright/test";

test("Hide from Constructs records detection and spends from the same pool as Rage", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-numerian-liberator");
  await page.getByLabel("Constitution base score", { exact: true }).fill("12");
  await level.fill("13");
  await actions.click();
  const activate = button("Activate Hide from Constructs");
  const end = button("End Hide from Constructs");
  await expect(activate).toHaveCount(0);
  await level.fill("14");
  const pool = page.getByLabel("Daily Rage rounds remaining", { exact: true });
  const dc = page.getByLabel("Hide from Constructs DC", { exact: true });
  const attack = button("Roll Unarmed strike attack");
  await expect(pool).toHaveText("31");
  await activate.click();
  await expect(pool).toHaveText("30");
  await expect(dc).toHaveText("18");
  await expect(attack).toBeDisabled();

  const name = page.getByLabel("Construct name", { exact: true });
  const intelligent = page.getByRole("checkbox", { name: "Intelligent construct", exact: true });
  const will = page.getByLabel("Construct Will modifier", { exact: true });
  const save = button("Roll construct Will save");
  await name.fill("Stone guardian");
  await button("Record mindless construct").click();
  await expect(page.getByText(/^Stone guardian . You remain hidden$/)).toBeVisible();

  await name.fill("Thinking guardian");
  await intelligent.check();
  await save.click();
  await expect(page.getByText(/^Thinking guardian . You remain hidden$/)).toBeVisible();
  await expect(save).toBeDisabled();
  await name.fill("Watch commander");
  await will.fill("10");
  await save.click();
  await expect(page.getByText(/^Watch commander . Detects you$/)).toBeVisible();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(attack).toBeDisabled();
  await expect(page.getByText(/^Watch commander . Detects you$/)).toBeVisible();
  await expect(page.getByText(/^Stone guardian . You remain hidden$/)).toBeVisible();
  await name.fill("thinking guardian");
  await intelligent.check();
  await expect(save).toBeDisabled();

  await button("Start Barbarian Rage").click();
  await expect(pool).toHaveText("29");
  await expect(dc).toHaveText("21");
  await button("Next round").click();
  await expect(pool).toHaveText("27");
  await attack.click();
  await expect(end).toHaveCount(0);
  await expect(button("End Barbarian Rage")).toBeVisible();
});

test("Rage continues for the last available round when Hide from Constructs expires", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-numerian-liberator");
  await page.getByLabel("Constitution base score", { exact: true }).fill("12");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("14");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await button("Start Barbarian Rage").click();
  await button("Activate Hide from Constructs").click();
  const pool = page.getByLabel("Daily Rage rounds remaining", { exact: true });
  const next = button("Next round");
  for (let round = 0; round < 14; round++) await next.click();
  await expect(pool).toHaveText("1");
  await expect(button("End Hide from Constructs")).toBeVisible();
  await next.click();
  await expect(pool).toHaveText("0");
  await expect(button("End Hide from Constructs")).toHaveCount(0);
  await expect(button("End Barbarian Rage")).toBeVisible();
  await next.click();
  await expect(button("End Barbarian Rage")).toHaveCount(0);
});
