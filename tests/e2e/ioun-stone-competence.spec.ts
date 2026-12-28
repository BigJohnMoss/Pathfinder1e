import { expect, test } from "@playwright/test";

test("ioun prism competence and spindle defenses follow equipped and shared stones", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const stats = page.locator(".combat-panel");
  const initiative = stats.getByText("Initiative", { exact: true }).locator("..").locator("dd");
  const saves = page.getByRole("region", { name: "Character progression summary", exact: true });
  const save = (name: string) => saves.getByText(name, { exact: true }).locator("..").locator("strong");
  const attacks = button("Roll Unarmed strike attack").locator("xpath=ancestor::article[1]");
  const profile = attacks.getByText(/^Attack [+-]?\d+ · Damage/);
  const skill = combo("Skill to roll").getByRole("option", { name: /^Perception \(/ });
  const distance = page.getByLabel("Spirit animal distance in feet");
  const signed = (value: number) => value >= 0 ? `+${value}` : String(value);
  const numberOf = async (target: ReturnType<typeof page.getByText>) => Number.parseInt(await target.textContent() ?? "", 10);
  const equippedPrism = page.locator(".inventory-list article")
    .filter({ hasText: "Ioun stone (pale green prism)" }).getByRole("checkbox", { name: "Equipped" });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-crystal-tender");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Strength base score").fill("14");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Spirit Animal level 1").selectOption("wizard-familiar-cat");
  await tab("Basic info");
  const saveNames = ["Fortitude", "Reflex", "Will"];
  const baseSaves = await Promise.all(saveNames.map((name) => numberOf(save(name))));
  const strength = await numberOf(page.getByLabel("Strength base score").locator("xpath=ancestor::label[1]").locator("small"));
  await tab("Actions");

  const baseInitiative = await numberOf(initiative);
  const baseProfile = await profile.textContent() ?? "";
  const baseAttack = Number(/^Attack ([+-]?\d+)/.exec(baseProfile)?.[1]);
  const baseSkill = Number(/\(([+-]?\d+)\)/.exec(await skill.textContent() ?? "")?.[1]);
  expect(Number.isFinite(baseAttack) && Number.isFinite(baseSkill)).toBe(true);

  for (const id of ["ioun-stone-pale-green-prism", "ioun-stone-clear-spindle", "ioun-stone-iridescent-spindle"]) {
    await combo("Spirit animal’s new ioun stone").selectOption(id);
    await button("Add orbiting stone to spirit animal").click();
  }
  await distance.fill("100");
  await expect(initiative).toHaveText(signed(baseInitiative + 1));
  await expect(profile).toHaveText(baseProfile.replace(/^Attack [+-]?\d+/, `Attack ${signed(baseAttack + 1)}`));
  await expect(skill).toHaveText(`Perception (${signed(baseSkill + 1)})`);
  await expect(stats.getByText("Immune to starvation and thirst")).toBeVisible();
  await expect(stats.getByText("Immune to suffocation and drowning")).toBeVisible();
  await button("Roll ability check").click();
  await expect(page.getByLabel("Strength ability check total", { exact: true })).toHaveText(String(11 + strength + 1));
  await tab("Basic info");
  for (const [index, name] of saveNames.entries()) await expect(save(name)).toHaveText(signed(baseSaves[index] + 1));

  await tab("Storage");
  await combo("Equipment catalogue").selectOption("ioun-stone-pale-green-prism");
  await equippedPrism.check();
  await tab("Actions");
  await expect(initiative).toHaveText(signed(baseInitiative + 1));
  await expect(profile).toHaveText(baseProfile.replace(/^Attack [+-]?\d+/, `Attack ${signed(baseAttack + 1)}`));
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(stats.getByText("Immune to suffocation and drowning")).toBeVisible();
  await distance.fill("101");
  await expect(stats.getByText("Immune to starvation and thirst")).toHaveCount(0);
  await expect(initiative).toHaveText(signed(baseInitiative + 1));
  await tab("Storage");
  await equippedPrism.uncheck();
  await tab("Actions");
  await expect(initiative).toHaveText(signed(baseInitiative));
  await expect(profile).toHaveText(baseProfile);
  await expect(skill).toHaveText(`Perception (${signed(baseSkill)})`);
  await expect(button("Roll ability check")).toHaveCount(0);
});
