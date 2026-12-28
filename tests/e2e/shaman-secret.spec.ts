import { expect, test } from "@playwright/test";

test("Secret applies metamagic prerequisites and grants the selected feat to other qualifications", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const secret = page.getByRole("region", { name: "Shaman Secret", exact: true });
  const bonus = secret.getByRole("combobox", { name: "Bonus metamagic feat", exact: true });
  const seeker = page.locator("summary").getByText("Seeker of the Eternal Emperor", { exact: true });

  await combo("Class").selectOption("shaman");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("12");
  await combo("Additional class").selectOption("oracle");
  await page.getByLabel("Additional class levels", { exact: true }).fill("1");
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-hex-secret");
  await expect(bonus.locator('option[value="selective-spell"]')).toHaveCount(0);
  await expect(bonus.locator('option[value="power-attack"]')).toHaveCount(0);

  await tab("Skills");
  await page.getByLabel("Spellcraft ranks", { exact: true }).fill("10");
  await tab("Features");
  await bonus.selectOption("selective-spell");
  await expect(secret).toContainText("excluded from the effects");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(bonus).toHaveValue("selective-spell");
  await tab("Skills");
  await page.getByLabel("Spellcraft ranks", { exact: true }).fill("9");
  await tab("Features");
  await expect(bonus).toHaveValue("");
  await expect(secret).toContainText("The previous feat no longer meets the requirements.");

  await tab("Feats");
  await page.getByLabel("Search feats", { exact: true }).fill("Seeker of the Eternal Emperor");
  await expect(seeker).toHaveCount(0);
  await tab("Features");
  await bonus.selectOption("extend-spell");
  await tab("Feats");
  await page.getByLabel("Search feats", { exact: true }).fill("Seeker of the Eternal Emperor");
  await expect(seeker).toBeVisible();
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-hex-healing");
  await expect(secret).toHaveCount(0);
  await tab("Feats");
  await page.getByLabel("Search feats", { exact: true }).fill("Seeker of the Eternal Emperor");
  await expect(seeker).toHaveCount(0);
});

test("An Unsworn Shaman gains Secret after preparing it and loses it after replacing it", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const refresh = page.getByRole("button", { name: "Refresh day", exact: true });
  const secret = page.getByRole("region", { name: "Shaman Secret", exact: true });
  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-unsworn-shaman");
  await tab("Features");
  await combo("Minor Spirit level 1").selectOption("shaman-hex-secret");
  await expect(secret).toHaveCount(0);
  await tab("Spells");
  await refresh.click();
  await tab("Features");
  await secret.getByRole("combobox", { name: "Bonus metamagic feat", exact: true }).selectOption("extend-spell");
  await expect(secret).toContainText("lasts twice as long");
  await combo("Minor Spirit level 1").selectOption("shaman-hex-healing");
  await expect(secret).toContainText("lasts twice as long");
  await tab("Spells");
  await refresh.click();
  await tab("Features");
  await expect(secret).toHaveCount(0);
});
