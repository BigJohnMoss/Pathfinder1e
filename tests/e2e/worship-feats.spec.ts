import { expect, test } from "@playwright/test";

test("the mobile builder checks deity alignment for worship feats and restores saved choices", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const open = () => button("Character & levels").click();
  const close = () => button("Close").click();
  const worship = page.getByRole("combobox", { name: "Worshipped deity", exact: true });
  const alignment = page.getByRole("combobox", { name: "Alignment", exact: true });
  const search = page.getByRole("searchbox", { name: "Search feats" });
  const status = (name: string) => page.locator("details.feat-card").filter({ has: page.locator("summary strong").filter({ hasText: new RegExp(`^${name}$`) }) }).locator(".feat-status");
  const showFeats = async () => {
    await page.getByRole("tab", { name: "Feats", exact: true }).click();
    await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
  };

  await open();
  await page.getByRole("combobox", { name: "Class", exact: true }).selectOption("fighter");
  await page.getByLabel("Wisdom base score", { exact: true }).fill("13");
  await alignment.selectOption("lawful-good");
  await worship.selectOption("deity-sarenrae");
  await close();
  await showFeats();
  await search.fill("Believer's Boon");
  await expect(status("Believer's Boon")).toHaveText("Eligible");
  await search.fill("Divine Communion");
  await expect(status("Divine Communion")).toHaveText("Locked");
  await search.fill("Potent Holy Symbol");
  await expect(status("Potent Holy Symbol")).toHaveText("Eligible");

  await open();
  await worship.selectOption("deity-iomedae");
  await button("Save").click();
  await close();
  await search.fill("Divine Communion");
  await expect(status("Divine Communion")).toHaveText("Eligible");

  await page.reload();
  await open();
  await button("Load").click();
  await expect(worship).toHaveValue("deity-iomedae");
  await expect(alignment).toHaveValue("lawful-good");
  await close();
  await showFeats();
  await search.fill("Divine Communion");
  await expect(status("Divine Communion")).toHaveText("Eligible");
  await open();
  await worship.selectOption("");
  await close();
  await expect(status("Divine Communion")).toHaveText("Locked");
  await search.fill("Believer's Boon");
  await expect(status("Believer's Boon")).toHaveText("Locked");
});

test("deity alignment comes from an archetype worship option", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Class", { exact: true }).selectOption("druid");
  await page.getByLabel("Archetype", { exact: true }).selectOption("druid-kraken-caller");
  await page.getByLabel("Wisdom base score", { exact: true }).fill("13");
  await page.getByLabel("Alignment", { exact: true }).selectOption("chaotic-neutral");
  await page.getByRole("tab", { name: "Features", exact: true }).click();
  await page.getByRole("combobox", { name: "Call of the Waves (Ex) level 1", exact: true }).selectOption("kraken-caller-deity-besmara");
  await page.getByRole("tab", { name: "Feats", exact: true }).click();
  await page.getByRole("combobox", { name: "Availability", exact: true }).selectOption("all");
  const search = page.getByRole("searchbox", { name: "Search feats" });
  await search.fill("Divine Communion");
  const status = page.locator("details.feat-card").filter({ has: page.locator("summary strong").filter({ hasText: /^Divine Communion$/ }) }).locator(".feat-status");
  await expect(status).toHaveText("Eligible");
  await page.getByLabel("Alignment", { exact: true }).selectOption("neutral");
  await expect(status).toHaveText("Locked");
});
