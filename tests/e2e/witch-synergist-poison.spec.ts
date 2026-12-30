import { expect, test } from "@playwright/test";

test("Synergist familiar venom resolves injury, stacked doses, and a cure after unmelding", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const venom = page.getByRole("region", { name: "Symbiosis poison", exact: true });
  const outcome = venom.getByLabel("Symbiosis poison result");
  const exposure = button("Resolve poison exposure");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-synergist");
  await level.fill("10");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("wizard-familiar-viper");
  await tab("Actions");
  await button("Meld with familiar (standard action)").click();
  await expect(venom).toHaveCount(0);
  await level.fill("11");
  await venom.getByLabel("Injured creature").fill("Sentinel");
  await expect(exposure).toBeDisabled();
  await venom.getByLabel("The poison attack injured this creature").check();
  await exposure.click();
  await expect(outcome).toHaveText("Sentinel · Fortitude 3 (rolled 3) vs. DC 9. Takes 1 point of Constitution damage.");
  const status = venom.getByLabel("Poison status for Sentinel");
  await expect(status).toHaveText("6 saves remaining · DC 9");

  await venom.getByLabel("The poison attack injured this creature").check();
  await exposure.click();
  await expect(status).toHaveText("9 saves remaining · DC 11");
  await button("Unmeld familiar (standard action)").click();
  await expect(exposure).toHaveCount(0);
  await expect(status).toHaveText("9 saves remaining · DC 11");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(status).toHaveText("9 saves remaining · DC 11");
  await button("Resolve Sentinel’s next poison save").click();
  await expect(status).toHaveText("8 saves remaining · DC 11");
  await venom.getByLabel("Fortitude modifier for Sentinel").fill("30");
  await button("Resolve Sentinel’s next poison save").click();
  await expect(status).toHaveCount(0);
  await expect(outcome).toContainText("All doses cured.");
});
