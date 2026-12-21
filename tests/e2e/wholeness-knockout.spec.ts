import { expect, test } from "@playwright/test";

for (const spirit of [false, true]) {
  const title = spirit ? "Wholeness of Body and Spirit" : "Wholeness of Body";
  test(`${title} cannot start during nonlethal knockout`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    await button("Character & levels").click();
    await page.getByLabel("Class", { exact: true }).selectOption("monk");
    if (spirit) await page.getByLabel("Archetype", { exact: true }).selectOption("monk-softstrike-monk");
    await page.locator('input[type="number"][min="1"][max="20"]').fill("7");
    await page.getByLabel("Wisdom base score", { exact: true }).fill("14");
    await button("Close").click();
    await page.getByRole("tab", { name: "Actions", exact: true }).click();

    const hp = page.getByLabel("Current HP", { exact: true });
    const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
    const panel = page.getByRole("group", { name: title, exact: true });
    const heal = button(`Use ${title} (2 ki)`);
    const log = page.getByLabel(`${title} total`, { exact: true });
    const ki = (amount: number) => panel.getByText(new RegExp(`^${amount} ki available`));
    const knockout = page.getByText("Nonlethal damage exceeds current HP: unconscious.");
    await hp.fill("12");
    await nonlethal.fill("13");
    await expect(knockout).toBeVisible();
    await expect(heal).toBeDisabled();
    await expect(panel.getByText(/unconscious.*use Wholeness/)).toBeVisible();

    const target = panel.getByRole("combobox", { name: "Wholeness recipient", exact: true });
    const pactBox = panel.getByRole("checkbox", { name: "Spend 1 additional ki to attempt a pact of life", exact: true });
    const pact = button(`Use ${title} (3 ki)`);
    const pactSave = page.getByLabel("Pact of life Will save total", { exact: true });
    const targetDamage = panel.getByLabel("Wholeness recipient nonlethal damage", { exact: true });
    if (spirit) {
      await target.selectOption("other");
      await panel.getByLabel("Wholeness recipient name", { exact: true }).fill("Guard");
      await targetDamage.fill("9");
      await expect(heal).toBeDisabled();
      await target.selectOption("foe");
      await pactBox.check();
      await expect(pact).toBeDisabled();
      await expect(pactBox).toBeChecked();
      await expect(targetDamage).toHaveValue("9");
      await expect(pactSave).toHaveCount(0);
    }
    await expect(log).toHaveCount(0);
    await expect(ki(5)).toBeVisible();

    await button("Receive magical healing (1)").click();
    await expect(knockout).toHaveCount(0);
    await expect(ki(5)).toBeVisible();
    if (spirit) {
      await expect(pact).toBeEnabled();
      await target.selectOption("self");
    }

    await hp.fill("12");
    await nonlethal.fill("12");
    await expect(page.getByText("Nonlethal damage equals current HP: staggered.")).toBeVisible();
    await heal.click();
    await expect(hp).toHaveValue(spirit ? "12" : "19");
    await expect(nonlethal).toHaveValue("5");
    await expect(log).toHaveCount(1);
    await expect(ki(3)).toBeVisible();

    if (spirit) {
      await button("Next round").click();
      await target.selectOption("foe");
      await pactBox.check();
      await pact.click();
      await expect(pactSave).toHaveCount(1);
      await expect(targetDamage).toHaveValue("2");
      await expect(ki(0)).toBeVisible();
    }
  });
}
