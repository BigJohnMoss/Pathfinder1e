import { expect, test } from "@playwright/test";

test("Flood Walker Breath Siphon applies timed bonuses and keeps its temporary HP separate", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const siphon = page.getByRole("region", { name: "Breath Siphon", exact: true });
  const trigger = button("Record Breath Siphon trigger");
  const ordinaryHp = page.getByLabel("Temporary HP", { exact: true });
  const siphonHp = page.getByLabel("Breath Siphon temporary HP", { exact: true });
  const casterLevel = page.getByLabel("Witch (Flood Walker) caster level", { exact: true });

  await combo("Class").selectOption("witch");
  await combo("Alignment").selectOption("neutral-evil");
  await combo("Archetype").selectOption("witch-flood-walker");
  await level.fill("9");
  await tab("Actions");
  await expect(siphon).toHaveCount(0);
  await level.fill("10");
  await ordinaryHp.fill("5");
  await siphon.getByLabel("A creature died from suffocation or drowning").check();
  await siphon.getByLabel("Breath Siphon creature Intelligence").fill("2");
  await expect(trigger).toBeDisabled();
  await siphon.getByLabel("Breath Siphon creature Intelligence").fill("3");
  await siphon.getByLabel("Breath Siphon distance (feet)").fill("31");
  await expect(trigger).toBeDisabled();
  await siphon.getByLabel("Breath Siphon distance (feet)").fill("30");
  await trigger.click();
  await expect(siphon.getByLabel("Breath Siphon result")).toContainText("Rolled 3 temporary HP (1d8). +2 Strength and +1 caster level for 60 minutes.");
  await expect(siphonHp).toHaveText("3");
  await expect(ordinaryHp).toHaveValue("5");

  await siphon.getByLabel("A creature died from suffocation or drowning").check();
  await siphon.getByLabel("The Flood Walker caused that death").check();
  await trigger.click();
  await expect(siphonHp).toHaveText("12");
  await expect(siphon.getByLabel("Breath Siphon result")).toContainText("+6 Strength and +1 caster level for 120 minutes.");
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("4");
  await button("Take 4 damage").click();
  await expect(siphonHp).toHaveText("8");
  await expect(ordinaryHp).toHaveValue("5");
  await tab("Spells");
  await expect(casterLevel).toHaveText("11");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(siphonHp).toHaveText("8");
  await siphon.getByLabel("Minutes elapsed for Breath Siphon").fill("120");
  await button("Advance Breath Siphon time").click();
  await expect(siphonHp).toHaveCount(0);
  await expect(ordinaryHp).toHaveValue("5");
  await tab("Spells");
  await expect(casterLevel).toHaveText("10");

});
