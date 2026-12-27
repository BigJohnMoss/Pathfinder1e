import { expect, test, type Page } from "@playwright/test";

async function refreshSpeakerDay(page: Page) {
  const contemplation = page.getByRole("region", { name: "Daily contemplation", exact: true });
  const time = contemplation.getByLabel("Contemplation start time", { exact: true });
  if (!await time.inputValue()) await time.fill("06:30");
  await contemplation.getByLabel("Completed the daily hour of contemplation").check();
  await page.getByRole("button", { name: "Refresh day", exact: true }).click();
}

test("Speaker for the Past keeps its primary spirit and prepares mystery spells", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const skill = (name: string) => page.getByLabel(`${name} ranks`, { exact: true }).locator("../..");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("5");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await expect(combo("Spirit Animal level 1")).toHaveCount(0);
  await expect(combo("Wandering Spirit level 4")).toHaveCount(0);
  await combo("Hex level 2").selectOption("shaman-hex-healing");
  await expect(combo("Hex level 4")).toBeVisible();
  await tab("Skills");
  for (const name of ["Linguistics", "Knowledge (history)", "Knowledge (local)", "Perception", "Use Magic Device"]) {
    await expect(skill(name)).toContainText("Class skill");
  }
  await tab("Spells");
  const search = page.getByLabel("Search spells");
  for (const name of ["Unseen Servant", "Memory Lapse", "Sands of Time"]) {
    await search.fill(name);
    await button(`Add ${name}`).click();
    await expect(page.getByLabel(`${name} prepared`, { exact: true })).toHaveText("1");
  }
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  await expect(magic.getByRole("button", { name: "Cast Burning Hands", exact: true })).toBeEnabled();
  await expect(magic.getByRole("button", { name: "Cast Memory Lapse", exact: true })).toHaveCount(0);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await search.fill("Sands of Time");
  await expect(page.getByLabel("Sands of Time prepared", { exact: true })).toHaveText("1");
});

test("Speaker for the Past chooses distinct revelations at their acquisition levels", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const slot = (number: number) => combo(`Revelation of the Past level ${number}`);
  const choice = (number: number, id: string) => slot(number).locator(`option[value="speaker-revelation-${id}"]`);
  const time = page.getByLabel("Contemplation start time", { exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await level.fill("4");
  await tab("Features");
  await time.fill("21:30");
  await expect(slot(6)).toHaveCount(0);
  await expect(choice(4, "time-flicker")).toHaveCount(1);
  await expect(choice(4, "time-sight")).toHaveCount(0);
  await slot(4).selectOption("speaker-revelation-temporal-celerity");
  await level.fill("12");
  await expect(choice(6, "temporal-celerity")).toHaveCount(0);
  await expect(choice(6, "speed-or-slow-time")).toHaveCount(0);
  await expect(choice(4, "time-sight")).toHaveCount(0);
  await slot(6).selectOption("speaker-revelation-blood-of-heroes");
  await slot(12).selectOption("speaker-revelation-time-sight");
  await level.fill("20");
  await slot(14).selectOption("speaker-revelation-spirit-of-the-warrior");
  await slot(20).selectOption("speaker-revelation-speed-or-slow-time");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(time).toHaveValue("21:30");
  await expect(slot(4)).toHaveValue("speaker-revelation-temporal-celerity");
  await expect(slot(6)).toHaveValue("speaker-revelation-blood-of-heroes");
  await expect(slot(12)).toHaveValue("speaker-revelation-time-sight");
  await expect(slot(14)).toHaveValue("speaker-revelation-spirit-of-the-warrior");
  await expect(slot(20)).toHaveValue("speaker-revelation-speed-or-slow-time");
});

test("Speaker for the Past spends shared time magic and passenger distance", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const speed = page.getByRole("region", { name: "Speed or Slow Time", exact: true });
  const hop = page.getByRole("region", { name: "Time Hop", exact: true });
  const distance = hop.getByLabel("Teleport distance (ft.)");
  const passengers = hop.getByLabel("Willing passengers");
  const inSight = hop.getByLabel("Destination is in sight");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("14");
  await tab("Features");
  await combo("Revelation of the Past level 12").selectOption("speaker-revelation-speed-or-slow-time");
  await combo("Revelation of the Past level 14").selectOption("speaker-revelation-time-hop");
  await tab("Actions");
  await expect(speed).toContainText("2 of 2 uses remaining");
  await expect(speed).toContainText("Slow: Will DC 17");
  await button("Use Haste").click();
  await expect(speed).toContainText("1 of 2 uses remaining");
  await expect(speed.getByLabel("Speed or Slow Time result")).toHaveText("Used Haste for 14 rounds.");
  await expect(page.getByLabel("Land speed calculation")).toContainText("Haste");
  await button("Use Slow").click();
  await expect(speed.getByLabel("Speed or Slow Time result")).toHaveText("Used Slow for 14 rounds at Will DC 17 (spell resistance applies).");
  await expect(button("Use Haste")).toBeDisabled();
  await expect(button("Use Slow")).toBeDisabled();

  await expect(hop).toContainText("140 of 140 ft. remaining");
  await distance.fill("21");
  await passengers.fill("2");
  await inSight.check();
  await expect(button("Use Time Hop")).toBeDisabled();
  await distance.fill("50");
  await expect(button("Use Time Hop")).toBeDisabled();
  await distance.fill("20");
  await button("Use Time Hop").click();
  await expect(hop).toContainText("80 of 140 ft. remaining");
  await expect(hop.getByLabel("Time Hop result")).toHaveText("Teleported 20 ft. with 2 willing passengers. Spent 60 ft.");
  await expect(inSight).not.toBeChecked();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(speed).toContainText("0 of 2 uses remaining");
  await expect(page.getByLabel("Land speed calculation")).toContainText("Haste");
  await expect(hop).toContainText("80 of 140 ft. remaining");
  await level.fill("17");
  await expect(speed).toContainText("1 of 3 uses remaining");
  await tab("Spells");
  await refreshSpeakerDay(page);
  await tab("Actions");
  await expect(speed).toContainText("3 of 3 uses remaining");
  await expect(hop).toContainText("170 of 170 ft. remaining");
});

