import { expect, test } from "@playwright/test";

test("Witch Disguise tracks hours and disbelief while Major Healing uses its own recipient limit", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const illusion = page.getByRole("region", { name: "Witch Disguise", exact: true });
  const major = page.getByRole("region", { name: "Witch Major Healing hex", exact: true });
  const minor = page.getByRole("region", { name: "Witch Healing hex", exact: true });

  await combo("Class").selectOption("witch");
  await combo("Human +2").selectOption("dexterity");
  await page.getByLabel("Intelligence base score").fill("18");
  await level.fill("12");
  await tab("Features");
  await combo("Hex level 1").selectOption("hex-disguise");
  await combo("Major Hex level 10").selectOption("major-hex-major-healing");
  await expect(combo("Major Hex level 10")).toHaveValue("major-hex-major-healing");
  await combo("Hex level 2").selectOption("hex-healing");
  await tab("Actions");

  await illusion.getByLabel("Disguise appearance").fill("Cloaked courier");
  await illusion.getByLabel("Disguise duration in hours").fill("2");
  await button("Use Disguise").click();
  await expect(illusion.getByLabel("Active Disguise")).toHaveText("Disguise · Cloaked courier · 1200 rounds remaining");
  await combo("Skill to roll").selectOption("Disguise");
  await expect(button("Roll with +10")).toBeVisible();
  await illusion.getByRole("button", { name: "Roll observer’s Will save", exact: true }).click();
  await expect(illusion.getByLabel("Disguise disbelief result")).toContainText("DC 20. Believes the disguise.");

  await expect(major).toContainText("3d8 + 12 HP");
  await major.getByLabel("Willing living creature").fill("Guide");
  await button("Use Major Healing hex").click();
  await expect(major.getByLabel("Major Healing hex result")).toHaveText("Guide · 21 HP rolled.");
  await expect(button("Use Major Healing hex")).toBeDisabled();
  await minor.getByLabel("Willing living creature").fill("Guide");
  await expect(button("Use Healing hex")).toBeEnabled();
  await button("Use Healing hex").click();
  await expect(minor.getByLabel("Healing hex result")).toHaveText("Guide · 16 HP rolled.");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(illusion.getByLabel("Disguise hours remaining")).toHaveText("10/12 hours remaining today");
  await expect(illusion.getByLabel("Active Disguise")).toContainText("Cloaked courier");
  await illusion.getByLabel("Observer Will save modifier").fill("20");
  await illusion.getByRole("button", { name: "Roll observer’s Will save", exact: true }).click();
  await expect(illusion.getByLabel("Disguise disbelief result")).toContainText("Disbelieves the illusion.");
  await major.getByLabel("Willing living creature").fill("guide");
  await expect(button("Use Major Healing hex")).toBeDisabled();
  await level.fill("15");
  await expect(major).toContainText("4d8 + 15 HP");
  await major.getByLabel("Willing living creature").fill("Scout");
  await button("Use Major Healing hex").click();
  await expect(major.getByLabel("Major Healing hex result")).toHaveText("Scout · 27 HP rolled.");
  await tab("Spells");
  await button("Refresh day").click();
  await tab("Actions");
  await expect(illusion.getByLabel("Disguise hours remaining")).toHaveText("15/15 hours remaining today");
  await expect(illusion.getByLabel("Active Disguise")).toHaveCount(0);
});

test("An Unsworn Shaman borrows Disguise using Shaman Wisdom and a separate daily budget", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const illusion = page.getByRole("region", { name: "Shaman Disguise", exact: true });
  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-unsworn-shaman");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("4");
  await page.getByLabel("Wisdom base score").fill("16");
  await page.getByLabel("Intelligence base score").fill("10");
  await combo("Human +2").selectOption("dexterity");
  await tab("Spells");
  await combo("Minor Spirit level 1").selectOption("hex-disguise");
  await button("Refresh day").click();
  await tab("Actions");
  await illusion.getByLabel("Disguise appearance").fill("Courier");
  await button("Use Disguise").click();
  await expect(illusion.getByLabel("Disguise hours remaining")).toHaveText("3/4 hours remaining today");
  await illusion.getByRole("button", { name: "Roll observer’s Will save", exact: true }).click();
  await expect(illusion.getByLabel("Disguise disbelief result")).toContainText("DC 15. Believes the disguise.");
});
