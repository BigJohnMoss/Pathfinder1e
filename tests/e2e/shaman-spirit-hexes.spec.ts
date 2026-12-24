import { expect, test } from "@playwright/test";

test("Shaman hex choices follow primary and wandering spirits", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const features = () => page.getByRole("tab", { name: "Features", exact: true }).click();
  const hex = combo("Hex level 2");
  const wanderingHex = combo("Wandering Hex level 6");
  const wanderingSpirit = combo("Wandering Spirit level 4");
  const battle = "shaman-spirit-hex-battle-master";
  const flame = "shaman-spirit-hex-flame-curse";
  const option = (id: string) => `option[value="${id}"]`;

  await combo("Class").selectOption("shaman");
  await page.getByRole("spinbutton", { name: /^Level\b/ }).fill("8");
  await features();
  await combo("Spirit level 1").selectOption("shaman-spirit-battle");
  await wanderingSpirit.selectOption("shaman-spirit-flame");
  await expect(hex.locator(option(flame))).toHaveCount(0);
  await expect(wanderingHex.locator(option("shaman-hex-charm"))).toHaveCount(0);
  await hex.selectOption(battle);
  await expect(wanderingHex.locator(option(battle))).toHaveCount(0);
  await wanderingHex.selectOption(flame);

  await button("Save").click();
  await page.reload();
  await button("Load").click();
  await features();
  await expect(hex).toHaveValue(battle);
  await expect(wanderingHex).toHaveValue(flame);
  await wanderingSpirit.selectOption("shaman-spirit-waves");
  await expect(wanderingHex).toHaveValue("");
  await expect(wanderingHex.locator(option(flame))).toHaveCount(0);
  await wanderingSpirit.selectOption("shaman-spirit-flame");
  await expect(wanderingHex).toHaveValue("");

  await combo("Archetype").selectOption("shaman-draconic-shaman");
  await expect(hex).toHaveValue("");
  await expect(hex.locator(option("shaman-hex-witch"))).toHaveCount(0);
  await expect(wanderingHex.locator(option(battle))).toHaveCount(0);
  await wanderingHex.selectOption(flame);
});
