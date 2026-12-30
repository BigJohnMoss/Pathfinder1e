import { expect, test } from "@playwright/test";

test("Venom Siphoner fixes a poison choice to the familiar and preserves active doses across replacement", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const familiar = combo("Witch's Familiar level 1");
  const companion = page.locator("article.companion-card");
  const poison = page.getByRole("region", { name: "Familiar poison", exact: true });
  const delivery = combo("Poison delivery");

  await combo("Class").selectOption("witch");
  await combo("Archetype").selectOption("witch-venom-siphoner");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await tab("Features");
  await expect(combo("Hex level 1")).toHaveCount(0);
  await expect(combo("Hex level 2")).toHaveCount(0);
  await expect(combo("Hex level 6")).toHaveCount(0);
  await familiar.selectOption("wizard-familiar-cat");
  await companion.getByText("Level abilities", { exact: true }).click();
  await expect(companion.getByText("Alertness", { exact: true })).toHaveCount(0);
  await expect(companion.getByText("Improved evasion", { exact: true })).toBeVisible();

  await tab("Actions");
  await delivery.selectOption("claw");
  await button("Bind familiar poison").click();
  await expect(delivery).toHaveCount(0);
  await expect(poison).toContainText("claws injury");
  await poison.getByLabel("Exposed creature").fill("Scout");
  await poison.getByLabel("The poison attack injured this creature").check();
  await poison.getByRole("button", { name: "Resolve poison exposure" }).click();
  await expect(poison.getByLabel("Familiar poison result")).toContainText("Dexterity damage.");
  await expect(poison.getByLabel("Poison status for Scout")).toHaveText(/6 saves remaining · DC \d+/);

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(delivery).toHaveCount(0);
  await expect(poison.getByLabel("Poison status for Scout")).toBeVisible();
  await tab("Features");
  await familiar.selectOption("wizard-familiar-toad");
  await tab("Actions");
  await expect(poison).toContainText("ranged touch, no damage");
  await expect(poison.getByLabel("The ranged touch attack hit this creature")).toBeVisible();

  await tab("Features");
  await familiar.selectOption("witch-familiar-scorpion");
  await tab("Actions");
  await delivery.selectOption("empower");
  await button("Bind familiar poison").click();
  await poison.getByLabel("Exposed creature").fill("Guard");
  await poison.getByLabel("The poison attack injured this creature").check();
  await poison.getByRole("button", { name: "Resolve poison exposure" }).click();
  await expect(poison.getByLabel("Poison status for Guard")).toHaveText("9 saves remaining · DC 10");
  await expect(poison.getByLabel("Familiar poison result")).toContainText("Sickened for 1 round.");
  await poison.getByRole("button", { name: "Resolve Scout’s next poison save" }).click();
  await expect(poison.getByLabel("Poison status for Scout")).toHaveText(/5 saves remaining · DC \d+/);
});
