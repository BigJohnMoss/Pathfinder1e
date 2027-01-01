import { expect, test } from "@playwright/test";

test("Greater Rage tracks the daily pool and preserves the character's hit points across saves", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("barbarian");
  await page.getByLabel("Constitution base score", { exact: true }).fill("10");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("11");
  await tab("Actions");

  const hp = page.getByLabel("Current HP", { exact: true });
  const pool = page.getByLabel("Daily Rage rounds remaining", { exact: true });
  await expect(pool).toHaveText("24");
  await hp.fill("30");
  await button("Start Barbarian Rage").click();
  await expect(hp).toHaveValue("63");
  await expect(pool).toHaveText("23");
  await button("Next round").click();
  await expect(pool).toHaveText("22");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(hp).toHaveValue("63");
  await expect(pool).toHaveText("22");
  await button("End Barbarian Rage").click();
  await expect(hp).toHaveValue("30");
  await expect(button("Start Barbarian Rage")).toBeDisabled();
  for (let round = 0; round < 4; round++) await button("Next round").click();
  await expect(button("Start Barbarian Rage")).toBeEnabled();
});

test("Pack Hunter preserves an ongoing Rage during unconsciousness while the nearby ally qualifies", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-pack-hunter");
  await page.getByLabel("Constitution base score", { exact: true }).fill("10");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await tab("Actions");

  const hp = page.getByLabel("Current HP", { exact: true });
  const pool = page.getByLabel("Daily Rage rounds remaining", { exact: true });
  const nearbyAlly = page.getByRole("checkbox", { name: "An ally within 30 feet is raging or bloodraging", exact: true });
  await expect(nearbyAlly).toHaveCount(0);
  await hp.fill("30");
  await button("Start Barbarian Rage").click();
  await expect(hp).toHaveValue("42");
  await nearbyAlly.check();
  await page.getByLabel("Nonlethal damage", { exact: true }).fill("43");
  await expect(button("End Barbarian Rage")).toBeVisible();
  await button("Next round").click();
  await expect(pool).toHaveText("12");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(nearbyAlly).toBeChecked();
  await expect(hp).toHaveValue("42");
  await expect(pool).toHaveText("12");
  await nearbyAlly.click();
  await expect(hp).toHaveValue("30");
  await expect(button("Start Barbarian Rage")).toBeDisabled();
  await expect(pool).toHaveText("12");
});
