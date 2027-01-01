import { expect, test } from "@playwright/test";

test("Stead Gait scales conditional saves and CMD independently of Rage", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-dreadnought");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const regular = page.getByRole("button", { name: /^Reflex roll, modifier / });
  const stead = page.getByRole("button", { name: /^Reflex save against slowing or immobilizing effects roll, modifier / });
  const regularBonus = async () => Number((await regular.getAttribute("aria-label"))?.split(" ").at(-1));
  const defense = page.getByText(/^Your CMD against grapple is /);
  const checkDefense = page.getByRole("checkbox", { name: "Incoming effect would slow or immobilize you", exact: true });
  const cmd = async () => Number((await defense.textContent())?.match(/is (\d+)/)?.[1]);
  await page.getByText("Combat maneuvers", { exact: true }).click();
  await combo("Maneuver").selectOption("grapple");
  for (const [rank, bonus] of [[1, 1], [11, 2], [20, 3]]) {
    await level.fill(String(rank));
    expect(Number((await stead.getAttribute("aria-label"))?.split(" ").at(-1))).toBe(await regularBonus() + bonus);
    const normal = await cmd();
    await checkDefense.check();
    expect(await cmd()).toBe(normal + bonus);
    await checkDefense.uncheck();
  }
});

test("Fearless Killer suppresses a fear condition only during Dead Calm", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-dreadnought");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("18");
  await combo("Additional class").selectOption("shaman");
  await page.getByLabel("Additional class levels", { exact: true }).fill("4");
  await combo("Shaman archetype").selectOption("shaman-animist");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const will = async () => Number((await page.getByRole("button", { name: /^Will roll, modifier / }).getAttribute("aria-label"))?.split(" ").at(-1));
  const base = await will();
  const defenses = page.getByRole("region", { name: "Special defenses" });
  const defense = defenses.getByText("Immune to fear effects", { exact: true });
  await expect(defense).toBeVisible();
  await expect(defenses.getByText(/while in rage/i)).toBeVisible();
  await combo("Target condition").selectOption("Shaken");
  await page.getByLabel("Condition rounds remaining", { exact: true }).fill("5");
  await page.evaluate(() => { Math.random = () => 0; });
  await button("Roll Wrangle Condition").click();
  expect(await will()).toBe(base - 2);

  await button("Start Dead Calm").click();
  await expect(defense).toBeVisible();
  await expect(defenses.getByText(/while in rage/i)).toHaveCount(0);
  expect(await will()).toBe(base + 1);
  await button("End Dead Calm").click();
  await expect(defenses.getByText(/while in rage/i)).toBeVisible();
  expect(await will()).toBe(base - 2);
});
