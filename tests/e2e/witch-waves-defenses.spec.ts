import { expect, test } from "@playwright/test";

test("Coral Witch tracks Beckoning Chill and the misses that consume Mist’s Shroud", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const chill = page.getByRole("region", { name: "Witch Beckoning Chill", exact: true });
  const mist = page.getByRole("region", { name: "Witch Mist’s Shroud", exact: true });
  const applyChill = button("Apply Beckoning Chill");
  const applyMist = button("Apply Mist’s Shroud");
  const protection = mist.getByLabel("Mist shroud protection");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-coral-witch");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Hex level 1").selectOption("shaman-spirit-hex-beckoning-chill");
  await combo("Hex level 4").selectOption("shaman-spirit-hex-mists-shroud");
  await tab("Actions");

  await chill.getByLabel("Beckoning Chill target").fill("Diver");
  await chill.getByLabel("Beckoning Chill distance in feet").fill("31");
  await expect(applyChill).toBeDisabled();
  await chill.getByLabel("Beckoning Chill distance in feet").fill("30");
  await applyChill.click();
  await expect(applyChill).toBeDisabled();
  await expect(chill.getByLabel("Target is in the water")).toHaveCount(0);
  await button("Record damage and entangle").click();
  await button("Record damage and entangle").click();
  await expect(page.getByText("Entangled (Diver)", { exact: true }).locator("..")).toContainText("2 rounds");

  await applyMist.click();
  await expect(protection).toHaveText("2 concealment misses remaining · 10 rounds");
  await button("Roll mist concealment on an incoming hit").click();
  await expect(mist.getByLabel("Mist concealment result")).toContainText("The attack misses.");
  await expect(protection).toHaveText("1 concealment miss remaining · 10 rounds");
  await page.evaluate(() => { Math.random = () => 0.6; });
  await button("Roll mist concealment on an incoming hit").click();
  await expect(mist.getByLabel("Mist concealment result")).toContainText("The attack gets through");
  await expect(protection).toHaveText("1 concealment miss remaining · 10 rounds");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(protection).toHaveText("1 concealment miss remaining · 10 rounds");
  await button("Record an attack missed due to the mist").click();
  await expect(applyMist).toBeDisabled();
  await expect(protection).toHaveCount(0);
  await button("Advance day for active effects").click();
  await expect(page.getByText("Entangled (Diver)", { exact: true })).toHaveCount(0);
  await expect(applyMist).toBeEnabled();

  await mist.getByLabel("Shroud yourself").uncheck();
  await mist.getByLabel("Mist recipient").fill("Diver");
  await expect(applyMist).toBeDisabled();
  await mist.getByLabel("Recipient is willing and within touch range").check();
  await applyMist.click();
  await expect(protection).toHaveText("2 concealment misses remaining · 10 rounds");
});