test("Temporal Celerity lets the shaman choose which initiative roll to keep", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const initiative = page.getByRole("button", { name: /^Initiative roll, modifier/ });
  const choices = page.getByRole("group", { name: "Choose an initiative result", exact: true });
  const surprise = page.getByText("Temporal Celerity lets you act in the surprise round.", { exact: false });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Dexterity base score").fill("10");
  await level.fill("4");
  await tab("Actions");
  await initiative.click();
  await expect(choices).toHaveCount(0);
  await button("Clear rolls").click();
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-temporal-celerity");
  await tab("Actions");
  await expect(surprise).toHaveCount(0);
  await page.evaluate(() => {
    const dice = [0.1, 0.5];
    Math.random = () => dice.shift() ?? 0;
  });
  await initiative.click();
  await expect(initiative).toBeDisabled();
  await expect(choices.getByRole("button")).toHaveCount(2);
  await button("Keep roll 1 (3 on d20, total 3)").click();
  await expect(page.getByLabel("Initiative total")).toHaveText("3");
  await expect(page.getByText("Temporal Celerity · Kept 3", { exact: true })).toBeVisible();

  await level.fill("7");
  await expect(surprise).toContainText("act last in that round");
  await level.fill("11");
  await page.evaluate(() => {
    const dice = [0.1, 0.5, 0.8];
    Math.random = () => dice.shift() ?? 0;
  });
  await initiative.click();
  await expect(choices.getByRole("button")).toHaveCount(3);
  await button("Keep roll 3 (17 on d20, total 17)").click();
  await expect(page.getByLabel("Initiative total").first()).toHaveText("17");
});

test("Ancestor consultations track daily rounds, trance uses, and level scaling", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const voice = page.getByRole("region", { name: "Voice of the Grave", exact: true });
  const wisdom = page.getByRole("region", { name: "Wisdom of the Ancestors", exact: true });
  const consult = button("Consult the ancestors");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await level.fill("4");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-wisdom-of-the-ancestors");
  await tab("Actions");
  await expect(wisdom).toContainText("Augury (80% effective)");
  await level.fill("5");
  await expect(wisdom).toContainText("Divination (90% effective)");
  await expect(consult).toBeDisabled();
  await wisdom.getByLabel("Completed an uninterrupted 10-minute trance").check();
  await consult.click();
  await expect(wisdom.getByLabel("Wisdom of the Ancestors result")).toContainText("Divination (90% effective)");
  await expect(consult).toBeDisabled();

  await level.fill("6");
  await tab("Features");
  await combo("Revelation of the Past level 6").selectOption("speaker-revelation-voice-of-the-grave");
  await tab("Actions");
  await expect(voice).toContainText("takes a −2 penalty");
  await expect(button("Use Voice of the Grave")).toBeDisabled();
  await voice.getByLabel("Corpse", { exact: true }).fill("Captain Ilena");
  await voice.getByLabel("Conversation rounds").fill("7");
  await expect(button("Use Voice of the Grave")).toBeDisabled();
  await voice.getByLabel("Conversation rounds").fill("2");
  await button("Use Voice of the Grave").click();
  await expect(voice).toContainText("4 of 6 rounds remaining");
  await expect(button("Remove Voice of the Grave · Captain Ilena")).toBeVisible();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(voice).toContainText("4 of 6 rounds remaining");
  await expect(wisdom).toContainText("0 of 1 uses remaining");
  await button("Next round").click();
  await button("Next round").click();
  await expect(button("Remove Voice of the Grave · Captain Ilena")).toHaveCount(0);
  await level.fill("15");
  await expect(voice).toContainText("takes a −6 penalty");
  await expect(wisdom).toContainText("Commune");
  await tab("Spells");
  await refreshSpeakerDay(page);
  await tab("Actions");
  await expect(voice).toContainText("15 of 15 rounds remaining");
  await expect(wisdom).toContainText("1 of 1 uses remaining");
});

