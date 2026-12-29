import { expect, test } from "@playwright/test";

test("Summer’s Heat halves nonlethal damage on a save and tracks fatigue and each daily attempt", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Witch Summer’s Heat", exact: true });
  const target = hex.getByLabel("Summer’s Heat target");
  const save = hex.getByLabel("Target Fortitude save modifier");
  const result = hex.getByLabel("Summer’s Heat result");
  const fatigue = hex.getByLabel("Summer’s Heat fatigue");
  const use = button("Use Summer’s Heat");
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("9");
  await tab("Features");
  await combo("Hex level 2").selectOption("hex-summers-heat");
  await tab("Actions");
  await target.fill("Scout");
  await save.fill("12");
  await use.click();
  await expect(result).toHaveText("Scout · Fortitude 18 (rolled 6) vs. DC 18. 4 nonlethal damage. Fatigue negated.");
  await expect(use).toBeDisabled();
  await expect(fatigue).toHaveCount(0);

  await target.fill("Guard");
  await save.fill("0");
  await use.click();
  await expect(result).toContainText("9 nonlethal damage. Fatigued.");
  await expect(fatigue).toContainText("Guard");

  await target.fill("Runner");
  await hex.getByLabel("Target is immune to nonlethal damage").check();
  await hex.getByLabel("Target is immune to fatigue").check();
  await use.click();
  await expect(result).toContainText("0 nonlethal damage. Immune to fatigue.");
  await expect(fatigue).not.toContainText("Runner");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(fatigue).toContainText("Guard");
  await target.fill("scout");
  await expect(use).toBeDisabled();
  await button("Record fatigue ended for Guard").click();
  await expect(fatigue).toHaveCount(0);
  await button("Advance day for active effects").click();
  await expect(use).toBeEnabled();
});

test("An Unsworn Shaman borrows Summer’s Heat using Shaman level and Wisdom", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Shaman Summer’s Heat", exact: true });
  await combo("Class").selectOption("shaman");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Wisdom base score").fill("18");
  await combo("Archetype").selectOption("shaman-unsworn-shaman");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Spells");
  await combo("Minor Spirit level 1").selectOption("hex-summers-heat");
  await page.getByRole("button", { name: "Refresh day", exact: true }).click();
  await tab("Actions");
  await expect(hex).toContainText("4 nonlethal damage and fatigue · Fortitude DC 16");
});
