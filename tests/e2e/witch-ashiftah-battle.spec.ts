import { expect, test } from "@playwright/test";

test("Ashiftah links the fog to distant hex targets and can Ghostwalk after a hex", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const fog = page.getByRole("region", { name: "Ashiftah Fog of War", exact: true });
  const slumber = page.getByRole("region", { name: "Witch Slumber hex", exact: true });
  const useSlumber = button("Use Slumber");
  const ghostwalk = button("Use Ghostwalk after using a hex (move action)");
  const invisible = page.getByLabel("Ghostwalk duration");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-ashiftah");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("2");
  await tab("Actions");
  await expect(ghostwalk).toBeEnabled();
  await expect(fog).toHaveCount(0);

  await level.fill("6");
  await tab("Features");
  await combo("Hex level 1").selectOption("hex-slumber");
  await expect(combo("Hex level 6")).toHaveCount(0);
  await tab("Actions");
  await slumber.getByLabel("Slumber target").fill("Bandit");
  await slumber.getByLabel("Target distance in feet").fill("65");
  await expect(useSlumber).toBeDisabled();
  await fog.getByLabel("Fog area name").fill("Trail");
  await fog.getByLabel("Distance to fog center when cast").fill("161");
  await expect(button("Cast Fog of War")).toBeDisabled();
  await fog.getByLabel("Distance to fog center when cast").fill("45");
  await button("Cast Fog of War").click();
  await expect(fog.getByLabel("Fog of War duration")).toHaveText("60 rounds remaining");
  await expect(useSlumber).toBeDisabled();

  await fog.getByLabel("Targets in the fog, one per line").fill("  BANDIT  \nScout");
  await expect(useSlumber).toBeEnabled();
  await useSlumber.click();
  await expect(slumber.getByLabel("Slumber result")).toContainText("Asleep for 6 rounds.");
  await ghostwalk.click();
  await expect(invisible).toHaveText("Invisible for 5 more rounds");
  await expect(ghostwalk).toBeDisabled();
  await button("Record Ghostwalk 5-foot step").click();
  await expect(button("Record Ghostwalk 5-foot step")).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(invisible).toContainText("5 more rounds");
  await button("Roll Unarmed strike attack").click();
  await expect(page.getByLabel("Unarmed strike attack total", { exact: true })).toContainText("11");
  await expect(invisible).toHaveCount(0);
  await expect(ghostwalk).toBeDisabled();

  await slumber.getByLabel("Slumber target").fill("Scout");
  await slumber.getByLabel("Target distance in feet").fill("65");
  await expect(useSlumber).toBeEnabled();
  await fog.getByLabel("Current distance to the nearest fog edge").fill("31");
  await expect(useSlumber).toBeDisabled();
  await fog.getByLabel("Current distance to the nearest fog edge").fill("25");
  await expect(useSlumber).toBeEnabled();
  await fog.getByRole("combobox", { name: "Fog wind dispersal", exact: true }).selectOption("1");
  await button("Next round").click();
  await expect(fog.getByLabel("Fog of War duration")).toHaveCount(0);
  await expect(useSlumber).toBeDisabled();
  await expect(ghostwalk).toBeEnabled();
});
