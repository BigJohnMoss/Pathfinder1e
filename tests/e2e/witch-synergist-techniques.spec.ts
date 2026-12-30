import { expect, test } from "@playwright/test";

test("Synergist gains Constrict from a crab and Jet from an octopus at Witch level eleven", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.9; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const jet = page.getByRole("region", { name: "Symbiosis Jet", exact: true });
  const move = button("Jet backward (full-round action)");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-synergist");
  await level.fill("11");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-crab");
  await tab("Actions");
  await button("Meld with familiar (standard action)").click();
  await page.getByLabel("Target Armor Class").fill("1");
  await button("Roll Symbiosis claw attack").click();
  await button("Grab after symbiosis claw").click();
  await expect(page.getByLabel("Symbiosis constrict damage total", { exact: true })).toBeVisible();

  await level.fill("10");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-octopus");
  await tab("Actions");
  await combo("Current grapple condition").selectOption("none");
  await button("Meld with familiar (standard action)").click();
  await expect(jet).toHaveCount(0);
  await level.fill("11");
  await expect(move).toBeDisabled();
  await jet.getByLabel("You are underwater").check();
  await jet.getByLabel("The route straight behind you is clear").check();
  await jet.getByLabel("Symbiosis Jet distance (feet)").fill("201");
  await expect(move).toBeDisabled();
  await jet.getByLabel("Symbiosis Jet distance (feet)").fill("160");
  await move.click();
  await expect(jet.getByLabel("Symbiosis Jet result")).toContainText("Moved 160 feet straight backward.");
  await expect(move).toBeDisabled();
  await button("Next round").click();
  await expect(move).toBeEnabled();
});
