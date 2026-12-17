import { expect, test } from "@playwright/test";

test("Blood of Life heals below zero but not at or past the normal death threshold", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });

  await button("Character & levels").click();
  await page.getByLabel("Class", { exact: true }).selectOption("bloodrager");
  await page.getByLabel("Constitution base score").fill("14");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("7");
  await page.getByLabel("Archetype", { exact: true }).selectOption("bloodrager-spelleater");
  await button("Close").click();
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await button("Activate Blood of Life").click();

  await hp.fill("-13");
  await button("Next round").click();
  await expect(hp).toHaveValue("-11");
  await expect(page.getByText("Fast healing restored 2 hit points.")).toBeVisible();

  for (const atOrPastThreshold of ["-14", "-15"]) {
    await hp.fill(atOrPastThreshold);
    await button("Next round").click();
    await expect(hp).toHaveValue(atOrPastThreshold);
    await expect(page.getByText(/Resolve the normal death threshold at the table/)).toBeVisible();
  }
});
