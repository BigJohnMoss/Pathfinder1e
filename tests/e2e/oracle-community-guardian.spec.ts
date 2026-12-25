import { expect, test } from "@playwright/test";

test("Community Guardian tracks ally choices, transfer limits, and both daily revelation pools", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const panel = page.getByRole("region", { name: "Community Guardian", exact: true });
  const spirit = panel.getByLabel("Spirit of Community uses");
  const radiance = panel.getByLabel("Renewing Radiance uses");
  await combo("Class").selectOption("oracle");
  await combo("Ancestry").selectOption("halfling");
  await combo("Alignment").selectOption("neutral-good");
  await combo("Archetype").selectOption("oracle-community-guardian");
  await page.getByLabel("Charisma base score").fill("7");
  await tab("Actions");
  await expect(spirit).toHaveText("2/2 uses remaining");
  await expect(radiance).toHaveCount(0);

  await tab("Basic info");
  await page.getByLabel("Charisma base score").fill("12");
  await level.fill("14");
  await tab("Actions");
  await panel.getByLabel("Allies within 30 feet").fill("Arin\nBran\nCato\nDara\nEli\nFenn");
  await button("Use Spirit of Community (move action)").click();
  for (const donor of ["Bran", "Cato", "Dara", "Eli"])
    await combo(`Share ${donor}’s bonus`).selectOption("Arin");
  await expect(panel.getByLabel("Spirit of Community for Arin")).toContainText("+5 competence");
  await expect(combo("Share Fenn’s bonus").locator('option[value="Arin"]')).toHaveCount(0);
  await button("Use Arin’s skill bonus").click();
  await expect(panel.getByLabel("Spirit of Community for Arin")).toHaveText("Skill bonus used");
  await expect(spirit).toHaveText("4/5 uses remaining");

  await button("Use Renewing Radiance (standard action)").click();
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Protect Arin").click();
  await button("Heal Bran").click();
  await button("Stabilize Cato if dying").click();
  await expect(panel.getByLabel("Renewing Radiance for Arin")).toHaveText("+3 sacred AC for 1 round");
  await expect(panel.getByLabel("Renewing Radiance for Bran")).toHaveText("Heals 14 HP");
  await expect(panel.getByLabel("Renewing Radiance for Cato")).toHaveText("Stabilized");
  await expect(button("Heal Arin")).toHaveCount(0);
  await expect(radiance).toHaveText("0/1 uses remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(panel.getByLabel("Renewing Radiance for Bran")).toHaveText("Heals 14 HP");
  await expect(radiance).toHaveText("0/1 uses remaining");
  await button("Next round").click();
  await expect(panel.getByLabel("Renewing Radiance for Bran")).toHaveCount(0);
  await expect(panel.getByLabel("Spirit of Community for Arin")).toHaveCount(0);
  await tab("Spells");
  await button("Refresh day").click();
  await tab("Actions");
  await expect(spirit).toHaveText("5/5 uses remaining");
  await expect(radiance).toHaveText("1/1 uses remaining");
});
