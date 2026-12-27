import { expect, test } from "@playwright/test";

test("Primal Warden keeps its spirit and familiar and rolls a daily resistance", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const companion = page.locator(".companion-card");
  const resistance = page.getByRole("region", { name: "Primal spirit animal", exact: true });
  const roll = button("Roll spirit animal resistance (1d4)");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-primal-warden");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("4");
  await tab("Features");
  await expect(roll).toBeDisabled();
  await combo("Spirit level 1").selectOption("shaman-spirit-battle");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-flame");
  await combo("Spirit Animal level 1").selectOption("wizard-familiar-cat");
  await expect(companion).toContainText("+2 natural armour");
  const hex = combo("Hex level 2");
  for (const id of ["chant", "evil-eye", "misfortune", "witch"]) {
    await expect(hex.locator(`option[value="shaman-hex-${id}"]`)).toHaveCount(0);
  }
  await expect(combo("Hex level 4")).toHaveCount(0);
  await hex.selectOption("shaman-hex-healing");
  await page.evaluate(() => { Math.random = () => 0.6; });
  await roll.click();
  await expect(resistance).toContainText("resistance 10 to electricity");
  await expect(roll).toBeDisabled();
  await companion.getByText("Companion rules", { exact: true }).click();
  await expect(companion).toContainText("Daily energy resistance 10 to electricity");
  await expect(companion).not.toContainText("Immune to fire damage");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(resistance).toContainText("resistance 10 to electricity");
  await expect(roll).toBeDisabled();
  await tab("Actions");
  await expect(button("Use Touch of Flame (standard action)")).toBeEnabled();
  await tab("Spells");
  await button("Refresh day").first().click();
  await tab("Features");
  await expect(roll).toBeEnabled();
  await level.fill("12");
  await expect(combo("Hex level 8")).toHaveCount(0);
  await expect(combo("Hex level 10")).toBeVisible();
  await expect(combo("Hex level 12")).toHaveCount(0);
});

test("Primal Blessing tracks recipient range, daily lockout and greater effects", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const blessing = page.getByRole("region", { name: "Primal Blessing", exact: true });
  const result = page.getByLabel("Primal Blessing result", { exact: true });
  const self = blessing.getByRole("checkbox", { name: "Bless yourself", exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-primal-warden");
  await level.fill("3");
  await tab("Actions");
  await expect(blessing).toHaveCount(0);
  await level.fill("4");
  const basic = button("Use Primal Blessing (1d4)");
  await page.getByLabel("Blessing recipient").fill("Morgan");
  await page.getByLabel("Recipient distance in feet").fill("31");
  await expect(basic).toBeDisabled();
  await page.getByLabel("Recipient distance in feet").fill("30");
  await page.evaluate(() => { Math.random = () => 0.1; });
  await basic.click();
  await expect(result).toContainText("–2 on attack rolls");
  await expect(basic).toBeDisabled();
  await page.getByLabel("Blessing recipient").fill(" MORGAN ");
  await expect(basic).toBeDisabled();

  await self.check();
  await page.evaluate(() => { Math.random = () => 0.6; });
  await basic.click();
  await expect(result).toContainText("+20 ft.");
  await expect(page.getByLabel("Land speed calculation")).toContainText("Primal Blessing");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await self.check();
  await expect(basic).toBeDisabled();
  await expect(page.getByLabel("Land speed calculation")).toContainText("Primal Blessing");
  await button("Advance day for active effects").click();
  await expect(page.getByLabel("Land speed calculation")).not.toContainText("Primal Blessing");
  await level.fill("12");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await button("Use Primal Blessing (1d6)").click();
  await expect(result).toHaveText("You: Haste for 12 rounds.");
  await expect(page.getByLabel("Land speed calculation")).toContainText("Haste");
});
