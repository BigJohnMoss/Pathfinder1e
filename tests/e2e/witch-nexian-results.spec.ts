import { expect, test } from "@playwright/test";

test("Nexian Spellspy stores recent divinations up to its spell-level limit and feeds matching false results", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const results = page.getByRole("region", { name: "Prepare Results", exact: true });
  const capacity = results.getByLabel("Stored divination capacity");
  const saveResults = button("Store results (standard action)");
  const rival = combo("Rival’s matching divination");
  const outcome = results.getByLabel("Prepare Results outcome");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-nexian-spellspy");
  await combo("Human +2").selectOption("charisma");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-crab");
  await tab("Spells");
  for (const [name, level] of [["Comprehend Languages", 1], ["See Invisibility", 2], ["Detect Magic", 0]]) {
    if (level) {
      await page.getByLabel("Search Familiar spellbook", { exact: true }).fill(String(name));
      await page.getByRole("checkbox", { name: `${name} level ${level}`, exact: true }).check();
    }
    await page.getByLabel("Search spells", { exact: true }).fill(String(name));
    await button(`Add ${name}`).click();
    await button(`Quick cast ${name}`).click();
  }
  await tab("Actions");
  await expect(capacity).toHaveText("0 of 2");
  await results.getByLabel("Comprehend Languages result (level 1)").fill("The inscription marks a storeroom.");
  await results.getByLabel("See Invisibility result (level 2)").fill("A figure guards the northern door.");
  await expect(saveResults).toBeDisabled();
  await results.getByLabel("Comprehend Languages result (level 1)").fill("");
  await results.getByLabel("Detect Magic result (level 0)").fill("The ring carries an illusion aura.");
  await saveResults.click();
  await expect(capacity).toHaveText("2 of 2");
  await button("Advance day for active effects").click();
  await expect(results.getByLabel("See Invisibility result (level 2)")).toHaveCount(0);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(capacity).toHaveText("2 of 2");

  await rival.selectOption({ label: "See Invisibility" });
  await button("Transmit prepared result").click();
  await expect(outcome).toHaveText("See Invisibility transmitted: A figure guards the northern door. Will 3 (rolled 3) vs. DC 16. The rival accepts the result.");
  await expect(capacity).toHaveText("0 of 2");
  await expect(rival.getByRole("option", { name: "See Invisibility", exact: true })).toHaveCount(0);
  await rival.selectOption({ label: "Detect Magic" });
  await results.getByLabel("The falsification is obvious").check();
  await button("Transmit prepared result").click();
  await expect(outcome).toContainText("The rival recognizes the falsification.");
});
