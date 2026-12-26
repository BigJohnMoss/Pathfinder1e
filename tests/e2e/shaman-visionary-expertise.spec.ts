import { expect, test } from "@playwright/test";

test("Visionary studies a creature before rolling its save and tracks immunity on revelation", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const expertise = page.getByRole("region", { name: "Discern Magical Expertise", exact: true });
  const study = button("Study magical expertise");
  const roll = button("Roll Discern Magical Expertise");
  const result = expertise.getByLabel("Discern Magical Expertise result");
  const status = expertise.getByLabel("Expertise study status");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-visionary");
  await page.getByLabel("Wisdom base score").fill("16");
  await level.fill("3");
  await tab("Actions");
  await expect(expertise).toHaveCount(0);
  await level.fill("4");
  await expect(expertise).toContainText("Will DC 15");
  await expertise.getByLabel("Creature to study").fill("Silver mage");
  await combo("Detection spell").selectOption("evil");
  await combo("Creature alignment").selectOption("neutral-good");
  await expect(study).toBeDisabled();
  await combo("Creature alignment").selectOption("neutral-evil");
  await study.click();
  await expect(status).toHaveText("Studying Silver mage · 2 rounds remaining");
  await expect(roll).toHaveCount(0);
  await button("Next round").click();
  await expect(status).toHaveText("Studying Silver mage · 1 round remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(status).toHaveText("Studying Silver mage · 1 round remaining");
  await button("Next round").click();
  await button("Next round").click();
  await expect(status).toHaveText("Studying Silver mage · Ready to resolve");
  await expertise.getByLabel("Target Will modifier").fill("-30");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await roll.click();
  await expect(result).toHaveText("Will -10 vs. DC 15. The creature resists the study.");

  await expertise.getByLabel("Creature to study").fill("Silver mage");
  await study.click();
  await button("Next round").click();
  await button("Next round").click();
  await expertise.getByLabel("Target Will modifier").fill("30");
  await page.evaluate(() => { Math.random = () => 0; });
  await roll.click();
  await expect(result).toContainText("Reveal any bloodlines, domains, hexes, schools, and mysteries");
  await expertise.getByLabel("Creature to study").fill(" SILVER    mage ");
  await expect(study).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expertise.getByLabel("Creature to study").fill("Silver mage");
  await expect(study).toBeDisabled();
  await button("Advance day for active effects").click();
  await expect(study).toBeEnabled();
});
