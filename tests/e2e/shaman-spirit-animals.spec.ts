import { expect, test } from "@playwright/test";

test("a Shaman can choose inherited familiars and applies its primary spirit's traits", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const companion = page.locator(".companion-card");
  await combo("Class").selectOption("shaman");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("Spirit level 1").selectOption("shaman-spirit-battle");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-flame");
  const animal = combo("Spirit Animal level 1");
  await expect(animal.locator('option[value="witch-familiar-fox"]')).toHaveCount(1);
  await animal.selectOption("wizard-familiar-cat");
  await expect(companion).toContainText("Cat");
  await expect(companion).toContainText("+4 natural armour");
  await companion.getByText("Companion rules", { exact: true }).click();
  await expect(companion).toContainText("Treated as a native outsider");
  await expect(companion).toContainText("Can deliver your touch hexes");
  await expect(companion).not.toContainText("Immune to fire damage");

  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-waves");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await expect(companion).toContainText("+2 natural armour");
  await expect(companion).toContainText("Immune to fire damage and vulnerable to cold damage");
});
