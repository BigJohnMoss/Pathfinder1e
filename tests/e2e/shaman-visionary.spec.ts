import { expect, test } from "@playwright/test";

test("Visionary retains its primary spirit and delays wandering spirit power", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const cast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });
  const wandering = combo("Wandering Spirit level 12");
  const earth = page.getByRole("region", { name: "Body of Earth (Shaman)", exact: true });

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-visionary");
  await page.getByLabel("Wisdom base score").fill("18");
  await combo("Human +2").selectOption("wisdom");
  await tab("Features");
  await combo("Spirit level 1").selectOption("shaman-spirit-flame");
  await tab("Spells");
  await expect(cast("Burning Hands")).toBeEnabled();
  await expect(cast("See Alignment")).toHaveCount(0);

  await level.fill("4");
  await expect(cast("See Alignment")).toBeEnabled();
  await expect(cast("See Invisibility")).toBeEnabled();
  await cast("See Alignment").click();
  await expect(cast("Burning Hands")).toBeDisabled();
  await tab("Features");
  await expect(combo("Hex level 2")).toBeVisible();
  await expect(combo("Hex level 4")).toBeVisible();
  await expect(combo("Wandering Spirit level 4")).toHaveCount(0);
  await level.fill("11");
  await expect(wandering).toHaveCount(0);
  await expect(combo("Wandering Hex level 6")).toHaveCount(0);

  await level.fill("12");
  await expect(wandering.locator('option[value="shaman-spirit-flame"]')).toHaveCount(0);
  await wandering.selectOption("shaman-spirit-stone");
  await tab("Actions");
  await expect(button("Use Touch of Acid (standard action)")).toBeEnabled();
  await expect(earth).toHaveCount(0);
  await tab("Spells");
  await expect(cast("Magic Stone")).toBeDisabled();
  await expect(cast("Legend Lore")).toBeEnabled();
  await button("Refresh day").click();
  await expect(cast("Magic Stone")).toBeEnabled();

  await level.fill("14");
  await tab("Features");
  await combo("Wandering Hex level 14").selectOption("shaman-spirit-hex-stone-stability");
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Features");
  await expect(wandering).toHaveValue("shaman-spirit-stone");
  await expect(combo("Wandering Hex level 14")).toHaveValue("shaman-spirit-hex-stone-stability");

  await level.fill("19");
  await tab("Actions");
  await expect(earth).toHaveCount(0);
  await level.fill("20");
  await expect(earth).toBeVisible();
  await tab("Features");
  await wandering.selectOption("shaman-spirit-life");
  const life = page.getByRole("region", { name: "Life spirit", exact: true });
  await expect(life.getByText("Healer’s Touch", { exact: true })).toBeVisible();
  await expect(life.getByLabel("Quick Healing uses")).toHaveCount(0);
});
