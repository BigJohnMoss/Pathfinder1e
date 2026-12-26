import { expect, test } from "@playwright/test";

test("Spirit Warden tracks Restless Magic, Rebuke Spirits, and conditional checks", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });
  const rebuke = button("Use Rebuke Spirits");
  const saveAgainstDeath = page.getByRole("button", { name: /^Will save against death effects and to avoid or remove negative levels roll/ });

  await combo("Class").selectOption("shaman");
  await combo("Alignment").selectOption("neutral-evil");
  await combo("Archetype").selectOption("shaman-spirit-warden");
  await page.getByLabel("Charisma base score").fill("12");
  await page.getByLabel("Wisdom base score").fill("16");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await expect(rebuke).toHaveCount(0);
  await tab("Spells");
  await expect(cast("Detect Undead")).toBeEnabled();
  await expect(cast("Burning Hands")).toHaveCount(0);

  await level.fill("2");
  await tab("Features");
  await expect(combo("Hex level 2")).toHaveCount(0);
  await expect(combo("Use Rebuke Spirits mode").locator("option")).toHaveText(["Harm undead"]);
  await expect(page.getByLabel("Use Rebuke Spirits roll profile")).toHaveText("1d6");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await page.getByLabel("Use Rebuke Spirits target will modifier").fill("5");
  await rebuke.click();
  await expect(page.getByLabel("Use Rebuke Spirits result")).toContainText("2 damage");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  for (let use = 0; use < 3; use++) await rebuke.click();
  await expect(rebuke).toBeDisabled();

  await level.fill("4");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-waves");
  await tab("Spells");
  await expect(cast("Command Undead")).toBeEnabled();
  await expect(cast("Hydraulic Push")).toBeEnabled();
  await cast("Detect Undead").click();
  await expect(cast("Hydraulic Push")).toBeDisabled();
  await button("Refresh day").click();
  await expect(cast("Hydraulic Push")).toBeEnabled();
  await tab("Features");
  await expect(rebuke).toBeEnabled();
  await expect(page.getByLabel("Use Rebuke Spirits roll profile")).toHaveText("2d6");

  await tab("Skills");
  const skill = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");
  await expect(skill("Intimidate").getByText("Class skill", { exact: true })).toBeVisible();
  for (const name of ["Diplomacy", "Handle Animal"]) {
    await expect(skill(name).getByText("Class skill", { exact: true })).toHaveCount(0);
  }
  await page.getByLabel("Intimidate ranks", { exact: true }).fill("1");
  await tab("Actions");
  await combo("Skill to roll").selectOption("Intimidate");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Roll with +2").click();
  await expect(page.getByLabel("Intimidate — Demoralize total", { exact: true })).toHaveText("18");
  await expect(saveAgainstDeath).toHaveCount(0);
  await level.fill("10");
  await expect(saveAgainstDeath).toBeVisible();
  await tab("Features");
  await expect(combo("Hex level 10")).toHaveCount(0);
  await expect(page.getByLabel("Use Rebuke Spirits roll profile")).toHaveText("5d6");
});