test("Time Flicker shares Blur minutes with Blink rounds and resolves blink checks", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const flicker = page.getByRole("region", { name: "Time Flicker", exact: true });
  const form = combo("Time Flicker form");
  const duration = flicker.getByLabel("Time Flicker duration");
  const check = flicker.getByRole("group", { name: "Blink check", exact: true });
  const see = check.getByLabel("Attacker can see invisible creatures");
  const strike = check.getByLabel("Attack or spell can affect ethereal creatures");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await level.fill("4");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-time-flicker");
  await tab("Actions");
  await expect(form).toHaveCount(0);
  await flicker.getByLabel("Blur minutes").fill("2");
  await button("Activate Time Flicker").click();
  await expect(flicker).toContainText("2 of 4 minutes remaining");
  await expect(duration).toContainText("Blur · 20 rounds remaining");

  await level.fill("7");
  await form.selectOption("blink");
  await flicker.getByLabel("Blink rounds").fill("2");
  await button("Activate Time Flicker").click();
  await expect(flicker).toContainText("3 of 7 minutes remaining");
  await expect(duration).toContainText("Blink · 2 rounds remaining");
  await expect(check).toContainText("50% miss chance");
  await see.check();
  await expect(check).toContainText("20% miss chance");
  await strike.check();
  await button("Resolve Blink check").click();
  await expect(check.getByLabel("Blink check result")).toHaveText("No miss chance from Blink.");
  await combo("Attack or spell").selectOption("incomingSpell");
  await strike.uncheck();
  await expect(check).toContainText("50% miss chance");
  await combo("Attack or spell").selectOption("ownSpell");
  await page.evaluate(() => { Math.random = () => 0; });
  await button("Resolve Blink check").click();
  await expect(check.getByLabel("Blink check result")).toContainText("The spell originates on the Ethereal Plane");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(flicker).toContainText("3 of 7 minutes remaining");
  await expect(duration).toContainText("Blink · 2 rounds remaining");
  await button("Next round").click();
  await button("Next round").click();
  await expect(check).toHaveCount(0);
  await tab("Spells");
  await refreshSpeakerDay(page);
  await tab("Actions");
  await expect(flicker).toContainText("7 of 7 minutes remaining");
});

