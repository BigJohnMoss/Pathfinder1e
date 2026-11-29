import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { JSDOM } from "jsdom";

let render: typeof import("@testing-library/react").render;
let screen: typeof import("@testing-library/react").screen;
let fireEvent: typeof import("@testing-library/react").fireEvent;
let cleanup: typeof import("@testing-library/react").cleanup;
let userEvent: typeof import("@testing-library/user-event").default;
let Home: typeof import("../apps/web/app/page").default;

test.before(async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    localStorage: dom.window.localStorage,
    React,
  });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.window.navigator });
  ({ render, screen, fireEvent, cleanup } = await import("@testing-library/react"));
  userEvent = (await import("@testing-library/user-event")).default;
  Home = (await import("../apps/web/app/page")).default;
});

test.afterEach(() => {
  cleanup();
  localStorage.clear();
});

test("uses ratfolk and ifrit rules in the character sheet and spellbook", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  await user.selectOptions(screen.getByLabelText("Class"), "druid");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "ratfolk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Intelligence base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "16" } });
  assert.ok(screen.getByRole("heading", { name: "Ratfolk ancestry traits" }));
  assert.ok(screen.getByText("Swarming", { exact: true }));

  await openTab("Actions");
  assert.equal(screen.getByText("Land speed").nextElementSibling?.textContent, "20 ft.");
  assert.ok(screen.getByText("Darkvision 60 ft.", { exact: true }));

  await openTab("Skills");
  const craft = screen.getByLabelText("Craft (alchemy) ranks") as HTMLInputElement;
  assert.equal(craft.closest("label")?.querySelector(".skill-total strong")?.firstChild?.textContent, "+3");
  fireEvent.change(craft, { target: { value: "1" } });

  await openTab("Spells");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Delay Disease" } });
  await user.click(screen.getByRole("button", { name: "Add Delay Disease" }));
  assert.equal(screen.getByLabelText("Delay Disease prepared").textContent, "1");

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "ifrit");
  assert.ok(screen.getByText("Fire Affinity", { exact: true }));

  await openTab("Actions");
  assert.equal(screen.getByText("Land speed").nextElementSibling?.textContent, "30 ft.");
  assert.ok(screen.getByText("Fire resistance 5", { exact: true }));
  await openTab("Skills");
  assert.equal((screen.getByLabelText("Craft (alchemy) ranks") as HTMLInputElement).value, "1");

  await openTab("Spells");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Delay Disease" } });
  assert.equal(screen.queryByRole("button", { name: "Add Delay Disease" }), null);
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Fury of the Sun" } });
  await user.click(screen.getByRole("button", { name: "Add Fury of the Sun" }));
  assert.equal(screen.getByLabelText("Fury of the Sun prepared").textContent, "1");
});

test("applies grippli and hobgoblin skill bonuses and keeps their spell lists distinct", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const skillModifier = (name: string) =>
    screen.getByLabelText(`${name} ranks`).closest("label")?.querySelector(".skill-total strong")?.firstChild?.textContent;
  await user.selectOptions(screen.getByLabelText("Class"), "druid");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "grippli");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "16" } });
  await openTab("Skills");
  assert.equal(skillModifier("Climb"), "+7");
  assert.equal(skillModifier("Stealth"), "+5");
  await openTab("Actions");
  const skillToRoll = screen.getByLabelText("Skill to roll");
  await user.selectOptions(skillToRoll, "Stealth");
  await user.click(screen.getByRole("button", { name: "Roll with +4" }));
  assert.ok(screen.getByText("Stealth — Camouflage", { exact: true }));

  await openTab("Spells");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Batrachian Surge" } });
  await user.click(screen.getByRole("button", { name: "Add Batrachian Surge" }));
  assert.equal(screen.getByLabelText("Batrachian Surge prepared").textContent, "1");

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "hobgoblin");
  await openTab("Skills");
  assert.equal(skillModifier("Climb"), "+0");
  assert.equal(skillModifier("Stealth"), "+5");
  await openTab("Spells");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Batrachian Surge" } });
  assert.equal(screen.queryByRole("button", { name: "Add Batrachian Surge" }), null);

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Class"), "cleric");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  await openTab("Spells");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Agonizing Rebuke" } });
  await user.click(screen.getByRole("button", { name: "Add Agonizing Rebuke" }));
  assert.equal(screen.getByLabelText("Agonizing Rebuke prepared").textContent, "1");
});

