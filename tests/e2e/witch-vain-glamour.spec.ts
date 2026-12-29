import { expect, test } from "@playwright/test";

test("Vain Glamour is an at-will Charisma glamer that becomes Alter Self at Witch level 12", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const glamour = page.getByRole("region", { name: "Witch Vain Glamour", exact: true });
  const active = glamour.getByLabel("Active Vain Glamour");
  const claw = button("Roll Hag claw 1 attack");

  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Strength base score").fill("10");
  await page.getByLabel("Charisma base score").fill("14");
  await level.fill("4");
  await combo("Archetype").selectOption("witch-hagbound");
  await tab("Actions");
  await glamour.getByLabel("Vain Glamour appearance").fill("Travelling merchant");
  await button("Disguise with Vain Glamour").click();
  await expect(active).toHaveText("Vain Glamour · Travelling merchant · 400 rounds remaining");
  await expect(claw).toBeVisible();
  await glamour.getByLabel("Observer Will save modifier").fill("7");
  await button("Roll observer’s Will save").click();
  await expect(glamour.getByLabel("Disguise disbelief result")).toContainText("Will 13 (rolled 6) vs. DC 13. Disbelieves the illusion.");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await page.getByLabel("Charisma base score").fill("10");
  await tab("Actions");
  await glamour.getByLabel("Observer Will save modifier").fill("6");
  await button("Roll observer’s Will save").click();
  await expect(glamour.getByLabel("Disguise disbelief result")).toContainText("Will 12 (rolled 6) vs. DC 13. Believes the disguise.");
  await glamour.getByLabel("Vain Glamour appearance").fill("Messenger");
  await button("Disguise with Vain Glamour").click();
  await expect(active).toContainText("Messenger");

  await level.fill("12");
  await expect(active).toHaveCount(0);
  await expect(button("Disguise with Vain Glamour")).toHaveCount(0);
  await expect(glamour).toContainText("Alter Self · standard action · at will · 12 minutes");
  await combo("Vain Glamour form").selectOption("halfling");
  await button("Transform with Vain Glamour").click();
  await expect(active).toHaveText("Vain Glamour · Halfling · 120 rounds remaining");
  await expect(claw).toHaveCount(0);

  await combo("Vain Glamour form").selectOption("human");
  await button("Transform with Vain Glamour").click();
  await expect(active).toHaveText("Vain Glamour · Human · 120 rounds remaining");
  await expect(button("Roll Unarmed strike damage").locator("xpath=ancestor::article[1]")).toContainText(/1d3\s*\+\s*3/);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(active).toHaveText("Vain Glamour · Human · 120 rounds remaining");
  await button("Dismiss Vain Glamour").click();
  await expect(active).toHaveCount(0);
  await expect(claw).toBeVisible();
});