test("Storm of Souls shares one burst across standard and undead target saves", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const storm = page.getByRole("region", { name: "Storm of Souls", exact: true });
  const summon = button("Summon Storm of Souls");
  const save = button("Roll Storm of Souls target save");
  const result = storm.getByLabel("Storm of Souls save result", { exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("13");
  await tab("Features");
  await combo("Revelation of the Past level 12").selectOption("speaker-revelation-storm-of-souls");
  await tab("Actions");
  await expect(storm).toContainText("2 of 2 uses remaining");
  await expect(storm).toContainText("6d8 damage (13d8 against undead) · Fortitude DC 20 for half");
  await page.evaluate(() => { Math.random = () => 0; });
  await summon.click();
  await expect(storm).toContainText("1 of 2 uses remaining");
  await expect(storm.getByLabel("Storm of Souls damage")).toHaveText("Rolled 6 damage (13 against undead). Fortitude DC 20 for half.");
  await storm.getByLabel("Target Fortitude modifier").fill("100");
  await save.click();
  await expect(result).toHaveText("Fortitude 101 vs. DC 20. Failed. 6 damage.");
  await storm.getByLabel("Target is undead").check();
  await page.evaluate(() => { Math.random = () => 0.99; });
  await storm.getByLabel("Target Fortitude modifier").fill("-10");
  await save.click();
  await expect(result).toHaveText("Fortitude 10 vs. DC 20. Saved. 6 damage.");
  await expect(storm).toContainText("1 of 2 uses remaining");

  await summon.click();
  await expect(summon).toBeDisabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(storm).toContainText("0 of 2 uses remaining");
  await level.fill("15");
  await expect(storm).toContainText("1 of 3 uses remaining");
  await level.fill("19");
  await expect(storm).toContainText("2 of 4 uses remaining");
});

test("Phantom Touch and Erase from Time resolve touch attacks and timed conditions", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const phantom = page.getByRole("region", { name: "Phantom Touch", exact: true });
  const erase = page.getByRole("region", { name: "Erase from Time", exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("6");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-phantom-touch");
  await combo("Revelation of the Past level 6").selectOption("speaker-revelation-erase-from-time");
  await tab("Actions");
  await expect(phantom).toContainText("7 of 7 uses remaining");
  await expect(erase).toContainText("1 of 1 uses remaining");
  await phantom.getByLabel("Target name").fill("Gnome guard");
  await expect(button("Use Phantom Touch")).toBeDisabled();
  await phantom.getByLabel("The target is living and can be shaken").check();
  await page.evaluate(() => { Math.random = () => 0.99; });
  await button("Use Phantom Touch").click();
  await expect(phantom.getByLabel("Phantom Touch result")).toContainText("Gnome guard is shaken for 3 rounds.");
  await expect(phantom).toContainText("6 of 7 uses remaining");

  await erase.getByLabel("Target name").fill("Ogre scout");
  await erase.getByLabel("The target can be affected by this Fortitude effect").check();
  await page.evaluate(() => { Math.random = () => 0; });
  await button("Use Erase from Time").click();
  await expect(erase.getByLabel("Erase from Time result")).toContainText("Miss.");
  await expect(button("Use Erase from Time")).toBeDisabled();

  await level.fill("11");
  await expect(erase).toContainText("1 of 2 uses remaining");
  await expect(erase.getByLabel(/^Target Fortitude modifier/)).toBeVisible();
  await page.evaluate(() => {
    const dice = [0.99, 0];
    Math.random = () => dice.shift() ?? 0;
  });
  await button("Use Erase from Time").click();
  await expect(erase.getByLabel("Erase from Time result")).toContainText("Fortitude 1 vs. DC 19. Ogre scout is erased from time for 5 rounds.");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(button("Remove Shaken · Gnome guard")).toBeVisible();
  await expect(button("Remove Erased from time · Ogre scout")).toBeVisible();
  await expect(phantom).toContainText("6 of 7 uses remaining");
  await expect(erase).toContainText("0 of 2 uses remaining");
});

test("Spirit Shield applies typed armor and adds ranged protection at level 13", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const shield = page.getByRole("region", { name: "Spirit Shield", exact: true });
  const ac = page.locator(".combat-panel").getByText("AC / touch / flat-footed").locator("..").locator("dd");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Dexterity base score").fill("10");
  await level.fill("4");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-spirit-shield");
  await tab("Actions");
  await button("Activate Spirit Shield for 1 hour").click();
  await expect(shield).toContainText("3 of 4 hours remaining");
  await expect(button("Roll Spirit Shield miss chance")).toHaveCount(0);
  await tab("Basic info");
  await expect(ac).toHaveText("14 / 10 / 14");

  await tab("Storage");
  await combo("Equipment catalogue").selectOption("chain-shirt");
  await page.locator("article").filter({ hasText: "Chain shirt" }).getByRole("checkbox", { name: "Equipped" }).check();
  await combo("Equipment catalogue").selectOption("heavy-wooden-shield");
  await page.locator("article").filter({ hasText: "Heavy wooden shield" }).getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Basic info");
  await expect(ac).toHaveText("16 / 10 / 16");

  await level.fill("13");
  await expect(ac).toHaveText("20 / 10 / 20");
  await tab("Actions");
  await page.evaluate(() => { Math.random = () => 0; });
  await button("Roll Spirit Shield miss chance").click();
  await expect(shield.getByLabel("Spirit Shield miss result")).toContainText("The shield deflects the attack");
  await button("Extend Spirit Shield by 1 hour").click();
  await expect(shield.getByLabel("Spirit Shield duration")).toHaveText("1200 rounds remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(shield).toContainText("11 of 13 hours remaining");
  await button("Advance Spirit Shield by 1 hour").click();
  await expect(shield.getByLabel("Spirit Shield duration")).toHaveText("600 rounds remaining");
  await button("Advance Spirit Shield by 1 hour").click();
  await expect(button("Roll Spirit Shield miss chance")).toHaveCount(0);
  await tab("Basic info");
  await expect(ac).toHaveText("16 / 10 / 16");
});

test("Knowledge of the Ages retries a recent Knowledge check with Wisdom insight", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const ages = page.getByRole("group", { name: "Knowledge of the Ages", exact: true });
  const choices = combo("Knowledge check to retry");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("14");
  await page.getByLabel("Intelligence base score").fill("10");
  await level.fill("4");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-knowledge-of-the-ages");
  await tab("Actions");
  await expect(ages).toContainText("2 of 2 retries remaining · +2 insight");
  await page.getByRole("button", { name: /^Fortitude roll, modifier/ }).click();
  await expect(choices).toHaveCount(0);
  await page.evaluate(() => { Math.random = () => 0; });
  await combo("Skill to roll").selectOption("Knowledge (history)");
  await button("Roll selected skill").click();
  const originalTotal = Number(await page.getByLabel("Knowledge (history) total", { exact: true }).textContent());
  await expect(choices.locator("option")).toHaveText(`Knowledge (history) · ${originalTotal} · round 1`);
  await page.evaluate(() => { Math.random = () => 0.49; });
  await button("Retry Knowledge check").click();
  await expect(page.getByLabel("Knowledge (history) retry total", { exact: true })).toHaveText(String(originalTotal + 11));
  await expect(ages).toContainText("1 of 2 retries remaining");

  for (let round = 0; round < 10; round += 1) await button("Next round").click();
  await expect(choices).toBeVisible();
  await button("Next round").click();
  await expect(choices).toHaveCount(0);
  await button("Roll selected skill").click();
  await expect(choices).toBeVisible();
  await button("Reset rounds").click();
  await expect(choices).toHaveCount(0);

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(ages).toContainText("1 of 2 retries remaining");
  await tab("Spells");
  await refreshSpeakerDay(page);
  await tab("Actions");
  await expect(ages).toContainText("2 of 2 retries remaining");
});

test("Aging Touch ages living creatures and sunders a held item against CMD", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const aging = page.getByRole("region", { name: "Aging Touch", exact: true });
  const target = combo("Aging Touch target");
  const use = button("Use Aging Touch");
  const result = aging.getByLabel("Aging Touch result", { exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await level.fill("9");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-aging-touch");
  await tab("Actions");
  await expect(aging).toContainText("2 of 2 uses remaining");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await use.click();
  await expect(result).toContainText("4 Strength damage.");

  await level.fill("10");
  await expect(aging).toContainText("2 of 3 uses remaining");
  await target.selectOption("construct");
  await page.evaluate(() => {
    const dice = [0.99];
    Math.random = () => dice.shift() ?? 0;
  });
  await use.click();
  await expect(result).toContainText("10 damage.");

  await target.selectOption("held");
  await aging.getByLabel("Holder CMD", { exact: true }).fill("30");
  await aging.getByLabel("Object hardness", { exact: true }).fill("7");
  await page.evaluate(() => {
    const dice = [0.99];
    Math.random = () => dice.shift() ?? 0;
  });
  await use.click();
  await expect(result).toContainText("vs. CMD 30. 3 damage after hardness 7 (rolled 10).");
  await expect(use).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(aging).toContainText("0 of 3 uses remaining");
  await level.fill("15");
  await expect(aging).toContainText("1 of 4 uses remaining");
});

test("Blood of Heroes raises attacks and damage and adds a fear-only Will save", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const blood = page.getByRole("region", { name: "Blood of Heroes", exact: true });
  const attack = page.getByRole("button", { name: /^Roll Unarmed strike attack$/i });
  const damage = page.getByRole("button", { name: /^Roll Unarmed strike damage$/i });
  const attackTotal = page.getByLabel(/^Unarmed strike attack total$/i).first();
  const damageTotal = page.getByLabel(/^Unarmed strike damage total$/i).first();
  const will = page.getByRole("button", { name: /^Will roll, modifier/ });
  const fear = page.getByRole("button", { name: /^Will save against fear \(Blood of Heroes\) roll/ });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("14");
  await level.fill("14");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-blood-of-heroes");
  await tab("Actions");
  await expect(blood).toContainText("3 of 3 uses remaining");
  await expect(fear).toHaveCount(0);
  await page.evaluate(() => { Math.random = () => 0.49; });
  await attack.click();
  const originalAttack = Number(await attackTotal.textContent());
  await damage.click();
  const originalDamage = Number(await damageTotal.textContent());
  await will.click();
  const originalWill = Number(await page.getByLabel("Will save total", { exact: true }).first().textContent());

  await button("Use Blood of Heroes").click();
  await expect(blood.getByLabel("Blood of Heroes duration")).toHaveText("2 rounds remaining");
  await expect(blood).toContainText("2 of 3 uses remaining");
  await attack.click();
  await expect(attackTotal).toHaveText(String(originalAttack + 3));
  await damage.click();
  await expect(damageTotal).toHaveText(String(originalDamage + 3));
  await will.click();
  await expect(page.getByLabel("Will save total", { exact: true }).first()).toHaveText(String(originalWill));
  await fear.click();
  await expect(page.getByLabel("Will save against fear (Blood of Heroes) total", { exact: true })).toHaveText(String(originalWill + 3));

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(blood).toContainText("2 of 3 uses remaining");
  await expect(fear).toBeVisible();
  await button("Next round").click();
  await button("Next round").click();
  await expect(fear).toHaveCount(0);
});

test("Ancestral Weapon adds a proficient attack and vanishes after one round out of hand", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const weapon = page.getByRole("region", { name: "Ancestral Weapon", exact: true });
  const ancestralAttack = page.getByRole("button", { name: /^Roll Ancestral Greatsword(?: \+\d+)? attack$/i });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await level.fill("4");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-ancestral-weapon");
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("greatsword");
  await page.locator("article").filter({ hasText: "Greatsword" }).getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Actions");
  await page.evaluate(() => { Math.random = () => 0.49; });
  await button("Roll Greatsword attack").click();
  const ordinaryAttack = Number(await page.getByLabel("Greatsword attack total", { exact: true }).textContent());
  await expect(weapon).toContainText("Masterwork");
  await combo("Summoned weapon").selectOption("greatsword");
  await weapon.getByLabel("Ancestral Weapon minutes").fill("2");
  await button("Summon ancestral weapon").click();
  await expect(weapon).toContainText("2 of 4 minutes remaining");
  await ancestralAttack.click();
  await expect(page.getByLabel(/^Ancestral Greatsword attack total$/i)).toHaveText(String(ordinaryAttack + 5));

  await level.fill("11");
  await expect(weapon).toContainText("+1 enhancement · Ghost touch");
  await level.fill("19");
  await expect(weapon).toContainText("+3 enhancement · Ghost touch");
  await button("Release ancestral weapon").click();
  await expect(ancestralAttack).toHaveCount(0);
  await button("Retrieve ancestral weapon").click();
  await expect(ancestralAttack).toBeVisible();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(weapon).toContainText("17 of 19 minutes remaining");
  await expect(weapon.getByLabel("Ancestral Weapon duration")).toContainText("20 rounds remaining");
  await expect(ancestralAttack).toBeVisible();
  await button("Release ancestral weapon").click();
  await button("Next round").click();
  await expect(button("Retrieve ancestral weapon")).toHaveCount(0);
  await expect(weapon.getByLabel("Ancestral Weapon duration")).toHaveCount(0);
});

