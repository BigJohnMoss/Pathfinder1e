import { expect, test } from "@playwright/test";

test("Alley Witch Hex Trader seals a known hex, restores it after use, and renews the next day", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const trade = page.getByRole("region", { name: "Hex Trader", exact: true });
  const bind = button("Seal hex into token");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-alley-witch");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await tab("Features");
  await combo("Hex level 2").selectOption("hex-slumber");
  await combo("Hex level 4").selectOption("hex-disguise");
  await tab("Actions");
  const slumber = page.getByRole("region", { name: "Witch Slumber hex", exact: true });
  await expect(slumber).toBeVisible();
  await combo("Hex to seal").selectOption("hex-slumber");
  await trade.getByLabel("Token description").fill("Blue bead");
  await bind.click();
  await expect(slumber).toHaveCount(0);
  await expect(trade).toContainText("Daily binding spent.");
  await expect(button("Activate Blue bead")).toBeDisabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(slumber).toHaveCount(0);
  await trade.getByLabel("Token holder").fill("Iria");
  await trade.getByLabel("The holder touches another creature").check();
  await expect(button("Activate Blue bead")).toBeDisabled();
  await trade.getByLabel("Touched creature").fill("Lookout");
  await button("Activate Blue bead").click();
  await expect(trade.getByLabel("Hex Trader result")).toContainText("Iria used Slumber on Lookout");
  await expect(slumber).toBeVisible();

  await tab("Spells");
  await button("Refresh day").click();
  await tab("Actions");
  await combo("Hex to seal").selectOption("hex-disguise");
  await trade.getByLabel("Token description").fill("Gray feather");
  await trade.getByLabel("Sealed hours").fill("2");
  await bind.click();
  await expect(trade).toContainText("Gray feather · Disguise · 2 hours");
  await button("Recover Gray feather").click();
  await expect(trade.getByLabel("Hex Trader result")).toContainText("The Witch can use Disguise again.");
  await expect(trade).toContainText("Daily binding spent.");
});
