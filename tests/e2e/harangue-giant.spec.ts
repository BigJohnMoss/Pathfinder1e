import { expect, test } from "@playwright/test";

test("Giant Stalker preserves Rage and gates its speech, Intimidate bonus, and scent", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-giant-stalker");
  await level.fill("1");
  await tab("Actions");
  const language = page.getByRole("checkbox", { name: "You know Giant outside Rage", exact: true });
  const temporarySpeech = page.getByText("You can speak Giant during this Rage.", { exact: true });
  const intimidate = page.getByRole("article").filter({ has: page.getByRole("button", { name: "Roll with +2", exact: true }) });
  const scent = page.getByRole("region", { name: "Special senses" }).getByText("Scent", { exact: true });
  await expect(scent).toHaveCount(0);
  await expect(temporarySpeech).toHaveCount(0);
  await combo("Skill to roll").selectOption("Intimidate");
  await button("Start Barbarian Rage").click();
  await expect(temporarySpeech).toBeVisible();
  await expect(intimidate).toHaveCount(0);

  await language.check();
  await button("Roll selected skill").click();
  const normal = Number(await page.getByLabel("Intimidate total", { exact: true }).first().textContent());
  await intimidate.getByRole("button", { name: "Roll with +2", exact: true }).click();
  await expect(page.getByLabel(/^Intimidate . Harangue Giant total$/)).toHaveText(String(normal + 2));
  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await tab("Actions");
  await expect(language).toBeChecked();
  await expect(temporarySpeech).toBeVisible();
  await button("End Barbarian Rage").click();
  await expect(temporarySpeech).toHaveCount(0);
  await combo("Skill to roll").selectOption("Intimidate");
  await expect(intimidate).toHaveCount(0);

  await level.fill("2");
  await expect(scent).toBeVisible();
  await expect(page.getByRole("region", { name: "Special senses" }).getByText(/only for humanoids with the giant subtype/i)).toBeVisible();
  await tab("Features");
  await expect(combo("Rage Power level 2")).toBeVisible();
  await level.fill("5");
  await expect(page.getByText("Improved Uncanny Dodge", { exact: true })).toBeVisible();
});
