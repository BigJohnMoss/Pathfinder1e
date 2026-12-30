import { expect, test } from "@playwright/test";

test("Synergist gains aquatic movement and uses familiar flight at the published witch levels", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const flight = page.getByRole("region", { name: "Symbiosis flight", exact: true });
  const minutes = flight.getByLabel("Symbiosis flight minutes");
  const swim = page.getByLabel("Swim speed", { exact: true });
  const fly = page.getByLabel("Fly speed", { exact: true });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-synergist");
  await level.fill("4");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-crab");
  await tab("Actions");
  await button("Meld with familiar (standard action)").click();
  await expect(swim).toHaveCount(0);
  await level.fill("5");
  await expect(swim).toHaveText("30 ft.");

  await level.fill("7");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("wizard-familiar-bat");
  await tab("Actions");
  await button("Meld with familiar (standard action)").click();
  await expect(swim).toHaveCount(0);
  await expect(flight).toHaveCount(0);
  await level.fill("8");
  await expect(minutes).toHaveText("8 of 8 minutes remaining");
  await expect(fly).toHaveCount(0);
  await button("Fly for one minute").click();
  await expect(minutes).toHaveText("7 of 8 minutes remaining");
  await expect(fly).toHaveText("60 ft.");
  await button("End Symbiosis flight").click();
  await expect(fly).toHaveCount(0);
  await button("Advance day for active effects").click();
  await expect(minutes).toHaveText("8 of 8 minutes remaining");

  await level.fill("11");
  await expect(fly).toHaveText("90 ft.");
  await expect(page.getByText("Blindsense 30 ft.", { exact: true })).toBeVisible();
  await level.fill("14");
  await expect(fly).toHaveText("120 ft.");
  await expect(page.getByText("Blindsense 60 ft.", { exact: true })).toBeVisible();
  await button("Unmeld familiar (standard action)").click();
  await expect(fly).toHaveCount(0);
});
