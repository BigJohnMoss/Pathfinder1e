import { expect, test } from "@playwright/test";

test("Name-Keeper retains its primary spirit and learns new spirit magic and daily hexes", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });
  const skill = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");
  const regularHex = combo("Hex level 2");
  const firstHex = combo("Versatile Hex level 6");
  const secondHex = combo("Versatile Hex level 14");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-name-keeper");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("6");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await expect(combo("Spirit Animal level 1")).toHaveCount(0);
  await expect(combo("Wandering Spirit level 4")).toHaveCount(0);
  await regularHex.selectOption("shaman-spirit-hex-flame-curse");
  await firstHex.selectOption("shaman-hex-healing");
  await expect(secondHex).toHaveCount(0);
  await level.fill("14");
  await secondHex.selectOption("shaman-spirit-hex-cinder-dance");

  await tab("Skills");
  for (const name of ["Knowledge (engineering)", "Knowledge (history)", "Linguistics"]) {
    await expect(skill(name)).toContainText("Class skill");
  }
  for (const name of ["Knowledge (nature)", "Knowledge (planes)", "Survival"]) {
    await expect(skill(name).getByText("Class skill", { exact: true })).toHaveCount(0);
  }
  await tab("Actions");
  await expect(button("Use Touch of Flame (standard action)")).toBeEnabled();
  await tab("Spells");
  await expect(cast("Stone Shield")).toBeEnabled();
  await expect(cast("Object Reading")).toBeEnabled();
  await expect(cast("Speak with Dead")).toBeEnabled();
  await expect(cast("Burning Hands")).toHaveCount(0);
  await cast("Stone Shield").click();
  await expect(cast("Stone Shield")).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(firstHex).toHaveValue("shaman-hex-healing");
  await expect(secondHex).toHaveValue("shaman-spirit-hex-cinder-dance");
  await tab("Spells");
  await expect(cast("Stone Shield")).toBeDisabled();
  await button("Refresh day").first().click();
  await expect(cast("Stone Shield")).toBeEnabled();
  await tab("Features");
  await expect(firstHex).toHaveValue("");
  await expect(secondHex).toHaveValue("");
  await expect(regularHex).toHaveValue("shaman-spirit-hex-flame-curse");
});

test("Inherited Wayfinder casts an unprepared shaman spell once per day without a slot", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const openSpells = () => page.getByRole("tab", { name: "Spells", exact: true }).click();
  const search = page.getByLabel("Search spells");
  const cast = button("Cast Bless with Inherited Wayfinder");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-name-keeper");
  await page.getByLabel("Wisdom base score").fill("18");
  await openSpells();
  await search.fill("Bless");
  await expect(button("Cast Bless")).toBeDisabled();
  await cast.click();
  await expect(page.getByLabel("Inherited Wayfinder result")).toContainText(
    "Cast Bless from the inherited wayfinder without preparing it or consuming a spell slot.",
  );
  await expect(cast).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await openSpells();
  await search.fill("Bless");
  await expect(cast).toBeDisabled();
  await button("Refresh day").first().click();
  await expect(cast).toBeEnabled();
});

test("Pathfinders Past grants daily spirit spell lists and tracks its extra slots", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const focus = combo("Pathfinder focus");
  const first = combo("Pathfinders Past spirit 1");
  const second = combo("Pathfinders Past spirit 2");
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-name-keeper");
  await page.getByLabel("Wisdom base score").fill("18");
  await combo("Human +2").selectOption("wisdom");
  await level.fill("4");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await focus.selectOption("spells");
  await expect(first.locator('option[value="shaman-spirit-flame"]')).toHaveCount(0);
  await first.selectOption("shaman-spirit-battle");
  await expect(second).toHaveCount(0);
  await tab("Spells");
  await expect(cast("Stone Shield")).toBeEnabled();
  await expect(cast("Enlarge Person")).toBeEnabled();
  await expect(cast("Burning Hands")).toHaveCount(0);
  await expect(magic.getByText(/^Spirit Magic slots/)).toContainText("1/1 1st-level, 2/2 2nd-level");
  await cast("Fog Cloud").click();
  await cast("Object Reading").click();
  await expect(cast("Fog Cloud")).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(magic.getByText(/^Spirit Magic slots/)).toContainText("0/2 2nd-level");
  await expect(cast("Fog Cloud")).toBeDisabled();
  await level.fill("12");
  await tab("Features");
  await expect(first).toHaveValue("shaman-spirit-battle");
  await expect(second.locator('option[value="shaman-spirit-battle"]')).toHaveCount(0);
  await second.selectOption("shaman-spirit-waves");
  await tab("Spells");
  await expect(cast("Hydraulic Push")).toBeEnabled();
  await expect(magic.getByText(/^Spirit Magic slots/)).toContainText("2/2 6th-level");
  await level.fill("20");
  await expect(magic.getByText(/^Spirit Magic slots/)).toContainText("2/2 1st-level, 0/2 2nd-level");
  await expect(magic.getByText(/^Spirit Magic slots/)).toContainText("2/2 9th-level");
  await button("Refresh day").first().click();
  await expect(cast("Fog Cloud")).toHaveCount(0);
  await expect(cast("Hydraulic Push")).toHaveCount(0);
  await expect(cast("Object Reading")).toBeEnabled();
  await expect(magic.getByText(/^Spirit Magic slots/)).toContainText("1/1 1st-level, 1/1 2nd-level");
  await tab("Features");
  await expect(focus).toHaveValue("");
  await expect(combo("Spirit level 1")).toHaveValue("shaman-spirit-flame");
  await focus.selectOption("spells");
  await expect(first).toHaveValue("");
  await expect(second).toHaveValue("");
});

