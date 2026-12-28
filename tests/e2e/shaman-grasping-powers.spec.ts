import { expect, test } from "@playwright/test";

test("Greentongue gates plant suggestions behind Speak with Plants and preserves independent uses", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const greentongue = page.getByRole("region", { name: "Greentongue", exact: true });
  const suggest = button("Use Greentongue Suggestion");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-grasping-vine");
  await page.getByLabel("Charisma base score").fill("16");
  await tab("Actions");
  await expect(greentongue).toHaveCount(0);
  await level.fill("6");
  await expect(greentongue).toContainText("3 of 3 uses remaining");
  await expect(greentongue).toContainText("2 of 2 uses remaining");
  await expect(greentongue).toContainText("Will DC 16");
  await greentongue.getByLabel("Plant creature").fill("Vine guardian");
  await expect(suggest).toBeDisabled();
  await button("Use Speak with Plants").click();
  await expect(greentongue.getByLabel("Speak with Plants duration")).toHaveText("60 rounds remaining");
  await greentongue.getByLabel("Target spell resistance").fill("20");
  await page.evaluate(() => { Math.random = () => 0.1; });
  await suggest.click();
  await expect(greentongue.getByLabel("Greentongue result")).toContainText("spell resistance 20. The target resists.");
  await greentongue.getByLabel("Target spell resistance").fill("0");
  await suggest.click();
  await expect(greentongue.getByLabel("Greentongue result")).toContainText("The suggestion takes effect.");
  await expect(suggest).toBeDisabled();
  await button("Next round").click();
  await expect(greentongue.getByLabel("Speak with Plants duration")).toHaveText("59 rounds remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(greentongue).toContainText("0 of 2 uses remaining");
  await expect(greentongue).toContainText("2 of 3 uses remaining");
  await expect(greentongue.getByLabel("Speak with Plants duration")).toHaveText("59 rounds remaining");
  await tab("Spells");
  await button("Refresh day").first().click();
  await tab("Actions");
  await expect(greentongue).toContainText("3 of 3 uses remaining");
  await expect(greentongue).toContainText("2 of 2 uses remaining");
});

test("Flower’s Form gates sizes, changes combat stats, and persists the remaining duration", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const form = page.getByRole("region", { name: "Flower’s Form", exact: true });
  const size = combo("Plant form size");
  const stats = page.locator(".combat-panel");
  const ac = stats.getByText("AC / touch / flat-footed").locator("..").locator("dd");
  const landSpeed = stats.getByText("Land speed", { exact: true }).locator("..").locator("dd");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-grasping-vine");
  await tab("Actions");
  await level.fill("8");
  await expect(size.locator("option")).toHaveCount(2);
  await level.fill("12");
  await expect(size.locator("option")).toHaveCount(3);
  await level.fill("16");
  await expect(size.locator("option")).toHaveCount(4);
  await expect(form).toContainText("Plant Shape III");
  await size.selectOption("huge");
  await form.getByLabel("Plant form name").fill("Treant");
  await form.getByLabel("Plant land speed in feet").fill("20");
  await form.getByLabel("Minutes to use").fill("2");
  await button("Assume plant form").click();
  await expect(form).toContainText("14 of 16 minutes remaining");
  await expect(form.getByLabel("Flower’s Form duration")).toContainText("20 rounds remaining");
  await button("Next round").click();
  await tab("Basic info");
  await expect(landSpeed).toHaveText("20 ft.");
  await expect(ac).toHaveText("13 / 7 / 13");
  await expect(stats).toContainText("Treant (huge plant)");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(form.getByLabel("Flower’s Form duration")).toContainText("19 rounds remaining");
  await expect(form).toContainText("14 of 16 minutes remaining");
  await button("End Flower’s Form").click();
  await tab("Basic info");
  await expect(landSpeed).toHaveText("30 ft.");
  await expect(ac).toHaveText("10 / 10 / 10");
});

