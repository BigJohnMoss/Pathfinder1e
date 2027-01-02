import { expect, test } from "@playwright/test";

test("Low-Light Vision, Night Vision, and Scent appear only while a human barbarian rages", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await combo("Ancestry").selectOption("human");
  await combo("Class").selectOption("barbarian");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  const nightVision = combo("Rage Power level 4");
  await expect(nightVision.locator('option[value="night-vision"]')).toHaveCount(0);
  await combo("Rage Power level 2").selectOption("low-light-vision");
  await nightVision.selectOption("night-vision");
  await combo("Rage Power level 6").selectOption("scent");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const senses = page.getByRole("region", { name: "Special senses", exact: true });
  await expect(senses).toHaveCount(0);
  await button("Start Barbarian Rage").click();
  await expect(senses).toContainText("Low-Light Vision");
  await expect(senses).toContainText("Darkvision 60 ft.");
  await expect(senses).toContainText("Scent");
  await button("End Barbarian Rage").click();
  await expect(senses).toHaveCount(0);
});

test("Ancestral low-light vision qualifies for Night Vision and remains after Rage ends", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await combo("Ancestry").selectOption("elf");
  await combo("Class").selectOption("barbarian");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("2");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("Rage Power level 2").selectOption("night-vision");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const senses = page.getByRole("region", { name: "Special senses", exact: true });
  await expect(senses).toContainText("Low-Light Vision");
  await expect(senses).not.toContainText("Darkvision");
  await button("Start Barbarian Rage").click();
  await expect(senses).toContainText("Darkvision 60 ft.");
  await button("End Barbarian Rage").click();
  await expect(senses).not.toContainText("Darkvision");
  await expect(senses).toContainText("Low-Light Vision");
});
