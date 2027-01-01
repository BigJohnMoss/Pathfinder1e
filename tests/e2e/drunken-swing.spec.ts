import { expect, test } from "@playwright/test";

test("Drunken Swing uses a swift action and expands only the next melee attack at level twelve", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-drunken-rager");
  await level.fill("11");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const prepare = button("Prepare Drunken Swing");
  await button("Start Barbarian Rage").click();
  await expect(prepare).toHaveCount(0);
  await level.fill("12");
  const serving = page.getByRole("checkbox", { name: "I have a serving of ale or strong alcohol available", exact: true });
  await serving.check();
  await button("Drink for Drunken Rage").click();
  await expect(combo("Drunken Swing points").locator("option")).toHaveCount(1);
  await button("Next round").click();
  await prepare.click();
  await expect(prepare).toBeDisabled();
  await expect(page.getByLabel("Drunken Rage points", { exact: true })).toHaveText("0");

  await page.evaluate(() => { Math.random = () => 0.9; });
  const attack = button("Roll Unarmed strike attack");
  const history = page.getByRole("region", { name: "Roll history" });
  await attack.click();
  await expect(history.getByText(/Drunken Swing \(19–20\/×2\)/)).toBeVisible();
  await expect(history.getByText("Unarmed strike critical confirmation", { exact: true })).toBeVisible();
  await button("Clear rolls").click();
  await attack.click();
  await expect(history.getByText("Unarmed strike critical confirmation", { exact: true })).toHaveCount(0);
  await expect(prepare).toBeDisabled();
});

test("Drunken Swing retains its level-twenty cost and does not stack with a doubled range", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-drunken-rager");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("20");
  await tab("Actions");
  await button("Start Barbarian Rage").click();
  for (let point = 0; point < 3; point++) {
    await page.getByRole("checkbox", { name: "I have a serving of ale or strong alcohol available", exact: true }).check();
    await button("Drink for Drunken Rage").click();
    await button("Next round").click();
  }

  await combo("Drunken Swing points").selectOption("3");
  await page.getByRole("checkbox", { name: "Keen or Improved Critical applies to the next melee attack", exact: true }).check();
  await button("Prepare Drunken Swing").click();
  await expect(page.getByLabel("Drunken Rage points", { exact: true })).toHaveText("0");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(page.getByText("Drunken Swing is ready for the next melee attack this round.", { exact: true })).toBeVisible();
  await expect(combo("Drunken Swing points")).toHaveValue("3");
  await expect(page.getByRole("checkbox", { name: "Keen or Improved Critical applies to the next melee attack", exact: true })).toBeChecked();
  await page.evaluate(() => { Math.random = () => 0.76; });
  await button("Roll Unarmed strike attack").click();
  const history = page.getByRole("region", { name: "Roll history" });
  await expect(history.getByText(/Drunken Swing \(17–20\/×2\)/)).toBeVisible();
  await expect(history.getByText("Unarmed strike critical confirmation", { exact: true })).toHaveCount(0);
});
