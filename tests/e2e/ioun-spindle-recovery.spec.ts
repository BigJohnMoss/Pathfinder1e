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
