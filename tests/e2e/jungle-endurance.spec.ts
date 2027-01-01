import { expect, test } from "@playwright/test";

test("Jungle Endurance and damage reduction scale with level and double DR only against swarms", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-jungle-rager");
  await level.fill("2");
  await page.getByRole("tab", { name: "Actions", exact: true }).click();

  const regular = page.getByRole("button", { name: /^Fortitude roll, modifier / });
  const endurance = page.getByRole("button", { name: /^Fortitude save against hot weather and disease roll, modifier / });
  await expect(endurance).toHaveCount(0);
  for (const [rank, bonus] of [[3, 1], [6, 2], [18, 6]]) {
    await level.fill(String(rank));
    const base = Number((await regular.getAttribute("aria-label"))?.split(" ").at(-1));
    expect(Number((await endurance.getAttribute("aria-label"))?.split(" ").at(-1))).toBe(base + bonus);
  }
  await level.fill("7");
  const swarm = page.getByRole("checkbox", { name: "Damage came from a creature with the swarm subtype", exact: true });
  await expect(swarm).toHaveCount(0);

  await level.fill("8");
  const hp = page.getByLabel("Current HP", { exact: true });
  await hp.fill("30");
  await page.getByLabel("Hit point adjustment", { exact: true }).fill("10");
  const damage = button("Take 10 damage");
  await damage.click();
  await expect(hp).toHaveValue("21");
  await swarm.check();
  await damage.click();
  await expect(hp).toHaveValue("13");

  const damageType = combo("Incoming damage type");
  await damageType.selectOption("fire");
  await damage.click();
  await expect(hp).toHaveValue("3");
  await level.fill("11");
  await hp.fill("30");
  await damageType.selectOption("physical");
  await damage.click();
  await expect(hp).toHaveValue("24");

  await level.fill("20");
  await hp.fill("30");
  await damage.click();
  await expect(hp).toHaveValue("30");
});
