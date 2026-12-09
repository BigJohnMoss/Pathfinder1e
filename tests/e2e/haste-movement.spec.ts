import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("Haste updates existing movement modes and expires without adding new ones", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const stat = (name: string) => page.locator(".combat-panel dl div")
    .filter({ has: page.getByText(name, { exact: true }) }).locator("dd");
  const land = stat("Land speed");
  const climb = page.getByLabel("Climb speed", { exact: true });
  const ancestry = page.getByRole("combobox", { name: "Ancestry", exact: true });

  await tab("Actions");
  await expect(land).toHaveText("30 ft.");
  await button("Apply Haste").click();
  await expect(land).toHaveText("60 ft.");
  await expect(climb).toHaveCount(0);
  await expect(page.getByLabel("Burrow speed", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Land speed calculation")).toContainText("Haste: +30 ft.");
  await button("Next round").click();
  await expect(land).toHaveText("30 ft.");

  await tab("Basic info");
  await ancestry.selectOption("vanara");
  await tab("Actions");
  await expect(climb).toHaveText("20 ft.");
  await page.getByLabel("Haste remaining rounds").fill("3");
  await button("Apply Haste").click();
  await expect(climb).toHaveText("40 ft.");
  await button("Refresh Haste").click();
  await expect(land).toHaveText("60 ft.");
  await expect(climb).toHaveText("40 ft.");

  await page.setViewportSize({ width: 1100, height: 900 });
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(climb).toHaveText("40 ft.");
  await expect(land).toHaveText("60 ft.");
  for (let round = 0; round < 3; round++) await button("Next round").click();
  await expect(land).toHaveText("30 ft.");
  await expect(climb).toHaveText("20 ft.");
});

test("Haste applies before armor penalties and does not stack with Monk Fast Movement", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const land = page.locator(".combat-panel dl div")
    .filter({ has: page.getByText("Land speed", { exact: true }) }).locator("dd");
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await tab("Storage");
  await page.getByLabel("Equipment catalogue").selectOption("breastplate");
  const worn = page.locator("article").filter({ has: page.getByLabel("Breastplate quantity") })
    .getByRole("checkbox", { name: "Equipped" });
  await worn.check();
  await tab("Actions");
  await expect(land).toHaveText("20 ft.");
  await button("Apply Haste").click();
  await expect(land).toHaveText("40 ft.");
  await button("Next round").click();
  await expect(land).toHaveText("20 ft.");

  await tab("Storage");
  await worn.uncheck();
  await tab("Basic info");
  await page.getByLabel("Class", { exact: true }).selectOption("monk");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("9");
  await tab("Actions");
  await expect(land).toHaveText("60 ft.");
  await button("Apply Haste").click();
  await expect(land).toHaveText("60 ft.");
  await expect(page.getByLabel("Land speed calculation")).toContainText("Monk Fast Movement: +30 ft.");
  await expect(page.getByLabel("Land speed calculation")).not.toContainText("Haste:");
});
