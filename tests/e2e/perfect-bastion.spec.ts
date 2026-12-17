import { expect, test } from "@playwright/test";

test("Perfect Bastion takes signed damage and skips only the round after damage from another source", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const actions = () => page.getByRole("tab", { name: "Actions", exact: true }).click();
  const next = button("Next round");
  const hp = page.getByLabel("Current HP", { exact: true });
  const amount = page.getByLabel("Hit point adjustment", { exact: true });
  const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
  const outsideSource = page.getByRole("checkbox", { name: "Damage is not from the active Bastion of Good target" });
  const pending = page.getByText("Regeneration will be suppressed next round.");
  const suppressed = page.getByText("Regeneration is suppressed this round.");

  await page.getByLabel("Class", { exact: true }).selectOption("paladin");
  await page.getByLabel("Constitution base score").fill("14");
  await page.locator('input[type="number"][min="1"][max="20"]').fill("20");
  await page.getByLabel("Archetype", { exact: true }).selectOption("paladin-sacred-shield");
  await actions();
  await hp.fill("4");
  await next.click();
  await expect(hp).toHaveValue("4");
  await expect(outsideSource).toHaveCount(0);

  await button("Activate Perfect Bastion").click();
  await expect(page.getByText(/Regeneration restores HP on eligible rounds/)).toBeVisible();
  await hp.fill("-14");
  await next.click();
  await expect(hp).toHaveValue("-4");
  await hp.fill("4");
  await amount.fill("7");
  await button("Take 7 damage").click();
  await expect(hp).toHaveValue("-3");
  await expect(nonlethal).toHaveValue("0");
  await expect(page.getByText(/active regeneration prevents death/)).toBeVisible();
  await next.click();
  await expect(hp).toHaveValue("7");

  await nonlethal.fill("12");
  await outsideSource.check();
  await button("Take 7 damage").click();
  await expect(hp).toHaveValue("0");
  await expect(outsideSource).not.toBeChecked();
  await expect(pending).toBeVisible();
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions();
  await expect(pending).toBeVisible();
  await expect(nonlethal).toHaveValue("12");
  await next.click();
  await expect(hp).toHaveValue("0");
  await expect(suppressed).toBeVisible();
  await expect(pending).toHaveCount(0);
  await expect(nonlethal).toHaveValue("12");

  // A distinct qualifying hit while already suppressed suppresses the following round as well.
  await outsideSource.check();
  await amount.fill("1");
  await button("Take 1 damage").click();
  await expect(hp).toHaveValue("-1");
  await expect(suppressed).toBeVisible();
  await expect(pending).toBeVisible();
  await next.click();
  await expect(hp).toHaveValue("-1");
  await expect(suppressed).toBeVisible();
  await next.click();
  await expect(hp).toHaveValue("9");
  await expect(nonlethal).toHaveValue("2");
  await expect(suppressed).toHaveCount(0);

  await hp.fill("-13");
  await outsideSource.check();
  await button("Take 1 damage").click();
  await expect(hp).toHaveValue("-14");
  await next.click();
  await expect(page.getByText(/At or past the normal death threshold/)).toBeVisible();
  await next.click();
  await expect(hp).toHaveValue("-14");
  await expect(page.getByText(/Resolve the normal death threshold at the table/)).toBeVisible();

  await hp.fill("5");
  await button("Deactivate Perfect Bastion").click();
  await next.click();
  await expect(hp).toHaveValue("5");
});
