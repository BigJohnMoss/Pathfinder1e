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
