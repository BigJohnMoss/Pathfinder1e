import { expect, test } from "@playwright/test";

test("Synergist gains one natural attack at level eight and all familiar attacks at level fourteen", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.9; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-synergist");
  await level.fill("7");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-crab");
  await tab("Actions");
  await button("Meld with familiar (standard action)").click();
  await expect(button("Roll Symbiosis claw attack")).toHaveCount(0);
  await level.fill("8");
  await page.getByLabel("Target Armor Class").fill("1");
  await button("Roll Symbiosis claw attack").click();
  const form = page.getByRole("region", { name: "Symbiosis combat", exact: true });
  await expect(form.getByRole("button", { name: "Grab after symbiosis claw", exact: true })).toBeVisible();
  await expect(button("Roll Symbiosis claw 2 attack")).toHaveCount(0);
  await level.fill("14");
  await expect(button("Roll Symbiosis claw 1 attack")).toBeVisible();
  await expect(button("Roll Symbiosis claw 2 attack")).toBeVisible();

  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("wizard-familiar-cat");
  await level.fill("8");
  await tab("Actions");
  await button("Meld with familiar (standard action)").click();
  await combo("Symbiosis natural attack").selectOption("bite");
  await expect(button("Roll Symbiosis bite attack")).toBeVisible();
  await expect(button("Roll Symbiosis claw attack")).toHaveCount(0);
  await button("Unmeld familiar (standard action)").click();
  await expect(button("Roll Symbiosis bite attack")).toHaveCount(0);
});
