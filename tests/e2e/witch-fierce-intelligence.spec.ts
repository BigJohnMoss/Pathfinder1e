import { expect, test } from "@playwright/test";

test("Fierce Intelligence raises Witch spell and hex values while the sheet keeps the base score", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const intelligence = page.getByLabel("Intelligence base score", { exact: true });
  const search = page.getByLabel("Search spells", { exact: true });
  const sourceSearch = page.getByLabel("Search Fetish mask spellbook", { exact: true });
  const evilEye = page.getByRole("region", { name: "Witch Evil Eye", exact: true });

  await combo("Class").selectOption("witch");
  await combo("Ancestry").selectOption("half-orc");
  await combo("Half-Orc +2").selectOption("strength");
  await intelligence.fill("10");
  await combo("Archetype").selectOption("witch-scarred-witch-doctor");
  await tab("Spells");
  await expect(page.getByText("0/4 chosen")).toBeVisible();
  await sourceSearch.fill("Cause Fear");
  await page.getByRole("checkbox", { name: "Cause Fear level 1", exact: true }).check();
  await search.fill("Cause Fear");
  const spell = page.locator(".spell-list article").filter({ has: page.getByText("Cause Fear", { exact: true }) });
  await expect(spell).toContainText("level 1 · DC 12");
  await button("Add Cause Fear").click();
  await expect(button("Quick cast Cause Fear")).toBeEnabled();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(button("Quick cast Cause Fear")).toBeEnabled();

  await level.fill("2");
  await tab("Features");
  await combo("Hex level 2").selectOption("hex-evil-eye");
  await tab("Actions");
  await expect(evilEye).toContainText("Will DC 12");
  await evilEye.getByLabel("Evil Eye target").fill("Guard");
  await evilEye.getByRole("button", { name: "Use Evil Eye", exact: true }).click();
  await expect(evilEye.getByLabel("Evil Eye result")).toContainText("for 4 rounds");
  await tab("Basic info");
  await expect(intelligence).toHaveValue("10");
  await tab("Actions");
  await expect(combo("Skill to roll").locator("option[value='Spellcraft']")).toHaveText("Spellcraft (+0)");
});
