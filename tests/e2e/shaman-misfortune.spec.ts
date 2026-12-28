import { expect, test } from "@playwright/test";

test("Shaman Misfortune rolls twice, extends with Chant, and respects each target’s cooldown", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Shaman Misfortune", exact: true });
  const chant = page.getByRole("region", { name: "Shaman Chant", exact: true });
  const result = hex.getByLabel("Misfortune hex result");
  const target = hex.getByLabel("Misfortune target");
  const use = hex.getByRole("button", { name: "Use Misfortune", exact: true });
  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-unsworn-shaman");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("16");
  await tab("Spells");
  await combo("Minor Spirit level 1").selectOption("hex-misfortune");
  await combo("Minor Spirit level 4").selectOption("shaman-hex-chant");
  await button("Refresh day").click();
  await tab("Actions");

  await expect(hex).toContainText(/Will DC \d+ negates/);
  await target.fill("Gate guard");
  await hex.getByLabel("Target distance in feet").fill("31");
  await expect(use).toBeDisabled();
  await hex.getByLabel("Target distance in feet").fill("30");
  await use.click();
  await expect(result).toContainText("Misfortune lasts 3 rounds.");
  await expect(use).toBeDisabled();
  await chant.getByRole("checkbox", { name: "Gate guard", exact: true }).check();
  await chant.getByRole("button", { name: "Chant (move action)", exact: true }).click();
  await expect(hex).toContainText("4 rounds of Misfortune remaining.");

  await page.evaluate(() => {
    const draws = [0.8, 0.2];
    Math.random = () => draws.shift() ?? 0.25;
  });
  await hex.getByLabel("Afflicted roll modifier").fill("3");
  await button("Roll twice for the target").click();
  await expect(result).toHaveText("Gate guard rolled 17 and 5. Use the 5 for a total of 8.");
  await target.fill("Lookout");
  await hex.getByLabel("Target Will save modifier").fill("30");
  await use.click();
  await expect(result).toContainText("Misfortune negated.");
  await expect(use).toBeDisabled();
  await expect(button("Roll twice for the target")).toHaveCount(0);

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await target.fill("gate guard");
  await expect(hex).toContainText("4 rounds of Misfortune remaining.");
  await expect(use).toBeDisabled();
  await button("Advance day for active effects").click();
  await expect(use).toBeEnabled();
});
