import { expect, test } from "@playwright/test";

test("Witch Nails and Prehensile Hair add secondary attacks and preserve their independent timers", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const nails = page.getByRole("region", { name: "Nails hex", exact: true });
  const hair = page.getByRole("region", { name: "Witch Prehensile Hair", exact: true });
  const hairAttack = button("Roll Prehensile Hair attack");
  const nailAttack = button("Roll Witch nail 1 attack");

  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Strength base score").fill("10");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await tab("Features");
  await combo("Hex level 1").selectOption("hex-nails");
  await combo("Hex level 2").selectOption("hex-prehensile-hair");
  await tab("Actions");
  await expect(nailAttack).toBeVisible();
  await expect(button("Roll Witch nail 2 attack")).toBeVisible();
  await expect(hairAttack).toHaveCount(0);

  await hair.getByLabel("Hair duration in minutes").fill("2");
  await button("Extend prehensile hair").click();
  await expect(hair).toContainText("10-foot reach · Strength 18");
  await expect(hair.getByLabel("Prehensile Hair minutes remaining")).toHaveText("4/6 minutes remaining today");
  await expect(hairAttack.locator("xpath=ancestor::article[1]")).toContainText(/1d3\s*\+\s*2/);
  await button("Trim nails").click();
  await expect(nails.getByLabel("Nails regrowth")).toHaveText("Regrow in 2 days.");
  await expect(nailAttack).toHaveCount(0);

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(hair.getByLabel("Active Prehensile Hair")).toHaveText("20 rounds remaining");
  await expect(hairAttack).toBeVisible();
  await expect(nailAttack).toHaveCount(0);
  await button("Advance day for active effects").click();
  await expect(nails.getByLabel("Nails regrowth")).toHaveText("Regrow in 1 day.");
  await button("Advance day for active effects").click();
  await expect(nailAttack).toBeVisible();
  await expect(hair.getByLabel("Prehensile Hair minutes remaining")).toHaveText("4/6 minutes remaining today");

  await tab("Spells");
  await button("Refresh day").click();
  await tab("Actions");
  await expect(hairAttack).toHaveCount(0);
  await expect(hair.getByLabel("Prehensile Hair minutes remaining")).toHaveText("6/6 minutes remaining today");
});

test("Shaman Witch Hex grants Prehensile Hair through Wisdom and Shaman level", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hair = page.getByRole("region", { name: "Shaman Prehensile Hair", exact: true });
  await combo("Class").selectOption("shaman");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByLabel("Intelligence base score").fill("10");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-hex-witch");
  await combo("Hex Borrowed hex").selectOption("hex-prehensile-hair");
  await tab("Actions");
  await expect(hair).toContainText("10-foot reach · Strength 18");
  await hair.getByRole("button", { name: "Extend prehensile hair", exact: true }).click();
  await expect(hair.getByLabel("Prehensile Hair minutes remaining")).toHaveText("3/4 minutes remaining today");
});
