import { expect, test } from "@playwright/test";

test("Possessed Oracle rolls normal and enchantment Will saves and rerolls only once", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("oracle");
  await combo("Archetype").selectOption("oracle-possessed-oracle");
  await level.fill("6");
  await tab("Features");
  await expect(button("Reroll a failed Will save")).toHaveCount(0);
  await level.fill("7");
  await tab("Actions");
  await expect(button("Will roll, modifier +5")).toBeVisible();
  await expect(button("Will save against enchantment spells or effects roll, modifier +7")).toBeVisible();
  await tab("Features");
  const reroll = button("Reroll a failed Will save");
  const modifier = page.getByRole("spinbutton", { name: "Reroll a failed Will save modifier", exact: true });
  await expect(modifier).toHaveValue("5");
  await expect(reroll).toBeDisabled();
  await page.getByRole("checkbox", { name: "Reroll a failed Will save I failed a Will save", exact: true }).check();
  await page.getByRole("checkbox", { name: "Reroll a failed Will save The save is against an enchantment spell or effect", exact: true }).check();
  await expect(page.getByLabel("Reroll a failed Will save situational bonus")).toHaveText("+2 situational bonus");
  await reroll.click();
  await expect(page.getByText(/New Will save roll: \d+ \+ 7 = \d+\. You must keep this result\./)).toBeVisible();
  await expect(reroll).toBeDisabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await page.getByRole("checkbox", { name: "Reroll a failed Will save I failed a Will save", exact: true }).check();
  await expect(reroll).toBeDisabled();
});

