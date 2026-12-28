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
  await expect(button("Remove condition")).toBeDisabled();
  for (let round = 0; round < 4; round++) await button("Next round").click();
  await button("Remove condition").click();
  await expect(result).toContainText("Dazed ends on the target automatically.");
  await expect(wrangle).toContainText("5 of 8 uses remaining");
  await level.fill("11");
  await tab("Spells");
  await expect(cast("Stone Tell")).toBeEnabled();
});

test("transferred Animist conditions change the sheet and rolls until their durations end", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const wrangle = page.getByRole("region", { name: "Wrangle Condition", exact: true });
  const stats = page.locator(".combat-panel");
  const initiative = stats.getByText("Initiative", { exact: true }).locator("..").locator("dd");
  const landSpeed = stats.getByText("Land speed", { exact: true }).locator("..").locator("dd");
  const will = page.getByRole("region", { name: "Character progression summary", exact: true })
    .getByText("Will", { exact: true }).locator("..").locator("strong");
  const attackRow = button("Roll Unarmed strike attack").locator("xpath=ancestor::article[1]");
  const attackText = attackRow.getByText(/^Attack [+-]?\d+ · Damage/);
  const numberOf = async (target: ReturnType<typeof page.getByLabel>) => Number.parseInt(await target.textContent() ?? "", 10);
  const signed = (value: number) => value >= 0 ? `+${value}` : String(value);
  const transfer = async (name: string) => {
    await combo("Target condition").selectOption(name);
    await button("Roll Wrangle Condition").click();
    await expect(wrangle.getByLabel("Wrangle Condition result")).toContainText("You and the target both have the condition.");
  };

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-animist");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByLabel("Strength base score").fill("14");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  const baseWill = await numberOf(will);
  await tab("Actions");
  const baseInitiative = await numberOf(initiative);
  const baseLandSpeed = await numberOf(landSpeed);
  const baseAttackText = await attackText.textContent() ?? "";
  const profile = /Attack ([+-]?\d+) · Damage (\d+d\d+)(?: ([+-]\d+))?/.exec(baseAttackText);
  expect(profile).not.toBeNull();
  const attackBonus = Number(profile![1]);
  const damageDice = profile![2];
  const damageBonus = Number(profile![3] ?? "0");
  await wrangle.getByLabel("Condition rounds remaining", { exact: true }).fill("2");
  await combo("Target condition").selectOption("Sickened");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Roll Wrangle Condition").click();
  await expect(attackText).toHaveText(baseAttackText);
  await button("Accept condition transfer").click();
  await expect(attackText).toHaveText(`Attack ${signed(attackBonus - 2)} · Damage ${damageDice}${damageBonus === 2 ? "" : ` ${signed(damageBonus - 2)}`}`);

  await page.evaluate(() => { Math.random = () => 0.01; });
  await transfer("Shaken");
  await transfer("Frightened");
  await expect(initiative).toHaveText(signed(baseInitiative - 4));
  await button("Roll ability check").click();
  await expect(page.getByLabel("Strength ability check total", { exact: true })).toHaveText("-1");
  await transfer("Fatigued");
  await expect(initiative).toHaveText(signed(baseInitiative - 5));
  await transfer("Exhausted");
  await expect(landSpeed).toHaveText(`${Math.floor(baseLandSpeed / 2)} ft.`);
  await expect(initiative).toHaveText(signed(baseInitiative - 7));
  await transfer("Deafened");
  await expect(initiative).toHaveText(signed(baseInitiative - 11));
  await tab("Basic info");
  await expect(will).toHaveText(signed(baseWill - 4));

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(initiative).toHaveText(signed(baseInitiative - 11));
  await button("Next round").click();
  await button("Next round").click();
  await expect(initiative).toHaveText(signed(baseInitiative));
  await expect(landSpeed).toHaveText(`${baseLandSpeed} ft.`);
  await expect(attackText).toHaveText(baseAttackText);
  await tab("Basic info");
  await expect(will).toHaveText(signed(baseWill));
});

