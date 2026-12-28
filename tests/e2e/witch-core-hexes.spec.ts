import { expect, test } from "@playwright/test";

test("Witch core hexes use Witch level, Intelligence, and separate daily flight and target limits", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const skillTotal = (skill: string) => page.getByLabel(`${skill} ranks`, { exact: true }).locator("xpath=ancestor::label").locator(".skill-total strong");
  const heal = page.getByRole("region", { name: "Witch Healing hex", exact: true });
  const sleep = page.getByRole("region", { name: "Witch Slumber hex", exact: true });
  const flight = page.getByRole("region", { name: "Witch Flight hex", exact: true });
  await combo("Class").selectOption("witch");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByLabel("Wisdom base score").fill("10");
  await combo("Human +2").selectOption("dexterity");
  await tab("Skills");
  const baseSwim = Number.parseInt(await skillTotal("Swim").textContent() ?? "", 10);
  const baseCraft = Number.parseInt(await skillTotal("Craft").textContent() ?? "", 10);
  await tab("Features");
  await combo("Hex level 1").selectOption("hex-cauldron");
  await combo("Hex level 2").selectOption("hex-flight");
  await combo("Hex level 4").selectOption("hex-healing");
  await combo("Hex level 6").selectOption("hex-slumber");
  await tab("Skills");
  await expect(skillTotal("Swim")).toHaveText(`+${baseSwim + 4}`);
  await expect(skillTotal("Craft (alchemy)")).toHaveText(`+${baseCraft + 4} class`);
  await tab("Actions");

  await expect(heal).toContainText("2d8 + 6 HP");
  await heal.getByLabel("Willing living creature").fill("Guide");
  await heal.getByRole("button", { name: "Use Healing hex", exact: true }).click();
  await expect(heal.getByLabel("Healing hex result")).toHaveText("Guide · 12 HP rolled.");
  await expect(heal.getByRole("button", { name: "Use Healing hex", exact: true })).toBeDisabled();

  await expect(sleep).toContainText("Will DC 17");
  await sleep.getByLabel("Slumber target").fill("Guard");
  await sleep.getByRole("button", { name: "Use Slumber", exact: true }).click();
  await expect(sleep).toContainText("6 rounds of sleep remaining.");

  await flight.getByRole("button", { name: "Use Feather Fall", exact: true }).click();
  await expect(flight).toContainText("6 rounds of Feather Fall remaining.");
  await flight.getByRole("button", { name: "Use Levitate", exact: true }).click();
  await expect(flight).toContainText("60 rounds of Levitate remaining.");
  await flight.getByLabel("Flight duration in minutes").fill("2");
  await flight.getByRole("button", { name: "Use Fly", exact: true }).click();
  await expect(flight).toContainText("20 rounds of flight remaining · 60 feet");
  await expect(flight.getByLabel("Flight minutes remaining")).toHaveText("4/6 minutes remaining today");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(flight.getByLabel("Flight minutes remaining")).toHaveText("4/6 minutes remaining today");
  await tab("Spells");
  await button("Refresh day").click();
  await tab("Actions");
  await expect(flight.getByLabel("Flight minutes remaining")).toHaveText("6/6 minutes remaining today");
  await expect(flight.getByRole("button", { name: "Use Levitate", exact: true })).toBeEnabled();
  await heal.getByLabel("Willing living creature").fill("guide");
  await expect(heal.getByRole("button", { name: "Use Healing hex", exact: true })).toBeDisabled();
  await sleep.getByLabel("Slumber target").fill("guard");
  await expect(sleep).toContainText("6 rounds of sleep remaining.");
});