test("applies ancestry size to defenses and attacks before and after multiclassing", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const defense = (name: string) => screen.getByText(name, { exact: true }).nextElementSibling?.textContent;
  const attack = (name: string) =>
    screen.getByRole("button", { name: `Roll ${name} attack` }).closest("article")?.textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "grippli");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "10" } });

  await openTab("Storage");
  for (const [id, name, bonus] of [["longsword", "Longsword", "+4"], ["shortbow", "Shortbow", "+6"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const item = screen.getByLabelText(`${name} quantity`).closest("article");
    assert.ok(item?.textContent?.includes(`Attack ${bonus}`));
    const equip = item?.querySelector("input[type=checkbox]");
    assert.ok(equip);
    await user.click(equip);
  }
  await openTab("Actions");
  assert.equal(defense("AC / touch / flat-footed"), "12 / 12 / 11");
  assert.equal(defense("CMB / CMD"), "+2 / 13");
  assert.match(attack("Longsword"), /Attack \+4 /);
  assert.match(attack("Shortbow"), /Attack \+6 /);
  assert.match(attack("Unarmed strike"), /Attack \+4 /);

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Additional class"), "rogue");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "2" } });
  await openTab("Actions");
  assert.equal(defense("AC / touch / flat-footed"), "12 / 12 / 11");
  assert.equal(defense("CMB / CMD"), "+1 / 12");
  assert.match(attack("Shortbow"), /Attack \+5 /);

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "human");
  await openTab("Actions");
  assert.equal(defense("AC / touch / flat-footed"), "10 / 10 / 10");
  assert.equal(defense("CMB / CMD"), "+3 / 13");
  assert.match(attack("Shortbow"), /Attack \+3 /);
});

test("uses ancestry in load tiers and land speed", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const chooseAncestry = (id: string) => user.selectOptions(screen.getByLabelText("Ancestry"), id);
  const speed = () => screen.getByText("Land speed", { exact: true }).nextElementSibling?.textContent;
  await chooseAncestry("grippli");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "12" } });
  await openTab("Storage");
  const catalogue = screen.getByLabelText("Equipment catalogue");
  await user.selectOptions(catalogue, "rope-hemp-50");
  fireEvent.change(screen.getByLabelText("Rope, hemp (50 ft.) quantity"), { target: { value: "3" } });
  assert.ok(screen.getByText("30 lb. carried — medium load", { exact: true }));
  assert.ok(screen.getByText(/Light 24\.75 lb\. · Medium 49\.5 lb\. · Heavy 75 lb\./));
  await openTab("Actions");
  assert.equal(speed(), "20 ft.");
  assert.match(screen.getByLabelText("Land speed calculation").textContent ?? "", /medium load/);

  await openTab("Basic info");
  await chooseAncestry("human");
  await openTab("Actions");
  assert.equal(speed(), "30 ft.");
  assert.match(screen.getByLabelText("Land speed calculation").textContent ?? "", /light load/);

  await openTab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "chainmail");
  const equip = screen.getByLabelText("Chainmail quantity").closest("article")?.querySelector("input[type=checkbox]");
  assert.ok(equip);
  await user.click(equip);
  await openTab("Basic info");
  await chooseAncestry("dwarf");
  await openTab("Actions");
  assert.equal(speed(), "20 ft.");
  assert.match(screen.getByLabelText("Land speed calculation").textContent ?? "", /medium armor · medium load/);
});
