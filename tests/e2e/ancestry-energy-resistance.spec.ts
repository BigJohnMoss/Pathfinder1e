import { expect, test } from "@playwright/test";

test("racial resistances reduce matching damage before temporary HP and follow ancestry changes", async ({ page }) => {
  await page.goto("/");
  page.setDefaultTimeout(7500);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const ancestry = page.getByRole("combobox", { name: "Ancestry", exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });
  const temp = page.getByLabel("Temporary HP", { exact: true });
  const type = page.getByRole("combobox", { name: "Incoming damage type", exact: true });
  const take = async (amount: number, damageType?: string) => {
    await hp.fill("24");
    if (damageType) await type.selectOption(damageType);
    await page.getByLabel("Hit point adjustment").fill(String(amount));
    await button(`Take ${amount} damage`).click();
  };

  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("3");
  await ancestry.selectOption("oread");
  await tab("Actions");
  await expect(type).toBeVisible();
  await take(12, "acid");
  await expect(hp).toHaveValue("17");
  await take(3, "acid");
  await expect(hp).toHaveValue("24");
  await take(12, "fire");
  await expect(hp).toHaveValue("12");
  await take(12, "physical");
  await expect(hp).toHaveValue("12");
  await temp.fill("3");
  await take(12, "acid");
  await expect(temp).toHaveValue("0");
  await expect(hp).toHaveValue("20");

  await ancestry.selectOption("human");
  await expect(type).toHaveCount(0);
  await take(12);
  await expect(hp).toHaveValue("12");
  await ancestry.selectOption("aasimar");
  await expect(type).toHaveValue("physical");
  for (const energy of ["acid", "cold", "electricity"]) {
    await take(12, energy);
    await expect(hp).toHaveValue("17");
  }
  await take(12, "fire");
  await expect(hp).toHaveValue("12");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(ancestry).toHaveValue("aasimar");
  await expect(hp).toHaveValue("12");
  await take(12, "cold");
  await expect(hp).toHaveValue("17");
});
