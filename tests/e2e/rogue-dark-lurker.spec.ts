import { expect, test } from "@playwright/test";

test("Dark Lurker keeps concealment checks and gains precision through total concealment at Rogue 6", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const target = combo("Target concealment");
  const damage = page.getByLabel("Dagger damage total", { exact: true });
  const rolls = (values: number[]) => page.evaluate((queue) => { Math.random = () => queue.shift() ?? 0.6; }, values);

  await combo("Class").selectOption("rogue");
  await combo("Archetype").selectOption("rogue-dark-lurker");
  await level.fill("4");
  await tab("Features");
  await combo("Rogue Talent level 4").selectOption("dark-lurker-rogue-talent-evasion");
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("dagger");
  await page.locator("article").filter({ has: page.getByText("Dagger", { exact: true }) })
    .getByRole("checkbox", { name: "Equipped", exact: true }).check();
  await tab("Actions");
  await expect(button("Resolve Reflex half-damage")).toBeVisible();
  await page.getByRole("checkbox", { name: /Apply Sneak Attack from Rogue/ }).check();
  await page.getByLabel("Target Armor Class").fill("10");

  await target.selectOption("partial");
  await rolls([0.6, 0.05, 0.6]);
  await button("Roll Dagger attack").click();
  await expect(page.getByText(/Blind-Fight reroll 6 → 61 against 20%/).first()).toBeVisible();
  await button("Roll Dagger damage").click();
  await expect(damage.first().locator("..")).toContainText("+ 2d6 precision");

  await target.selectOption("total");
  await rolls([0.6, 0.6]);
  await button("Roll Dagger attack").click();
  await target.selectOption("none");
  await button("Roll Dagger damage").click();
  await expect(damage.first().locator("..")).not.toContainText("precision");

  await level.fill("6");
  await target.selectOption("total");
  await rolls([0.6, 0.05, 0.6]);
  await button("Roll Dagger attack").click();
  await expect(page.getByText(/Blind-Fight reroll 6 → 61 against 50%/).first()).toBeVisible();
  await button("Roll Dagger damage").click();
  await expect(damage.first().locator("..")).toContainText("+ 3d6 precision");

  await level.fill("14");
  await rolls([0.6, 0.3]);
  await button("Roll Dagger attack").click();
  await expect(page.getByText(/Concealment passed \(31 against 20%\)/).first()).toBeVisible();
  await button("Roll Dagger damage").click();

  await level.fill("20");
  await rolls([0.6, 0.01]);
  await button("Roll Dagger attack").click();
  await button("Roll Dagger damage").click();
  await expect(damage.first().locator("..")).toContainText("+ 10d6 precision");
});
