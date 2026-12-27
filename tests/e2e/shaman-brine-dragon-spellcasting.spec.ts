import { expect, test } from "@playwright/test";

test("Brine Dragon Form enforces material components in prepared and spirit spells", async ({ page }) => {
  await page.goto("/");
  const combo = (name: string) => page.getByRole("combobox", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const level = page.getByRole("spinbutton", { name: /^Level\b/ });
  const search = page.getByLabel("Search spells", { exact: true });
  const magic = page.getByRole("region", { name: "Spirit Magic", exact: true });
  const spiritCast = (name: string) => magic.getByRole("button", { name: `Cast ${name}`, exact: true });
  const costly = button("Cast Rite of Bodily Purity");
  const sleep = button("Cast Sleep");

  await combo("Class").selectOption("shaman");
  await combo("Archetype").selectOption("shaman-deep-shaman");
  await page.getByLabel("Wisdom base score").fill("18");
  await level.fill("16");
  await tab("Spells");
  await search.fill("Sleep");
  await button("Add Sleep").click();
  await expect(sleep).toBeEnabled();
  await search.fill("Rite of Bodily Purity");
  await button("Add Rite of Bodily Purity").click();
  await expect(costly).toBeEnabled();
  await expect(spiritCast("Wall of Ice")).toBeEnabled();

  await tab("Actions");
  await combo("Brine dragon activity").selectOption("submerged");
  await button("Assume Brine Dragon Form").click();
  await tab("Spells");
  await search.fill("Sleep");
  await expect(sleep).toBeDisabled();
  await expect(sleep).toHaveAttribute("title", /Eschew Materials/);
  await expect(spiritCast("Wall of Ice")).toBeDisabled();
  await expect(spiritCast("Slipstream")).toBeEnabled();
  await expect(spiritCast("Hydraulic Push")).toBeEnabled();
  await search.fill("Rite of Bodily Purity");
  await expect(costly).toBeDisabled();

  await tab("Feats");
  await page.getByRole("searchbox", { name: "Search feats" }).fill("Eschew Materials");
  const feat = page.locator("details.feat-card").filter({ has: page.getByText("Eschew Materials", { exact: true }) });
  await feat.locator("summary").click();
  await feat.getByRole("button", { name: "Add to open slot", exact: true }).click();
  await tab("Spells");
  await expect(spiritCast("Wall of Ice")).toBeEnabled();
  await search.fill("Sleep");
  await expect(sleep).toBeEnabled();
  await search.fill("Rite of Bodily Purity");
  await expect(costly).toBeDisabled();
  await expect(costly).toHaveAttribute("title", /costly material components/);

  await tab("Actions");
  await button("End Brine Dragon Form").click();
  await tab("Spells");
  await search.fill("Rite of Bodily Purity");
  await expect(costly).toBeEnabled();
});
