import { expect, test } from "@playwright/test";

test("Fortune chooses the higher roll once per recipient per round and preserves the 24-hour limit", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const fortune = page.getByRole("region", { name: "Shaman Fortune", exact: true });
  const chant = page.getByRole("region", { name: "Shaman Chant", exact: true });
  const grant = fortune.getByRole("button", { name: "Grant Fortune", exact: true });
  const recipient = fortune.getByLabel("Fortune recipient", { exact: true });
  const self = fortune.getByLabel("Grant Fortune to yourself");
  const allyRoll = fortune.getByRole("button", { name: "Roll twice for the recipient", exact: true });
  const result = fortune.getByLabel("Fortune hex result");
  const setDice = () => page.evaluate(() => {
    const draws = [0.2, 0.8];
    Math.random = () => draws.shift() ?? 0.2;
  });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-unsworn-shaman");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Spells");
  await combo("Minor Spirit level 1").selectOption("hex-fortune");
  await combo("Minor Spirit level 4").selectOption("shaman-hex-chant");
  await button("Refresh day").click();
  await tab("Actions");

  await recipient.fill("Scout");
  await fortune.getByLabel("Recipient distance in feet").fill("31");
  await expect(grant).toBeDisabled();
  await fortune.getByLabel("Recipient distance in feet").fill("30");
  await grant.click();
  await expect(result).toHaveText("Scout gains Fortune for 2 rounds.");
  await fortune.getByLabel("Fortunate roll modifier").fill("3");
  await setDice();
  await allyRoll.click();
  await expect(result).toHaveText("Scout rolled 5 and 17. Use the 17 for a total of 20.");
  await expect(allyRoll).toBeDisabled();
  await chant.getByRole("checkbox", { name: "Scout", exact: true }).check();
  await chant.getByRole("button", { name: "Chant (move action)", exact: true }).click();
  await expect(fortune).toContainText("3 rounds of Fortune remaining.");
  await expect(allyRoll).toBeDisabled();

  await self.check();
  await grant.click();
  await page.getByLabel("Use Fortune on the next eligible roll").check();
  await setDice();
  await button("Roll Unarmed strike attack").click();
  await expect(page.getByLabel("Unarmed strike attack total", { exact: true }).locator("..")).toContainText("Best of 2d20 (Fortune)");
  await expect(page.getByLabel("Fortune used this round")).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(page.getByLabel("Fortune used this round")).toBeDisabled();
  await recipient.fill("scout");
  await expect(grant).toBeDisabled();
  await expect(allyRoll).toBeDisabled();
  await button("Next round").click();
  await expect(allyRoll).toBeEnabled();
  await expect(page.getByLabel("Use Fortune on the next eligible roll")).toBeEnabled();
  await button("Advance day for active effects").click();
  await expect(grant).toBeEnabled();
});
