import { expect, test } from "@playwright/test";

test("Life spirit rolls positive energy, tracks swift uses, and gates its higher powers", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const panel = page.getByRole("region", { name: "Life spirit", exact: true });
  const uses = panel.getByLabel("Life spirit channel uses");
  const quick = panel.getByLabel("Quick Healing uses");
  const greater = panel.getByText("Healer’s Touch", { exact: true });

  await combo("Class").selectOption("shaman");
  await page.getByLabel("Charisma base score").fill("14");
  await level.fill("7");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-life");
  await expect(panel).toContainText("Positive energy 4d6");
  await expect(panel).toContainText("Will DC 15");
  await expect(greater).toHaveCount(0);
  await combo("Channel target").selectOption("undead");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Channel positive energy").click();
  await expect(panel.getByLabel("Life spirit channel result")).toContainText("16 damage per undead creature");
  await expect(uses).toHaveText("2/3 uses remaining");

  await level.fill("8");
  await expect(greater).toBeVisible();
  await level.fill("16");
  await expect(quick).toHaveText("2/2 uses remaining");
  await button("Channel as a swift action").click();
  await expect(uses).toHaveText("1/3 uses remaining");
  await expect(quick).toHaveText("1/2 uses remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(uses).toHaveText("1/3 uses remaining");
  await expect(quick).toHaveText("1/2 uses remaining");
  await tab("Spells");
  await button("Refresh day").click();
  await tab("Features");
  await expect(uses).toHaveText("3/3 uses remaining");
  await expect(quick).toHaveText("2/2 uses remaining");

  await combo("Archetype").selectOption("shaman-draconic-shaman");
  await level.fill("11");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-life");
  await expect(greater).toHaveCount(0);
  await level.fill("12");
  await expect(greater).toBeVisible();
  await level.fill("19");
  await expect(quick).toHaveCount(0);
  await level.fill("20");
  await expect(quick).toHaveText("2/2 uses remaining");
});
