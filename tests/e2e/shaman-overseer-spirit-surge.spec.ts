import { expect, test } from "@playwright/test";

test("Overseer delivers eligible prepared and spirit magic spells through the spirit animal", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const search = page.getByRole("searchbox", { name: "Search spells", exact: true });
  const charge = (name: string) => button(`Charge ${name} through spirit animal`);
  const held = (name: string) => page.getByText(`Spirit animal holds ${name}`, { exact: true });
  const deliver = button("Deliver held spell");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-overseer");
  await page.getByLabel("Wisdom base score").fill("16");
  await tab("Spells");
  await expect(magic.getByRole("button", { name: "Cast Charm Person", exact: true })).toBeVisible();
  await expect(charge("Charm Person")).toHaveCount(0);

  await level.fill("3");
  await charge("Charm Person").click();
  await expect(magic.getByRole("button", { name: "Cast Charm Person", exact: true })).toBeDisabled();
  await tab("Actions");
  await expect(held("Charm Person").locator("..")).toContainText("Touch range · caster level 5 · save DC 14");
  await button("Next round").click();
  await expect(held("Charm Person")).toBeVisible();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(held("Charm Person")).toBeVisible();
  await deliver.click();
  await expect(held("Charm Person")).toHaveCount(0);

  await tab("Spells");
  await search.fill("daze");
  await button("Add Daze").click();
  await charge("Daze").first().click();
  await tab("Actions");
  await expect(held("Daze").locator("..")).toContainText("caster level 5");

  await tab("Spells");
  await search.fill("guidance");
  await button("Add Guidance").click();
  await button("Cast Guidance").click();
  await tab("Actions");
  await expect(held("Daze")).toHaveCount(0);
  await tab("Spells");
  await search.fill("guidance");
  await charge("Guidance").first().click();
  await tab("Actions");
  await expect(held("Guidance").locator("..")).toContainText("caster level 3");

  await level.fill("7");
  await tab("Spells");
  await expect(magic.getByRole("button", { name: "Cast Crushing Despair", exact: true })).toBeVisible();
  await expect(charge("Crushing Despair")).toHaveCount(0);
});
