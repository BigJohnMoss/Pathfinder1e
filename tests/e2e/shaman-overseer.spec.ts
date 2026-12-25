import { expect, test } from "@playwright/test";

test("Overseer replaces primary spirit spells while retaining its spirit powers", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-overseer");
  await page.getByLabel("Wisdom base score").fill("18");
  await combo("Human +2").selectOption("wisdom");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await tab("Actions");
  await expect(button("Use Touch of Flame (standard action)")).toBeEnabled();
  await tab("Spells");
  await expect(cast("Charm Person")).toBeEnabled();
  await expect(cast("Burning Hands")).toHaveCount(0);

  await level.fill("4");
  await tab("Features");
  await combo("Wandering Spirit level 4").selectOption("shaman-spirit-waves");
  await tab("Spells");
  await expect(cast("Hideous Laughter")).toBeEnabled();
  await expect(cast("Hydraulic Push")).toBeEnabled();
  await cast("Charm Person").click();
  await expect(cast("Hydraulic Push")).toBeDisabled();
  await expect(cast("Slipstream")).toBeEnabled();

  await level.fill("17");
  for (const name of ["Hold Person", "Crushing Despair", "Feeblemind", "Suggestion, Mass", "Power Word Blind", "Irresistible Dance", "Dominate Monster"]) {
    await expect(cast(name)).toBeEnabled();
  }
  await expect(cast("Fireball")).toHaveCount(0);

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Spells");
  await expect(cast("Charm Person")).toBeDisabled();
  await expect(cast("Hydraulic Push")).toBeDisabled();
  await button("Refresh day").click();
  await expect(cast("Charm Person")).toBeEnabled();
  await expect(cast("Hydraulic Push")).toBeEnabled();
});
