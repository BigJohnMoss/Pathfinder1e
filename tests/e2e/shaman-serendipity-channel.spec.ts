import { expect, test } from "@playwright/test";

test("Channel Luck uses alignment, honors Selective Channeling and resolves each creature", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const channel = page.getByRole("region", { name: "Channel Luck", exact: true });
  const card = (name: string) => page.locator("details.feat-card").filter({
    has: page.locator("summary strong").filter({ hasText: new RegExp(`^${name}$`) }),
  });
  const showFeat = async (name: string) => {
    await combo("Availability").selectOption("all");
    await page.getByRole("searchbox", { name: "Search feats" }).fill(name);
  };
  const acquireFeat = async (name: string) => {
    await card(name).locator("summary").click();
    await card(name).getByRole("button", { name: "Add to open slot", exact: true }).click();
  };

  await combo("Class").selectOption("shaman");
  await expect(combo("Archetype").locator('option[value="shaman-serendipity-shaman"]')).toHaveAttribute("disabled", "");
  await page.getByLabel("Charisma base score").fill("16");
  await combo("Human +2").selectOption("dexterity");
  await level.fill("10");
  await tab("Feats");
  await showFeat("Defiant Luck");
  await acquireFeat("Defiant Luck");
  await combo("Archetype").selectOption("shaman-serendipity-shaman");
  await showFeat("Selective Channeling");
  const selective = card("Selective Channeling").locator(".feat-status");
  await expect(selective).toHaveText("Locked");
  await tab("Features");
  await combo("Wandering Hex level 6").selectOption("shaman-serendipity-hex-channel-luck");
  await tab("Feats");
  await showFeat("Selective Channeling");
  await expect(selective).toHaveText("Eligible");
  await acquireFeat("Selective Channeling");

  await tab("Actions");
  await expect(channel).toContainText("5d6 · Will DC 18");
  await expect(channel.getByLabel("Channel Luck uses")).toHaveText("6/6 uses remaining");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Add Channel Luck recipient").click();
  await button("Add Channel Luck recipient").click();
  await channel.getByLabel("Creature 1 name").fill("Guard");
  await channel.getByLabel("Creature 2 name").fill("Scout");
  await channel.getByLabel("Exclude creature 2").check();
  await button("Use Channel Luck").click();
  await expect(channel.getByLabel("Channel Luck result")).toContainText("Guard: 10 HP healed.");
  await expect(channel.getByLabel("Channel Luck result")).toContainText("Excluded: Scout.");
  await expect(button("Spend Channel Luck (Guard) +3 bonus")).toBeVisible();
  await button("Spend Channel Luck (Guard) +3 bonus").click();
  await expect(button("Spend Channel Luck (Guard) +3 bonus")).toHaveCount(0);

  await combo("Channel Luck energy").selectOption("negative");
  await combo("Channel Luck mode").selectOption("harm");
  await channel.getByLabel("Exclude creature 2").uncheck();
  await channel.getByLabel("Creature 1 Will modifier").fill("10");
  await button("Use Channel Luck").click();
  await expect(channel.getByLabel("Channel Luck result")).toContainText("Guard: Will 21 (saved), 10 damage.");
  await expect(channel.getByLabel("Channel Luck result")).toContainText("Scout: Will 11 (failed), 10 damage.");
  const penalty = page.getByText(/^−3 on all d20 rolls\./);
  await expect(penalty).toContainText("2 rounds");
  await button("Next round").click();
  await expect(penalty).toContainText("1 round");
  await button("Next round").click();
  await expect(penalty).toHaveCount(0);

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(combo("Channel Luck energy")).toHaveValue("negative");
  await expect(channel.getByLabel("Channel Luck uses")).toHaveText("4/6 uses remaining");
  await combo("Alignment").selectOption("neutral-good");
  await expect(combo("Channel Luck energy")).toHaveCount(0);
  await expect(combo("Channel Luck mode").locator("option")).toHaveText(["Heal living", "Harm undead"]);
  await combo("Channel Luck mode").selectOption("harm");
  await button("Add Channel Luck recipient").click();
  await channel.getByLabel("Creature 1 name").fill("Skeleton");
  await channel.getByLabel("Creature 1 Will modifier").fill("10");
  await page.evaluate(() => { Math.random = () => 0.5; });
  await button("Use Channel Luck").click();
  await expect(channel.getByLabel("Channel Luck result")).toContainText("Skeleton: Will 21 (saved), 10 damage.");
  await expect(channel.getByLabel("Channel Luck result")).toContainText("20 damage per eligible creature.");
});