test("Spirit Walk restricts attacks and spellcasting until the timed form ends", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const walk = page.getByRole("region", { name: "Spirit Walk", exact: true });
  const unarmed = button("Roll Unarmed strike attack");
  const cast = button("Quick cast Bless");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("12");
  await tab("Features");
  await combo("Revelation of the Past level 12").selectOption("speaker-revelation-spirit-walk");
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Bless");
  await button("Add Bless").click();
  await expect(cast).toBeEnabled();

  await tab("Actions");
  await expect(unarmed).toBeVisible();
  await expect(walk).toContainText("1 of 1 uses remaining");
  await button("Enter Spirit Walk").click();
  await expect(walk.getByLabel("Spirit Walk duration")).toHaveText("12 rounds remaining");
  await expect(unarmed).toHaveCount(0);
  await tab("Spells");
  await expect(cast).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(walk).toContainText("0 of 1 uses remaining");
  await expect(unarmed).toHaveCount(0);
  await button("Next round").click();
  await expect(walk.getByLabel("Spirit Walk duration")).toHaveText("11 rounds remaining");
  await button("End Spirit Walk (standard action)").click();
  await expect(unarmed).toBeVisible();
  await tab("Spells");
  await page.getByLabel("Search spells").fill("Bless");
  await expect(cast).toBeEnabled();

  await level.fill("15");
  await tab("Actions");
  await expect(walk).toContainText("1 of 2 uses remaining");
  await button("Enter Spirit Walk").click();
  await expect(walk.getByLabel("Spirit Walk duration")).toHaveText("15 rounds remaining");
});

