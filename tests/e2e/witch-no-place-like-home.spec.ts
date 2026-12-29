import { expect, test } from "@playwright/test";

test("No Place Like Home applies signed trap defenses and enforces the daily limit even on a save", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Witch No Place Like Home", exact: true });
  const target = hex.getByLabel("No Place Like Home target");
  const distance = hex.getByLabel("Target distance in feet");
  const use = button("Use No Place Like Home");
  const result = hex.getByLabel("No Place Like Home result");
  const trap = hex.getByLabel("Trap resolution result");
  await combo("Class").selectOption("witch");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await tab("Features");
  await combo("Hex level 2").selectOption("hex-no-place-like-home");
  await tab("Actions");
  await target.fill("Guide");
  await distance.fill("31");
  await expect(use).toBeDisabled();
  await distance.fill("30");
  await use.click();
  await expect(result).toHaveText("Guide · Will save waived. +4 to AC and Reflex against traps for 1 minute.");
  await hex.getByLabel("Base Reflex modifier").fill("6");
  await hex.getByLabel("Trap save DC").fill("15");
  await button("Roll against trap").click();
  await expect(trap).toHaveText("Reflex 16 (rolled 6, +4 from hex) vs. DC 15. Success.");

  await target.fill("Sentinel");
  await combo("Target relation").selectOption("opponent");
  await hex.getByLabel("Target Will save modifier").fill("20");
  await use.click();
  await expect(result).toHaveText("Sentinel · Will 26 (rolled 6) vs. DC 18. Hex negated.");
  await expect(use).toBeDisabled();

  await target.fill("Pursuer");
  await hex.getByLabel("Target Will save modifier").fill("0");
  await use.click();
  await expect(result).toContainText("-4 to AC and Reflex against traps for 1 minute.");
  await combo("Trap resolution").selectOption("attack");
  await hex.getByLabel("Trap attack modifier").fill("6");
  await hex.getByLabel("Creature’s base AC").fill("15");
  await button("Roll against trap").click();
  await expect(trap).toHaveText("Trap attack 12 (rolled 6) vs. AC 11 (-4 from hex). Hit.");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(combo("Affected creature").getByRole("option")).toHaveText(["Guide (+4, 10 rounds left)", "Pursuer (-4, 10 rounds left)"]);
  for (let round = 0; round < 10; round += 1) await button("Next round").click();
  await expect(combo("Affected creature")).toHaveCount(0);
  await target.fill("sentinel");
  await expect(use).toBeDisabled();
  await button("Advance day for active effects").click();
  await expect(use).toBeEnabled();
});

test("Shaman Witch Hex uses Wisdom and applies the level-16 trap modifier", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Shaman No Place Like Home", exact: true });
  await combo("Class").selectOption("shaman");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("16");
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-hex-witch");
  await combo("Hex Borrowed hex").selectOption("hex-no-place-like-home");
  await tab("Actions");
  await expect(hex).toContainText("Will DC 22 negates");
  await expect(hex).toContainText("+6 dodge bonus");
});
