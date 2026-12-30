import { expect, test } from "@playwright/test";

test("Winter Witch selects Frostfoot and Frozen Caress and tracks their movement and casting effects", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-winter-witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");

  await tab("Features");
  await combo("Hex level 1").selectOption("witch-winter-frostfoot");
  await combo("Hex level 2").selectOption("witch-winter-frozen-caress");
  await tab("Actions");
  const frostfoot = page.getByRole("region", { name: "Winter Witch Frostfoot", exact: true });
  const speed = frostfoot.getByLabel("Frostfoot movement");
  await combo("Ice or snow terrain").selectOption("heavy-snow");
  await expect(speed).toHaveText("15 ft. per move");
  await combo("Ice or snow terrain").selectOption("ice-climb");
  await expect(speed).toContainText("Activate Frostfoot");
  await button("Activate Frostfoot (standard action)").click();
  await expect(speed).toHaveText("20 ft. per move");
  await expect(frostfoot.getByLabel("Frostfoot duration")).toHaveText("400 rounds remaining");

  await tab("Spells");
  await page.getByLabel("Search Familiar spellbook", { exact: true }).fill("Inflict Light Wounds");
  await page.getByRole("checkbox", { name: "Inflict Light Wounds level 1", exact: true }).check();
  await page.getByLabel("Search spells", { exact: true }).fill("Inflict Light Wounds");
  await button("Add Inflict Light Wounds").click();
  const caress = button("Infuse next touch spell (swift action)");
  await caress.click();
  await expect(page.getByLabel("Frozen Caress ready")).toBeVisible();
  await button("Quick cast Inflict Light Wounds").click();
  await expect(page.getByLabel("Frozen Caress result")).toHaveText("Inflict Light Wounds gains the cold descriptor and deals 2 extra cold damage. If the spell allows a save, use DC 16. A successful save negates the added cold damage.");
  await expect(caress).toBeDisabled();

  await tab("Actions");
  await button("Next round").click();
  await expect(frostfoot.getByLabel("Frostfoot duration")).toHaveText("399 rounds remaining");
  await tab("Spells");
  await expect(caress).toBeEnabled();
});

test("Ordinary Witch hex choices do not include Winter Witch hexes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("witch");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  const firstHex = page.getByRole("combobox", { name: "Hex level 1", exact: true });
  await expect(firstHex.locator("option[value='witch-winter-frostfoot']")).toHaveCount(0);
  await expect(firstHex.locator("option[value='witch-winter-frozen-caress']")).toHaveCount(0);
});