test("transferred action restrictions block the affected combat and spell actions until they expire", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.01; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const wrangle = page.getByRole("region", { name: "Wrangle Condition", exact: true });
  const exorcism = page.getByRole("region", { name: "Animist Exorcism", exact: true });
  const attack = button("Roll Unarmed strike attack");
  const maneuver = page.getByRole("button", { name: /^Roll grapple\s*\(/ });
  const cast = button("Cast Speak with Animals");
  const landSpeed = page.locator(".combat-panel").getByText("Land speed", { exact: true }).locator("..").locator("dd");
  const takeCondition = async (name: string) => {
    await combo("Target condition").selectOption(name);
    await button("Roll Wrangle Condition").click();
    await expect(wrangle.getByLabel("Wrangle Condition result")).toContainText("You and the target both have the condition.");
  };

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-animist");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Spells");
  await expect(cast).toBeEnabled();
  await tab("Actions");
  await exorcism.getByLabel("Possessing entity").fill("Mirror ghost");
  await exorcism.getByLabel("Possessed creature or object").fill("Old chest");
  await expect(button("Roll Exorcism")).toBeEnabled();
  await page.locator("summary").filter({ hasText: "Combat maneuvers" }).click();
  await combo("Maneuver").selectOption("grapple");
  await expect(maneuver).toBeEnabled();

  await takeCondition("Dazed");
  await expect(attack).toBeDisabled();
  await expect(maneuver).toBeDisabled();
  await expect(button("Roll Wrangle Condition")).toBeDisabled();
  await expect(landSpeed).toHaveText("0 ft.");
  await tab("Spells");
  await expect(cast).toBeDisabled();
  await tab("Actions");
  await button("Next round").click();
  await expect(attack).toBeEnabled();
  await expect(maneuver).toBeEnabled();

  await takeCondition("Nauseated");
  await expect(attack).toBeDisabled();
  await expect(landSpeed).toHaveText("30 ft.");
  await tab("Spells");
  await expect(cast).toBeDisabled();
  await tab("Actions");
  await button("Next round").click();

  await takeCondition("Paralyzed");
  await expect(attack).toBeDisabled();
  await expect(landSpeed).toHaveText("0 ft.");
  await tab("Spells");
  await expect(cast).toBeDisabled();
  await tab("Actions");
  await button("Next round").click();

  await takeCondition("Staggered");
  await expect(attack).toBeEnabled();
  await expect(button("Roll Exorcism")).toBeDisabled();
  await tab("Spells");
  await expect(cast).toBeEnabled();
  await tab("Actions");
  await button("Next round").click();
  await expect(button("Roll Exorcism")).toBeEnabled();
});

test("transferred blindness and deafness affect concealment, Perception, and verbal casting", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.01; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const spiritMagic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const spiritSpell = spiritMagic.getByRole("button", { name: "Cast Speak with Animals", exact: true });
  const quickBless = button("Quick cast Bless");
  const prepared = page.locator(".spell-panel").filter({ has: quickBless });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-animist");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Spells");
  await page.getByLabel("Search spells", { exact: true }).fill("Bless");
  await button("Add Bless").click();
  await expect(quickBless).toBeEnabled();

  await tab("Actions");
  await combo("Target condition").selectOption("Blinded");
  await button("Roll Wrangle Condition").click();
  await combo("Target condition").selectOption("Deafened");
  await button("Roll Wrangle Condition").click();
  await expect(page.getByText("While blinded, treat opponents as having total concealment.", { exact: true })).toBeVisible();
  await page.evaluate(() => { Math.random = () => 0.19; });
  await page.getByLabel("Target Armor Class", { exact: true }).fill("1");
  await button("Roll Unarmed strike attack").click();
  await expect(page.getByLabel("Unarmed strike attack total", { exact: true }).locator("..")).toContainText("Miss from concealment");

  await combo("Skill to roll").selectOption("Perception");
  await combo("Perception context").selectOption("sight");
  await button("Roll selected skill").click();
  await expect(page.getByLabel("Perception check total", { exact: true }).first().locator("..")).toContainText("This check requires sight.");
  await combo("Perception context").selectOption("sound");
  await button("Roll selected skill").click();
  await expect(page.getByLabel("Perception check total", { exact: true }).first().locator("..")).toContainText("This check requires hearing.");
  await button("Check faster movement while blinded").click();
  await expect(page.getByLabel("Blinded movement Acrobatics total", { exact: true }).locator("..")).toContainText("You fall prone.");

  await tab("Spells");
  await spiritSpell.click();
  await expect(spiritMagic.getByLabel("Deafened spell failure result", { exact: true })).toContainText("rolled 20 against 20% deafened spell failure. Spell lost.");
  await expect(spiritSpell).toBeDisabled();
  await page.evaluate(() => { Math.random = () => 0.20; });
  await quickBless.click();
  await expect(prepared.getByLabel("Deafened spell failure result", { exact: true })).toContainText("rolled 21 against 20% deafened spell failure. Verbal component succeeds.");

  await tab("Actions");
  await button("Next round").click();
  await expect(combo("Perception context")).toHaveCount(0);
  await expect(button("Check faster movement while blinded")).toHaveCount(0);
  await tab("Spells");
  await expect(page.getByLabel("Deafened spell failure result", { exact: true })).toHaveCount(0);
});
