import { expect, test } from "@playwright/test";

test("Controlled Rage locks stat allocations while allowing skills and preserving core Rage advancement", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-urban-barbarian");
  await level.fill("11");
  await page.getByLabel("Strength base score", { exact: true }).fill("14");
  await page.getByLabel("Constitution base score", { exact: true }).fill("12");
  await tab("Features");
  await expect(combo("Rage Power level 2")).toBeVisible();
  await expect(combo("Rage Power level 10")).toBeVisible();
  await tab("Actions");

  const ac = page.getByText("AC / touch / flat-footed", { exact: true }).locator("xpath=following-sibling::dd");
  const baseline = Number((await ac.textContent())?.split("/")[0]);
  const will = page.getByRole("button", { name: /^Will roll, modifier / });
  const normalWill = await will.getAttribute("aria-label");
  const pool = page.getByLabel("Daily Rage rounds remaining", { exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });
  const allocation = combo("Controlled Rage allocation");
  const active = page.getByLabel("Controlled Rage active bonuses", { exact: true });

  await hp.fill("30");
  await expect(pool).toHaveText("25");
  await expect(allocation.getByRole("option")).toHaveCount(10);
  await allocation.selectOption("2-2-2");
  await button("Start Controlled Rage").click();
  await expect(allocation).toHaveCount(0);
  await expect(active).toHaveText(/Strength \+2 . Dexterity \+2 . Constitution \+2/);
  await expect(hp).toHaveValue("41");
  await expect(ac).toContainText((baseline + 1) + " /");
  await expect(will).toHaveAttribute("aria-label", normalWill ?? "");
  await expect(pool).toHaveText("24");
  await combo("Skill to roll").selectOption("Disable Device");
  await expect(button("Roll selected skill")).toBeEnabled();

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(hp).toHaveValue("41");
  await expect(active).toHaveText(/Strength \+2 . Dexterity \+2 . Constitution \+2/);
  await button("End Controlled Rage").click();
  await expect(hp).toHaveValue("30");
  await expect(button("Start Controlled Rage")).toBeDisabled();
  await button("Next round").click();
  await button("Next round").click();

  await level.fill("20");
  await expect(allocation.getByRole("option")).toHaveCount(15);
  await allocation.selectOption("8-0-0");
  await button("Start Controlled Rage").click();
  await expect(active).toHaveText("Strength +8");
  await expect(hp).toHaveValue("30");
  await button("End Controlled Rage").click();
  await expect(button("Start Controlled Rage")).toBeEnabled();

  await tab("Storage");
  await combo("Equipment catalogue").selectOption("hide-armor");
  await page.getByRole("article").filter({ hasText: "Hide armor" }).getByRole("checkbox", { name: "Equipped", exact: true }).check();
  await tab("Actions");
  await expect(page.getByLabel("Armor and load limits", { exact: true })).toContainText("Equipment attack penalty -3.");
});

test("Controlled Rage grants first-level Dexterity and keeps unboosted hit points after loading", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-urban-barbarian");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("1");
  await actions.click();
  const allocation = combo("Controlled Rage allocation");
  const hp = page.getByLabel("Current HP", { exact: true });
  const ac = page.getByText("AC / touch / flat-footed", { exact: true }).locator("xpath=following-sibling::dd");
  const baseline = Number((await ac.textContent())?.split("/")[0]);
  await expect(allocation.getByRole("option")).toHaveCount(6);
  await allocation.selectOption("0-4-0");
  await hp.fill("7");
  await button("Start Controlled Rage").click();
  await expect(ac).toContainText((baseline + 2) + " /");
  await expect(hp).toHaveValue("7");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(hp).toHaveValue("7");
  await expect(page.getByLabel("Controlled Rage active bonuses", { exact: true })).toHaveText("Dexterity +4");
  await button("End Controlled Rage").click();
  await expect(hp).toHaveValue("7");
});
