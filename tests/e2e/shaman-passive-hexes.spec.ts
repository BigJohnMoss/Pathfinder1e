import { expect, test } from "@playwright/test";

test("Shaman passive hexes recalculate movement, skills, feats, and grounded CMD", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const landSpeed = page.locator("dl > div").filter({ has: page.getByText("Land speed", { exact: true }) }).locator("dd");
  const terrain = page.getByLabel("Difficult terrain allowance");
  const skill = page.getByLabel("Linguistics ranks", { exact: true }).locator("xpath=ancestor::label");

  await combo("Class").selectOption("shaman");
  await page.getByLabel("Wisdom base score").fill("16");
  await level.fill("4");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await combo("Hex level 2").selectOption("shaman-spirit-hex-cinder-dance");
  await tab("Actions");
  await expect(landSpeed).toHaveText("40 ft.");
  await expect(terrain).toHaveCount(0);
  await level.fill("5");
  await expect(terrain).toContainText("5 feet");
  await level.fill("10");
  await expect(terrain).toContainText("20 feet");

  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-lore");
  await combo("Wandering Hex level 6").selectOption("shaman-spirit-hex-benefit-of-wisdom");
  await tab("Skills");
  await expect(skill).toContainText("Wisdom");
  await expect(skill).toContainText("+3");

  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-stone");
  await combo("Wandering Hex level 6").selectOption("shaman-spirit-hex-stone-stability");
  await tab("Skills");
  await expect(skill).toContainText("Intelligence");
  await tab("Actions");
  await page.locator("details.maneuver-controls > summary").filter({ hasText: /^Combat maneuvers$/ }).click();
  await combo("Maneuver").selectOption("trip");
  const defense = page.getByText(/Your CMD against trip is/);
  const grounded = page.getByRole("checkbox", { name: "You stand on the ground", exact: true });
  const whileGrounded = Number((await defense.textContent())?.match(/is (\d+)/)?.[1]);
  await expect(defense).toContainText("Stone Stability adds +4 CMD");
  await grounded.uncheck();
  await expect(defense).toContainText(`is ${whileGrounded - 4}.`);
  await combo("Maneuver").selectOption("drag");
  await expect(grounded).toHaveCount(0);
});
