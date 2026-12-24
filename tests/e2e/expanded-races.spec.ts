import { expect, test } from "@playwright/test";

test("Drow and Fetchling defenses and racial magic gates follow the character's level", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  const tab=(name:string)=>page.getByRole("tab",{name,exact:true}).click();
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  const combo=(name:string)=>page.getByRole("combobox",{name,exact:true});
  const open=()=>button("Character & levels").click(); const close=()=>button("Close").click();
  const search=page.getByRole("searchbox",{name:"Search feats"});
  const show=async(name:string)=>{await combo("Availability").selectOption("all");await search.fill(name);};
  const status=(name:string)=>page.locator("details.feat-card").filter({has:page.locator("summary strong").filter({hasText:new RegExp(`^${name}$`)})}).locator(".feat-status");
  await open(); await combo("Class").selectOption("wizard"); await combo("Ancestry").selectOption("drow"); await page.getByRole("spinbutton",{name:/^Level\b/}).fill("3"); await close();
  await tab("Actions");
  await expect(page.getByText("Darkvision 120 ft.",{exact:true})).toBeVisible();
  await expect(page.getByText("Spell resistance 9",{exact:true})).toBeVisible();
  await expect(page.getByText("Immune to magical sleep",{exact:true})).toBeVisible();
  await tab("Feats");await show("Drow Nobility");await expect(status("Drow Nobility")).toHaveText("Eligible");
  await open();await combo("Ancestry").selectOption("fetchling");await page.getByRole("spinbutton",{name:/^Level\b/}).fill("8");await close();
  await tab("Actions");await expect(page.getByText("Miss chance 50%",{exact:true})).toBeVisible();await expect(page.getByText("Cold resistance 5",{exact:true})).toBeVisible();
  await tab("Feats");await show("Shadow Ghost");await expect(status("Shadow Ghost")).toHaveText("Locked");
  await open();await page.getByRole("spinbutton",{name:/^Level\b/}).fill("9");await button("Save").click();await close();await expect(status("Shadow Ghost")).toHaveText("Eligible");
  await page.reload();await open();await button("Load").click();await expect(combo("Ancestry")).toHaveValue("fetchling");await close();await tab("Feats");await show("Shadow Ghost");await expect(status("Shadow Ghost")).toHaveText("Eligible");
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("new racial traits gate Aphorite, Tengu and Duskwalker feats",async({page})=>{
  await page.goto("/");
  const tab=(name:string)=>page.getByRole("tab",{name,exact:true}).click();
  const combo=(name:string)=>page.getByRole("combobox",{name,exact:true});
  const search=page.getByRole("searchbox",{name:"Search feats"});
  const status=(name:string)=>page.locator("details.feat-card").filter({has:page.locator("summary strong").filter({hasText:new RegExp(`^${name}$`)})}).locator(".feat-status");
  await combo("Class").selectOption("fighter");await combo("Ancestry").selectOption("aphorite");await tab("Feats");await combo("Availability").selectOption("all");await search.fill("Extra Crystalline Dust");await expect(status("Extra Crystalline Dust")).toHaveText("Eligible");
  await combo("Ancestry").selectOption("tengu");await expect(status("Extra Crystalline Dust")).toHaveText("Locked");await search.fill("Blood Beak");await expect(status("Blood Beak")).toHaveText("Locked");await page.getByRole("spinbutton",{name:/^Level\b/}).fill("5");await expect(status("Blood Beak")).toHaveText("Eligible");
  await combo("Ancestry").selectOption("duskwalker");await search.fill("Ghost Hunting Team");await expect(status("Ghost Hunting Team")).toHaveText("Eligible");await tab("Skills");await expect(page.getByLabel("Heal ranks",{exact:true}).locator("xpath=ancestor::label")).toContainText("+3");
});
