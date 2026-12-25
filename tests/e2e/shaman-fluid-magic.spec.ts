import { expect, test } from "@playwright/test";

test("Fluid Magic prepares spirit spells and releases their ordinary slots when the spirit changes", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Search spells", exact: true });
  const prepare = button("Add Enlarge Person (Fluid Magic)");
  const prepared = page.getByLabel("Enlarge Person (Fluid Magic) prepared", { exact: true });

  await combo("Class").selectOption("shaman");
  await page.getByLabel("Wisdom base score").fill("16");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-waves");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-battle");
  await tab("Spells");
  await search.fill("enlarge person");
  await expect(prepare).toHaveCount(0);
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-spirit-hex-fluid-magic");
  await tab("Spells");
  await search.fill("enlarge person");
  await prepare.click();
  await expect(prepared).toHaveText("1");
  await expect(page.getByRole("region", { name: "Spirit Magic" })).toContainText("1/1 1st-level");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await search.fill("enlarge person");
  await expect(prepared).toHaveText("1");

  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-bones");
  await tab("Spells");
  await search.fill("enlarge person");
  await expect(prepare).toHaveCount(0);
  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-battle");
  await tab("Spells");
  await search.fill("enlarge person");
  await expect(prepared).toHaveText("0");
});