test("Sacred Council spends one roll and Momentary Glimpse waits a round", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const council = page.getByRole("region", { name: "Sacred Council", exact: true });
  const glimpse = page.getByRole("region", { name: "Momentary Glimpse", exact: true });
  const choices = glimpse.getByRole("group", { name: "Apply Momentary Glimpse" });
  const will = page.getByRole("button", { name: /^Will roll, modifier/ });
  const willTotal = page.getByLabel("Will save total", { exact: true }).first();
  const skillTotal = page.getByLabel("Perception total", { exact: true }).first();
  const ac = page.locator(".combat-panel").getByText("AC / touch / flat-footed").locator("..").locator("dd");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("14");
  await page.getByLabel("Dexterity base score").fill("10");
  await level.fill("6");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-sacred-council");
  await combo("Revelation of the Past level 6").selectOption("speaker-revelation-momentary-glimpse");
  await tab("Actions");
  await page.evaluate(() => { Math.random = () => 0.49; });
  await will.click();
  const baselineWill = Number(await willTotal.textContent());

  await button("Call on Sacred Council").click();
  await expect(council).toContainText("1 of 2 uses remaining");
  await button("Apply Sacred Council to the next roll").click();
  await page.getByLabel("Custom dice count").fill("2");
  await combo("Custom die sides").selectOption("20");
  await button("Roll custom dice").click();
  await expect(button("Hold Sacred Council bonus")).toBeVisible();
  await will.click();
  await expect(willTotal).toHaveText(String(baselineWill + 2));
  await will.click();
  await expect(willTotal).toHaveText(String(baselineWill));

  await button("Activate Momentary Glimpse").click();
  await expect(choices).toHaveCount(0);
  await expect(glimpse).toContainText("The insight becomes available next round.");
  await button("Next round").click();
  await choices.getByRole("button", { name: "Armor Class", exact: true }).click();
  await tab("Basic info");
  await expect(ac).toHaveText("12 / 12 / 12");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  const headerArmor = page.getByText("Armor class", { exact: true }).locator("..").locator("strong");
  await expect(headerArmor).toHaveText("12");
  await tab("Actions");
  await expect(glimpse).toContainText("1 of 2 uses remaining");
  await button("Next round").click();
  await tab("Basic info");
  await expect(headerArmor).toHaveText("10");

  await tab("Actions");
  await page.evaluate(() => { Math.random = () => 0.49; });
  await combo("Skill to roll").selectOption("Perception");
  await button("Roll selected skill").click();
  const baselineSkill = Number(await skillTotal.textContent());
  await button("Activate Momentary Glimpse").click();
  await button("Next round").click();
  await choices.getByRole("button", { name: "Skill check", exact: true }).click();
  await will.click();
  await expect(willTotal).toHaveText(String(baselineWill));
  await button("Roll selected skill").click();
  await expect(skillTotal).toHaveText(String(baselineSkill + 2));
  await button("Roll selected skill").click();
  await expect(skillTotal).toHaveText(String(baselineSkill));
});

test("Spirit of the Warrior changes combat BAB, physical scores, and the chosen weapon", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const warrior = page.getByRole("region", { name: "Spirit of the Warrior", exact: true });
  const baseAttack = page.getByText("Base attack", { exact: true }).locator("..").locator("strong");
  const armor = page.getByText("Armor class", { exact: true }).locator("..").locator("strong");
  const greatsword = page.getByRole("region", { name: "Equipped attacks" }).locator("article").filter({ hasText: "Greatsword" });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  for (const ability of ["Strength", "Dexterity", "Constitution"]) await page.getByLabel(`${ability} base score`).fill("10");
  await level.fill("12");
  await tab("Features");
  await combo("Revelation of the Past level 12").selectOption("speaker-revelation-spirit-of-the-warrior");
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("greatsword");
  await page.locator("article").filter({ hasText: "Greatsword" }).getByRole("checkbox", { name: "Equipped" }).check();

  await tab("Actions");
  await expect(baseAttack).toHaveText("+9");
  await expect(armor).toHaveText("10");
  const originalStats = /Attack ([+-]\d+) · Damage 2d6(?:\s+([+-]\d+))?/.exec(await greatsword.textContent() ?? "");
  expect(originalStats).not.toBeNull();
  const ordinaryAttack = Number(originalStats?.[1]);
  const ordinaryDamage = Number(originalStats?.[2] ?? 0);
  await expect(greatsword).toContainText("Critical 19–20/×2");
  await expect(warrior).toContainText("6 of 6 rounds remaining");
  await combo("Spirit of the Warrior weapon").selectOption("greatsword");
  await warrior.getByLabel("Possession rounds").fill("2");
  await button("Channel Spirit of the Warrior").click();
  await expect(warrior).toContainText("4 of 6 rounds remaining");
  await expect(baseAttack).toHaveText("+12");
  await expect(armor).toHaveText("16");
  await expect(greatsword).toContainText(`Attack +${ordinaryAttack + 5} · Damage 2d6 +${ordinaryDamage + 3}`);
  await expect(greatsword).toContainText("Critical 17–20/×2");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(warrior.getByLabel("Spirit of the Warrior duration")).toContainText("2 rounds remaining");
  await expect(greatsword).toContainText("Critical 17–20/×2");
  await button("Next round").click();
  await button("Next round").click();
  await expect(baseAttack).toHaveText("+9");
  await expect(armor).toHaveText("10");
  await expect(greatsword).toContainText("Critical 19–20/×2");
});

