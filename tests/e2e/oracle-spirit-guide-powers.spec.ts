import { expect, test } from "@playwright/test";

test("Spirit Guide uses Oracle levels and Charisma for the selected spirit hex and acquired powers", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const spirit = combo("Bonded Spirit level 3");
  const hex = combo("Bonded Hex level 3");
  const life = page.getByRole("region", { name: "Spirit Guide Life spirit", exact: true });

  await combo("Class").selectOption("oracle");
  await combo("Archetype").selectOption("oracle-spirit-guide");
  await page.getByLabel("Charisma base score").fill("16");
  await page.getByLabel("Wisdom base score").fill("8");
  await level.fill("3");
  await tab("Features");
  await spirit.selectOption("shaman-spirit-lore");
  await hex.selectOption("shaman-spirit-hex-benefit-of-wisdom");
  await tab("Skills");
  const linguistics = page.getByLabel("Linguistics ranks", { exact: true }).locator("xpath=ancestor::label");
  await expect(linguistics).toContainText("Charisma");
  await expect(linguistics).toContainText("+3");

  await tab("Features");
  await spirit.selectOption("shaman-spirit-flame");
  await hex.selectOption("shaman-spirit-hex-cinder-dance");
  await level.fill("5");
  await tab("Actions");
  await expect(page.getByLabel("Difficult terrain allowance")).toContainText("5 feet");
  await level.fill("10");
  await expect(page.getByLabel("Difficult terrain allowance")).toContainText("20 feet");
  await tab("Skills");
  await expect(linguistics).toContainText("Intelligence");

  await tab("Features");
  await spirit.selectOption("shaman-spirit-life");
  await level.fill("6");
  await expect(life).toHaveCount(0);
  await level.fill("7");
  await expect(life).toContainText("Positive energy 4d6");
  await expect(life).toContainText("Will DC 16");
  await life.getByRole("button", { name: "Channel positive energy" }).click();
  await expect(life.getByLabel("Spirit Guide Life spirit channel uses")).toHaveText("3/4 uses remaining");
  await level.fill("14");
  await expect(life.getByText("Healer’s Touch", { exact: true })).toHaveCount(0);
  await level.fill("15");
  await expect(life.getByText("Healer’s Touch", { exact: true })).toBeVisible();
  await level.fill("20");
  await expect(life.getByLabel("Quick Healing uses")).toHaveCount(0);

  await spirit.selectOption("shaman-spirit-nature");
  await level.fill("14");
  await expect(page.getByRole("region", { name: "Spirit of Nature" })).toHaveCount(0);
  await level.fill("15");
  await tab("Actions");
  const hp = page.getByLabel("Current HP", { exact: true });
  await hp.fill("2");
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("5");
  await button("Take 5 damage").click();
  await expect(page.getByText("Below 0 HP. Stable. No in-combat stabilization check needed.")).toBeVisible();
  await expect(button("Remove Spirit of Nature").locator("..")).toContainText("Fast healing 3");
  await button("Next round").click();
  await expect(hp).toHaveValue("0");
});
