import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

for (const prepared of [true, false]) {
  test(`nonlethal knockout blocks ${prepared ? "prepared" : "spontaneous"} casts without spending resources`, async ({ page }) => {
    await page.goto("/");
    const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const search = page.getByLabel("Search spells");
    const className = prepared ? "Arcanist" : "Sorcerer";
    const slots = page.getByText(new RegExp(`^${className} slots:`));
    const remaining = async () => Number((await slots.textContent())?.match(/(\d+)\/\d+ 3rd-level/)?.[1]);
    const pool = page.getByLabel("Arcane Reservoir points");
    const cast = button("Cast Haste including self");
    const effect = page.locator(".active-effect-list li").filter({ has: page.getByText("Haste", { exact: true }) });
    await page.getByLabel("Class", { exact: true }).selectOption(className.toLowerCase());
    await page.getByLabel(prepared ? "Intelligence base score" : "Charisma base score").fill("18");
    await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("6");
    await tab("Spells");
    await search.fill("Haste");
    await button(prepared ? "Add Haste" : "Learn Haste").click();
    await search.fill("Resist Energy");
    await button(prepared ? "Add Resist Energy" : "Learn Resist Energy").click();
    await expect(button("Cast Resist Energy on self")).toBeEnabled();
    await search.fill("Haste");
    const start = await remaining();
    expect(start).toBeGreaterThan(0);
    await expect(cast).toBeEnabled();

    await tab("Actions");
    await page.getByLabel("Current HP", { exact: true }).fill("12");
    const nonlethal = page.getByLabel("Nonlethal damage", { exact: true });
    await nonlethal.fill("13");
    await expect(page.getByText("Nonlethal damage exceeds current HP: unconscious.")).toBeVisible();
    await tab("Spells");
    await search.fill("Haste");
    const blockedButtons = [cast, button("Cast Haste on others only")];
    if (prepared) blockedButtons.push(button("Quick cast Haste including self"), button("Quick cast Haste on others only"));
    for (const action of blockedButtons) await expect(action).toBeDisabled();
    await expect(page.getByText("You are unconscious from nonlethal damage and cannot cast spells.")).toBeVisible();
    expect(await remaining()).toBe(start);
    if (prepared) {
      await expect(pool).toHaveText(/^3\//);
      await expect(page.getByRole("checkbox", { name: "Boost Haste caster level", exact: true })).toBeDisabled();
    }

    await search.fill("Resist Energy");
    await expect(button("Cast Resist Energy on self")).toBeDisabled();
    if (prepared) await expect(button("Quick cast Resist Energy on self")).toBeDisabled();

    await tab("Actions");
    await expect(effect).toHaveCount(0);
    await button("Apply Haste").click();
    await expect(effect).toHaveCount(1);
    await button("Remove Haste").click();
    await nonlethal.fill("12");
    await button("Next round").click();
    await tab("Spells");
    await search.fill("Haste");
    if (prepared) {
      await page.getByRole("checkbox", { name: "Boost quick Haste caster level", exact: true }).check();
      await button("Quick cast Haste including self").click();
      await expect(pool).toHaveText(/^2\//);
    } else await cast.click();
    expect(await remaining()).toBe(start - 1);
    await tab("Actions");
    await expect(effect).toHaveCount(1);
    await expect(effect).toContainText(prepared ? "7 rounds" : "6 rounds");
  });
}