test("Pathfinders Past Scrolls grants mystery skills and temporary Skill Focus", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const row = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");
  const total = async (name: string) => Number.parseInt(await row(name).locator(".skill-total strong").innerText(), 10);
  const focus = combo("Pathfinder focus");
  const first = combo("Pathfinders Past Skill Focus 1");
  const second = combo("Pathfinders Past Skill Focus 2");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-name-keeper");
  await level.fill("4");
  await tab("Skills");
  await page.getByLabel("Intimidate ranks").fill("1");
  const baseIntimidate = await total("Intimidate");
  const baseEngineering = await total("Knowledge (engineering)");
  await expect(row("Intimidate").getByText("Class skill", { exact: true })).toHaveCount(0);

  await tab("Features");
  await focus.selectOption("scrolls");
  await combo("Pathfinder mystery").selectOption("oracle-mystery-battle");
  await expect(first).toHaveCount(0);
  await tab("Skills");
  await expect(row("Knowledge (engineering)")).toContainText("usable untrained");
  await expect(row("Intimidate").getByText("Class skill", { exact: true })).toBeVisible();
  expect(await total("Intimidate")).toBe(baseIntimidate + 3);
  expect(await total("Knowledge (engineering)")).toBe(baseEngineering + 2);

  await level.fill("12");
  await tab("Features");
  await first.selectOption("Intimidate");
  await expect(second).toHaveCount(0);
  await tab("Skills");
  expect(await total("Intimidate")).toBe(baseIntimidate + 6);
  await level.fill("20");
  await tab("Features");
  await expect(second.locator('option[value="Intimidate"]')).toHaveCount(0);
  await second.selectOption("Knowledge (engineering)");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Skills");
  expect(await total("Intimidate")).toBe(baseIntimidate + 9);
  expect(await total("Knowledge (engineering)")).toBe(baseEngineering + 8);
  await tab("Spells");
  await button("Refresh day").first().click();
  await tab("Skills");
  await expect(row("Knowledge (engineering)")).not.toContainText("usable untrained");
  expect(await total("Intimidate")).toBe(baseIntimidate);
  expect(await total("Knowledge (engineering)")).toBe(baseEngineering);
});

