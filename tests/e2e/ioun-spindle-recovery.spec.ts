import { expect, test } from "@playwright/test";

test("pearly white spindle heals eligible wounds across combat rounds, minutes, and reload", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Pearly white spindle", exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });
  const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
  const adjustment = page.getByLabel("Hit point adjustment", { exact: true });
  const takeDamage = async (amount: number) => {
    await adjustment.fill(String(amount));
    await button(`Take ${amount} damage`).click();
  };
  await combo("Class").selectOption("fighter");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Actions");
  const maximum = Number(await hp.inputValue());
  await takeDamage(4);
  await nonlethal.fill("3");
  await expect(panel).toHaveCount(0);

  await tab("Storage");
  await combo("Equipment catalogue").selectOption("ioun-stone-pearly-white-spindle");
  await page.locator(".inventory-list article").filter({ hasText: "Ioun stone (pearly white spindle)" })
    .getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Actions");
  await expect(page.getByText("Immune to bleed", { exact: true })).toBeVisible();
  await expect(panel.getByRole("status")).toContainText("0 lethal and 0 nonlethal");
  await takeDamage(2);
  await nonlethal.fill("5");
  await expect(hp).toHaveValue(String(maximum - 6));
  await expect(panel.getByRole("status")).toContainText("2 lethal and 2 nonlethal");
  await panel.getByLabel("Minutes worn", { exact: true }).fill("9");
  await button("Advance spindle time").click();
  for (let round = 0; round < 9; round += 1) await button("Next round").click();
  await expect(panel).toContainText("1 round until the next point heals.");
  await expect(hp).toHaveValue(String(maximum - 6));
  await expect(nonlethal).toHaveValue("5");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(panel).toContainText("1 round until the next point heals.");
  await button("Next round").click();
  await expect(hp).toHaveValue(String(maximum - 5));
  await expect(nonlethal).toHaveValue("4");
  await expect(panel.getByRole("status")).toContainText("1 lethal and 1 nonlethal");
  await button("Advance spindle time").click();
  await expect(hp).toHaveValue(String(maximum - 4));
  await expect(nonlethal).toHaveValue("3");
  await expect(button("Advance spindle time")).toBeDisabled();
});

test("Crystal Tender shares and saves pearly spindle regrowth timers", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("region", { name: "Pearly white spindle", exact: true });
  const distance = page.getByLabel("Spirit animal distance in feet");
  const name = panel.getByLabel("Body part lost while using the spindle");
  const parts = panel.getByRole("list", { name: "Parts regrowing" });
  const completed = panel.getByLabel("Completed regrowth");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-crystal-tender");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Spirit Animal level 1").selectOption("wizard-familiar-cat");
  await tab("Actions");
  await combo("Spirit animal’s new ioun stone").selectOption("ioun-stone-pearly-white-spindle");
  await button("Add orbiting stone to spirit animal").click();
  await distance.fill("100");
  await name.fill("Left hand");
  await panel.getByLabel("The severed part is present and touching").check();
  await button("Record regrowth").click();
  await expect(parts).toContainText("Left hand · 1 round");
  await name.fill("Right ear");
  await button("Record regrowth").click();
  await expect(parts).toContainText("Right ear · 6 rounds");
  await name.fill("right ear");
  await expect(button("Record regrowth")).toBeDisabled();
  await button("Next round").click();
  await expect(completed).toHaveText("Regrown Left hand.");
  await expect(parts).toContainText("Right ear · 5 rounds");

  await distance.fill("101");
  await expect(panel).toHaveCount(0);
  await button("Next round").click();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(panel).toHaveCount(0);
  await distance.fill("100");
  await expect(parts).toContainText("Right ear · 5 rounds");
  await panel.getByLabel("Minutes worn").fill("1");
  await button("Advance spindle time").click();
  await expect(completed).toHaveText("Regrown Right ear.");
  await expect(parts).toHaveCount(0);
});
