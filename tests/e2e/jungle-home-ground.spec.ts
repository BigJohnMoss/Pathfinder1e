import { expect, test } from "@playwright/test";

test("Home Ground Advantage scales cover and concealment and grants Supremacy in the chosen terrain", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.2; });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const actions = page.getByRole("tab", { name: "Actions", exact: true });
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  await combo("Class").selectOption("barbarian");
  await combo("Archetype").selectOption("barbarian-jungle-rager");
  await level.fill("1");
  await actions.click();
  const terrain = combo("Home terrain");
  await expect(terrain).toHaveCount(0);
  await level.fill("2");

  const home = page.getByRole("checkbox", { name: "In your home terrain", exact: true });
  const cover = combo("Incoming cover");
  const ac = page.getByText("AC / touch / flat-footed", { exact: true }).locator("xpath=following-sibling::dd");
  const normal = Number((await ac.textContent())?.split("/")[0]);
  const covered = page.getByLabel("AC with cover", { exact: true });
  const concealment = page.getByLabel("Incoming concealment miss chance (%)", { exact: true });
  const effective = page.getByLabel("Incoming concealment chance", { exact: true });
  await expect(home).toBeDisabled();
  await terrain.selectOption("ranger-terrain-forest");
  await cover.selectOption("cover");
  await expect(covered).toHaveText(String(normal + 4));
  await concealment.fill("20");
  await expect(effective).toHaveText("20%");
  await home.check();
  await expect(covered).toHaveText(String(normal + 5));
  await expect(effective).toHaveText("25%");
  await button("Roll incoming concealment").click();
  await expect(page.getByText("The attack misses because of concealment.", { exact: true })).toBeVisible();

  const reflex = page.getByRole("button", { name: /^Reflex roll, modifier / });
  const reflexModifier = Number((await reflex.getAttribute("aria-label"))?.split(" ").at(-1));
  await button("Roll Reflex save with cover (+3)").click();
  await expect(page.getByLabel("Reflex save with cover total", { exact: true })).toHaveText(String(reflexModifier + 8));

  const movement = page.getByLabel("Home Ground Supremacy movement check", { exact: true });
  await expect(movement).toHaveCount(0);
  await level.fill("5");
  await expect(covered).toHaveText(String(normal + 6));
  const landSpeed = page.getByText("Land speed", { exact: true }).locator("xpath=following-sibling::dd");
  await expect(movement).toHaveText("20 ft. within one move (" + (await landSpeed.textContent()) + " available)");
  await cover.selectOption("partial");
  await expect(covered).toHaveText(String(normal + 3));
  await cover.selectOption("soft");
  await expect(covered).toHaveText(String(normal + 4));
  await expect(page.getByRole("button", { name: /^Roll Reflex save with cover/ })).toHaveCount(0);
  await concealment.fill("0");
  await expect(effective).toHaveText("0%");

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await actions.click();
  await expect(terrain).toHaveValue("ranger-terrain-forest");
  await expect(home).toBeChecked();
  await expect(movement).toBeVisible();
  await terrain.selectOption("ranger-terrain-planes");
  await expect(home).toBeDisabled();
  await page.getByLabel("Home plane", { exact: true }).fill("Plane of Air");
  await home.check();
  await expect(movement).toBeVisible();
});
