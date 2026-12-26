import { expect, test } from "@playwright/test";

test("Deep Heart halves pressure damage and acclimates after five nonconsecutive saves", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const deepHeart = page.getByRole("region", { name: "Deep Heart", exact: true });
  const start = button("Start new pressure exposure");
  const save = button("Resolve one minute of pressure");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-deep-shaman");
  await level.fill("7");
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-deep-hex-deep-heart");
  await tab("Actions");
  await expect(start).toHaveCount(0);
  await level.fill("8");
  await deepHeart.getByLabel("Pressure damage dice (d6) for the current depth").fill("2");
  await start.click();
  const progress = deepHeart.getByLabel("Pressure acclimation");
  await expect(progress).toContainText("0/5 successful saves · 2d6 pressure damage · Next Fortitude DC 15");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await save.click();
  await page.evaluate(() => { Math.random = () => 0.01; });
  await save.click();
  await expect(deepHeart.getByLabel("Pressure result")).toContainText("1 pressure damage after halving.");
  await expect(progress).toContainText("1/5 successful saves · 2d6 pressure damage · Next Fortitude DC 17");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(progress).toContainText("1/5 successful saves");
  await page.evaluate(() => { Math.random = () => 0.99; });
  for (let success = 0; success < 4; success++) await save.click();
  await expect(progress).toHaveText("Acclimated to the current pressure.");
  await expect(save).toBeDisabled();
  await start.click();
  await expect(progress).toContainText("0/5 successful saves");
});
