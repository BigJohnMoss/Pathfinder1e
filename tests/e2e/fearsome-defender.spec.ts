import { expect, test } from "@playwright/test";

test("Fearsome Defender applies Intractable tiers and Silent Threat without Trap Sense", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const basic = page.getByRole("tab", { name: "Basic info", exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("barbarian");
  await page.getByRole("combobox", { name: "Archetype", exact: true }).selectOption("barbarian-fearsome-defender");
  await level.fill("6");
  await page.getByLabel("Wisdom base score").fill("12");
  await actions.click();
  const demoralizeDc = page.getByLabel("Intractable demoralize DC", { exact: true });
  const fortitude = page.getByRole("button", { name: /^Fortitude roll, modifier / });
  const pain = page.getByRole("button", { name: /^Fortitude save against pain effects roll, modifier / });
  await expect(demoralizeDc).toHaveText("19");
  await page.getByLabel("Base coercion DC", { exact: true }).fill("15");
  await expect(page.getByLabel("Intractable coercion DC", { exact: true })).toHaveText("17");
  expect(Number((await pain.getAttribute("aria-label"))?.split(" ").at(-1))
    - Number((await fortitude.getAttribute("aria-label"))?.split(" ").at(-1))).toBe(2);
  await expect(page.getByRole("button", { name: /Reflex save against traps/ })).toHaveCount(0);

  await page.getByRole("combobox", { name: "Skill to roll", exact: true }).selectOption("Intimidate");
  await button("Roll selected skill").click();
  await expect(page.getByLabel("Intimidate total", { exact: true })).toHaveText("13");
  const distance = page.getByLabel("Ally distance in feet", { exact: true });
  await page.getByLabel("Ally base demoralize DC", { exact: true }).fill("13");
  await expect(page.getByLabel("Silent Threat ally demoralize DC", { exact: true })).toHaveText("15");
  await distance.fill("31");
  await expect(page.getByLabel("Silent Threat ally demoralize DC", { exact: true })).toHaveText("13");

  await basic.click();
  await level.fill("11");
  await actions.click();
  await expect(demoralizeDc).toHaveText("26");
  expect(Number((await pain.getAttribute("aria-label"))?.split(" ").at(-1))
    - Number((await fortitude.getAttribute("aria-label"))?.split(" ").at(-1))).toBe(4);
  await basic.click();
  await level.fill("20");
  await actions.click();
  await expect(demoralizeDc).toHaveText("37");
  expect(Number((await pain.getAttribute("aria-label"))?.split(" ").at(-1))
    - Number((await fortitude.getAttribute("aria-label"))?.split(" ").at(-1))).toBe(6);
});

test("Off the Leash draws a weapon when Rage begins and Bloodlust applies at level 5", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const storage = page.getByRole("tab", { name: "Storage", exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("barbarian");
  await page.getByRole("combobox", { name: "Archetype", exact: true }).selectOption("barbarian-fearsome-defender");
  await level.fill("1");
  await page.getByLabel("Charisma base score").fill("16");
  await storage.click();
  await page.getByLabel("Equipment catalogue").selectOption("longsword");
  await page.getByLabel("Equipment catalogue").selectOption("chain-shirt");
  await actions.click();
  const draw = page.getByRole("combobox", { name: "Off the Leash weapon draw", exact: true });
  await expect(draw).toHaveCount(0);

  await page.getByRole("tab", { name: "Basic info", exact: true }).click();
  await level.fill("4");
  await actions.click();
  const initiative = page.getByRole("button", { name: /^Initiative roll, modifier / });
  const baseInitiative = Number((await initiative.getAttribute("aria-label"))?.split(" ").at(-1));
  await expect(draw.getByRole("option", { name: "Chain shirt", exact: true })).toHaveCount(0);
  await draw.selectOption("longsword");
  await button("Start Barbarian Rage").click();
  await expect(button("End Barbarian Rage")).toBeEnabled();
  await storage.click();
  await expect(page.locator("article").filter({ hasText: "Longsword" }).getByRole("checkbox", { name: "Equipped", exact: true })).toBeChecked();
  await expect(page.locator("article").filter({ hasText: "Chain shirt" }).getByRole("checkbox", { name: "Equipped", exact: true })).not.toBeChecked();

  await page.getByRole("tab", { name: "Basic info", exact: true }).click();
  await level.fill("5");
  await actions.click();
  expect(Number((await initiative.getAttribute("aria-label"))?.split(" ").at(-1))).toBe(baseInitiative + 3);
  const surprised = page.getByRole("checkbox", { name: "You were surprised", exact: true });
  await expect(page.getByText("Act in initiative order during the surprise round.", { exact: true })).toBeVisible();
  await surprised.check();
  await expect(page.getByText("Act last in the surprise round. Use your normal initiative order afterward.", { exact: true })).toBeVisible();
});
