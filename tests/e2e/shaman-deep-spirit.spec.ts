import { expect, test } from "@playwright/test";

test("Deep Shaman fixes the Waves bond, limits spirit animals and grants the Deep Heart swim speed", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const spirit = combo("Spirit level 1");
  const wandering = combo("Wandering Spirit level 4");
  const animal = combo("Spirit Animal level 1");
  const hex = combo("Hex level 2");
  const option = (id: string) => `option[value="${id}"]`;

  await combo("Class").selectOption("shaman");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("8");
  await tab("Features");
  await spirit.selectOption("shaman-spirit-flame");
  await wandering.selectOption("shaman-spirit-waves");
  await animal.selectOption("wizard-familiar-cat");
  await combo("Archetype").selectOption("shaman-deep-shaman");
  await expect(spirit).toHaveValue("shaman-spirit-waves");
  await expect(spirit.locator('option[value^="shaman-spirit-"]')).toHaveText(["Waves"]);
  await expect(wandering).toHaveValue("");
  await expect(wandering.locator(option("shaman-spirit-waves"))).toHaveCount(0);
  await expect(animal).toHaveValue("");
  await expect(animal.locator('option[value^="witch-familiar-"]')).toHaveText(["Crab", "Octopus"]);
  await animal.selectOption("witch-familiar-octopus");
  await wandering.selectOption("shaman-spirit-flame");
  const companion = page.locator(".companion-card");
  await companion.getByText("Companion rules", { exact: true }).click();
  await expect(companion).toContainText("Aquatic and amphibious");
  await expect(hex.locator(option("shaman-spirit-hex-mists-shroud"))).toHaveCount(0);
  await expect(hex.locator(option("shaman-spirit-hex-water-sight"))).toHaveCount(0);
  await expect(hex.locator(option("shaman-deep-hex-buoyancy-control"))).toHaveCount(1);

  await tab("Actions");
  await expect(page.getByLabel("Swim speed", { exact: true })).toHaveCount(0);
  await tab("Features");
  await hex.selectOption("shaman-deep-hex-deep-heart");
  await tab("Actions");
  await expect(page.getByLabel("Swim speed", { exact: true })).toHaveText("30 ft.");
  await expect(page.getByRole("region", { name: "Deep Heart", exact: true })).toContainText("Take half pressure damage");
  await tab("Skills");
  await expect(page.getByLabel("Swim ranks", { exact: true }).locator("../..")).toContainText("Class skill");
  await tab("Spells");
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  await expect(magic.getByRole("button", { name: "Cast Hydraulic Push", exact: true })).toBeEnabled();
  await expect(magic.getByRole("button", { name: "Cast Burning Hands", exact: true })).toBeEnabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(spirit).toHaveValue("shaman-spirit-waves");
  await expect(animal).toHaveValue("witch-familiar-octopus");
  await expect(hex).toHaveValue("shaman-deep-hex-deep-heart");
});
