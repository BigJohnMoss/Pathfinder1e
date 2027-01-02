import { expect, test } from "@playwright/test";

test("Fearless Rage and Internal Fortitude suppress relevant ongoing conditions during Rage", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("18");
  await combo("Additional class").selectOption("shaman");
  await page.getByLabel("Additional class levels", { exact: true }).fill("4");
  await combo("Shaman archetype").selectOption("shaman-animist");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("Rage Power level 8").selectOption("internal-fortitude");
  await combo("Rage Power level 12").selectOption("fearless-rage");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const reflex = async () => Number((await page.getByRole("button", { name: /^Reflex roll, modifier / }).getAttribute("aria-label"))?.split(" ").at(-1));
  const baseline = await reflex();
  await page.evaluate(() => { Math.random = () => 0; });
  await page.getByLabel("Condition rounds remaining", { exact: true }).fill("6");
  for (const condition of ["Frightened", "Sickened"]) {
    await combo("Target condition").selectOption(condition);
    await button("Roll Wrangle Condition").click();
    await expect(page.getByLabel("Wrangle Condition result")).toContainText("You and the target both have the condition.");
  }
  await expect.poll(reflex).toBe(baseline - 4);
  await expect(page.getByText("While frightened, flee from the source of fear if you can.")).toBeVisible();

  await button("Start Barbarian Rage").click();
  const defenses = page.getByRole("region", { name: "Special defenses", exact: true });
  await expect(defenses).toContainText("Immune to shaken and frightened");
  await expect(defenses).toContainText("Immune to sickened and nauseated");
  await expect.poll(reflex).toBe(baseline);
  await expect(page.getByText("While frightened, flee from the source of fear if you can.")).toHaveCount(0);

  await button("End Barbarian Rage").click();
  await expect(defenses.getByText("Immune to sickened and nauseated", { exact: true })).toHaveCount(0);
  await expect.poll(reflex).toBe(baseline - 5);
  await expect(page.getByText("While frightened, flee from the source of fear if you can.")).toBeVisible();
});

test("Scarred Rager cannot acquire a new condition covered by Internal Fortitude during Rage", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-scarred-rager");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await combo("Rage Power level 8").selectOption("internal-fortitude");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await combo("Incoming condition").selectOption("Nauseated");
  const record = button("Record condition for Tolerance");
  await expect(record).toBeEnabled();
  await button("Start Barbarian Rage").click();
  await expect(record).toBeDisabled();
  await expect(page.getByText("You are immune to nauseated.")).toBeVisible();
  await button("End Barbarian Rage").click();
  await expect(record).toBeEnabled();
  await expect(page.getByLabel("Nauseated Tolerance rounds remaining")).toHaveCount(0);
});
