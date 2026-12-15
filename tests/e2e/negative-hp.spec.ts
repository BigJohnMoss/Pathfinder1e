import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("damage, healing, autosave, save/load and export keep negative HP", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const hp = page.getByLabel("Current HP", { exact: true });
  const amount = page.getByLabel("Hit point adjustment", { exact: true });
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await tab("Actions");
  await hp.fill("4");
  await amount.fill("4");
  await button("Take 4 damage").click();
  await expect(hp).toHaveValue("0");
  await expect(page.getByText(/^Below 0 HP/)).toHaveCount(0);
  await hp.fill("4");
  await page.getByLabel("Nonlethal damage", { exact: true }).fill("1");
  await amount.fill("7");
  await button("Take 7 damage").click();
  await expect(hp).toHaveValue("-3");
  await expect(page.getByText(/^Below 0 HP/)).toBeVisible();
  await expect(page.getByText(/Nonlethal damage exceeds current HP/)).toHaveCount(0);

  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("pf1e-character-autosave") ?? "{}").draft?.currentHitPoints)).toBe(-3);
  await page.reload();
  await button("Recover autosave").click();
  await tab("Actions");
  await expect(hp).toHaveValue("-3");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(hp).toHaveValue("-3");

  const [download] = await Promise.all([page.waitForEvent("download"), button("Export").click()]);
  const json = await readFile((await download.path())!);
  expect(JSON.parse(json.toString()).currentHitPoints).toBe(-3);
  await hp.fill("4");
  await page.getByLabel("Import character file").setInputFiles({
    name: "negative-hp.json", mimeType: "application/json", buffer: json,
  });
  await expect(page.getByText("Imported character")).toBeVisible();
  await tab("Actions");
  await expect(hp).toHaveValue("-3");
  await amount.fill("2");
  await button("Receive magical healing (2)").click();
  await expect(hp).toHaveValue("-1");
  await button("Receive magical healing (2)").click();
  await expect(hp).toHaveValue("1");

  await hp.fill("");
  await hp.pressSequentially("-7");
  await hp.blur();
  await expect(hp).toHaveValue("-7");
  await hp.fill("");
  await hp.blur();
  await expect(hp).toHaveValue("-7");
});

test("energy resistance and temporary HP apply before remaining damage can make HP negative", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const hp = page.getByLabel("Current HP", { exact: true });
  const temporary = page.getByLabel("Temporary HP", { exact: true });
  await page.getByLabel("Class", { exact: true }).selectOption("fighter");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();
  await page.getByText("Receive Resist Energy", { exact: true }).click();
  await page.getByLabel("Received Resist Energy type").selectOption("fire");
  await page.getByLabel("Received Resist Energy strength").selectOption("20");
  await page.getByLabel("Received Resist Energy time left").fill("70");
  await button("Apply received Resist Energy").click();

  await hp.fill("4");
  await temporary.fill("2");
  await page.getByRole("combobox", { name: "Incoming damage type", exact: true }).selectOption("fire");
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("27");
  await button("Take 27 damage").click();
  await expect(hp).toHaveValue("-1");
  await expect(temporary).toHaveValue("0");
});
