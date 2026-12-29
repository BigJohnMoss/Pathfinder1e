import { expect, test } from "@playwright/test";

test("Hagbound enforces class and patron choices, advances strength, and transforms into an evil hag", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const hagboundOption = combo("Archetype").locator('option[value="witch-hagbound"]');
  const hagbound = page.getByRole("region", { name: "Witch Hagbound", exact: true });
  const claw = button("Roll Hag claw 1 attack");
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Strength base score").fill("10");
  await level.fill("2");
  await combo("Alignment").selectOption("lawful-good");
  await expect(hagboundOption).toHaveAttribute("disabled", "");
  await combo("Alignment").selectOption("lawful-neutral");
  await combo("Additional class").selectOption("fighter");
  await expect(hagboundOption).toHaveAttribute("disabled", "");
  await button("Remove Fighter").click();
  await expect(hagboundOption).not.toHaveAttribute("disabled");

  await tab("Features");
  await combo("Patron level 1").selectOption("patron-agility");
  await combo("Archetype").selectOption("witch-hagbound");
  await expect(combo("Additional class")).toBeDisabled();
  await expect(combo("Patron level 1")).toHaveValue("");
  await expect(combo("Patron level 1").getByRole("option")).toHaveText([
    "Choose an option", "Deception", "Jynx", "Moon", "Occult", "Plague", "Shadow", "Strength", "Vengeance", "Winter",
  ]);
  await combo("Patron level 1").selectOption("patron-jynx");
  await expect(combo("Hex level 1")).toHaveCount(0);
  await expect(combo("Hex level 2")).toHaveCount(0);
  await tab("Actions");
  await expect(hagbound).toContainText("+2 size bonus to Strength");
  await expect(claw.locator("xpath=ancestor::article[1]")).toContainText(/1d4\s*\+\s*1/);
  await expect(button("Roll Hag claw 2 attack")).toBeVisible();

  await level.fill("8");
  await expect(hagbound).toContainText("+4 size bonus to Strength");
  await level.fill("14");
  await expect(hagbound).toContainText("+6 size bonus to Strength");
  await expect(claw.locator("xpath=ancestor::article[1]")).toContainText(/1d4\s*\+\s*4/);
  await level.fill("20");
  await expect(combo("Alignment")).toHaveValue("lawful-evil");
  await expect(combo("Alignment").locator('option[value="lawful-neutral"]')).toHaveAttribute("disabled", "");
  await expect(hagbound).toContainText("spell resistance 31");
  await expect(page.getByText("Monstrous humanoid", { exact: true })).toBeVisible();
  await expect(page.getByText(/Darkvision.*60/)).toBeVisible();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await expect(combo("Alignment")).toHaveValue("lawful-evil");
  await tab("Actions");
  await expect(claw).toBeVisible();
  await button("Record release from the hag").click();
  await expect(claw).toHaveCount(0);
  await expect(combo("Additional class")).toBeEnabled();
  await tab("Features");
  await expect(combo("Patron level 1")).toHaveValue("patron-jynx");
  await expect(combo("Hex level 1")).toBeVisible();
});

test("Small Hagbound witches roll 1d3 claws", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  await combo("Class").selectOption("witch");
  await combo("Ancestry").selectOption("halfling");
  await combo("Archetype").selectOption("witch-hagbound");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await expect(page.getByRole("button", { name: "Roll Hag claw 1 attack", exact: true }).locator("xpath=ancestor::article[1]")).toContainText("1d3");
});