test("Flower’s Form presets grant each plant’s natural attacks, senses, and reach at the correct tier", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const form = page.getByRole("region", { name: "Flower’s Form", exact: true });
  const plant = form.getByRole("combobox", { name: "Plant creature", exact: true });
  const attack = (name: string) => button(`Roll ${name} attack`);
  const senses = page.getByRole("region", { name: "Special senses", exact: true });
  const stats = page.locator(".combat-panel");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-grasping-vine");
  await level.fill("8");
  await tab("Actions");
  await expect(plant.locator("option")).toHaveCount(3);
  await plant.selectOption("vegepygmy");
  await button("Assume plant form").click();
  await expect(senses).toContainText("Darkvision 60 ft.");
  await expect(senses).toContainText("Low-Light Vision");
  await expect(attack("Vegepygmy claw 1").locator("xpath=ancestor::article[1]")).toContainText("Damage 1d4");
  await expect(attack("Vegepygmy claw 2")).toBeEnabled();

  await plant.selectOption("basidirond");
  await button("Assume plant form").click();
  await expect(senses).toContainText("Low-Light Vision");
  await expect(senses).not.toContainText("Tremorsense");
  await expect(senses).not.toContainText("Darkvision");
  await expect(attack("Vegepygmy claw 1")).toHaveCount(0);
  await expect(attack("Basidirond slam").locator("xpath=ancestor::article[1]")).toContainText("Damage 1d8");

  await level.fill("12");
  await plant.selectOption("shambling-mound");
  await button("Assume plant form").click();
  await expect(attack("Shambling mound slam 1").locator("xpath=ancestor::article[1]")).toContainText("10 ft. melee reach");
  await expect(attack("Shambling mound slam 2")).toBeEnabled();
  await expect(plant.locator('option[value="treant"]')).toHaveCount(0);

  await level.fill("16");
  await plant.selectOption("treant");
  await button("Assume plant form").click();
  await expect(stats).toContainText("Treant (huge plant)");
  await expect(attack("Treant slam 1").locator("xpath=ancestor::article[1]")).toContainText("15 ft. melee reach");
  await expect(attack("Treant slam 2")).toBeEnabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(attack("Treant slam 2")).toBeEnabled();
  await expect(form.getByLabel("Flower’s Form duration")).toContainText("10 rounds remaining");
  await level.fill("15");
  await expect(attack("Treant slam 2")).toHaveCount(0);
});

test("Flower’s Form applies tier-gated energy resistance, vulnerability, and weapon-type DR", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const form = page.getByRole("region", { name: "Flower’s Form", exact: true });
  const plant = form.getByRole("combobox", { name: "Plant creature", exact: true });
  const incoming = combo("Incoming damage type");
  const hp = page.getByRole("spinbutton", { name: "Current HP", exact: true });
  const damage = page.getByRole("spinbutton", { name: "Hit point adjustment", exact: true });
  const defenses = page.getByRole("region", { name: "Special defenses", exact: true });
  const assume = async (id: string) => {
    await plant.selectOption(id);
    await button("Assume plant form").click();
  };
  const take = async (amount: number, type: string) => {
    await incoming.selectOption(type);
    await damage.fill(String(amount));
    await button(`Take ${amount} damage`).click();
  };

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-grasping-vine");
  await level.fill("8");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await assume("vegepygmy");
  await expect(incoming).toHaveCount(0);
  await level.fill("12");
  await expect(defenses).toContainText("Electricity resistance 20");
  await expect(defenses).not.toContainText("DR 5");
  await assume("shambling-mound");
  await expect(defenses).toContainText("Fire resistance 20");
  await hp.fill("50");
  await take(27, "fire");
  await expect(hp).toHaveValue("43");
  await take(12, "electricity");
  await expect(hp).toHaveValue("43");

  await level.fill("16");
  await assume("treant");
  await expect(defenses).toContainText("DR 10/slashing");
  await expect(defenses).toContainText("Vulnerable to fire (+50% damage)");
  await hp.fill("50");
  await take(10, "fire");
  await expect(hp).toHaveValue("35");
  await take(12, "piercing");
  await expect(hp).toHaveValue("33");
  await take(12, "slashing");
  await expect(hp).toHaveValue("21");

  await assume("vegepygmy");
  await expect(defenses).toContainText("DR 5/slashing or bludgeoning");
  await expect(defenses).not.toContainText("Vulnerable to fire");
  await take(10, "piercing");
  await expect(hp).toHaveValue("16");
  await take(10, "bludgeoning");
  await expect(hp).toHaveValue("6");
});

