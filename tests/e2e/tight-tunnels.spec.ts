import { expect, test } from "@playwright/test";

test("Cave Dweller moves through tunnels and rolls the scaling darkness bonus", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-cave-dweller");
  await level.fill("1");
  await tab("Actions");

  const movement = page.getByLabel("Tight Tunnels movement check", { exact: true });
  const distance = page.getByLabel("Tunnel distance in feet", { exact: true });
  await expect(movement).toHaveText("20 ft. within one move (30 ft. available)");
  await distance.fill("35");
  await expect(movement).toHaveText("35 ft. exceeds one move (30 ft. available)");
  await combo("Movement through a tunnel").selectOption("run");
  await distance.fill("115");
  await expect(movement).toHaveText("115 ft. within one run (120 ft. available)");
  const turn = page.getByLabel("Turn angle in degrees", { exact: true });
  await turn.fill("91");
  await expect(movement).toContainText("exceeds Tight Tunnels");
  await turn.fill("90");
  await expect(movement).toHaveText("115 ft. within one run (120 ft. available)");

  await combo("Skill to roll").selectOption("Perception");
  await expect(page.getByText("Tunnel Vision", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Darkvision 60 ft.", { exact: true })).toHaveCount(0);
  await level.fill("3");
  const senses = page.getByRole("region", { name: "Special senses" });
  await expect(senses.getByText("Darkvision 60 ft.", { exact: true })).toBeVisible();
  const tunnelVision = page.getByRole("article").filter({ has: page.getByText("Tunnel Vision", { exact: true }) });
  await expect(tunnelVision.getByRole("button", { name: "Roll with +1", exact: true })).toBeVisible();

  await level.fill("6");
  await button("Roll selected skill").click();
  const ordinary = Number(await page.getByLabel("Perception total", { exact: true }).first().textContent());
  await tunnelVision.getByRole("button", { name: "Roll with +2", exact: true }).click();
  await expect(page.getByLabel(/^Perception . Tunnel Vision total$/)).toHaveText(String(ordinary + 2));
  await level.fill("18");
  await expect(tunnelVision.getByRole("button", { name: "Roll with +6", exact: true })).toBeVisible();
});
