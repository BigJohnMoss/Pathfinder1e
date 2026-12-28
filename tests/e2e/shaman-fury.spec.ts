import { expect, test } from "@playwright/test";

test("Fury adds typed attack and fear-save bonuses and extends only selected recipients", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const fury = page.getByRole("region", { name: "Shaman Fury", exact: true });
  const chant = page.getByRole("region", { name: "Shaman Chant", exact: true });
  const grant = fury.getByRole("button", { name: "Grant Fury", exact: true });
  const self = fury.getByLabel("Grant Fury to yourself");
  const recipient = fury.getByLabel("Fury recipient");
  const active = fury.getByLabel("Active Fury");
  const attack = page.getByRole("button", { name: "Roll Unarmed strike attack", exact: true })
    .locator("xpath=ancestor::article[1]").getByText(/^Attack [+-]?\d+ · Damage/);
  const signed = (value: number) => value >= 0 ? `+${value}` : String(value);

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-unsworn-shaman");
  await page.getByLabel("Wisdom base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("16");
  await combo("Human +2").selectOption("dexterity");
  await tab("Spells");
  await combo("Minor Spirit level 1").selectOption("shaman-hex-fury");
  await combo("Minor Spirit level 4").selectOption("shaman-hex-chant");
  await button("Refresh day").click();
  await tab("Storage");
  await combo("Equipment catalogue").selectOption("cloak-resistance-2");
  await page.locator(".inventory-list article").filter({ hasText: "Cloak of resistance +2" })
    .getByRole("checkbox", { name: "Equipped" }).check();
  await tab("Actions");

  const profile = await attack.textContent() ?? "";
  const normalAttack = Number(/^Attack ([+-]?\d+)/.exec(profile)?.[1]);
  const normalWill = await page.getByRole("button", { name: /^Will roll, modifier/ }).getAttribute("aria-label") ?? "";
  const willModifier = Number(/modifier ([+-]?\d+)/.exec(normalWill)?.[1]);
  expect(Number.isFinite(normalAttack) && Number.isFinite(willModifier)).toBe(true);
  await recipient.fill("Guard");
  await fury.getByLabel("Recipient distance in feet").fill("31");
  await expect(grant).toBeDisabled();
  await fury.getByLabel("Recipient distance in feet").fill("30");
  await grant.click();
  await expect(active).toHaveText("Guard · 4 rounds remaining");
  await expect(attack).toHaveText(profile);
  await expect(grant).toBeDisabled();
  await self.check();
  await grant.click();
  await expect(attack).toHaveText(profile.replace(/^Attack [+-]?\d+/, `Attack ${signed(normalAttack + 4)}`));
  await expect(button(normalWill)).toBeVisible();
  await expect(button(`Will save against fear (Fury) roll, modifier ${signed(willModifier + 2)}`)).toBeVisible();
  await chant.getByRole("checkbox", { name: "Guard", exact: true }).check();
  await chant.getByRole("button", { name: "Chant (move action)", exact: true }).click();
  await expect(active).toHaveText("Your character · 4 rounds remaining");
  await self.uncheck();
  await expect(active).toHaveText("Guard · 5 rounds remaining");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await recipient.fill("guard");
  await expect(active).toContainText("5 rounds remaining");
  await expect(grant).toBeDisabled();
  for (let round = 0; round < 4; round += 1) await button("Next round").click();
  await expect(active).toContainText("1 round remaining");
  await expect(attack).toHaveText(profile);
  await expect(page.getByRole("button", { name: /^Will save against fear \(Fury\)/ })).toHaveCount(0);
});
