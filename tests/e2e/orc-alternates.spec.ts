import { expect, test } from "@playwright/test";

test("Feral Orcs trade proficiency and languages for Survival and a desperate melee bonus", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hp = page.getByLabel("Current HP", { exact: true });
  const languages = page.getByText("Automatic languages", { exact: true }).locator("xpath=ancestor::div[1]/dd");
  const choose = page.getByRole("checkbox", { name: "Feral", exact: true });
  const clubAttack = page.getByLabel("Club attack total", { exact: true }).first();
  const falchionAttack = page.getByLabel("Falchion attack total", { exact: true }).first();
  const clubDamage = page.getByLabel("Club damage total", { exact: true }).first();

  await combo("Class").selectOption("witch");
  await combo("Ancestry").selectOption("orc");
  await expect(languages).toHaveText("Common, Orc");
  await choose.check();
  await expect(languages).toHaveText("None");
  await tab("Skills");
  await expect(page.getByLabel("Survival ranks", { exact: true }).locator("xpath=ancestor::label[1]")).toContainText("Class skill");
  await tab("Storage");
  for (const weapon of ["club", "falchion", "light-crossbow"]) await combo("Equipment catalogue").selectOption(weapon);
  for (const weapon of ["Club", "Falchion", "Light crossbow"]) {
    await page.locator("article").filter({ hasText: weapon }).getByRole("checkbox", { name: "Equipped", exact: true }).check();
  }
  await tab("Actions");
  await button("Roll Club attack").click();
  await expect(clubAttack).toHaveText("13");
  await button("Roll Falchion attack").click();
  await expect(falchionAttack).toHaveText("9");
  await hp.fill("-1");
  await button("Roll Club attack").click();
  await expect(clubAttack).toHaveText("14");
  await button("Roll Club damage").click();
  await button("Roll Club damage").click();
  await expect(clubDamage).toHaveText("7");
  await button("Roll Light crossbow attack").click();
  await expect(page.getByLabel("Light crossbow attack total", { exact: true })).toHaveText("11");
});

test("Orc alternatives replace Ferocity and give scoped saves, skill rolls, or scent", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const trait = (name: string) => page.getByRole("checkbox", { name, exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });
  const squalid = button("Fortitude save against disease, nausea, or sickness (Squalid) roll, modifier +2");

  await combo("Class").selectOption("witch");
  await combo("Ancestry").selectOption("orc");
  await trait("Squalid").check();
  await expect(trait("Smeller")).toBeDisabled();
  await tab("Actions");
  await squalid.click();
  await expect(page.getByLabel("Fortitude save against disease, nausea, or sickness (Squalid) total", { exact: true })).toHaveText("13");
  await button("Fortitude roll, modifier +0").click();
  await expect(page.getByLabel("Fortitude save total", { exact: true })).toHaveText("11");
  await hp.fill("-1");
  await expect(button("Roll to stabilize")).toBeVisible();
  await button("Next round").click();
  await expect(hp).toHaveValue("-1");

  await tab("Basic info");
  await trait("Squalid").uncheck();
  await trait("Reckless Climber").check();
  await tab("Actions");
  await expect(squalid).toHaveCount(0);
  await combo("Skill to roll").selectOption("Climb");
  await button("Roll with +4").click();
  await expect(page.getByLabel("Climb — Reckless Climber total", { exact: true })).toHaveText("17");
  await combo("Skill to roll").selectOption("Acrobatics");
  await button("Roll with +4").click();
  await expect(page.getByLabel("Acrobatics — Reckless Climber total", { exact: true })).toHaveText("15");

  await tab("Basic info");
  await trait("Reckless Climber").uncheck();
  await trait("Smeller").check();
  await expect(trait("Feral")).toBeDisabled();
  await tab("Actions");
  await expect(page.getByText("Scent 15 ft.", { exact: true })).toBeVisible();
  await expect(button("Roll with +4")).toHaveCount(0);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(page.getByText("Scent 15 ft.", { exact: true })).toBeVisible();
});
