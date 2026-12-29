import { expect, test } from "@playwright/test";

test("Protective Luck resolves every attack with the lower die and Cackle extends nearby protection", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Witch Protective Luck", exact: true });
  const cackle = page.getByRole("region", { name: "Witch Cackle", exact: true });
  const recipient = hex.getByLabel("Protective Luck recipient");
  const distance = hex.getByLabel("Recipient distance in feet");
  const grant = hex.getByRole("button", { name: "Grant Protective Luck", exact: true });
  const attack = hex.getByRole("button", { name: "Roll protected attack", exact: true });
  const result = hex.getByLabel("Protective Luck attack result");
  await combo("Class").selectOption("witch");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await combo("Hex level 1").selectOption("hex-protective-luck");
  await combo("Hex level 2").selectOption("hex-cackle");
  await tab("Actions");
  await recipient.fill("self");
  await expect(grant).toBeDisabled();
  await recipient.fill("Scout");
  await distance.fill("31");
  await expect(grant).toBeDisabled();
  await distance.fill("30");
  await grant.click();
  await expect(hex.getByRole("option", { name: "Scout (2 rounds left)", exact: true })).toHaveCount(1);

  await hex.getByLabel("Incoming attack modifier").fill("5");
  await hex.getByLabel("Recipient Armor Class").fill("17");
  await page.evaluate(() => {
    const values = [0.95, 0.3, 0.85, 0.65];
    Math.random = () => values.shift() ?? 0.4;
  });
  await attack.click();
  await expect(result).toHaveText("Rolled 20 and 7. Use 7 for a total of 12 vs. AC 17. Miss.");
  await attack.click();
  await expect(result).toHaveText("Rolled 18 and 14. Use 14 for a total of 19 vs. AC 17. Hit.");

  await cackle.getByRole("checkbox", { name: "Scout", exact: true }).check();
  await button("Cackle (move action)").click();
  await expect(hex.getByRole("option", { name: "Scout (3 rounds left)", exact: true })).toHaveCount(1);
  await grant.click();
  await expect(hex.getByRole("option", { name: "Scout (3 rounds left)", exact: true })).toHaveCount(1);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(hex.getByRole("option", { name: "Scout (3 rounds left)", exact: true })).toHaveCount(1);
  for (let round = 0; round < 3; round += 1) await button("Next round").click();
  await expect(attack).toHaveCount(0);
  await recipient.fill("Scout");
  await expect(grant).toBeEnabled();
});

test("Shaman Witch Hex grants Protective Luck and Chant can extend it", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hex = page.getByRole("region", { name: "Shaman Protective Luck", exact: true });
  const chant = page.getByRole("region", { name: "Shaman Chant", exact: true });
  await combo("Class").selectOption("shaman");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("16");
  await tab("Features");
  await combo("Hex level 2").selectOption("shaman-hex-witch");
  await combo("Hex Borrowed hex").selectOption("hex-protective-luck");
  await combo("Hex level 4").selectOption("shaman-hex-chant");
  await tab("Actions");
  await hex.getByLabel("Protective Luck recipient").fill("Scout");
  await hex.getByRole("button", { name: "Grant Protective Luck", exact: true }).click();
  await expect(hex.getByRole("option", { name: "Scout (3 rounds left)", exact: true })).toHaveCount(1);
  await chant.getByRole("checkbox", { name: "Scout", exact: true }).check();
  await chant.getByRole("button", { name: "Chant (move action)", exact: true }).click();
  await expect(hex.getByRole("option", { name: "Scout (4 rounds left)", exact: true })).toHaveCount(1);
});
