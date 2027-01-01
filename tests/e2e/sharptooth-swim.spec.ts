import { expect, test } from "@playwright/test";

test("Sharptooth gains a swim speed at first level and improves movement and scent over time", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-sharptooth");
  await page.getByLabel("Strength base score", { exact: true }).fill("10");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const swim = page.getByLabel("Swim speed", { exact: true });
  const senses = page.getByRole("region", { name: "Special senses", exact: true });
  await expect(swim).toHaveText("10 ft.");
  await expect(senses.getByText("Scent", { exact: true })).toHaveCount(0);
  await combo("Skill to roll").selectOption("Swim");
  await button("Take 10").click();
  await expect(page.getByRole("region", { name: "Roll history", exact: true }).getByText(/Take 10.*\+ [89]/)).toBeVisible();

  await level.fill("2");
  await expect(senses.getByText("Scent", { exact: true })).toBeVisible();
  await expect(senses.getByText(/Keen Scent/)).toHaveCount(0);
  await level.fill("5");
  await expect(swim).toHaveText("15 ft.");
  await expect(senses.getByText("Keen Scent 180 ft.", { exact: true })).toBeVisible();
  await expect(senses.getByText(/Detect blood in the water up to 1 mile away/)).toBeVisible();
  await level.fill("20");
  await expect(swim).toHaveText("30 ft.");
  await page.getByRole("tab", { name: "Basic info", exact: true }).click();
  await combo("Class").selectOption("fighter");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await expect(swim).toHaveCount(0);
});
