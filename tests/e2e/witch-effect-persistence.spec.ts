import { expect, test } from "@playwright/test";

test("A harvested venom dose above DC 20 stays available after reload", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const stock = combo("Poison source");
  const poison = page.getByRole("region", { name: "Familiar poison", exact: true });
  const label = "Harvested Siphoner Poison 1 (DC 24)";

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-venom-siphoner");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("20");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("wizard-familiar-bat");
  await tab("Actions");
  await button("Spend 10 minutes to collect venom").click();
  await expect(stock.getByRole("option", { name: label, exact: true })).toHaveCount(1);
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(stock.getByRole("option", { name: label, exact: true })).toHaveCount(1);
  await stock.selectOption({ label });
  await poison.getByLabel("Exposed creature").fill("Bandit");
  await poison.getByLabel("A weapon carrying this dose injured the creature").check();
  await button("Resolve poison exposure").click();
  await expect(poison.getByLabel("Poison status for Bandit")).toHaveText("6 saves remaining · DC 24");
  await expect(stock.getByRole("option", { name: label, exact: true })).toHaveCount(0);
});

test("Synergist's long Jet still counts as used after reloading the same round", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const jet = page.getByRole("region", { name: "Symbiosis Jet", exact: true });
  const move = button("Jet backward (full-round action)");
  const confirmRoute = async () => {
    await jet.getByLabel("You are underwater").check();
    await jet.getByLabel("The route straight behind you is clear").check();
  };

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-synergist");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("11");
  await tab("Features");
  await combo("Witch's Familiar level 1").selectOption("witch-familiar-octopus");
  await tab("Actions");
  await button("Meld with familiar (standard action)").click();
  await confirmRoute();
  await jet.getByLabel("Symbiosis Jet distance (feet)").fill("160");
  await move.click();
  await expect(move).toBeDisabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await confirmRoute();
  await expect(jet.getByText("Jet used this round.")).toBeVisible();
  await expect(move).toBeDisabled();
  await button("Next round").click();
  await expect(move).toBeEnabled();
});
