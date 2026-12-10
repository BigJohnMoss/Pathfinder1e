import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

const equipFighterLongsword = async (page: Page) => {
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await page.getByRole("combobox", { name: "Human +2", exact: true }).selectOption("intelligence");
  await page.getByLabel("Strength base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await tab("Features");
  await page.getByLabel("Weapon Training 1 level 5").selectOption("weapon-group-thrown");
  await tab("Storage");
  await page.getByLabel("Equipment catalogue").selectOption("longsword");
  await page.locator("article").filter({ has: page.getByLabel("Longsword quantity") })
    .getByRole("checkbox", { name: "Equipped" }).check();
};

test("rolls a Fighter's single-weapon full attack one strike at a time", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await equipFighterLongsword(page);

  await tab("Actions");
  await page.evaluate(() => { Math.random = () => 0.5; });
  const targets = page.getByLabel("Target Armor Class");
  await targets.fill("17");
  await button("Roll Longsword attack").click();
  const history = page.locator(".roll-history li");
  await expect(history).toHaveCount(1);
  await expect(page.getByLabel("Longsword attack total", { exact: true })).toHaveText("21");
  await page.getByText("Single-weapon full attack", { exact: true }).click();
  const plan = page.getByLabel("Full attack modifiers", { exact: true });
  await expect(plan).toHaveText("+10 / +5");
  await targets.fill("16");
  await button("Roll full attack strike 2 of 2").click();
  await expect(page.getByLabel("Full attack 2 · Longsword attack total", { exact: true })).toHaveText("16");
  await expect(history).toHaveCount(2);
  await expect(history.first()).toContainText("Hit against AC 16");

  await button("Next round").click();
  await button("Clear rolls").click();
  await button("Apply Haste").click();
  await button("Refresh Haste").click();
  await expect(plan).toHaveText("+11 / +11 / +6");
  await page.getByLabel("Weapon has the Speed ability", { exact: true }).check();
  await expect(plan).toHaveText("+11 / +11 / +6");
  await button("Roll full attack strike 1 of 3").click();
  await expect(page.getByLabel("Full attack 1 · Longsword attack total", { exact: true })).toHaveText("22");
  await button("Roll full attack strike 2 of 3").click();
  await expect(page.getByLabel("Full attack 2 · Longsword attack total", { exact: true })).toHaveText("22");
  await button("Roll full attack strike 3 of 3").click();
  await expect(page.getByLabel("Full attack 3 · Longsword attack total", { exact: true })).toHaveText("17");
  await expect(button("Roll full attack strike 3 of 3")).toHaveCount(0);

  await button("Next round").click();
  await expect(plan).toHaveText("+10 / +10 / +5");
  await page.getByLabel("Weapon has the Speed ability", { exact: true }).uncheck();
  await expect(plan).toHaveText("+10 / +5");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("preserves a full attack across tabs and clears it on a draft replacement", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await equipFighterLongsword(page);

  await tab("Actions");
  await page.evaluate(() => { Math.random = () => 0.99; });
  const targets = page.getByLabel("Target Armor Class");
  const actions = page.getByRole("tabpanel", { name: "Actions", exact: true });
  const effect = page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) });
  const drawer = page.getByRole("complementary", { name: "Character creation and progression" });
  const draftAction = async (name: "Save" | "Load") => {
    await button("Character & levels").click();
    await drawer.getByRole("button", { name, exact: true }).click();
    await drawer.getByRole("button", { name: "Close", exact: true }).click();
  };
  await draftAction("Save");
  await page.getByLabel("Haste remaining rounds").fill("2");
  await button("Apply Haste").click();
  await button("Refresh Haste").click();
  await button("Next round").click();
  await targets.fill("17");
  await button("Roll Longsword attack").click();
  const history = page.locator(".roll-history li");
  await expect(history).toHaveCount(2);
  await expect(page.getByLabel("Longsword attack total", { exact: true })).toHaveText("31");
  await page.getByText("Single-weapon full attack", { exact: true }).click();
  const plan = page.getByLabel("Full attack modifiers", { exact: true });
  await expect(plan).toHaveText("+11 / +11 / +6");

  await page.getByRole("tab", { name: "Actions", exact: true }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Storage", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "Storage", exact: true })).toBeFocused();
  await expect(actions).toHaveCount(0);
  await expect(button("Next round")).toHaveCount(0);
  await tab("Actions");
  await expect(page.getByLabel("Combat round 2")).toBeVisible();
  await expect(targets).toHaveValue("17");
  await expect(effect).toContainText("1 round");
  await expect(history).toHaveCount(2);
  await expect(plan).toBeVisible();
  await expect(button("Roll full attack strike 2 of 3")).toBeEnabled();

  // The pending hit still uses the original AC, even after the player changes targets.
  await targets.fill("23");
  await button("Roll Longsword damage").click();
  await expect(history.first()).toContainText("Critical damage ×2");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await page.getByLabel("Weapon has the Speed ability", { exact: true }).check();
  await expect(plan).toHaveText("+11 / +11 / +6");
  await targets.fill("16");
  await button("Roll full attack strike 2 of 3").click();
  await expect(page.getByLabel("Full attack 2 · Longsword attack total", { exact: true })).toHaveText("22");
  await button("Roll full attack strike 3 of 3").click();
  await expect(page.getByLabel("Full attack 3 · Longsword attack total", { exact: true })).toHaveText("17");
  await expect(history.first()).toContainText("Hit against AC 16");
  await tab("Features");
  await tab("Actions");
  await expect(page.getByText("Sequence ended for this round.")).toBeVisible();
  await expect(button("Roll Longsword attack")).toBeDisabled();

  await button("Next round").click();
  await expect(effect).toHaveCount(0);
  await expect(plan).toHaveText("+10 / +10 / +5");
  await page.getByLabel("Weapon has the Speed ability", { exact: true }).uncheck();
  await expect(plan).toHaveText("+10 / +5");
  await expect(button("Roll full attack strike 1 of 2")).toBeEnabled();

  await draftAction("Load");
  await expect(page.getByLabel("Combat round 1")).toBeVisible();
  await expect(targets).toHaveValue("10");
  await expect(history).toHaveCount(0);
  await button("Next round").click();
  await targets.fill("15");
  await button("Roll Longsword attack").click();
  await tab("Storage");
  await button("New character").click();
  await tab("Actions");
  await expect(page.getByLabel("Combat round 1")).toBeVisible();
  await expect(targets).toHaveValue("10");
  await expect(history).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("Haste offers a first-level full attack without lifting weapon restrictions", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await tab("Storage");
  for (const [id, name] of [["longsword", "Longsword"], ["greatsword", "Greatsword"], ["longbow", "Longbow"]]) {
    await page.getByLabel("Equipment catalogue").selectOption(id);
    await page.locator("article").filter({ has: page.getByLabel(`${name} quantity`) })
      .getByRole("checkbox", { name: "Equipped" }).check();
  }
  await tab("Actions");
  await page.getByText("Single-weapon full attack", { exact: true }).click();
  const weapon = page.getByRole("combobox", { name: "Full attack weapon", exact: true });
  await expect(weapon.getByRole("option", { name: "Longbow" })).toHaveCount(0);
  await weapon.selectOption("greatsword");
  await expect(button("Roll full attack strike 1 of 2")).toHaveCount(0);
  await button("Apply Haste").click();
  const start = button("Roll full attack strike 1 of 2");
  await expect(start).toBeEnabled();

  const grapple = page.getByLabel("Current grapple condition");
  await grapple.selectOption("grappled");
  await expect(start).toBeDisabled();
  await weapon.selectOption("longsword");
  await expect(start).toBeEnabled();
  await grapple.selectOption("pinned");
  await expect(start).toBeDisabled();
  await grapple.selectOption("none");

  // A threatened critical and damage use the same path as an ordinary attack.
  await page.evaluate(() => { Math.random = () => 0.99; });
  await start.click();
  await expect(page.getByLabel("Longsword critical confirmation total", { exact: true })).toBeVisible();
  await button("Roll Longsword damage").click();
  await expect(page.locator(".roll-history li").first()).toContainText("Critical damage ×2");
  await button("End full attack").click();
  await expect(button("Roll full attack strike 2 of 2")).toHaveCount(0);
  await expect(button("Roll Longsword attack")).toBeEnabled();
  await button("Next round").click();
  await expect(start).toHaveCount(0);
});