test("Treant Trample resolves each smaller target and spends the full-round attack", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.4; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const trample = page.getByRole("region", { name: "Plant trample", exact: true });
  const resolve = button("Resolve trample (full-round)");
  const slam = button("Roll Treant slam 1 attack");
  const distance = page.getByLabel("Target distance in feet", { exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-grasping-vine");
  await page.getByLabel("Charisma base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("16");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  const form = page.getByRole("region", { name: "Flower’s Form", exact: true });
  await form.getByRole("combobox", { name: "Plant creature", exact: true }).selectOption("treant");
  await button("Assume plant form").click();
  await expect(trample.getByLabel("Trample Reflex DC", { exact: true })).toHaveValue("21");
  await distance.fill("16");
  await expect(slam).toBeDisabled();
  await distance.fill("15");
  await expect(slam).toBeEnabled();

  await trample.getByLabel("Trample target 1 name", { exact: true }).fill("River Guard");
  await trample.getByLabel("Trample target 1 Reflex modifier", { exact: true }).fill("20");
  await button("Add trample target").click();
  await trample.getByLabel("Trample target 2 name", { exact: true }).fill("river  guard");
  await expect(resolve).toBeDisabled();
  await trample.getByLabel("Trample target 2 name", { exact: true }).fill("Scout");
  await combo("Trample target 2 size").selectOption("huge");
  await expect(resolve).toBeDisabled();
  await combo("Trample target 2 size").selectOption("large");
  await combo("Trample target 2 reaction").selectOption("attack");
  await expect(resolve).toBeEnabled();

  await slam.click();
  await expect(resolve).toBeDisabled();
  await button("Next round").click();
  await resolve.click();
  const half = page.getByLabel("Trample damage to River Guard total", { exact: true });
  const full = page.getByLabel("Trample damage to Scout total", { exact: true });
  await expect(half.locator("..")).toContainText("succeeding against DC 21");
  await expect(full.locator("..")).toContainText("attack of opportunity at -4");
  expect(Number(await half.textContent())).toBe(Math.floor(Number(await full.textContent()) / 2));
  await expect(resolve).toBeDisabled();
  await expect(slam).toBeDisabled();
  await button("Next round").click();
  await expect(resolve).toBeEnabled();
  await expect(slam).toBeEnabled();
});

test("Shambling mound Grab follows a slam hit and Constrict follows successful grapple checks", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.6; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const form = page.getByRole("region", { name: "Flower’s Form", exact: true });
  const plantCombat = page.getByRole("region", { name: "Plant combat", exact: true });
  const grab = button("Grab after shambling mound slam 1");
  const slam = button("Roll Shambling mound slam 1 attack");
  const constrict = page.getByLabel("Shambling mound constrict damage total", { exact: true });
  const condition = combo("Current grapple condition");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-grasping-vine");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("12");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await form.getByRole("combobox", { name: "Plant creature", exact: true }).selectOption("shambling-mound");
  await button("Assume plant form").click();
  await expect(grab).toHaveCount(0);
  await slam.click();
  await expect(grab).toBeEnabled();
  await combo("Plant maneuver target size").selectOption("huge");
  await expect(grab).toBeDisabled();
  await combo("Plant maneuver target size").selectOption("large");
  await plantCombat.getByLabel("Plant maneuver target CMD", { exact: true }).fill("90");
  await grab.click();
  await expect(page.getByLabel("Plant grab total", { exact: true }).locator("..")).toContainText("Grab fails.");
  await expect(constrict).toHaveCount(0);
  await expect(grab).toHaveCount(0);

  await slam.click();
  await plantCombat.getByLabel("Plant maneuver target CMD", { exact: true }).fill("5");
  await grab.click();
  await expect(condition).toHaveValue("grappled");
  await expect(constrict).toHaveCount(1);
  await button("Next round").click();
  await page.locator("summary").filter({ hasText: "Combat maneuvers" }).click();
  await combo("Maneuver").selectOption("grapple");
  await combo("Grapple action").selectOption("maintain");
  await page.getByRole("button", { name: /^Roll grapple maintenance/ }).click();
  await expect(constrict).toHaveCount(2);

  await button("End Flower’s Form").click();
  await expect(condition).toHaveValue("none");
  await expect(slam).toHaveCount(0);
});
