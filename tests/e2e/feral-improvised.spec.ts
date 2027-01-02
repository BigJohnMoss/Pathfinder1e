import { expect, test } from "@playwright/test";

test("Impromptu Armament picks up one-handed objects and preserves them through saves", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const basic = page.getByRole("tab", { name: "Basic info", exact: true });
  await combo("Ancestry").selectOption("goblin");
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-feral-gnasher");
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await level.fill("2");
  await actions.click();
  await page.getByText("Improvised weapon", { exact: true }).click();
  await page.getByLabel("Object name", { exact: true }).fill("Stool");
  const pickUp = button("Pick up unattended object (free)");
  await combo("Object handling").selectOption("two-handed");
  await expect(pickUp).toBeDisabled();
  await combo("Object handling").selectOption("one-handed");
  await pickUp.click();
  await expect(page.getByText(/Picked up Stool/)).toBeVisible();

  const melee = button("Roll Stool (improvised) attack").locator("xpath=ancestor::article[1]");
  const thrown = button("Roll Stool (thrown) attack").locator("xpath=ancestor::article[1]");
  await expect(melee).toContainText("Weapon nonproficiency -4");
  await expect(thrown).toContainText("Range 10 ft.");
  await expect(thrown).not.toContainText("Weapon nonproficiency");
  await expect(melee).toContainText("Damage 1d4");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(melee).toBeVisible();

  await basic.click();
  await level.fill("14");
  await actions.click();
  await expect(melee).toContainText("Critical 19–20/×2");
  await expect(melee).not.toContainText("Weapon nonproficiency");
  await expect(melee).toContainText("Damage 1d6");
  await button("Start Barbarian Rage").click();
  await expect(melee).toContainText("Damage 1d6 +5");
  await expect(thrown).toContainText("Damage 1d6 +5");
  await button("Stop using improvised weapon").click();
  await expect(melee).toHaveCount(0);
});

test("Catch Off-Guard uses flat-footed AC for unarmed melee targets only", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Ancestry").selectOption("goblin");
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-feral-gnasher");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("Rage Power level 4").selectOption("catch-off-guard");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await page.getByText("Improvised weapon", { exact: true }).click();
  await page.getByLabel("Object name", { exact: true }).fill("Rock");
  await button("Pick up unattended object (free)").click();

  const melee = button("Roll Rock (improvised) attack");
  const thrown = button("Roll Rock (thrown) attack");
  const distance = page.getByLabel("Target distance in feet", { exact: true });
  await page.getByLabel("Target Armor Class", { exact: true }).fill("100");
  await page.getByRole("checkbox", { name: "Improvised melee target is unarmed", exact: true }).check();
  await page.getByLabel("Flat-footed Armor Class", { exact: true }).fill("11");
  await melee.click();
  await expect(page.getByText(/Hit against AC 11.*Catch Off-Guard/).first()).toBeVisible();
  await distance.fill("51");
  await expect(thrown).toBeDisabled();
  await distance.fill("20");
  await thrown.click();
  await expect(page.getByText(/Miss against AC 100/).first()).toBeVisible();
});
