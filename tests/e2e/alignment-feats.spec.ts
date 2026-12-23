
import { expect, test } from "@playwright/test";

test("the feat picker checks the alignment of the saved character on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const open = () => button("Character & levels").click();
  const close = () => button("Close").click();
  const alignment = page.getByRole("combobox", { name: "Alignment", exact: true });
  await open();
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("fighter");
  await alignment.selectOption("neutral");
  await close();
  await tab("Feats");
  await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
  const search = page.getByRole("searchbox", { name: "Search feats" });
  const status = (name: string) => page.locator("details.feat-card").filter({
    has: page.locator("summary strong").filter({ hasText: new RegExp("^" + name + "$") }),
  }).locator(".feat-status");

  await search.fill("Summon Neutral Monster");
  await expect(status("Summon Neutral Monster")).toHaveText("Eligible");
  await search.fill("Summon Good Monster");
  await expect(status("Summon Good Monster")).toHaveText("Locked");
  await open();
  await alignment.selectOption("chaotic-good");
  await button("Save").click();
  await close();
  await expect(status("Summon Good Monster")).toHaveText("Eligible");
  await search.fill("Summon Neutral Monster");
  await expect(status("Summon Neutral Monster")).toHaveText("Locked");

  await page.reload();
  await open();
  await button("Load").click();
  await expect(alignment).toHaveValue("chaotic-good");
  await close();
  await tab("Feats");
  await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
  await search.fill("Summon Good Monster");
  await expect(status("Summon Good Monster")).toHaveText("Eligible");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
