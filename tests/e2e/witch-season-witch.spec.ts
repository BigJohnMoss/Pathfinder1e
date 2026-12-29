import { expect, test } from "@playwright/test";

test("Season Witch replaces the patron, offers the correct hex pair and adjusts only matching spell DCs", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const season = combo("Season level 1");
  const bonusHex = combo("Season bonus hex level 1");
  const spell = (name: string) => page.locator(".spell-list article").filter({ has: page.getByText(name, { exact: true }) });
  const showSpell = async (name: string, level = 0) => {
    if (level && !(await spell(name).count())) {
      await page.getByLabel("Search Familiar spellbook", { exact: true }).fill(name);
      const learned = page.getByRole("checkbox", { name: `${name} level ${level}`, exact: true });
      if (!(await learned.isChecked())) await learned.check();
    }
    await page.getByLabel("Search spells", { exact: true }).fill(name);
  };
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Patron level 1").selectOption("patron-agility");
  await combo("Hex level 1").selectOption("hex-evil-eye");
  await combo("Archetype").selectOption("witch-season-witch");
  await expect(combo("Patron level 1")).toHaveCount(0);
  await expect(combo("Hex level 1")).toHaveCount(0);
  await expect(combo("Hex level 2")).toBeVisible();

  await season.selectOption("witch-season-spring");
  await expect(bonusHex.getByRole("option")).toHaveText(["Choose an option", "Charm", "Disguise"]);
  await bonusHex.selectOption("hex-disguise");
  await tab("Actions");
  await expect(page.getByRole("region", { name: "Witch Disguise", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Witch Evil Eye", exact: true })).toHaveCount(0);
  await tab("Spells");
  await showSpell("Lightning Bolt", 3);
  await expect(spell("Lightning Bolt")).toContainText("level 3 · DC 18");
  await showSpell("Burning Hands", 1);
  await expect(spell("Burning Hands")).toContainText("level 1 · DC 15");
  await showSpell("Freedom of Movement");
  await expect(spell("Freedom of Movement")).toHaveCount(0);

  await tab("Features");
  await season.selectOption("witch-season-summer");
  await expect(bonusHex).toHaveValue("");
  await expect(bonusHex.getByRole("option")).toHaveText(["Choose an option", "Fortune", "Misfortune"]);
  await bonusHex.selectOption("hex-fortune");
  await tab("Spells");
  await showSpell("Burning Hands", 1);
  await expect(spell("Burning Hands")).toContainText("level 1 · DC 16");
  await showSpell("Spark");
  await expect(spell("Spark")).toContainText("level 0 · DC 14");
  await showSpell("Flaming Aura", 4);
  await expect(spell("Flaming Aura")).toContainText("DC 18 · DC 19 when the spell deals fire damage");

  await tab("Features");
  await season.selectOption("witch-season-autumn");
  await expect(bonusHex.getByRole("option")).toHaveText(["Choose an option", "Blight", "Slumber"]);
  await bonusHex.selectOption("hex-blight");
  await tab("Actions");
  await expect(page.getByRole("region", { name: "Witch Blight", exact: true })).toBeVisible();
  await tab("Spells");
  await showSpell("Trial of Fire and Acid", 3);
  await expect(spell("Trial of Fire and Acid")).toContainText("level 3 · DC 18");

  await tab("Features");
  await season.selectOption("witch-season-winter");
  await expect(bonusHex.getByRole("option")).toHaveText(["Choose an option", "Healing", "Ward"]);
  await bonusHex.selectOption("hex-ward");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(season).toHaveValue("witch-season-winter");
  await expect(bonusHex).toHaveValue("hex-ward");
  await tab("Spells");
  await showSpell("Snowball", 1);
  await expect(spell("Snowball")).toContainText("level 1 · DC 16");
});
