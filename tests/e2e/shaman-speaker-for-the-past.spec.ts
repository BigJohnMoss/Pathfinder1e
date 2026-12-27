import { expect, test } from "@playwright/test";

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
