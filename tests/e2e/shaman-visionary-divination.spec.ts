import { expect, test } from "@playwright/test";

test("Visionary improves prepared Augury, Divination, and Scrying at level 6", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const search = page.getByRole("searchbox", { name: "Search spells", exact: true });
  const improvement = page.getByRole("region", { name: "Improved Divination", exact: true });
  const result = improvement.getByLabel("Improved Divination result");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-visionary");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("5");
  await page.getByRole("tab", { name: "Spells", exact: true }).click();
  await search.fill("augury");
  await button("Add Augury").click();
  await button("Cast Augury").click();
  await expect(improvement).toHaveCount(0);

  await level.fill("6");
  await button("Cast Augury").click();
  await expect(improvement).toContainText("90% chance of an accurate answer");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await button("GM rolls accuracy").click();
  await expect(result).toHaveText("100 against 90%. The accuracy check failed.");
  await expect(button("GM rolls accuracy")).toBeDisabled();

  await level.fill("7");
  await search.fill("divination");
  await button("Add Divination").click();
  await button("Cast Divination").click();
  await improvement.getByLabel("Previous d100 result for the same question").fill("20");
  await button("GM rolls accuracy").click();
  await expect(result).toHaveText("20 against 90%. The GM provides an accurate answer.");

  await search.fill("scrying");
  await button("Add Scrying").click();
  await button("Cast Scrying").click();
  await expect(improvement).toContainText("1-minute casting time · 70% chance per sensor spell");
  await expect(button("Roll sensor spell chance")).toBeDisabled();
  await improvement.getByLabel("The scrying sensor is established").check();
  await combo("Sensor spell").selectOption("Message");
  await page.evaluate(() => { Math.random = () => 0.695; });
  await button("Roll sensor spell chance").click();
  await expect(result).toHaveText("70 against 70%. Message works through the sensor.");
  await expect(button("Roll sensor spell chance")).toBeDisabled();

  await level.fill("20");
  await button("Cast Scrying").click();
  await expect(improvement).toContainText("1-minute casting time · 100% chance per sensor spell");
});
