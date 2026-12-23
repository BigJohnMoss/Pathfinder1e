import { expect, test } from "@playwright/test";

test("Butterfly's Sting requires Desna and Combat Expertise", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const open = () => button("Character & levels").click();
  const close = () => button("Close").click();
  const worship = page.getByRole("combobox", { name: "Worshipped deity", exact: true });
  const chooseDeity = async (id: string) => {
    await open();
    await worship.selectOption(id);
    await close();
    await tab("Feats");
  };
  await open();
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await page.getByRole("combobox", { name: "Ancestry", exact: true }).selectOption("human");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("3");
  await page.getByLabel("Intelligence base score", { exact: true }).fill("13");
  await worship.selectOption("deity-desna");
  await close();
  await tab("Feats");

  const search = page.getByRole("searchbox", { name: "Search feats" });
  const card = (name: string) => page.locator("details.feat-card").filter({ has: page.locator("summary strong").filter({ hasText: new RegExp(`^${name}$`) }) });
  const status = (name: string) => card(name).locator(".feat-status");
  const showButterfly = async () => {
    await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
    await search.fill("Butterfly's Sting");
  };
  await showButterfly();
  await expect(status("Butterfly's Sting")).toHaveText("Locked");

  await button("Choose Human bonus feat").click();
  await search.fill("Combat Expertise");
  await card("Combat Expertise").locator("summary").click();
  await card("Combat Expertise").getByRole("button", { name: "Choose for Human bonus feat", exact: true }).click();
  await showButterfly();
  await expect(status("Butterfly's Sting")).toHaveText("Eligible");
  await chooseDeity("");
  await expect(status("Butterfly's Sting")).toHaveText("Locked");
  await chooseDeity("deity-abadar");
  await expect(status("Butterfly's Sting")).toHaveText("Locked");
  await chooseDeity("deity-desna");
  await expect(status("Butterfly's Sting")).toHaveText("Eligible");

  await open();
  await button("Save").click();
  await close();
  await page.reload();
  await open();
  await button("Load").click();
  await expect(worship).toHaveValue("deity-desna");
  await close();
  await tab("Feats");
  await showButterfly();
  await expect(status("Butterfly's Sting")).toHaveText("Eligible");
  await button("Remove Human bonus feat").click();
  await expect(status("Butterfly's Sting")).toHaveText("Locked");
  await button("Choose Human bonus feat").click();
  await search.fill("Combat Expertise");
  await card("Combat Expertise").locator("summary").click();
  await card("Combat Expertise").getByRole("button", { name: "Choose for Human bonus feat", exact: true }).click();
  await button("Choose Feat 2").click();
  await search.fill("Butterfly's Sting");
  await card("Butterfly's Sting").locator("summary").click();
  await card("Butterfly's Sting").getByRole("button", { name: "Choose for Feat 2", exact: true }).click();
  await expect(status("Butterfly's Sting")).toHaveText("Selected");

});

for (const classId of ["cleric", "inquisitor"]) {
  test(`Disciple of the Sword checks the ${classId} deity, class level and weapon`, async ({ page }) => {
    await page.goto("/");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
    const card = (name: string) => page.locator("details.feat-card").filter({ has: page.locator("summary strong").filter({ hasText: new RegExp(`^${name}$`) }) });
    const search = page.getByRole("searchbox", { name: "Search feats" });
    const level = page.locator('input[type="number"][min="1"][max="20"]');
    const deity = page.getByRole("combobox", { name: "Deity level 1", exact: true });
    await page.getByRole("combobox", { name: "Class", exact: true }).selectOption(classId);
    await page.getByRole("combobox", { name: "Ancestry", exact: true }).selectOption("human");
    await level.fill("4");
    await tab("Features");
    await deity.selectOption("deity-iomedae");
    await tab("Feats");
    await button("Choose Human bonus feat").click();
    await search.fill("Weapon Focus");
    await card("Weapon Focus").locator("summary").click();
    await card("Weapon Focus").getByRole("button", { name: "Choose for Human bonus feat", exact: true }).click();
    await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
    await search.fill("Disciple of the Sword");
    const status = card("Disciple of the Sword").locator(".feat-status");
    const weapon = page.getByLabel("Weapon Focus Weapon", { exact: true });
    await weapon.fill("Longsword");
    await expect(status).toHaveText("Eligible");
    await weapon.fill("Scimitar");
    await expect(status).toHaveText("Locked");
    await weapon.fill("Longsword");
    await level.fill("3");
    await expect(status).toHaveText("Locked");
    await level.fill("4");
    await expect(status).toHaveText("Eligible");
    await tab("Features");
    await deity.selectOption("deity-sarenrae");
    await tab("Feats");
    await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
    await search.fill("Disciple of the Sword");
    await expect(status).toHaveText("Locked");
    await tab("Features");
    await deity.selectOption("deity-iomedae");
    await tab("Feats");
    await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
    await search.fill("Disciple of the Sword");
    await expect(status).toHaveText("Eligible");
  });
}

test("Sun Striker requires Sarenrae, Critical Focus and scimitar Weapon Focus", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const card = (name: string) => page.locator("details.feat-card").filter({ has: page.locator("summary strong").filter({ hasText: new RegExp(`^${name}$`) }) });
  const search = page.getByRole("searchbox", { name: "Search feats" });
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("fighter");
  await page.getByRole("combobox", { name: "Ancestry", exact: true }).selectOption("human");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("9");
  await page.getByRole("combobox", { name: "Worshipped deity", exact: true }).selectOption("deity-sarenrae");
  await page.getByRole("tab", { name: "Feats", exact: true }).click();
  for (const [slot, name] of [["Human bonus feat", "Weapon Focus"], ["Feat 5", "Critical Focus"]]) {
    await button(`Choose ${slot}`).click();
    await search.fill(name);
    await card(name).locator("summary").click();
    await card(name).getByRole("button", { name: `Choose for ${slot}`, exact: true }).click();
  }
  await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
  await search.fill("Sun Striker");
  const status = card("Sun Striker").locator(".feat-status");
  const weapon = page.getByLabel("Weapon Focus Weapon", { exact: true });
  await weapon.fill("Longsword");
  await expect(status).toHaveText("Locked");
  await weapon.fill("Scimitar");
  await expect(status).toHaveText("Eligible");
  await page.getByRole("combobox", { name: "Worshipped deity", exact: true }).selectOption("deity-desna");
  await expect(status).toHaveText("Locked");
  await page.getByRole("combobox", { name: "Worshipped deity", exact: true }).selectOption("deity-sarenrae");
  await expect(status).toHaveText("Eligible");
  await button("Remove Feat 5").click();
  await expect(status).toHaveText("Locked");
});