test("Rewind Time conceals the original die and forces the replacement result", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const rewind = page.getByRole("group", { name: "Rewind Time", exact: true });
  const arm = button("Conceal next d20 roll");
  const keep = button("Keep and reveal roll");
  const replace = button("Rewind and reveal new roll");
  const will = page.getByRole("button", { name: /^Will roll, modifier/ });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await level.fill("12");
  await tab("Features");
  await combo("Revelation of the Past level 12").selectOption("speaker-revelation-rewind-time");
  await tab("Actions");
  await expect(rewind).toContainText("2 of 2 daily rerolls remaining");
  await arm.click();
  await page.evaluate(() => { Math.random = () => 0.99; });
  await will.click();
  await expect(rewind.getByLabel("Concealed roll")).toHaveText("Will save is concealed.");
  await expect(page.getByLabel("Will save total", { exact: true })).toHaveCount(0);
  await expect(button("Next round")).toBeDisabled();
  await page.evaluate(() => { Math.random = () => 0; });
  await replace.click();
  await expect(page.getByLabel("Will save total", { exact: true }).locator("..")).toContainText("dice [1] · natural 1");
  await expect(rewind).toContainText("1 of 2 daily rerolls remaining");

  await arm.click();
  await page.evaluate(() => { Math.random = () => 0.49; });
  await page.getByLabel("Custom dice count").fill("1");
  await combo("Custom die sides").selectOption("20");
  await button("Roll custom dice").click();
  await expect(page.getByLabel("Custom roll total", { exact: true })).toHaveCount(0);
  await keep.click();
  await expect(page.getByLabel("Custom roll total", { exact: true })).toHaveText("10");
  await expect(rewind).toContainText("1 of 2 daily rerolls remaining");

  await arm.click();
  await page.evaluate(() => { Math.random = () => 0.99; });
  await button("Roll Unarmed strike attack").click();
  await expect(page.getByLabel("Unarmed strike attack total", { exact: true })).toHaveCount(0);
  await page.evaluate(() => { Math.random = () => 0; });
  await replace.click();
  await expect(page.getByLabel("Unarmed strike attack total", { exact: true }).locator("..")).toContainText("Miss against AC");
  await expect(arm).toBeDisabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(rewind).toContainText("0 of 2 daily rerolls remaining");
  await level.fill("15");
  await expect(rewind).toContainText("1 of 3 daily rerolls remaining");
});

test("Time Sight resolves True Seeing, Moment of Prescience, and Foresight", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const sight = page.getByRole("region", { name: "Time Sight", exact: true });
  const activate = button("Activate Time Sight");
  const attack = button("Roll Shortbow attack");
  const attackResult = page.getByLabel("Shortbow attack total", { exact: true }).first().locator("..");
  const will = page.getByRole("button", { name: /^Will roll, modifier/ });
  const reflex = page.getByRole("button", { name: /^Reflex roll, modifier/ });
  const armor = page.getByText("Armor class", { exact: true }).locator("..").locator("strong");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Dexterity base score").fill("10");
  await level.fill("12");
  await tab("Features");
  await combo("Revelation of the Past level 12").selectOption("speaker-revelation-time-sight");
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("shortbow");
  await page.locator("article").filter({ hasText: "Shortbow" }).getByRole("checkbox", { name: "Equipped" }).check();

  await tab("Actions");
  await expect(sight).toContainText("12 of 12 minutes remaining");
  await activate.click();
  await expect(sight.getByLabel("Time Sight duration")).toContainText("True Seeing · 10 rounds remaining");
  await combo("Target concealment").selectOption("total");
  await page.evaluate(() => {
    const dice = [0.75];
    Math.random = () => dice.shift() ?? 0;
  });
  await attack.click();
  await expect(attackResult).toContainText("Miss from concealment");
  await page.getByLabel(/Concealment comes from darkness/).check();
  await page.evaluate(() => {
    const dice = [0.75];
    Math.random = () => dice.shift() ?? 0;
  });
  await attack.click();
  await expect(attackResult).toContainText("Hit against AC");
  await page.getByLabel("Target distance in feet").fill("121");
  await page.evaluate(() => {
    const dice = [0.75];
    Math.random = () => dice.shift() ?? 0;
  });
  await attack.click();
  await expect(attackResult).toContainText("Miss from concealment");
  await button("Remove Time Sight · True Seeing").click();

  await level.fill("15");
  await page.evaluate(() => { Math.random = () => 0.49; });
  await will.click();
  const willTotal = page.getByLabel("Will save total", { exact: true }).first();
  const originalWill = Number(await willTotal.textContent());
  await activate.click();
  await button("Next saving throw").click();
  await will.click();
  await expect(willTotal).toHaveText(String(originalWill + 15));
  await expect(sight.getByLabel("Time Sight duration")).toHaveCount(0);
  await activate.click();
  await button("Armor Class against one attack").click();
  await expect(sight.getByLabel("Moment of Prescience armor result")).toContainText("AC 25, touch 25, flat-footed 25.");

  await level.fill("18");
  await page.evaluate(() => { Math.random = () => 0.49; });
  await reflex.click();
  const reflexTotal = page.getByLabel("Reflex save total", { exact: true }).first();
  const originalReflex = Number(await reflexTotal.textContent());
  await sight.getByLabel("Time Sight minutes").fill("2");
  await activate.click();
  await expect(sight).toContainText("13 of 18 minutes remaining");
  await expect(sight.getByLabel("Time Sight duration")).toContainText("Foresight · 20 rounds remaining");
  await expect(armor).toHaveText("12");
  await reflex.click();
  await expect(reflexTotal).toHaveText(String(originalReflex + 2));
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(sight.getByLabel("Time Sight duration")).toContainText("Foresight · 20 rounds remaining");
  await expect(armor).toHaveText("12");
});