test("Pathfinders Past Swords grants weapon proficiencies and adds a full-attack strike", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const item = (name: string) => page.locator("article").filter({ has: page.getByLabel(`${name} quantity`) });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-name-keeper");
  await level.fill("4");
  await tab("Storage");
  for (const [id, name] of [["handaxe", "Handaxe"], ["kama", "Kama"], ["sai", "Sai"]]) {
    await combo("Equipment catalogue").selectOption(id);
    await item(name).getByRole("checkbox", { name: "Equipped" }).check();
    await expect(item(name)).toContainText("Weapon nonproficiency");
  }
  await tab("Features");
  await combo("Pathfinder focus").selectOption("swords");
  await combo("Pathfinder exotic weapon").selectOption("kama");
  await tab("Storage");
  await expect(item("Handaxe")).not.toContainText("Weapon nonproficiency");
  await expect(item("Kama")).not.toContainText("Weapon nonproficiency");
  await expect(item("Sai")).toContainText("Weapon nonproficiency");

  await tab("Actions");
  await page.getByText("Single-weapon full attack", { exact: true }).click();
  await combo("Full attack weapon").selectOption("handaxe");
  await expect(button("Roll full attack strike 1 of 2")).toHaveCount(0);
  await level.fill("12");
  await expect(button("Roll full attack strike 1 of 3")).toBeEnabled();
  const speed = page.getByLabel("Weapon has the Speed ability", { exact: true });
  await speed.check();
  await expect(button("Roll full attack strike 1 of 3")).toBeEnabled();
  await button("Apply Haste").click();
  await expect(button("Roll full attack strike 1 of 4")).toBeEnabled();
  await expect(button("Roll full attack strike 1 of 5")).toHaveCount(0);
  await speed.uncheck();
  await expect(button("Roll full attack strike 1 of 4")).toBeEnabled();

  await tab("Spells");
  await button("Refresh day").first().click();
  await tab("Storage");
  await expect(item("Handaxe")).toContainText("Weapon nonproficiency");
  await expect(item("Kama")).toContainText("Weapon nonproficiency");
});

test("Pathfinders Past Swords grants eligible temporary combat feats at level 20", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const first = combo("Pathfinders Past combat feat 1");
  const second = combo("Pathfinders Past combat feat 2");
  const option = (parent: typeof first, id: string) => parent.locator(`option[value="${id}"]`);

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-name-keeper");
  await page.getByLabel("Strength base score").fill("14");
  await level.fill("19");
  await tab("Features");
  await combo("Pathfinder focus").selectOption("swords");
  await expect(first).toHaveCount(0);
  await level.fill("20");
  await expect(option(first, "toughness")).toHaveCount(0);
  await expect(option(second, "cleave")).toHaveCount(0);
  await first.selectOption("power-attack");
  await second.selectOption("cleave");
  await expect(option(second, "power-attack")).toHaveCount(0);
  await expect(first).toHaveValue("power-attack");
  await expect(second).toHaveValue("cleave");

  await tab("Storage");
  await combo("Equipment catalogue").selectOption("handaxe");
  const handaxe = page.locator("article").filter({ has: page.getByLabel("Handaxe quantity", { exact: true }) });
  await handaxe.getByRole("checkbox", { name: "Equipped" }).check();
  const attack = async () => Number((await handaxe.innerText()).match(/Attack (\+\d+)/)?.[1]);
  const startingAttack = await attack();
  expect(startingAttack).toBeGreaterThan(0);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(first).toHaveValue("power-attack");
  await expect(second).toHaveValue("cleave");
  await first.selectOption("weapon-focus");
  await expect(second).toHaveValue("");
  const weapon = page.getByRole("textbox", { name: "Combat feat 1 Weapon", exact: true });
  await weapon.fill("Handaxe");
  await weapon.blur();
  await second.selectOption("improved-initiative");
  await tab("Storage");
  await expect.poll(attack).toBe(startingAttack + 1);
  await tab("Spells");
  await button("Refresh day").first().click();
  await tab("Features");
  await expect(first).toHaveCount(0);
  await combo("Pathfinder focus").selectOption("swords");
  await expect(first).toHaveValue("");
  await expect(second).toHaveValue("");
});

test("Shaman spells require concentration when an Inherited Wayfinder is unavailable", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const held = page.getByRole("checkbox", { name: "Wayfinder is worn or held", exact: true });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const result = page.getByLabel("Inherited Wayfinder concentration result", { exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-name-keeper");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  await expect(held).toBeChecked();
  await held.uncheck();
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Bless");
  await expect(button("Cast Bless with Inherited Wayfinder")).toHaveCount(0);
  await button("Add Bless").click();
  await page.evaluate(() => { Math.random = () => 0; });
  await button("Cast Bless").last().click();
  await expect(result.filter({ hasText: "Bless" })).toContainText("DC 21 · Spell lost");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await magic.getByRole("button", { name: "Cast Stone Shield", exact: true }).click();
  await expect(magic.getByLabel("Inherited Wayfinder concentration result")).toContainText("DC 21 · Success");
  await expect(magic.getByRole("button", { name: "Cast Stone Shield", exact: true })).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(held).not.toBeChecked();
  await held.check();
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Bless");
  await expect(button("Cast Bless with Inherited Wayfinder")).toBeEnabled();
  await expect(result).toHaveCount(0);
});
