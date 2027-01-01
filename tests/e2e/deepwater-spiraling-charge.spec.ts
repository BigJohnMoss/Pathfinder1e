import { expect, test } from "@playwright/test";

test("Spiraling Charge accepts a curved route and tracks attack and Armor Class timing", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const field = (name: string) => page.getByLabel(name, { exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-deepwater-rager");
  await combo("Human +2").selectOption("charisma");
  await field("Strength base score").fill("14");
  await tab("Actions");

  const charge = button("Roll Spiraling Charge");
  const ordinaryAttack = page.getByRole("button", { name: /^Roll Unarmed strike attack$/i });
  await expect(page.getByText("Spiraling Charge", { exact: true })).toHaveCount(0);
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("2");
  await ordinaryAttack.click();
  const ordinary = Number(await page.getByLabel(/Unarmed strike attack total/i).first().textContent());
  const armor = page.getByText("Armor class", { exact: true }).locator("..").locator("strong");
  const originalAc = Number.parseInt(await armor.textContent() ?? "", 10);
  await button("Next round").click();
  await page.getByText("Spiraling Charge", { exact: true }).click();

  const route = field("Distances to target along route");
  const travel = field("Total charge movement in feet");
  await route.fill("25, 30, 20, 15, 10, 5");
  await travel.fill("25");
  await field("Target visible at the start").check();
  await field("Clear route to the closest legal attack square").check();
  await expect(charge).toBeDisabled();
  await expect(page.getByText("A step cannot take you farther from the target.", { exact: true })).toBeVisible();
  await route.fill("25, 20, 20, 15, 10, 5");
  await field("Mounted").check();
  await expect(charge).toBeDisabled();
  await field("Mounted").uncheck();
  await charge.click();
  await expect(page.getByLabel(/Spiraling Charge · Unarmed strike attack total/i)).toHaveText(String(ordinary + 2));
  await expect(armor).toHaveText(new RegExp(`^${originalAc - 2}\\b`));
  await expect(ordinaryAttack).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(ordinaryAttack).toBeDisabled();
  await button("Next round").click();
  await expect(ordinaryAttack).toBeEnabled();
  await expect(armor).toHaveText(new RegExp(`^${originalAc}\\b`));

  await field("Current HP").fill("20");
  await field("Nonlethal damage").fill("20");
  await page.getByText("Spiraling Charge", { exact: true }).click();
  await combo("Charge attack").selectOption("bull-rush");
  await route.fill("35, 30, 25, 20, 15, 10, 5");
  await travel.fill("35");
  await field("Target visible at the start").check();
  await field("Clear route to the closest legal attack square").check();
  await expect(charge).toBeDisabled();
  await route.fill("15, 10, 5");
  await travel.fill("10");
  await charge.click();
  await expect(field("Spiraling Charge bull rush maneuver total")).toHaveText("17");
  await expect(ordinaryAttack).toBeDisabled();
});
