import { expect, test } from "@playwright/test";

test("Heavens and Bones manifestations apply only to the 20th-level primary spirit", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const primary = combo("Spirit level 1");
  const capstone = page.getByRole("region", { name: "Heavens manifestation", exact: true });
  const summary = page.getByLabel("Character progression summary", { exact: true });
  const save = (name: string) => summary.getByText(name, { exact: true }).locator("..").locator("strong");
  const hp = page.getByLabel("Current HP", { exact: true });
  const stable = page.getByText("Below 0 HP. Stable. No in-combat stabilization check needed.");
  const damage = async (value: string) => {
    await hp.fill("2");
    await page.getByLabel("Hit point adjustment", { exact: true }).fill(value);
    await button(`Take ${value} damage`).click();
  };

  await combo("Class").selectOption("shaman");
  await page.getByLabel("Wisdom base score").fill("16");
  await page.getByLabel("Constitution base score").fill("14");
  await level.fill("19");
  await tab("Features");
  await primary.selectOption("shaman-spirit-heavens");
  await tab("Actions");
  await expect(capstone).toHaveCount(0);
  await damage("5");
  await expect(stable).toHaveCount(0);

  await level.fill("20");
  await expect(capstone).toBeVisible();
  await expect(page.getByText("Immune to fear effects", { exact: true })).toBeVisible();
  await tab("Basic info");
  const heavensSaves = await Promise.all(["Fortitude", "Reflex", "Will"].map(async (name) => Number(await save(name).textContent())));
  await tab("Actions");
  await damage("5");
  await expect(stable).toBeVisible();
  await damage("16");
  await expect(stable).toHaveCount(0);
  await page.getByLabel("Target Armor Class").fill("15");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await button("Roll Unarmed strike attack").click();
  await expect(page.getByLabel("Unarmed strike attack total", { exact: true }).locator("..")).toContainText("Critical confirmed automatically");
  await expect(page.getByLabel("Unarmed strike critical confirmation total", { exact: true })).toHaveCount(0);

  await tab("Features");
  await primary.selectOption("shaman-spirit-bones");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-heavens");
  await tab("Actions");
  await expect(capstone).toHaveCount(0);
  await expect(page.getByText("Immune to fear effects", { exact: true })).toHaveCount(0);
  await tab("Basic info");
  const bonesSaves = await Promise.all(["Fortitude", "Reflex", "Will"].map(async (name) => Number(await save(name).textContent())));
  expect(heavensSaves.map((total, index) => total - bonesSaves[index])).toEqual([3, 3, 0]);
  await tab("Actions");
  await damage("10");
  await expect(stable).toBeVisible();
});
