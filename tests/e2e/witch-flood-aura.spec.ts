import { expect, test } from "@playwright/test";

test("Flood Walker aura applies breath and swimming penalties by level, distance, and exemption", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const aura = page.getByRole("region", { name: "Gasping Breath Aura", exact: true });
  const creature = aura.getByLabel("Creature holding its breath");
  const exempt = aura.getByLabel("Exempt this creature from the aura");
  const air = aura.getByLabel("Gasping Breath rounds remaining");
  const swim = aura.getByLabel("Gasping Breath Swim DC");
  const advance = button("Resolve one held-breath round");

  await combo("Class").selectOption("witch");
  await combo("Alignment").selectOption("neutral-evil");
  await combo("Archetype").selectOption("witch-flood-walker");
  await tab("Actions");
  await creature.fill("Warden");
  await aura.getByLabel("Creature Constitution").fill("4");
  await expect(swim).toHaveText("Swim DC 10");
  await advance.click();
  await expect(air).toHaveText("6 rounds of air remaining");
  await exempt.check();
  await creature.fill("Lookout");
  await expect(exempt).not.toBeChecked();
  await creature.fill("Warden");
  await expect(exempt).toBeChecked();
  await advance.click();
  await expect(air).toHaveText("5 rounds of air remaining");

  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("5");
  await exempt.uncheck();
  await aura.getByLabel("Distance from Flood Walker (feet)").fill("31");
  await expect(swim).toHaveText("Swim DC 10");
  await aura.getByLabel("Distance from Flood Walker (feet)").fill("30");
  await expect(swim).toHaveText("Swim DC 15");
  await aura.getByLabel("Creature fought or performed strenuous activity").check();
  await advance.click();
  await expect(air).toHaveText("1 round of air remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await creature.fill("Warden");
  await aura.getByLabel("Creature Constitution").fill("4");
  await expect(air).toHaveText("1 round of air remaining");
  await advance.click();
  await expect(air).toHaveText("Constitution DC 10");
  await advance.click();
  await expect(aura.getByLabel("Gasping Breath result")).toContainText("Begins suffocating.");
  await expect(advance).toBeDisabled();
  await button("Creature can breathe again").click();
  await expect(air).toHaveText("8 rounds of air remaining");
});
