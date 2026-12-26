import { expect, test } from "@playwright/test";

test("Grasping Vine keeps a plant companion and shares Verdant Magic slots with its wandering spirit", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const plant = combo("Plant Spirit (Ex) level 1");
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });
  const companion = page.locator(".companion-card");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-grasping-vine");
  await page.getByLabel("Wisdom base score").fill("18");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-battle");
  await plant.selectOption("wizard-familiar-cat");
  await companion.getByText("Companion rules", { exact: true }).click();
  await expect(companion).toContainText("Treated as a plant");
  await expect(companion).toContainText("+3 natural armour");
  await tab("Spells");
  await expect(cast("Entangle")).toBeEnabled();
  await expect(cast("Enlarge Person")).toHaveCount(0);

  await level.fill("5");
  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-flame");
  await expect(combo("Hex level 2")).toHaveCount(0);
  await expect(combo("Hex level 4")).toBeVisible();
  await tab("Spells");
  await expect(cast("Thorny Entanglement")).toBeEnabled();
  await expect(cast("Burning Hands")).toBeEnabled();
  await cast("Entangle").click();
  await expect(cast("Burning Hands")).toBeDisabled();
  await expect(cast("Barkskin")).toBeEnabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(plant).toHaveValue("wizard-familiar-cat");
  await tab("Spells");
  await expect(cast("Burning Hands")).toBeDisabled();
});
