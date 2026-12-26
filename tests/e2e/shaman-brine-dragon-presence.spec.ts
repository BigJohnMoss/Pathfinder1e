import { expect, test } from "@playwright/test";

test("Huge Brine Dragon Frightful Presence checks Hit Dice and tracks fear and immunity", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const aura = page.getByRole("region", { name: "Brine Dragon Frightful Presence", exact: true });
  const target = aura.getByLabel("Frightful Presence target");
  const hd = aura.getByLabel("Target Hit Dice");
  const attempt = button("Resolve Frightful Presence");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-deep-shaman");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("18");
  await tab("Actions");
  await expect(aura).toHaveCount(0);
  await combo("Brine dragon size").selectOption("huge");
  await combo("Brine dragon activity").selectOption("submerged");
  await button("Assume Brine Dragon Form").click();
  await expect(aura).toContainText("Will DC 22");
  await target.fill("Scout");
  await expect(attempt).toBeDisabled();
  await aura.getByLabel("Opponent witnessed the action within 30 feet").check();
  await hd.fill("18");
  await expect(attempt).toBeDisabled();
  await hd.fill("4");
  await aura.getByLabel("Opponent is immune to mind-affecting fear").check();
  await expect(attempt).toBeDisabled();
  await aura.getByLabel("Opponent is immune to mind-affecting fear").uncheck();
  await page.evaluate(() => { Math.random = () => 0.1; });
  await attempt.click();
  await expect(aura.getByLabel("Frightful Presence result")).toContainText("Panicked for 5 rounds.");
  await expect(button("Remove Panicked (Scout)")).toBeVisible();

  await target.fill("Captain");
  await hd.fill("10");
  await attempt.click();
  await expect(button("Remove Shaken (Captain)")).toBeVisible();
  await target.fill("Guardian");
  await page.evaluate(() => { Math.random = () => 0.99; });
  await attempt.click();
  await expect(aura.getByLabel("Frightful Presence result")).toContainText("Saved. Immune for 24 hours.");
  await expect(attempt).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await target.fill("guardian");
  await aura.getByLabel("Opponent witnessed the action within 30 feet").check();
  await expect(attempt).toBeDisabled();
  await button("Advance day for active effects").click();
  await expect(attempt).toBeEnabled();
});
