import { expect, test } from "@playwright/test";

test("Speedy Tricks replaces the next attack and shares the full attack sequence", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("fighter");
  await combo("Ancestry").selectOption("orc");
  await combo("Archetype").selectOption("fighter-dirty-fighter");
  await level.fill("8");
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("longsword");
  await page.locator("article").filter({ has: page.getByLabel("Longsword quantity") })
    .getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Actions");
  await page.getByText("Single-weapon full attack", { exact: true }).click();
  await page.getByText("Combat maneuvers", { exact: true }).click();
  await combo("Maneuver").selectOption("dirty-trick");
  await expect(page.getByRole("button", { name: /with Speedy Tricks/ })).toHaveCount(0);

  await level.fill("9");
  await page.getByLabel("Opponent CMD", { exact: true }).fill("18");
  await button("Replace attack 1 with Speedy Tricks (+14)").click();
  await expect(page.getByLabel("Dirty trick maneuver total", { exact: true })).toHaveText("25");
  await expect(page.locator(".roll-history li").first()).toContainText("Speedy Tricks · attack 1");
  await expect(button("Roll dirty trick (+14)")).toBeDisabled();
  await expect(button("Roll Longsword attack")).toBeDisabled();
  await expect(button("Roll full attack strike 1 of 2")).toHaveCount(0);
  await button("Roll full attack strike 2 of 2").click();
  await expect(page.getByLabel("Full attack 2 · Longsword attack total", { exact: true })).toHaveText("18");
  await expect(page.getByRole("button", { name: /with Speedy Tricks/ })).toHaveCount(0);

  await button("Next round").click();
  await combo("Full attack weapon").selectOption("unarmed-strike");
  await button("Roll full attack strike 1 of 2").click();
  await page.getByLabel("Opponent CMD", { exact: true }).fill("30");
  await page.getByLabel("Dirty trick target", { exact: true }).fill("Guard");
  await button("Replace attack 2 with Speedy Tricks (+9)").click();
  await expect(page.locator(".roll-history li").first()).toContainText("Failure against CMD 30");
  await expect(page.locator(".active-effect-list")).not.toContainText("Guard");
  await expect(button("Roll full attack strike 2 of 2")).toHaveCount(0);
});

test("Double Tricks tracks distinct conditions and lets each expire or be removed separately", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const effect = (name: string) => page.locator(".active-effect-list li").filter({ has: page.getByText(name, { exact: true }) });
  await combo("Class").selectOption("fighter");
  await combo("Ancestry").selectOption("orc");
  await combo("Archetype").selectOption("fighter-dirty-fighter");
  await level.fill("13");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await page.getByText("Combat maneuvers", { exact: true }).click();
  await combo("Maneuver").selectOption("dirty-trick");
  const target = page.getByLabel("Dirty trick target", { exact: true });
  await expect(combo("Dirty trick condition 3")).toHaveCount(0);
  await expect(combo("Dirty trick condition 2").getByRole("option", { name: "dazzled" })).toHaveAttribute("disabled", "");
  await combo("Dirty trick condition 2").selectOption("entangled");
  await target.fill("Ogre");
  await page.getByLabel("Opponent CMD", { exact: true }).fill("21");
  await button("Roll dirty trick (+18)").click();
  await expect(effect("Dirty trick · Ogre · dazzled")).toContainText("Remove with a move action. · 2 rounds");
  await expect(effect("Dirty trick · Ogre · entangled")).toContainText("2 rounds");
  await button("Remove Dirty trick · Ogre · dazzled").click();
  await expect(effect("Dirty trick · Ogre · dazzled")).toHaveCount(0);
  await button("Next round").click();
  await expect(effect("Dirty trick · Ogre · entangled")).toContainText("1 round");

  await level.fill("17");
  await combo("Dirty trick condition 3").selectOption("sickened");
  await target.fill("Troll");
  await button("Roll dirty trick (+23)").click();
  await expect(effect("Dirty trick · Troll · dazzled")).toContainText("3 rounds");
  await expect(effect("Dirty trick · Troll · entangled")).toContainText("3 rounds");
  await expect(effect("Dirty trick · Troll · sickened")).toContainText("3 rounds");
  await button("Save").click();
  await button("Remove Dirty trick · Troll · entangled").click();
  await button("Load").click();
  await expect(effect("Dirty trick · Troll · entangled")).toContainText("3 rounds");
  await button("Next round").click();
  await expect(effect("Dirty trick · Ogre · entangled")).toHaveCount(0);
  await expect(effect("Dirty trick · Troll · sickened")).toContainText("2 rounds");
});
