import { expect, test } from "@playwright/test";

test("Synergist melds with its familiar, borrows its senses, and restores the familiar when unmelded", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const symbiosis = page.getByRole("region", { name: "Symbiosis", exact: true });
  const meld = button("Meld with familiar (standard action)");
  const unmeld = button("Unmeld familiar (standard action)");
  const darkvision = page.getByText("Darkvision 60 ft.", { exact: true });
  const crab = page.locator("article.companion-card").filter({ hasText: "Crab" });
  const hp = crab.getByLabel("Current HP", { exact: true });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-synergist");
  await tab("Actions");
  await expect(meld).toBeDisabled();
  await tab("Features");
  await expect(combo("Hex level 1")).toHaveCount(0);
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-crab");
  await hp.fill("3");
  await tab("Actions");
  await expect(darkvision).toHaveCount(0);
  await meld.click();
  await expect(darkvision).toBeVisible();
  await expect(symbiosis).toContainText("retains its empathic link");
  await tab("Features");
  await expect(hp).toBeDisabled();
  await expect(hp).toHaveValue("3");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(darkvision).toBeVisible();
  await unmeld.click();
  await expect(darkvision).toHaveCount(0);
  await tab("Features");
  await expect(hp).toBeEnabled();
  await expect(hp).toHaveValue("3");
});
