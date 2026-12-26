import { expect, test } from "@playwright/test";

test("Deep Shaman scales its underwater spirit attacks and tracks creature buoyancy", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const wave = page.getByRole("region", { name: "Wave Strike (Shaman)", exact: true });
  const fluid = page.getByRole("region", { name: "Fluid Mastery (Shaman)", exact: true });
  const buoyancy = page.getByRole("region", { name: "Buoyancy Control", exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-deep-shaman");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("10");
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-spirit-hex-crashing-waves");
  await combo("Hex level 4").selectOption("shaman-deep-hex-buoyancy-control");
  await tab("Actions");
  await expect(wave).toContainText("1d6 + 6 nonlethal damage");
  await expect(fluid).toContainText("15-foot cone, 6d4 cold damage");
  await combo("Water conditions").selectOption("surface");
  await expect(page.getByText("Fluid Mastery grants 30 feet of tremorsense.")).toBeVisible();
  await expect(fluid).toContainText("15-foot cone");
  await combo("Water conditions").selectOption("submerged");
  await expect(wave).toContainText("1d6 + 6 bludgeoning damage");
  await expect(fluid).toContainText("30-foot cone, 12d6 cold damage");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Use Wave Strike (standard action)").click();
  await expect(wave.getByLabel("Wave Strike result")).toContainText("Push the target 15 feet");
  await expect(wave.getByLabel("Wave Strike result")).toContainText("Fortitude DC 20 or fall prone.");
  await button("Use Fluid Mastery (standard action)").click();
  await expect(fluid.getByLabel("Fluid Mastery result")).toContainText("48 cold damage. Reflex DC 20");
  await expect(fluid.getByLabel("Fluid Mastery result")).toContainText("Fortitude save at DC 20");

  await buoyancy.getByRole("checkbox", { name: /Maintain your neutral buoyancy/ }).uncheck();
  await buoyancy.getByLabel("Willing creature").fill("Diver");
  await combo("Creature buoyancy").selectOption("Swiftly sinking");
  await button("Set creature buoyancy").click();
  await expect(page.getByText(/^Swiftly sinking buoyancy for one minute\./)).toContainText("10 rounds");
  await buoyancy.getByLabel("Willing creature").fill("diver");
  await expect(button("Set creature buoyancy")).toBeDisabled();
  await button("Next round").click();
  await expect(page.getByText(/^Swiftly sinking buoyancy for one minute\./)).toContainText("9 rounds");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(combo("Water conditions")).toHaveValue("submerged");
  await expect(buoyancy.getByRole("checkbox", { name: /Maintain your neutral buoyancy/ })).not.toBeChecked();
  await buoyancy.getByLabel("Willing creature").fill("Diver");
  await expect(button("Set creature buoyancy")).toBeDisabled();
  await button("Advance day for active effects").click();
  await expect(button("Set creature buoyancy")).toBeEnabled();
});
