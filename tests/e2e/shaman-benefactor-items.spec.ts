import { expect, test } from "@playwright/test";

test("Benefactor rolls curse device activation, scroll emulation and a failed natural one lockout", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const devices = page.getByRole("region", { name: "Benefactor curse devices", exact: true });
  const activate = button("Activate curse device");
  const name = devices.getByLabel("Curse spell device name");
  const result = devices.getByLabel("Curse device result");
  const spell = combo("Item's curse spell");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-benefactor");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Charisma base score").fill("18");
  await page.getByLabel("Wisdom base score").fill("12");
  await level.fill("10");
  await tab("Actions");
  await name.fill("Ash wand");
  await spell.selectOption("bestow-curse");
  await expect(devices).toContainText("Activation DC 20");
  await expect(activate).toBeDisabled();

  await tab("Skills");
  await page.getByLabel("Use Magic Device ranks", { exact: true }).fill("10");
  await tab("Actions");
  await page.evaluate(() => { Math.random = () => 0.01; });
  await activate.click();
  await expect(result).toContainText("The charge was not spent.");
  await expect(result).toContainText("A natural 1 blocks further attempts for 24 hours.");
  await expect(activate).toBeDisabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await name.fill("ash wand");
  await spell.selectOption("bestow-curse");
  await expect(activate).toBeDisabled();
  await button("Advance day for active effects").click();
  await expect(activate).toBeEnabled();

  await name.fill("Ash scroll");
  await combo("Curse device type").selectOption("completion");
  await devices.getByLabel("Scroll caster level").fill("5");
  await expect(devices).toContainText("Activation DC 25");
  await expect(devices).toContainText("Emulate a score of 13");
  await expect(activate).toBeDisabled();
  await page.evaluate(() => { Math.random = () => 0.99; });
  await button("Decipher curse scroll").click();
  await expect(result).toContainText("Spell deciphered.");
  await activate.click();
  await expect(result).toContainText("Activated Bestow Curse.");
});
