import { expect, test } from "@playwright/test";

test("Animist keeps both spirit bonds and tracks Wrangle Condition outcomes and uses", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const wrangle = page.getByRole("region", { name: "Wrangle Condition", exact: true });
  const result = wrangle.getByLabel("Wrangle Condition result");
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-animist");
  await page.getByLabel("Wisdom base score").fill("18");
  await combo("Human +2").selectOption("dexterity");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await tab("Spells");
  await expect(cast("Speak with Animals")).toBeEnabled();
  await expect(cast("Burning Hands")).toHaveCount(0);
  await level.fill("4");
  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-stone");
  await expect(combo("Hex level 2")).toHaveCount(0);
  await tab("Spells");
  await expect(cast("Magic Stone")).toBeEnabled();
  await cast("Speak with Animals").click();
  await expect(cast("Magic Stone")).toBeDisabled();
  await tab("Actions");

  await expect(wrangle).toContainText("6 of 6 uses remaining");
  await wrangle.getByLabel("Condition rounds remaining").fill("4");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Roll Wrangle Condition").click();
  await expect(result).toContainText("Diplomacy 11 vs. DC 15. The condition offers to transfer to you.");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(wrangle).toContainText("Fatigued can transfer to you for 4 remaining rounds");
  await expect(wrangle).toContainText("5 of 6 uses remaining");
  await button("Accept condition transfer").click();
  await expect(result).toContainText("Fatigued ends on the target and transfers to you.");

  await combo("Target condition").selectOption("Dazed");
  await page.evaluate(() => { Math.random = () => 0.01; });
  await button("Roll Wrangle Condition").click();
  await expect(result).toContainText("Diplomacy 1 vs. DC 20. You and the target both have the condition.");
  await level.fill("9");
  await button("Remove condition").click();
  await expect(result).toContainText("Dazed ends on the target automatically.");
  await expect(wrangle).toContainText("5 of 8 uses remaining");
  await level.fill("11");
  await tab("Spells");
  await expect(cast("Stone Tell")).toBeEnabled();
});
