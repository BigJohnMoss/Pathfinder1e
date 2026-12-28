import { expect, test } from "@playwright/test";

test("ioun absorption tracks each worn copy through readiness, burnout, and reload", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Ioun stone spell absorption", exact: true });
  const choose = panel.getByRole("combobox", { name: "Absorption stone", exact: true });
  const ready = panel.getByRole("button", { name: "Ready absorption (standard)", exact: true });
  const absorb = panel.getByRole("button", { name: "Absorb incoming spell", exact: true });
  const level = panel.getByLabel("Incoming spell level", { exact: true });
  const targeted = panel.getByLabel(/A single-target spell/);
  const pale = "Your Ioun stone (pale lavender ellipsoid)";
  const greater = "Your Ioun stone (lavender and green ellipsoid)";
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("ioun-stone-pale-lavender-ellipsoid");
  await combo("Equipment catalogue").selectOption("ioun-stone-pale-lavender-ellipsoid");
  await combo("Equipment catalogue").selectOption("ioun-stone-lavender-and-green-ellipsoid");
  for (const name of ["Ioun stone (pale lavender ellipsoid)", "Ioun stone (lavender and green ellipsoid)"])
    await page.locator(".inventory-list article").filter({ hasText: name }).getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Actions");

  await choose.selectOption({ label: `${pale} 1` });
  await ready.click();
  await expect(absorb).toBeDisabled();
  await targeted.check();
  await level.fill("5");
  await expect(absorb).toBeDisabled();
  await button("Next round").click();
  await expect(absorb).toHaveCount(0);
  await expect(panel).toContainText("20/20 levels left");
  for (let remaining = 16; remaining >= 0; remaining -= 4) {
    await ready.click();
    await level.fill("4");
    await targeted.check();
    await absorb.click();
    await expect(panel).toContainText(`${remaining}/20 levels left`);
    await expect(ready).toBeDisabled();
    await button("Next round").click();
  }
  await expect(ready).toBeDisabled();
  await expect(panel).toContainText("The stone turns dull gray.");
  await choose.selectOption({ label: `${pale} 2` });
  await expect(ready).toBeEnabled();
  await expect(panel).toContainText("20/20 levels left");
  await choose.selectOption({ label: greater });
  await ready.click();
  await targeted.check();
  await level.fill("9");
  await expect(absorb).toBeDisabled();
  await level.fill("8");
  await absorb.click();
  await expect(panel).toContainText("42/50 levels left");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await choose.selectOption({ label: `${pale} 1` });
  await expect(ready).toBeDisabled();
  await expect(panel).toContainText("0/20 levels left");
  await choose.selectOption({ label: `${pale} 2` });
  await expect(panel).toContainText("20/20 levels left");
  await choose.selectOption({ label: greater });
  await expect(panel).toContainText("42/50 levels left");
});

test("Crystal Tender shares one physical stone's absorption capacity with the spirit animal", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Ioun stone spell absorption", exact: true });
  const yours = panel.getByRole("article").filter({ has: page.getByRole("heading", { name: "Your absorption", exact: true }) });
  const companion = panel.getByRole("article").filter({ has: page.getByRole("heading", { name: "Spirit animal’s absorption", exact: true }) });
  const distance = page.getByLabel("Spirit animal distance in feet");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-crystal-tender");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Spirit Animal level 1").selectOption("wizard-familiar-cat");
  await tab("Actions");
  await combo("Spirit animal’s new ioun stone").selectOption("ioun-stone-pale-lavender-ellipsoid");
  await button("Add orbiting stone to spirit animal").click();
  await distance.fill("101");
  await expect(yours).toHaveCount(0);
  await companion.getByRole("button", { name: "Ready absorption (standard)", exact: true }).click();
  await companion.getByLabel("Incoming spell level", { exact: true }).fill("4");
  await companion.getByLabel(/A single-target spell/).check();
  await companion.getByRole("button", { name: "Absorb incoming spell", exact: true }).click();
  await expect(companion).toContainText("16/20 levels left");

  await distance.fill("100");
  await expect(yours).toContainText("16/20 levels left");
  await yours.getByRole("button", { name: "Ready absorption (standard)", exact: true }).click();
  await distance.fill("101");
  await expect(yours.getByRole("button", { name: "Absorb incoming spell", exact: true })).toBeDisabled();
  await distance.fill("100");
  await yours.getByLabel("Incoming spell level", { exact: true }).fill("4");
  await yours.getByLabel(/A single-target spell/).check();
  await yours.getByRole("button", { name: "Absorb incoming spell", exact: true }).click();
  await expect(companion).toContainText("12/20 levels left");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(yours).toContainText("12/20 levels left");
  await expect(companion).toContainText("12/20 levels left");
});
