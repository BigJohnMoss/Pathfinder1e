import { expect, test } from "@playwright/test";

test("Spirit of Nature stabilizes surviving falls below zero and lasts for the rolled rounds", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const hp = page.getByLabel("Current HP", { exact: true });
  const stable = page.getByText("Below 0 HP. Stable. No in-combat stabilization check needed.");
  const effect = button("Remove Spirit of Nature").locator("..");
  const damage = async (value: string) => {
    await hp.fill("2");
    await page.getByLabel("Hit point adjustment", { exact: true }).fill(value);
    await button(`Take ${value} damage`).click();
  };

  await combo("Class").selectOption("shaman");
  await page.getByLabel("Constitution base score").fill("14");
  await level.fill("7");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-nature");
  await tab("Actions");
  await damage("5");
  await expect(hp).toHaveValue("-3");
  await expect(stable).toHaveCount(0);

  await level.fill("8");
  await page.evaluate(() => { Math.random = () => 0.6; });
  await damage("5");
  await expect(stable).toBeVisible();
  await expect(effect).toContainText("Fast healing 1 · 3 rounds");
  await button("Next round").click();
  await expect(hp).toHaveValue("-2");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(stable).toBeVisible();
  await expect(effect).toContainText("Fast healing 1 · 2 rounds");
  await button("Next round").click();
  await button("Next round").click();
  await expect(hp).toHaveValue("0");
  await expect(effect).toHaveCount(0);

  await level.fill("15");
  await page.evaluate(() => { Math.random = () => 0.6; });
  await damage("5");
  await expect(effect).toContainText("Fast healing 3");
  await button("Next round").click();
  await expect(hp).toHaveValue("0");

  await button("Remove Spirit of Nature").click();
  await damage("20");
  await expect(hp).toHaveValue("-18");
  await expect(effect).toHaveCount(0);
  await expect(stable).toHaveCount(0);

  await combo("Archetype").selectOption("shaman-draconic-shaman");
  await level.fill("11");
  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-nature");
  await tab("Actions");
  await damage("5");
  await expect(effect).toHaveCount(0);
  await level.fill("12");
  await damage("5");
  await expect(effect).toContainText("Fast healing 1");
});
