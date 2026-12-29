import { expect, test } from "@playwright/test";

test("Weather Control tracks its ceremony, seasonal choices, delayed changes, and daily use", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Witch Weather Control", exact: true });
  const begin = button("Begin weather ceremony");
  const advance = button("Advance weather time");
  const duration = hex.getByLabel("Weather time to advance in minutes");
  const status = hex.getByLabel("Weather Control status");
  await combo("Class").selectOption("witch");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("10");
  await tab("Features");
  await combo("Major Hex level 10").selectOption("major-hex-weather-control");
  await tab("Actions");
  await hex.getByLabel("Ceremony location").fill("Mosswater");
  await combo("Local season").selectOption("Winter");
  await expect(combo("Desired weather").getByRole("option")).toHaveText([
    "Choose locally appropriate weather", "Frigid cold", "Blizzard", "Thaw", "Normal seasonal weather",
  ]);
  await combo("Desired weather").selectOption("Blizzard");
  await expect(begin).toBeDisabled();
  await hex.getByLabel("Familiar is present for the ceremony").check();
  await begin.click();
  await expect(status).toHaveText("Mosswater · Ceremony · 600 rounds remaining");
  await expect(begin).toBeDisabled();
  await button("Next round").click();
  await expect(status).toContainText("599 rounds remaining");
  await duration.fill("60");
  await advance.click();
  await expect(status).toHaveText("Mosswater · Weather forming · Blizzard in 99 rounds");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(status).toContainText("Blizzard in 99 rounds");
  await advance.click();
  await expect(status).toHaveText("Mosswater · Blizzard");
  await expect(hex).toContainText("960 minutes");

  await combo("Replacement weather").selectOption("Thaw");
  await hex.getByLabel("General direction or intensity").fill("gradual");
  await button("Designate weather change").click();
  await expect(status).toHaveText("Mosswater · Blizzard · Thaw (gradual) in 100 rounds");
  await advance.click();
  await expect(status).toHaveText("Mosswater · Thaw (gradual)");
  await button("Advance day for active effects").click();
  await expect(status).toHaveCount(0);

  await hex.getByLabel("Ceremony location").fill("Glimmer Bay");
  await combo("Local season").selectOption("Summer");
  await combo("Desired weather").selectOption("Torrential rain");
  await hex.getByLabel("Familiar is present for the ceremony").check();
  await begin.click();
  await button("Record ceremony interruption").click();
  await expect(status).toHaveCount(0);
  await expect(begin).toBeDisabled();
});
