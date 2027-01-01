import { expect, test } from "@playwright/test";

test("Brutish Swamper applies Home in a swamp and Marsh March to natural terrain", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-brutish-swamper");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const initiative = page.getByRole("button", { name: /^Initiative roll, modifier/ });
  await initiative.click();
  const result = page.getByLabel("Initiative total", { exact: true });
  const normal = Number(await result.first().textContent());
  await combo("Skill to roll").selectOption("Perception");
  await button("Roll selected skill").click();
  const perception = page.getByLabel("Perception total", { exact: true });
  const basePerception = Number(await perception.first().textContent());

  await combo("Swamp terrain").selectOption("swamp");
  await initiative.click();
  await expect(result.first()).toHaveText(String(normal + 4));
  await button("Roll selected skill").click();
  await expect(perception.first()).toHaveText(String(basePerception + 4));
  await page.getByLabel("Swamp distance in feet", { exact: true }).fill("30");
  const movement = page.getByLabel("Marsh March movement", { exact: true });
  await expect(movement).toHaveText("30 ft. within one move (30 ft. available)");
  await combo("Swamp terrain").selectOption("bog");
  await expect(movement).toHaveText("30 ft. within one move (30 ft. available)");
  await initiative.click();
  await expect(result.first()).toHaveText(String(normal));
  await combo("Swamp terrain").selectOption("magic-swamp");
  await expect(movement).toHaveCount(0);
  await initiative.click();
  await expect(result.first()).toHaveText(String(normal + 4));
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("Stubborn preserves the attitude limit and Wrastlin adds Rage-only grapple damage and defense", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-brutish-swamper");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await actions.click();

  await page.getByLabel("Opposing skill modifier", { exact: true }).fill("3");
  await page.getByLabel("Opposing check DC", { exact: true }).fill("10");
  await button("Roll opposing Diplomacy").click();
  await expect(page.getByLabel("Stubborn Diplomacy check total", { exact: true })).toHaveText("10");
  const used = page.getByText("Attitude changed one step. The allowance returns after 24 hours.", { exact: true });
  await expect(used).toBeVisible();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(used).toBeVisible();
  await button("Advance day for active effects").click();
  await expect(used).toHaveCount(0);

  await page.getByText("Combat maneuvers", { exact: true }).click();
  await combo("Maneuver").selectOption("grapple");
  const standardCmd = page.getByText("CMB / CMD", { exact: true }).locator("xpath=following-sibling::dd");
  const normal = Number((await standardCmd.textContent() ?? "").split("/").at(-1)?.trim());
  const grappleCmd = page.getByText(/^Your CMD against grapple is /);
  await expect(grappleCmd).toHaveText("Your CMD against grapple is " + normal + ".");
  await button("Start Barbarian Rage").click();
  const ragingCmd = Number((await standardCmd.textContent() ?? "").split("/").at(-1)?.trim());
  await expect(grappleCmd).toContainText("Your CMD against grapple is " + (ragingCmd + 2) + ".");
  await page.getByLabel("Opponent CMD", { exact: true }).fill("10");
  await page.getByRole("button", { name: /^Roll grapple \(/ }).click();
  await button("Next round").click();
  await combo("Grapple action").selectOption("damage");
  await page.getByRole("button", { name: /^Roll grapple maintenance/ }).click();
  await expect(page.getByText(/Wrastlin. \+2 damage/)).toBeVisible();
});