test("Speaker full attacks use ancestral weapons and Slow resolves multiple targets once", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const speed = page.getByRole("region", { name: "Speed or Slow Time", exact: true });
  const targetName = speed.getByLabel("Slow target name");
  const targetResistance = speed.getByLabel("Slow target spell resistance");
  const targetResult = speed.getByLabel("Slow target result");
  const resolve = button("Resolve Slow target");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("14");
  await tab("Features");
  await combo("Revelation of the Past level 4").selectOption("speaker-revelation-ancestral-weapon");
  await combo("Revelation of the Past level 12").selectOption("speaker-revelation-speed-or-slow-time");
  await combo("Revelation of the Past level 14").selectOption("speaker-revelation-spirit-walk");

  await tab("Actions");
  await combo("Summoned weapon").selectOption("greatsword");
  await button("Summon ancestral weapon").click();
  await page.getByText("Single-weapon full attack", { exact: true }).click();
  await expect(combo("Full attack weapon")).toHaveValue("ancestral-greatsword");
  await expect(page.getByLabel("Full attack modifiers", { exact: true })).toBeVisible();

  await button("Use Slow").click();
  await expect(resolve).toBeDisabled();
  await page.evaluate(() => { Math.random = () => 0; });
  await targetName.fill("White dragon");
  await targetResistance.fill("40");
  await resolve.click();
  await expect(targetResult).toContainText("White dragon resists Slow.");
  await targetName.fill("Gnoll scout");
  await targetResistance.fill("0");
  await resolve.click();
  await expect(targetResult).toHaveText("Gnoll scout: Will 1 against DC 17. Slowed for 14 rounds.");
  await expect(resolve).toBeDisabled();
  await expect(speed).toContainText("12 targets remaining in this casting");
  await expect(speed).toContainText("1 of 2 uses remaining");
  await expect(button("Remove Slow · Gnoll scout")).toBeVisible();

  await button("Enter Spirit Walk").click();
  await expect(speed).toHaveCount(0);
  await expect(button("Summon ancestral weapon")).toHaveCount(0);
  await button("End Spirit Walk (standard action)").click();
  await expect(speed).toBeVisible();
  await expect(button("Remove Slow · Gnoll scout")).toBeVisible();
});

test("Daily contemplation gates recovery of Shaman slots and Spirit Magic together", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const contemplation = page.getByRole("region", { name: "Daily contemplation", exact: true });
  const time = contemplation.getByLabel("Contemplation start time", { exact: true });
  const completed = contemplation.getByLabel("Completed the daily hour of contemplation");
  const refresh = button("Refresh day");
  const bless = button("Quick cast Bless");
  const spiritSpell = page.getByRole("region", { name: "Spirit Magic", exact: true }).getByRole("button", { name: "Cast Burning Hands", exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-speaker-for-the-past");
  await page.getByLabel("Wisdom base score").fill("14");
  await level.fill("4");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await tab("Spells");
  await expect(refresh).toHaveCount(1);
  await expect(refresh).toBeDisabled();
  await expect(completed).toBeDisabled();
  await time.fill("21:30");
  await expect(refresh).toBeDisabled();
  await page.getByLabel("Search spells").fill("Bless");
  await button("Add Bless").click();
  await bless.click();
  await spiritSpell.click();
  await expect(spiritSpell).toBeDisabled();

  await completed.check();
  await expect(refresh).toBeEnabled();
  await time.fill("20:30");
  await expect(completed).not.toBeChecked();
  await expect(refresh).toBeDisabled();
  await completed.check();
  await refresh.click();
  await expect(refresh).toBeDisabled();
  await expect(completed).not.toBeChecked();
  await expect(bless).toBeEnabled();
  await expect(spiritSpell).toBeEnabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(time).toHaveValue("20:30");
  await expect(refresh).toBeDisabled();
});
