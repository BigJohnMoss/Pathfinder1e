import { expect, test } from "@playwright/test";

test("Exceptional Pull increases composite bow damage and removes the low-Strength accuracy penalty", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const strength = page.getByLabel("Strength base score", { exact: true });
  await combo("Class").selectOption("barbarian");
  await level.fill("1");
  await strength.fill("12");
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("composite-longbow");
  const bow = page.getByRole("article").filter({ hasText: "Composite longbow" });
  const rating = page.getByLabel("Composite longbow Strength rating", { exact: true });
  await rating.fill("2");
  await expect(bow.getByText(/300 gp/)).toBeVisible();
  await bow.getByRole("checkbox", { name: "Equipped", exact: true }).check();
  await tab("Actions");
  const attack = async () => {
    await button("Roll Composite longbow attack").click();
    return Number(await page.getByLabel("Composite longbow attack total", { exact: true }).first().textContent());
  };
  const damage = async () => {
    await button("Roll Composite longbow damage").click();
    return Number(await page.getByLabel("Composite longbow damage total", { exact: true }).first().textContent());
  };
  const ordinaryAttack = await attack();
  await combo("Archetype").selectOption("barbarian-primal-hunter");
  await expect(button("Start Focused Rage")).toBeEnabled();
  expect(await attack()).toBe(ordinaryAttack + 2);

  await tab("Basic info");
  await strength.fill("18");
  await tab("Actions");
  await button("Start Focused Rage").click();
  expect(await damage()).toBe(9);
  await level.fill("11");
  expect(await damage()).toBe(10);
  await level.fill("20");
  expect(await damage()).toBe(11);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Storage");
  await expect(rating).toHaveValue("2");
  await expect(bow.getByText(/300 gp/)).toBeVisible();
  await tab("Actions");
  expect(await damage()).toBe(11);
});

test("Composite shortbow shares ordinary shortbow proficiency and applies negative Strength to damage", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("inquisitor");
  await page.getByLabel("Strength base score", { exact: true }).fill("8");
  await page.getByLabel("Dexterity base score", { exact: true }).fill("10");
  await page.getByRole("tab", { name: "Storage", exact: true }).click();
  await combo("Equipment catalogue").selectOption("composite-shortbow");
  const bow = page.getByRole("article").filter({ hasText: "Composite shortbow" });
  await expect(bow.getByText(/Attack -2 . Damage 1d6 -1/)).toBeVisible();
  await expect(bow.getByText(/Weapon nonproficiency/)).toHaveCount(0);
  await bow.getByRole("checkbox", { name: "Equipped", exact: true }).check();
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await page.getByRole("button", { name: "Roll Composite shortbow damage", exact: true }).click();
  await expect(page.getByLabel("Composite shortbow damage total", { exact: true })).toHaveText("3");
});
