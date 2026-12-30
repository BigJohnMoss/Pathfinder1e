import { expect, test } from "@playwright/test";

test("Coral Witch boosts water caster level and applies Crashing Waves when a spell deals damage", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const search = page.getByLabel("Search spells", { exact: true });
  const waves = page.getByRole("region", { name: "Crashing Waves", exact: true });
  const roll = button("Roll Crashing Waves Fortitude");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-coral-witch");
  await combo("Human +2").selectOption("charisma");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("7");
  await tab("Features");
  await combo("Hex level 1").selectOption("shaman-spirit-hex-crashing-waves");
  await tab("Spells");
  const familiarSearch = page.getByLabel("Search Familiar spellbook", { exact: true });
  await familiarSearch.fill("Snowball");
  await page.getByRole("checkbox", { name: "Snowball level 1", exact: true }).check();
  await search.fill("Snowball");
  await button("Add Snowball").click();
  await button("Quick cast Snowball").click();
  await expect(waves.getByLabel("Crashing Waves cast")).toHaveText("Snowball cast at caster level 8 (+1 from Crashing Waves).");
  await waves.getByLabel("Damaged creature").fill("Corsair");
  await expect(roll).toBeDisabled();
  await waves.getByLabel("This spell dealt damage to the creature").check();
  await roll.click();
  await expect(waves.getByLabel("Crashing Waves result")).toHaveText("Corsair · Fortitude 3 (rolled 3) vs. DC 17. Knocked prone.");
  await expect(roll).toBeDisabled();
  await waves.getByLabel("Damaged creature").fill("Sentinel");
  await waves.getByLabel("Creature Fortitude modifier").fill("16");
  await waves.getByLabel("This spell dealt damage to the creature").check();
  await roll.click();
  await expect(waves.getByLabel("Crashing Waves result")).toContainText("Remains standing.");
  await tab("Actions");
  await expect(page.getByText("Prone · Corsair", { exact: true })).toBeVisible();

  await level.fill("8");
  await tab("Spells");
  await button("Quick cast Snowball").click();
  await expect(waves.getByLabel("Crashing Waves cast")).toHaveText("Snowball cast at caster level 10 (+2 from Crashing Waves).");
  await familiarSearch.fill("Inflict Light Wounds");
  await page.getByRole("checkbox", { name: "Inflict Light Wounds level 1", exact: true }).check();
  await search.fill("Inflict Light Wounds");
  await button("Add Inflict Light Wounds").click();
  await button("Quick cast Inflict Light Wounds").click();
  await expect(waves.getByLabel("Crashing Waves cast")).toHaveText("Inflict Light Wounds cast at caster level 8.");
  await expect(roll).toHaveCount(0);

  await level.fill("16");
  await button("Quick cast Inflict Light Wounds").click();
  await expect(waves.getByLabel("Crashing Waves cast")).toHaveText("Inflict Light Wounds cast at caster level 16.");
  await expect(waves).toContainText("Fortitude save against DC 22");
});

test("Shaman Crashing Waves raises caster level when casting a Waves Spirit Magic spell", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const wave = page.getByRole("region", { name: "Crashing Waves", exact: true });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  await combo("Class").selectOption("shaman");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("9");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("Spirit level 1").selectOption("shaman-spirit-waves");
  await combo("Hex level 2").selectOption("shaman-spirit-hex-crashing-waves");
  await page.getByRole("tab", { name: "Spells", exact: true }).click();
  await magic.getByRole("button", { name: "Cast Geyser", exact: true }).click();
  await expect(wave.getByLabel("Crashing Waves cast")).toHaveText("Geyser cast at caster level 11 (+2 from Crashing Waves).");
  await expect(wave).toContainText("Fortitude save against DC 18");
});
