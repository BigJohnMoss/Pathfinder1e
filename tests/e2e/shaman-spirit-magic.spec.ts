import { expect, test } from "@playwright/test";

test("Spirit Magic uses a shared slot per level, starts late for a Draconic Shaman, and survives reload", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const spirit = combo("Wandering Spirit level 4");
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-draconic-shaman");
  await page.getByLabel("Wisdom base score").fill("16");
  await level.fill("3");
  await tab("Spells");
  await expect(magic).toHaveCount(0);

  await level.fill("4");
  await tab("Features");
  await spirit.selectOption("shaman-spirit-flame");
  await tab("Spells");
  await expect(magic).toContainText("1/1 1st-level, 1/1 2nd-level");
  await expect(magic).toContainText("Resist Energy");
  await expect(magic.getByText("Fireball", { exact: true })).toHaveCount(0);
  await cast("Burning Hands").click();
  await expect(cast("Burning Hands")).toBeDisabled();
  await expect(magic).toContainText("0/1 1st-level, 1/1 2nd-level");

  await tab("Features");
  await spirit.selectOption("shaman-spirit-waves");
  await tab("Spells");
  await expect(cast("Hydraulic Push")).toBeDisabled();
  await expect(cast("Slipstream")).toBeEnabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(cast("Hydraulic Push")).toBeDisabled();
  await button("Refresh day").click();
  await expect(cast("Hydraulic Push")).toBeEnabled();

  await combo("Archetype").selectOption("");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await expect(spirit.locator('option[value="shaman-spirit-flame"]')).toHaveCount(0);
  await tab("Spells");
  await expect(cast("Burning Hands")).toBeEnabled();
  await expect(cast("Hydraulic Push")).toBeEnabled();
  await cast("Burning Hands").click();
  await expect(cast("Hydraulic Push")).toBeDisabled();
});
