import { expect, test } from "@playwright/test";

test("Scar extends the Witch’s target ranges by name and counts as a body-part connection for scrying", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("12");
  await tab("Features");
  await combo("Hex level 1").selectOption("hex-scar");
  await combo("Major Hex level 10").selectOption("major-hex-retribution");
  await combo("Major Hex level 12").selectOption("major-hex-nightmares");
  await tab("Actions");
  const scar = page.getByRole("region", { name: "Witch Scar", exact: true });
  const retribution = page.getByRole("region", { name: "Witch Retribution", exact: true });
  const nightmares = page.getByRole("region", { name: "Witch Nightmares", exact: true });
  await scar.getByLabel("Scar target").fill("Marsh   Warden");
  await scar.getByLabel("Scar design").fill("A silver ring");
  await scar.getByLabel("Target permits the touch").check();
  await button("Use Scar").click();
  await expect(scar.getByLabel("Scar status")).toContainText("Marsh Warden");

  await retribution.getByLabel("Retribution target").fill("Other guard");
  await retribution.getByLabel("Target distance in feet").fill("61");
  await expect(button("Use Retribution")).toBeDisabled();
  await retribution.getByLabel("Retribution target").fill("MARSH WARDEN");
  await retribution.getByLabel("Target distance in feet").fill("5281");
  await expect(button("Use Retribution")).toBeDisabled();
  await retribution.getByLabel("Target distance in feet").fill("5280");
  await expect(button("Use Retribution")).toBeEnabled();

  await nightmares.getByLabel("Nightmares target").fill("Marsh Warden");
  await nightmares.getByLabel("Distance in feet").fill("4000");
  await expect(button("Use Nightmares")).toBeEnabled();
  await button("Use Nightmares").click();
  await expect(nightmares.getByLabel("Nightmares result")).toContainText("Nightmares take hold.");

  await scar.getByText("Scry through this scar", { exact: true }).click();
  await scar.getByLabel("Scrying subject Will modifier").fill("14");
  await button("Resolve scrying save with scar").click();
  await expect(scar.getByLabel("Scar scrying result")).toContainText("Will 10 (rolled 6, −10 from the scar) vs. DC 15. The scrying sensor is established.");
  await scar.getByLabel("Subject is on another plane (+5 Will)").check();
  await button("Resolve scrying save with scar").click();
  await expect(scar.getByLabel("Scar scrying result")).toContainText("Will 15 (rolled 6, −10 from the scar) vs. DC 15. Negates scrying.");
  await expect(button("Resolve scrying save with scar")).toBeDisabled();
  await button("Withdraw scar (move action)").click();
  await expect(retribution.getByLabel("Target distance in feet")).toHaveAttribute("max", "60");
  await expect(button("Use Retribution")).toBeDisabled();
});
