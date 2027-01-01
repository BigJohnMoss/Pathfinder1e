import { expect, test } from "@playwright/test";

test("Underfoot spends a move and uses the giant's flat-footed AC until the turn advances", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-giant-stalker");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await tab("Features");
  await combo("Rage Power level 2").selectOption("giant-stalker-underfoot");
  await tab("Actions");

  const enter = page.getByRole("button", { name: /^Enter giant.s space$/ });
  const target = page.getByLabel("Underfoot target name", { exact: true });
  const targetCmd = page.getByLabel("Underfoot target CMD", { exact: true });
  const flatFooted = page.getByLabel("Underfoot target flat-footed AC", { exact: true });
  const size = combo("Underfoot target size");
  const adjacent = page.getByRole("checkbox", { name: "This giant is adjacent and you can enter its space", exact: true });
  const effective = page.getByLabel("Effective target Armor Class", { exact: true });
  const history = page.getByRole("region", { name: "Roll history" });
  await target.fill("Stone giant");
  await targetCmd.fill("99");
  await flatFooted.fill("12");
  await adjacent.check();
  await expect(enter).toBeDisabled();
  await button("Start Barbarian Rage").click();
  await size.selectOption("medium");
  await expect(enter).toBeDisabled();
  await size.selectOption("large");

  await enter.click();
  await expect(history.getByText("You stay outside the giant’s space.", { exact: true })).toBeVisible();
  await expect(effective).toHaveCount(0);
  await expect(enter).toBeDisabled();
  await button("Next round").click();

  await targetCmd.fill("10");
  await page.getByLabel("Target Armor Class", { exact: true }).fill("30");
  await enter.click();
  await expect(effective).toHaveText("AC 12");
  await button("Roll Unarmed strike attack").click();
  await expect(history.getByText("Hit against AC 12", { exact: true })).toBeVisible();
  const attackGiant = page.getByRole("checkbox", { name: "Attacking Stone giant while in its space", exact: true });
  await attackGiant.uncheck();
  await button("Roll Unarmed strike attack").click();
  await expect(history.getByText("Miss against AC 30", { exact: true })).toBeVisible();
  await attackGiant.check();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(attackGiant).toBeChecked();
  await expect(effective).toHaveText("AC 12");
  await button("Next round").click();
  await expect(attackGiant).toHaveCount(0);
  await expect(effective).toHaveCount(0);
});
