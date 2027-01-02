import { expect, test } from "@playwright/test";

test("Feral Gnasher can trade a later Rage Power for Catch Off-Guard", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const features = page.getByRole("tab", { name: "Features", exact: true });
  await combo("Ancestry").selectOption("goblin");
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-feral-gnasher");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await features.click();
  const second = combo("Rage Power level 2");
  const fourth = combo("Rage Power level 4");
  const sixth = combo("Rage Power level 6");
  await expect(second).toHaveCount(0);
  await fourth.selectOption("catch-off-guard");
  await sixth.selectOption("guarded-stance");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await features.click();
  await expect(second).toHaveCount(0);
  await expect(fourth).toHaveValue("catch-off-guard");
  await expect(sixth).toHaveValue("guarded-stance");
});
