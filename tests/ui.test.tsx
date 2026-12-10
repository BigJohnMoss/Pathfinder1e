import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { JSDOM } from "jsdom";
import coreEquipment from "../packages/data/src/equipment/core-equipment.json";

let render: typeof import("@testing-library/react").render;
let screen: typeof import("@testing-library/react").screen;
let cleanup: typeof import("@testing-library/react").cleanup;
let fireEvent: typeof import("@testing-library/react").fireEvent;
let waitFor: typeof import("@testing-library/react").waitFor;
let within: typeof import("@testing-library/react").within;
let userEvent: typeof import("@testing-library/user-event").default;
let Home: typeof import("../apps/web/app/page").default;

test.before(async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, localStorage: dom.window.localStorage });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.window.navigator });
  Object.assign(globalThis, { React });
  ({ render, screen, cleanup, fireEvent, waitFor, within } = await import("@testing-library/react"));
  userEvent = (await import("@testing-library/user-event")).default;
  Home = (await import("../apps/web/app/page")).default;
});
test.afterEach(() => { cleanup(); localStorage.clear(); });

const openDisclosure = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  const panel = within(screen.getByRole("tabpanel"));
  const summary = panel.getByText(name, { selector: "summary", exact: true });
  if (!summary.closest("details")?.open) await user.click(summary);
};

const chooseFeat = async (user: ReturnType<typeof userEvent.setup>, slotName: string, featName: string) => {
  await user.click(screen.getByRole("button", { name: new RegExp(`^(Choose|Replace) ${slotName}$`) }));
  const search = screen.getByRole("searchbox", { name: "Search feats" });
  await user.clear(search);
  await user.type(search, featName);
  const title = screen.getByText(featName, { selector: "summary strong", exact: true });
  await user.click(title);
  await user.click(within(title.closest("details")!).getByRole("button", { name: "Choose for " + slotName }));
};

test("saves and restores character details", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const name = screen.getByLabelText("Character name");
  await user.type(name, "Kyra");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.clear(name);
  await user.type(name, "Changed");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((name as HTMLInputElement).value, "Kyra");
  assert.match(screen.getByText("Loaded saved character").textContent ?? "", /Loaded/);
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").version, 1);
  const library = JSON.parse(localStorage.getItem("pf1e-character-library") ?? "{}");
  assert.equal(library.version, 1);
  assert.equal(library.characters.length, 1);
  assert.equal(library.characters[0].draft.name, "Kyra");
});

test("autosaves changes and offers recovery after an interrupted session", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  assert.ok(screen.getByText("Unsaved changes"));
  await waitFor(() => assert.match(screen.getByText(/Autosaved/).textContent ?? "", /Autosaved/), { timeout: 2000 });
  const autosave = JSON.parse(localStorage.getItem("pf1e-character-autosave") ?? "{}");
  assert.equal(autosave.draft.classId, "fighter");

  cleanup();
  render(<Home />);
  assert.ok(await screen.findByText("Unsaved work is available"));
  await user.click(screen.getByRole("button", { name: "Recover autosave" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Class") as HTMLSelectElement).value, "fighter"));
  assert.ok(screen.getByText("Recovered autosave"));
});

test("keeps recent versions when an existing library character is saved again", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const library = JSON.parse(localStorage.getItem("pf1e-character-library") ?? "{}");
  assert.equal(library.characters.length, 1);
  assert.equal(library.characters[0].versions.length, 1);
  assert.equal(library.characters[0].versions[0].draft.classId, "arcanist");
});

test("migrates the previous single save into the character library", async () => {
  const legacy = { version: 1, name: "Legacy Kyra", classId: "cleric", ancestryId: "human", level: 3, humanAbility: "wisdom", baseAbilities: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 16, charisma: 12 }, pointBuyBudget: 15, abilityBoosts: [], selectedFeatIds: [], selectedTraitIds: [], selectedTraitChoices: {}, selectedFeatChoices: {}, skillRanks: {}, selectedOptions: {}, preparedSpells: [], spellSlotUses: {}, arcaneReservoir: null, bardicPerformanceUsed: 0, wildShapeUsed: 0, inventory: [], coins: { cp: 0, sp: 0, gp: 0, pp: 0 } };
  localStorage.setItem("pf1e-character-draft", JSON.stringify(legacy));
  render(<Home />);
  assert.ok(await screen.findByText("Your previous save was added to the character library"));
  await userEvent.click(screen.getByRole("tab", { name: "Storage" }));
  assert.ok(screen.getByText("Legacy Kyra"));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-library") ?? "{}").characters.length, 1);
});

test("imports a versioned character file and rejects unsupported versions", async () => {
  render(<Home />);
  const input = screen.getByLabelText("Import character file");
  const valid = { size: 500, text: async () => JSON.stringify({ version: 1, name: "Imported Kyra", classId: "cleric", ancestryId: "human", level: 3, humanAbility: "wisdom", baseAbilities: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 16, charisma: 12 }, selectedFeatIds: [], selectedFeatChoices: {}, skillRanks: {}, selectedOptions: {}, preparedSpells: [], spellSlotUses: {}, arcaneReservoir: null }) };
  fireEvent.change(input, { target: { files: [valid] } });
  assert.equal(await screen.findByDisplayValue("Imported Kyra").then((element) => (element as HTMLInputElement).value), "Imported Kyra");
  assert.match(screen.getByText("Imported character").textContent ?? "", /Imported/);

  const unsupported = { size: 100, text: async () => JSON.stringify({ ...valid, version: 2 }) };
  fireEvent.change(input, { target: { files: [unsupported] } });
  assert.ok(await screen.findByText("Unsupported character file version"));
});

test("applies ancestry modifiers and persists the selected ancestry", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Ancestry"), "elf");
  assert.ok(screen.getByText("Elf abilities"));
  const intelligence = screen.getByText("Intelligence").closest("label")?.querySelector("strong");
  const constitution = screen.getByText("Constitution").closest("label")?.querySelector("strong");
  assert.match(intelligence?.textContent ?? "", /12/);
  assert.match(constitution?.textContent ?? "", /8/);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(screen.getByLabelText("Ancestry"), "dwarf");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getByLabelText("Ancestry") as HTMLSelectElement).value, "elf");
});

test("tracks point-buy costs and applies earned ability increases", async () => {
  const user = userEvent.setup();
  render(<Home />);
  assert.match(screen.getByText(/of 15 points spent/).textContent ?? "", /15 remaining/);
  const strength = screen.getByLabelText("Strength base score");
  await user.clear(strength);
  await user.type(strength, "18");
  assert.match(screen.getByText(/of 15 points spent/).textContent ?? "", /2 overspent/);
  await user.selectOptions(screen.getAllByText("Point-buy budget").at(-1)!.closest("label")?.querySelector("select") as HTMLSelectElement, "20");
  assert.match(screen.getByText(/of 20 points spent/).textContent ?? "", /3 remaining/);

  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  const increase = await screen.findByLabelText("Level 4 ability increase");
  await user.selectOptions(increase, "dexterity");
  const dexterityTotal = screen.getByLabelText("Dexterity base score").closest("label")?.querySelector("strong");
  assert.match(dexterityTotal?.textContent ?? "", /11/);

  await user.click(screen.getByRole("button", { name: "Save" }));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").abilityBoosts[0], "dexterity");
});

test("Hagbound applies its published Strength progression to the live ability score", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "witch");
  await user.selectOptions(screen.getByLabelText("Archetype"), "witch-hagbound");
  const strengthTotal = () => screen.getByLabelText("Strength base score").closest("label")?.querySelector("strong")?.textContent ?? "";
  assert.match(strengthTotal(), /10/);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "2" } });
  assert.match(strengthTotal(), /12/);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  assert.match(strengthTotal(), /16/);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "14" } });
  assert.match(strengthTotal(), /19/);
});

test("allows a mobile ability score to be cleared before entering one digit", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const strength = screen.getByLabelText("Strength base score") as HTMLInputElement;

  await user.clear(strength);
  assert.equal(strength.value, "");
  await user.type(strength, "8");

  assert.equal(strength.value, "8");
  assert.match(strength.closest("label")?.querySelector("strong")?.textContent ?? "", /^8 -1$/);
});

test("allows an ability score input to remain empty after it loses focus", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const strength = screen.getByLabelText("Strength base score") as HTMLInputElement;

  await user.clear(strength);
  await user.tab();

  assert.equal(strength.value, "");
  assert.match(strength.closest("label")?.querySelector("strong")?.textContent ?? "", /^10 \+0$/);
});

test("increases and decreases ability scores with mobile stepper buttons", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const strength = screen.getByLabelText("Strength base score") as HTMLInputElement;

  await user.click(screen.getByRole("button", { name: "Increase Strength score" }));
  assert.equal(strength.value, "11");
  await user.click(screen.getByRole("button", { name: "Decrease Strength score" }));
  assert.equal(strength.value, "10");

  await user.clear(strength);
  await user.click(screen.getByRole("button", { name: "Increase Strength score" }));
  assert.equal(strength.value, "11");
});

test("allocates and persists favored class hit points and skill ranks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  const baseSkillRanks = Number(
    screen.getByText("Skill ranks").closest("article")?.querySelector("strong")?.textContent,
  );
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const baseHitPoints = Number(screen.getByText("Average HP").closest("div")?.querySelector("dd")?.textContent);
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  fireEvent.change(screen.getByLabelText("Favored class bonus hit points"), { target: { value: "1" } });
  fireEvent.change(screen.getByLabelText("Favored class bonus skill ranks"), { target: { value: "2" } });
  assert.match(document.querySelector(".favored-class-bonus .hint")?.textContent ?? "", /3 of 3 favored-class bonuses assigned/);
  assert.equal(
    Number(screen.getByText("Skill ranks").closest("article")?.querySelector("strong")?.textContent),
    baseSkillRanks + 2,
  );
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(
    Number(screen.getByText("Average HP").closest("div")?.querySelector("dd")?.textContent),
    baseHitPoints + 1,
  );
  await user.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(saved.favoredClassHitPoints, 1);
  assert.equal(saved.favoredClassSkillRanks, 2);
});

test("quick-allocates favored class bonuses and clamps them when level falls", async () => {
  const user = userEvent.setup();
  render(<Home />);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "20" } });
  await user.click(screen.getByRole("button", { name: "Assign remaining to skill ranks" }));
  assert.equal((screen.getByLabelText("Favored class bonus skill ranks") as HTMLInputElement).value, "20");
  assert.match(document.querySelector(".favored-class-bonus .hint")?.textContent ?? "", /20 of 20 favored-class bonuses assigned/);

  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  await waitFor(() => assert.equal((screen.getByLabelText("Favored class bonus skill ranks") as HTMLInputElement).value, "3"));
  await user.click(screen.getByRole("button", { name: "Clear bonuses" }));
  assert.equal((screen.getByLabelText("Favored class bonus skill ranks") as HTMLInputElement).value, "0");
  assert.match(document.querySelector(".favored-class-bonus .hint")?.textContent ?? "", /0 of 3 favored-class bonuses assigned/);
});

test("caps typed favored class bonuses at the earned class-level budget", async () => {
  render(<Home />);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  const hitPoints = screen.getByLabelText("Favored class bonus hit points") as HTMLInputElement;
  const skillRanks = screen.getByLabelText("Favored class bonus skill ranks") as HTMLInputElement;

  fireEvent.change(hitPoints, { target: { value: "69" } });
  assert.equal(hitPoints.value, "3");
  assert.equal(skillRanks.value, "0");
  assert.match(document.querySelector(".favored-class-bonus .hint")?.textContent ?? "", /3 of 3 favored-class bonuses assigned/);

  fireEvent.change(hitPoints, { target: { value: "1" } });
  fireEvent.change(skillRanks, { target: { value: "69" } });
  assert.equal(hitPoints.value, "1");
  assert.equal(skillRanks.value, "2");
});

test("caps typed alternate favored class rewards within the shared budget", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "bard");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "gnome");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Favored class bonus hit points"), { target: { value: "1" } });
  const performance = screen.getByLabelText("Bardic performance favored class allocation") as HTMLInputElement;
  fireEvent.change(performance, { target: { value: "69" } });
  assert.equal(performance.value, "2");
  assert.match(document.querySelector(".favored-class-bonus > p.hint")?.textContent ?? "", /3 of 3 favored-class bonuses assigned/);
});

test("builds, calculates, and restores a multiclass character", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "20" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "wizard");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "8" } });

  assert.equal(screen.getByText("BAB").closest("article")?.querySelector("strong")?.textContent, "+16");
  assert.equal(screen.getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+10");
  assert.equal(screen.getByText("Reflex").closest("article")?.querySelector("strong")?.textContent, "+6");
  assert.equal(screen.getByText("Will").closest("article")?.querySelector("strong")?.textContent, "+10");

  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByRole("heading", { name: "Fighter 12 / Wizard 8 features" }));
  assert.ok(screen.getAllByText(/Armor Training/).length > 0);
  assert.ok(screen.getAllByText("Arcane School").length > 0);
  await user.selectOptions(screen.getByLabelText("Arcane School level 1"), "wizard-school-universalist");

  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.ok(screen.getByRole("heading", { name: "Prepared spells" }));
  assert.ok(screen.getByText(/Wizard slots:/));
  assert.equal(screen.queryByLabelText("Spellcasting class"), null);
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  await user.type(screen.getByLabelText("Search spells"), "mage armor");
  const fullRules = await screen.findByText("View full rules", {}, { timeout: 10_000 });
  await user.click(fullRules);
  assert.ok(screen.getByRole("link", { name: /Rules source/ }).getAttribute("href")?.includes("SpellDisplay"));
  await user.click(screen.getByRole("button", { name: "Add Mage Armor" }));
  assert.equal(screen.getByLabelText("Mage Armor prepared").textContent, "1");

  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(screen.getByLabelText("Additional class"), "");
  assert.equal(screen.queryByLabelText("Additional class levels"), null);
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Additional class") as HTMLSelectElement).value, "wizard"));
  assert.equal((screen.getByLabelText("Additional class levels") as HTMLInputElement).value, "8");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.equal((screen.getByLabelText("Arcane School level 1") as HTMLSelectElement).value, "wizard-school-universalist");
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.ok(screen.getByText(/Wizard slots:/));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  await user.type(screen.getByLabelText("Search spells"), "mage armor");
  assert.equal(screen.getByLabelText("Mage Armor prepared").textContent, "1");
});

test("unlocks multiclassing at level 2 and can start a new class through level up", async () => {
  const user = userEvent.setup();
  render(<Home />);
  assert.equal(screen.queryByLabelText("Additional class"), null);
  assert.ok(screen.getByText("Multiclassing unlocks at level 2"));

  await user.click(screen.getByRole("button", { name: "Review level 2" }));
  await user.selectOptions(screen.getByLabelText("Class receiving this level"), "rogue");
  assert.ok(screen.getByRole("heading", { name: "Review Rogue level 1" }));
  await user.click(screen.getByRole("button", { name: "Advance to level 2" }));

  assert.equal((screen.getByLabelText("Level") as HTMLInputElement).value, "2");
  assert.equal((screen.getByLabelText("Additional class") as HTMLSelectElement).value, "rogue");
  assert.equal((screen.getByLabelText("Additional class levels") as HTMLInputElement).value, "1");
  assert.match(screen.getByText(/2 total levels/).textContent ?? "", /1 in your starting class/);
});

test("removes impossible multiclass allocations when total level is lowered", async () => {
  const user = userEvent.setup();
  render(<Home />);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "wizard");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "4" } });

  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "1" } });
  await waitFor(() => assert.equal(screen.queryByLabelText("Additional class"), null));
  assert.ok(screen.getByText("Multiclassing unlocks at level 2"));
});

test("allocates ancestry-specific favored class rewards and applies daily resources", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "bard");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "gnome");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Bardic performance favored class allocation"), { target: { value: "3" } });
  assert.match(document.querySelector(".favored-class-bonus > p.hint")?.textContent ?? "", /3 of 3 favored-class bonuses assigned/);
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "12/12 round remaining");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.deepEqual(saved.favoredClassAlternateBonuses, { "gnome-bard-performance": 3 });
});

test("tracks an archetype-adjusted class resource and restores its spent uses", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "brawler");
  await user.selectOptions(screen.getByLabelText("Archetype"), "brawler-bouncer");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));

  const remaining = screen.getByLabelText("Brawler Lesser Flexibility remaining");
  assert.equal(remaining.textContent, "7/7 use remaining");
  const tracker = remaining.closest(".daily-resource");
  assert.ok(tracker);
  await user.click(tracker.querySelector("button") as HTMLButtonElement);
  assert.equal(remaining.textContent, "6/7 use remaining");

  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await user.click(screen.getByRole("button", { name: "Load" }));
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.equal(screen.getByLabelText("Brawler Lesser Flexibility remaining").textContent, "6/7 use remaining");
});

test("adds Arcane Archer only as a capped prestige class and shows its entry requirements", async () => {
  const user = userEvent.setup();
  render(<Home />);
  assert.equal(Array.from((screen.getByLabelText("Class") as HTMLSelectElement).options).some((option) => option.value === "arcane-archer"), false);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "20" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "arcane-archer");
  assert.ok(screen.getByText("Entry requirements"));
  assert.ok(screen.getByText("Base attack bonus +6"));
  const prestigeLevels = screen.getByLabelText("Additional class levels") as HTMLInputElement;
  assert.equal(prestigeLevels.max, "10");
  fireEvent.change(prestigeLevels, { target: { value: "15" } });
  assert.equal(prestigeLevels.value, "10");
  assert.equal(screen.getByText("BAB").closest("article")?.querySelector("strong")?.textContent, "+20");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Arrow of Death"));
});

test("Arcane Archer advances and restores its selected arcane spellbook", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  fireEvent.change(screen.getByLabelText("Intelligence base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "16" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "arcane-archer");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "10" } });
  assert.equal((screen.getByLabelText("Arcane Archer spellcasting class") as HTMLSelectElement).value, "wizard");
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  const spellLevelFilter = screen.getByLabelText("Spell level filter") as HTMLSelectElement;
  assert.ok(Array.from(spellLevelFilter.options).some((option) => option.value === "7"));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Additional class") as HTMLSelectElement).value, "arcane-archer"));
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.ok(Array.from((screen.getByLabelText("Spell level filter") as HTMLSelectElement).options).some((option) => option.value === "7"));
});

test("Mystic Theurge selects and restores one arcane and one divine spellbook", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "cleric");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "3" } });
  await user.click(screen.getByRole("button", { name: "Add another class" }));
  await user.selectOptions(screen.getByLabelText("Additional class 2"), "mystic-theurge");
  fireEvent.change(screen.getByLabelText("Additional class 2 levels"), { target: { value: "9" } });

  assert.equal((screen.getByLabelText("Mystic Theurge arcane spellcasting class") as HTMLSelectElement).value, "wizard");
  assert.equal((screen.getByLabelText("Mystic Theurge divine spellcasting class") as HTMLSelectElement).value, "cleric");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await user.click(screen.getByRole("button", { name: "Load" }));

  await waitFor(() => assert.equal((screen.getByLabelText("Additional class 2") as HTMLSelectElement).value, "mystic-theurge"));
  assert.equal((screen.getByLabelText("Mystic Theurge arcane spellcasting class") as HTMLSelectElement).value, "wizard");
  assert.equal((screen.getByLabelText("Mystic Theurge divine spellcasting class") as HTMLSelectElement).value, "cleric");
});

test("switches between independent multiclass spellbooks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "12" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "cleric");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "3" } });

  await user.click(screen.getByRole("tab", { name: "Spells" }));
  const classSelector = screen.getByLabelText("Spellcasting class");
  assert.equal((classSelector as HTMLSelectElement).value, "wizard");
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  await user.type(screen.getByLabelText("Search spells"), "mage armor");
  await user.click(screen.getByRole("button", { name: "Add Mage Armor" }));

  await user.selectOptions(classSelector, "cleric");
  assert.ok(screen.getByText(/Cleric slots:/));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  await user.type(screen.getByLabelText("Search spells"), "bless");
  await user.click(screen.getByRole("button", { name: "Add Bless" }));
  assert.equal(screen.getByLabelText("Bless prepared").textContent, "1");

  await user.selectOptions(classSelector, "wizard");
  assert.ok(screen.getByText(/Wizard slots:/));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  await user.type(screen.getByLabelText("Search spells"), "mage armor");
  assert.equal(screen.getByLabelText("Mage Armor prepared").textContent, "1");
});

test("exchanges and restores Human alternate racial traits", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByLabelText("Eye for Talent"));
  assert.equal((screen.getByLabelText("Heart of the Fields") as HTMLInputElement).disabled, false);
  await user.click(screen.getByLabelText("Heart of the Fields"));
  assert.equal((screen.getByLabelText("Heart of the Streets") as HTMLInputElement).disabled, true);
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  assert.equal(screen.queryByText("Human bonus feat"), null);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.click(screen.getByLabelText("Eye for Talent"));
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getByLabelText("Eye for Talent") as HTMLInputElement).checked, true);
  assert.equal((screen.getByLabelText("Heart of the Fields") as HTMLInputElement).checked, true);
});

test("tracks and restores daily resources for secondary classes", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "bard");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "5" } });

  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "12/12 round remaining");
  await user.click(screen.getByRole("button", { name: "Spend 1 round" }));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "11/12 round remaining");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(screen.getByLabelText("Additional class"), "");
  assert.equal(screen.queryByLabelText("Performance rounds remaining"), null);
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Additional class") as HTMLSelectElement).value, "bard"));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "11/12 round remaining");

  await user.selectOptions(screen.getByLabelText("Additional class"), "druid");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "5" } });
  assert.equal(screen.getByLabelText("Wild Shape remaining").textContent, "1/1 use remaining");
  await user.click(screen.getByRole("button", { name: "Spend 1 use" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Refresh wild shape" }));
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal(screen.getByLabelText("Wild Shape remaining").textContent, "0/1 use remaining");
});

test("uses the highest multiclass caster level for feat prerequisites", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "12" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "cleric");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));

  await chooseFeat(user, "Human bonus feat", "Craft Magic Arms and Armor");
  assert.ok(screen.getByText("Craft Magic Arms and Armor", { selector: ".selected-feat-summary > strong" }));
});

test("builds, calculates, and restores a three-class character", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "rogue");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "4" } });
  await user.click(screen.getByRole("button", { name: "Add another class" }));
  await user.selectOptions(screen.getByLabelText("Additional class 2"), "monk");
  fireEvent.change(screen.getByLabelText("Additional class 2 levels"), { target: { value: "3" } });

  assert.equal(screen.getByText("BAB").closest("article")?.querySelector("strong")?.textContent, "+13");
  assert.equal(screen.getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+10");
  assert.equal(screen.getByText("Reflex").closest("article")?.querySelector("strong")?.textContent, "+9");
  assert.equal(screen.getByText("Will").closest("article")?.querySelector("strong")?.textContent, "+6");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByRole("heading", { name: "Fighter 8 / Rogue 4 / Monk 3 features" }));

  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Remove Monk" }));
  assert.equal(screen.queryByLabelText("Additional class 2"), null);
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Additional class 2") as HTMLSelectElement).value, "monk"));
  assert.equal((screen.getByLabelText("Additional class 2 levels") as HTMLInputElement).value, "3");
});

test("switches and restores a third class spellbook", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "12" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "cleric");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "4" } });
  await user.click(screen.getByRole("button", { name: "Add another class" }));
  await user.selectOptions(screen.getByLabelText("Additional class 2"), "druid");
  fireEvent.change(screen.getByLabelText("Additional class 2 levels"), { target: { value: "5" } });

  await user.click(screen.getByRole("tab", { name: "Features" }));
  const natureBond = screen.getByLabelText(/Nature Bond/);
  await user.selectOptions(natureBond, "druid-nature-bond-animal");
  assert.equal((natureBond as HTMLSelectElement).value, "druid-nature-bond-animal");

  await user.click(screen.getByRole("tab", { name: "Spells" }));
  const classSelector = screen.getByLabelText("Spellcasting class");
  assert.deepEqual(Array.from((classSelector as HTMLSelectElement).options).map((option) => option.textContent), ["Wizard", "Cleric", "Druid"]);
  await user.selectOptions(classSelector, "druid");
  assert.ok(screen.getByText(/Druid slots:/));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  await user.type(screen.getByLabelText("Search spells"), "entangle");
  await user.click(screen.getByRole("button", { name: "Add Entangle" }));
  assert.equal(screen.getByLabelText("Entangle prepared").textContent, "1");

  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Remove Druid" }));
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Additional class 2") as HTMLSelectElement).value, "druid"));
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.equal((screen.getByLabelText(/Nature Bond/) as HTMLSelectElement).value, "druid-nature-bond-animal");
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  await user.selectOptions(screen.getByLabelText("Spellcasting class"), "druid");
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  await user.type(screen.getByLabelText("Search spells"), "entangle");
  assert.equal(screen.getByLabelText("Entangle prepared").textContent, "1");
});

test("ancestry spells stay eligible through preparation and character restore", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "druid");
  fireEvent.change(screen.getByLabelText("Character name"), { target: { value: "Aril" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "14" } });
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Whispering Lore" } });
  assert.equal(screen.queryByRole("button", { name: "Add Whispering Lore" }), null);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Ancestry"), "half-elf");
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Whispering Lore" } });
  await user.click(screen.getByRole("button", { name: "Add Whispering Lore" }));
  assert.equal(screen.getByLabelText("Whispering Lore prepared").textContent, "1");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const library = JSON.parse(localStorage.getItem("pf1e-character-library") ?? "{}");
  assert.deepEqual(library.characters[0].draft.preparedSpellsByClass.druid, ["whispering-lore"]);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Ancestry"), "human");
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  fireEvent.change(screen.getByLabelText("Search spells"), { target: { value: "Whispering Lore" } });
  assert.equal(screen.queryByRole("button", { name: "Add Whispering Lore" }), null);

  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.ok(await screen.findByText("Loaded saved character"));
  await waitFor(() => assert.equal(screen.getByLabelText("Whispering Lore prepared").textContent, "1"));
});

test("applies and restores an archetype on an additional class", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "rogue");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "12" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "monk");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "2" } });
  await user.click(screen.getByRole("button", { name: "Add another class" }));
  await user.selectOptions(screen.getByLabelText("Additional class 2"), "fighter");
  fireEvent.change(screen.getByLabelText("Additional class 2 levels"), { target: { value: "5" } });
  await user.selectOptions(screen.getByLabelText("Fighter archetype"), "fighter-archer");

  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Trick Shot"));
  assert.ok(screen.getByText("Expert Archer +1"));
  assert.equal(screen.queryByText("Armor Training 1"), null);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Fighter archetype"), "");
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Fighter archetype") as HTMLSelectElement).value, "fighter-archer"));
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Expert Archer +1"));
});

test("enforces the skill-rank pool through the interface", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Skills" }));
  assert.equal(screen.getAllByText("Class skill").length > 0, true);
  assert.ok(screen.getByLabelText("4 skill ranks remaining"));
  const climb = screen.getByLabelText("Climb ranks");
  assert.ok(climb);
  await user.clear(climb);
  await user.type(climb, "999");
  assert.equal((climb as HTMLInputElement).value, "1");
  assert.ok(screen.getByLabelText("3 skill ranks remaining"));
  assert.match(screen.getByText(/Invest up to 1 rank/).textContent ?? "", /class skills receive a \+3 bonus/);
});

test("prevents duplicate feats and manages prepared spell counts", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.match(screen.getByText(/Arcanist slots/).textContent ?? "", /3 1st-level \(2 base \+ 1 Intelligence\)/);
  assert.match(screen.getByText("Mage Armor").closest("article")?.textContent ?? "", /DC 12/);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Combat Casting");
  await user.click(screen.getByRole("button", { name: "Choose Feat 1" }));
  await user.type(screen.getByRole("searchbox", { name: "Search feats" }), "Combat Casting");
  await user.click(screen.getByText("Combat Casting", { selector: "summary strong", exact: true }));
  assert.equal((screen.getByRole("button", { name: "Already selected" }) as HTMLButtonElement).disabled, true);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "1" } });
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  await user.click(screen.getByRole("button", { name: "Add Mage Armor" }));
  await user.click(screen.getByRole("button", { name: "Add Magic Missile" }));
  await user.click(screen.getByRole("button", { name: "Cast Mage Armor" }));
  assert.match(screen.getByText(/2\/3 1st-level/).textContent ?? "", /2\/3/);
  assert.equal((screen.getByRole("button", { name: "Add Shield" }) as HTMLButtonElement).disabled, true);
  assert.match(screen.getByText("Color Spray").closest("article")?.textContent ?? "", /level 1 · DC 12/);
  await user.click(screen.getByRole("button", { name: "Remove Magic Missile" }));
  await user.click(screen.getByRole("button", { name: "Add Mage Armor" }));
  assert.equal(screen.getByLabelText("Mage Armor prepared").textContent, "2");
  assert.ok(screen.getByRole("heading", { name: "Prepared today" }));
  assert.match(screen.getByText(/prepared ×2/).textContent ?? "", /prepared ×2/);
  assert.ok(screen.getByRole("button", { name: "Quick cast Mage Armor" }));
  assert.ok(screen.getByRole("button", { name: "Remove one prepared Mage Armor" }));
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "0");
  await user.click(screen.getByRole("button", { name: "Add Detect Magic" }));
  await user.click(screen.getByRole("button", { name: "Add Light" }));
  await user.click(screen.getByRole("button", { name: "Add Mage Hand" }));
  await user.click(screen.getByRole("button", { name: "Add Ray of Frost" }));
  assert.equal((screen.getByRole("button", { name: "Add Read Magic" }) as HTMLButtonElement).disabled, true);
  await user.click(screen.getByRole("button", { name: "Spend reservoir point" }));
  assert.equal(screen.getByLabelText("Arcane Reservoir points").textContent, "2/4 reservoir");
  await user.click(screen.getByRole("button", { name: "Refresh day" }));
  assert.match(screen.getByText(/3\/3 1st-level/).textContent ?? "", /3\/3/);
  assert.equal(screen.getByLabelText("Arcane Reservoir points").textContent, "3/4 reservoir");
});

test("searches the spellbook and normalizes loaded prepared spells", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  await user.type(screen.getByLabelText("Search spells"), "magic missile");
  assert.ok(screen.getByRole("button", { name: "Add Magic Missile" }));
  await user.clear(screen.getByLabelText("Search spells"));
  localStorage.setItem("pf1e-character-draft", JSON.stringify({ name: "Arcanist", classId: "arcanist", level: 1, humanAbility: "intelligence", baseAbilities: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 }, selectedFeatIds: [], skillRanks: {}, selectedOptions: {}, preparedSpells: ["mage-armor", "mage-armor", "magic-missile", "unknown"] }));
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal(screen.getByLabelText("Mage Armor prepared").textContent, "2");
  assert.equal(screen.getByLabelText("Magic Missile prepared").textContent, "0");
});

test("shows Fighter combat-feat and weapon-group choices when earned", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const combatFeat = screen.getAllByText("Bonus Combat Feat").at(-1)!.closest("label")?.querySelector("select");
  assert.ok(combatFeat);
  assert.ok([...combatFeat.options].some(option => option.text === "Improved Initiative"));
  assert.equal([...combatFeat.options].some(option => option.text === "Power Attack"), false);
  const weaponTraining = screen.getAllByText("Weapon Training 1").at(-1)!.closest("label")?.querySelector("select");
  assert.ok(weaponTraining);
  await user.selectOptions(weaponTraining, "weapon-group-bows");
  assert.match(screen.getByText("Gain the weapon training bonus with bows.").textContent ?? "", /bows/);
});

test("applies a Fighter bonus feat's mechanical effects to combat statistics", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Bonus Combat Feat level 1"), "fighter-improved-initiative");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(screen.getByText("Core statistics").closest("article")?.querySelector("dt")?.closest("div")?.querySelector("dd")?.textContent, "+4");
});

test("selects and persists the Fighter Archer archetype", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-archer");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "20" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Hawkeye +1"));
  assert.ok(screen.getByText("Ranged Defense"));
  assert.equal(screen.queryByText("Bravery +1"), null);
  assert.equal(screen.queryByText("Armor Training 1"), null);
  assert.match(screen.getByText("Weapon Mastery", { selector: "li strong" }).closest("li")?.textContent ?? "", /bow/);
  await user.click(screen.getByRole("button", { name: "Save" }));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").archetypeId, "fighter-archer");
});

test("selects and persists an archetype-granted feat from the shared feat catalogue", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "bloodrager");
  await user.selectOptions(screen.getByLabelText("Archetype"), "bloodrager-blood-conduit");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const choice = screen.getByLabelText("Contact Specialist (Ex) level 1") as HTMLSelectElement;
  assert.deepEqual([...choice.options].filter((option) => option.value).map((option) => option.text), [
    "Improved Bull Rush",
    "Improved Grapple",
    "Improved Reposition",
    "Improved Trip",
    "Improved Unarmed Strike",
  ]);
  await user.selectOptions(choice, "improved-grapple");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(saved.selectedOptions["bloodrager-blood-conduit-contact-specialist-ex-1"], "improved-grapple");
});

test("applies Core save and hit point feat effects with visible sources", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Toughness");
  await chooseFeat(user, "Feat 1", "Great Fortitude");
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  assert.equal(screen.getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+4");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(screen.getByText("Average HP").closest("div")?.querySelector("dd")?.textContent, "13");
  const sources = screen.getByText("Applied feat modifiers").closest("section");
  assert.match(sources?.textContent ?? "", /\+3 Hit pointsToughness/);
  assert.match(sources?.textContent ?? "", /\+2 Fortitude saveGreat Fortitude/);
});

test("applies selected weapon feat effects to matching equipment", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "13" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Weapon Focus");
  await user.type(screen.getByLabelText("Weapon Focus Weapon"), "Longsword");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "longsword");
  assert.match(screen.getByText("Longsword").closest("article")?.textContent ?? "", /Attack \+3/);
});

test("applies weapon proficiency to equipped rolls with feats, ancestry, and multiclass grants", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  const gear = (name: string) => screen.getByLabelText(name + " quantity").closest("article")!;
  for (const id of ["longsword", "greatsword", "dagger", "sling", "rapier"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }
  assert.match(gear("Longsword").textContent ?? "", /Attack -4 · Damage 1d8.*Weapon nonproficiency -4/);
  assert.match(gear("Dagger").textContent ?? "", /Attack \+0/);
  assert.match(gear("Sling").textContent ?? "", /Attack -4/);
  assert.match(gear("Rapier").textContent ?? "", /Attack -4/);

  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const attackRow = (name: string) => screen.getByRole("button", { name: "Roll " + name + " attack" }).closest("article")!;
  assert.match(attackRow("Longsword").textContent ?? "", /Attack -4.*Weapon nonproficiency -4/);
  assert.match(attackRow("Unarmed strike").textContent ?? "", /Attack \+0/);
  const oldRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await user.click(screen.getByRole("button", { name: "Roll Longsword attack" }));
  } finally {
    Math.random = oldRandom;
  }
  assert.match(screen.getByLabelText("Longsword attack total").textContent ?? "", /^7$/);

  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Martial Weapon Proficiency");
  await user.type(screen.getByLabelText("Martial Weapon Proficiency Weapon"), "Longsword");
  await chooseFeat(user, "Feat 1", "Simple Weapon Proficiency");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Longsword").textContent ?? "", /Attack \+0/);
  assert.match(gear("Greatsword").textContent ?? "", /Attack -4/);
  assert.match(gear("Sling").textContent ?? "", /Attack \+0/);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Ancestry"), "elf");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Rapier").textContent ?? "", /Attack \+0/);
  assert.match(gear("Greatsword").textContent ?? "", /Attack -4/);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "2" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "fighter");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Greatsword").textContent ?? "", /Attack \+1/);
});

test("applies favored weapons and archetype replacements to equipment attacks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "cleric");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Deity level 1"), "deity-iomedae");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["longsword", "scimitar", "quarterstaff"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const gear = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(gear("Longsword"), /Attack \+0/);
  assert.match(gear("Scimitar"), /Attack -4/);
  assert.match(gear("Quarterstaff"), /Attack \+0/);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Class"), "magus");
  await user.selectOptions(screen.getByLabelText("Archetype"), "magus-staff-magus");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Longsword"), /Attack -4/);
  assert.match(gear("Quarterstaff"), /Attack \+0/);
});

test("applies weapon groups and specific additions or removals for archetype attacks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const configure = async (classId: string, archetypeId: string) => {
    await user.click(screen.getByRole("tab", { name: "Basic info" }));
    await user.selectOptions(screen.getByLabelText("Class"), classId);
    await user.selectOptions(screen.getByLabelText("Archetype"), archetypeId);
    await user.click(screen.getByRole("tab", { name: "Storage" }));
  };
  await configure("bard", "bard-arrowsong-minstrel");
  for (const id of ["longbow", "longsword", "greatsword", "dagger", "quarterstaff", "kama", "siangham"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const gear = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(gear("Longbow"), /Attack \+0/);
  assert.match(gear("Longsword"), /Attack -4/);
  assert.match(gear("Dagger"), /Attack \+0/);

  await configure("fighter", "fighter-child-of-acavna-and-amaznen");
  assert.match(gear("Greatsword"), /Attack -3/);
  assert.match(gear("Longbow"), /Attack \+1/);
  assert.match(gear("Quarterstaff"), /Attack \+1/);

  await configure("magus", "magus-spire-defender");
  assert.match(gear("Dagger"), /Attack \+0/);
  assert.match(gear("Longsword"), /Attack \+0/);
  assert.match(gear("Quarterstaff"), /Attack -4/);
  assert.match(gear("Longbow"), /Attack -4/);
  assert.match(gear("Kama"), /Attack -4/);
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const exotic = screen.getByLabelText("Weapon Proficiency level 1");
  assert.equal(within(exotic).queryByRole("option", { name: "Siangham" }), null);
  await user.selectOptions(exotic, "spire-defender-kama");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Kama"), /Attack \+0/);
  assert.match(gear("Siangham"), /Attack -4/);
  assert.match(gear("Quarterstaff"), /Attack -4/);
});

test("applies the selected archetype weapon proficiency after switching and loading choices", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "alchemist");
  await user.selectOptions(screen.getByLabelText("Archetype"), "alchemist-grenadier");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["longsword", "greatsword", "dagger"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const attacks = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(attacks("Longsword"), /Attack -4/);
  assert.match(attacks("Dagger"), /Attack \+0/);

  await user.click(screen.getByRole("tab", { name: "Features" }));
  const martialChoice = screen.getByLabelText("Martial Weapon Proficiency level 1");
  await user.selectOptions(martialChoice, "archetype-martial-weapon-longsword");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Longsword"), /Attack \+0/);
  assert.match(attacks("Greatsword"), /Attack -4/);
  assert.ok(screen.getByText(/Longsword · Grenadier/));
  await user.click(screen.getByRole("button", { name: "Save" }));

  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Martial Weapon Proficiency level 1"), "archetype-martial-weapon-greatsword");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Longsword"), /Attack -4/);
  assert.match(attacks("Greatsword"), /Attack \+0/);
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.match(attacks("Longsword"), /Attack \+0/));
  assert.match(attacks("Greatsword"), /Attack -4/);
});

test("applies Kensai weapon focus and canny defense only with the chosen weapon", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "magus");
  await user.selectOptions(screen.getByLabelText("Archetype"), "magus-kensai");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Intelligence base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["rapier", "longbow", "dagger"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const gear = (name: string) => screen.getByText(name, { exact: true }).closest("article")!;
  assert.match(gear("Rapier").textContent ?? "", /Attack -2/);

  await user.click(screen.getByRole("tab", { name: "Features" }));
  const choice = screen.getByLabelText("Weapon and Armor Proficiency level 1") as HTMLSelectElement;
  assert.ok(!Array.from(choice.options).some(option => option.value.includes("longbow")));
  await user.selectOptions(choice, "kensai-weapon-rapier");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Rapier").textContent ?? "", /Attack \+3/);
  assert.match(gear("Longbow").textContent ?? "", /Attack -2/);
  assert.match(gear("Dagger").textContent ?? "", /Attack \+2/);
  await user.click(gear("Rapier").querySelector("input[type=checkbox]")!);

  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const armor = () => screen.getByText("AC / touch / flat-footed").closest("div")?.textContent ?? "";
  assert.match(armor(), /13 \/ 13 \/ 10/);
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "buckler");
  await user.click(gear("Buckler").querySelector("input[type=checkbox]")!);
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(armor(), /11 \/ 10 \/ 11/);
});

test("applies Inquisitor and Warpriest favored weapons from their deity selections", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "inquisitor");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const deity = () => screen.getByLabelText("Deity level 1");
  const domains = () => Array.from((screen.getByLabelText("Domain or Inquisition level 1") as HTMLSelectElement).options, ({ value }) => value);
  await user.selectOptions(deity(), "deity-iomedae");
  assert.ok(domains().includes("domain-war"));
  assert.ok(domains().includes("inquisition-heresy"));
  assert.ok(!domains().includes("domain-fire"));

  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["longsword", "scimitar", "longbow"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const attacks = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(attacks("Longsword"), /Attack \+0/);
  assert.match(attacks("Scimitar"), /Attack -4/);
  assert.match(attacks("Longbow"), /Attack \+0/);

  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(deity(), "inquisitor-devotion-to-an-ideal");
  assert.ok(domains().includes("domain-fire"));
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Longsword"), /Attack -4/);
  assert.match(attacks("Longbow"), /Attack \+0/);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Class"), "warpriest");
  await user.selectOptions(screen.getByLabelText("Archetype"), "warpriest-proselytizer");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(deity(), "deity-sarenrae");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Scimitar"), /Attack \+0/);
  assert.match(attacks("Longsword"), /Attack -4/);
});

test("applies Kensai initiative and chosen-weapon critical bonuses at their Magus levels", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "magus");
  await user.selectOptions(screen.getByLabelText("Archetype"), "magus-kensai");
  fireEvent.change(screen.getByLabelText("Intelligence base score"), { target: { value: "16" } });
  const setLevel = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Weapon and Armor Proficiency level 1"), "kensai-weapon-greataxe");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "greataxe");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));

  async function rollWith(button: string | RegExp, rolls: number[]) {
    const oldRandom = Math.random;
    Math.random = () => rolls.shift() ?? 0;
    try {
      await user.click(screen.getByRole("button", { name: button }));
    } finally {
      Math.random = oldRandom;
    }
  }
  const lastResult = (name: string) => screen.getAllByLabelText(name).at(0)!;
  setLevel("6");
  await rollWith(/^Initiative roll/, [0.25]);
  assert.equal(lastResult("Initiative total").textContent, "6");
  setLevel("7");
  await rollWith(/^Initiative roll/, [0.25]);
  assert.equal(lastResult("Initiative total").textContent, "10");

  fireEvent.change(screen.getByLabelText("Target Armor Class"), { target: { value: "25" } });
  setLevel("8");
  await rollWith("Roll Greataxe attack", [0.99, 0.67]);
  assert.match(lastResult("Greataxe critical confirmation total").closest("li")?.textContent ?? "", /Critical not confirmed/);
  setLevel("9");
  await rollWith("Roll Greataxe attack", [0.99, 0.67]);
  assert.match(lastResult("Greataxe critical confirmation total").closest("li")?.textContent ?? "", /Critical confirmed \(×3 damage\)/);

  setLevel("19");
  await rollWith(/^Initiative roll/, [0]);
  assert.equal(lastResult("Initiative total").textContent, "24");
  assert.match(lastResult("Initiative total").closest("li")?.textContent ?? "", /Natural 20.*Iaijutsu Master/);
});

test("applies Sword Binder proficiency to the bonded sword", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  await user.selectOptions(screen.getByLabelText("Archetype"), "wizard-sword-binder");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const bond = screen.getByLabelText("Arcane Bond level 1") as HTMLSelectElement;
  assert.ok(!Array.from(bond.options).some(option => option.value.includes("bow")));
  await user.selectOptions(bond, "sword-binder-longsword");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["longsword", "greatsword", "longbow"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const attacks = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(attacks("Longsword"), /Attack \+0/);
  assert.match(attacks("Greatsword"), /Attack -4/);
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Arcane Bond level 1"), "sword-binder-other");
  await user.type(screen.getByLabelText("Arcane Bond Weapon name"), "Longbow");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Longsword"), /Attack -4/);
  assert.match(attacks("Longbow"), /Attack -4/);
});

test("applies and restores the Half-Elf Ancestral Arms choice", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "half-elf");
  await user.click(screen.getByRole("checkbox", { name: "Ancestral Arms" }));
  const weapon = () => screen.getByLabelText("Ancestral Arms weapon") as HTMLSelectElement;
  assert.ok(!Array.from(weapon().options).some(({ value }) => value === "dagger"));
  await user.selectOptions(weapon(), "longsword");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["longsword", "greatsword"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const attacks = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(attacks("Longsword"), /Attack \+0/);
  assert.match(attacks("Greatsword"), /Attack -4/);
  await user.click(screen.getByRole("button", { name: "Save" }));

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(weapon(), "other-exotic");
  await user.type(screen.getByLabelText("Ancestral Arms weapon name"), "Greatsword");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Longsword"), /Attack -4/);
  assert.match(attacks("Greatsword"), /Attack -4/);

  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.match(attacks("Longsword"), /Attack \+0/));
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  assert.equal(weapon().value, "longsword");
  await user.click(screen.getByRole("checkbox", { name: "Ancestral Arms" }));
  assert.equal(screen.queryByLabelText("Ancestral Arms weapon"), null);
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Longsword"), /Attack -4/);
});

test("keeps each repeatable Martial Weapon Proficiency choice through removal and reload", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Martial Weapon Proficiency");
  await user.type(screen.getByLabelText("Martial Weapon Proficiency Weapon"), "Longsword");
  await chooseFeat(user, "Feat 1", "Martial Weapon Proficiency");
  const second = screen.getByLabelText("Martial Weapon Proficiency Weapon (2)");
  await user.type(second, "Long Sword");
  assert.ok(screen.getByText("Choose a different weapon for this copy of the feat."));
  await user.clear(second);
  await user.type(second, "Greatsword");

  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["longsword", "greatsword", "shortbow"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
  }
  const attacks = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(attacks("Longsword"), /Attack \+0/);
  assert.match(attacks("Greatsword"), /Attack \+0/);
  assert.match(attacks("Shortbow"), /Attack -4/);
  await user.click(screen.getByRole("button", { name: "Save" }));

  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await user.click(screen.getByRole("button", { name: "Remove Human bonus feat" }));
  assert.equal((screen.getByLabelText("Martial Weapon Proficiency Weapon") as HTMLInputElement).value, "Greatsword");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(attacks("Longsword"), /Attack -4/);
  assert.match(attacks("Greatsword"), /Attack \+0/);
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.match(attacks("Longsword"), /Attack \+0/));
  assert.match(attacks("Greatsword"), /Attack \+0/);
});

test("applies weapon size and Strength to damage previews and rolls", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Ancestry"), "halfling");
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["greatsword", "longbow", "javelin", "sling", "heavy-crossbow"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }
  const gear = (name: string) => screen.getByText(name, { exact: true }).closest("article")?.textContent ?? "";
  assert.match(gear("Greatsword"), /Damage 1d10 \+4/);
  assert.match(gear("Javelin"), /Damage 1d4 \+3/);
  assert.match(gear("Sling"), /Damage 1d3 \+3/);
  assert.match(gear("Longbow"), /Damage 1d6 · Critical.*Range 100 ft/);
  assert.match(gear("Heavy crossbow"), /Damage 1d8 · Critical/);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "8" } });
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Longbow"), /Damage 1d6 -2/);
  assert.match(gear("Greatsword"), /Damage 1d10 -2/);
  assert.match(gear("Heavy crossbow"), /Damage 1d8 · Critical/);

  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const roll = screen.getByRole("button", { name: "Roll Longbow damage" });
  assert.match(roll.closest("article")?.textContent ?? "", /Damage 1d6 -2/);
  const oldRandom = Math.random;
  Math.random = () => 0;
  try {
    await user.click(roll);
  } finally {
    Math.random = oldRandom;
  }
  const output = screen.getByLabelText("Longbow damage total");
  assert.equal(output.textContent, "1");
  assert.match(output.closest("li")?.textContent ?? "", /1 nonlethal damage/);
});

test("uses each confirmed critical once and rolls sneak attack damage once", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "rogue");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "16" } });
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "rapier");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByLabelText("Apply Sneak Attack from Rogue"));
  const attack = screen.getByRole("button", { name: "Roll Rapier attack" });
  const damage = screen.getByRole("button", { name: "Roll Rapier damage" });
  const lastDamage = () => screen.getAllByLabelText("Rapier damage total")[0];
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(attack);
    Math.random = () => 0.999;
    await user.click(attack);
    Math.random = () => 0;
    await user.click(damage);
    assert.equal(lastDamage().textContent, "6");
    assert.match(damage.closest("article")?.textContent ?? "", /Next damage ×2/);
    await user.click(damage);
    assert.equal(lastDamage().textContent, "10");
    assert.match(lastDamage().closest("li")?.textContent ?? "", /\(1d6 \+ 3\) ×2 \+ 2d6 precision/);
    await user.click(damage);
    assert.equal(lastDamage().textContent, "6");

    const confirmationDice = [0.999, 0];
    Math.random = () => confirmationDice.shift() ?? 0;
    await user.click(attack);
    assert.match(screen.getAllByLabelText("Rapier critical confirmation total")[0].closest("li")?.textContent ?? "", /Critical not confirmed/);
    await user.click(damage);
    assert.equal(lastDamage().textContent, "6");
  } finally {
    Math.random = oldRandom;
  }
});

test("automatically confirms a level 20 Kensai's chosen weapon and increases critical damage", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "magus");
  await user.selectOptions(screen.getByLabelText("Archetype"), "magus-kensai");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "20" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Weapon and Armor Proficiency level 1"), "kensai-weapon-greataxe");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["greataxe", "dagger"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  fireEvent.change(screen.getByLabelText("Target Armor Class"), { target: { value: "99" } });
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.999;
    await user.click(screen.getByRole("button", { name: "Roll Greataxe attack" }));
    assert.match(screen.getByLabelText("Greataxe attack total").closest("li")?.textContent ?? "", /Critical confirmed automatically \(×4 damage\)/);
    assert.equal(screen.queryByLabelText("Greataxe critical confirmation total"), null);
    await user.click(screen.getByRole("button", { name: "Roll Dagger attack" }));
    assert.ok(screen.getByLabelText("Dagger critical confirmation total"));
    Math.random = () => 0;
    await user.click(screen.getByRole("button", { name: "Roll Greataxe damage" }));
    const damage = screen.getByLabelText("Greataxe damage total");
    assert.equal(damage.textContent, "16");
    assert.match(damage.closest("li")?.textContent ?? "", /\(1d12 \+ 3\) ×4.*dice \[1, 1, 1, 1\]/);
  } finally {
    Math.random = oldRandom;
  }
});

test("applies Fighter Weapon Mastery at level 20 and respects archetype weapon restrictions", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  const level = screen.getByLabelText("Level");
  fireEvent.change(level, { target: { value: "19" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.equal(screen.queryByLabelText("Weapon Mastery level 20"), null);

  fireEvent.change(level, { target: { value: "20" } });
  const mastery = () => screen.getByLabelText("Weapon Mastery level 20") as HTMLSelectElement;
  await user.selectOptions(mastery(), "fighter-mastery-rapier");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["rapier", "longbow"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const rapier = () => screen.getByRole("button", { name: "Roll Rapier attack" });
  assert.match(rapier().closest("article")?.textContent ?? "", /Critical 18–20\/×3/);
  const oldRandom = Math.random;
  Math.random = () => 0.94;
  try {
    await user.click(rapier());
    assert.match(screen.getByLabelText("Rapier attack total").closest("li")?.textContent ?? "", /Critical confirmed automatically \(×3 damage\)/);
    assert.equal(screen.queryByLabelText("Rapier critical confirmation total"), null);
  } finally {
    Math.random = oldRandom;
  }

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-archer");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.deepEqual(Array.from(mastery().options).map(({ value }) => value), ["", "fighter-mastery-longbow", "fighter-mastery-shortbow", "fighter-mastery-other"]);
  await user.selectOptions(mastery(), "fighter-mastery-longbow");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(rapier().closest("article")?.textContent ?? "", /Critical 18–20\/×2/);
  assert.match(screen.getByRole("button", { name: "Roll Longbow attack" }).closest("article")?.textContent ?? "", /Critical ×4/);
});

test("scales Fighter Weapon Training by the chosen group and uses the highest overlapping bonus", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "9" } });
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["club", "light-mace", "longbow", "greatsword", "longsword"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }
  const attacks = (name: string) => {
    const row = screen.getByLabelText(name + " quantity").closest("article")?.textContent ?? "";
    const parts = /Attack ([+-]\d+) · Damage \d+d\d+(?: ([+-]\d+))?/.exec(row);
    assert.ok(parts, row);
    return [Number(parts[1]), Number(parts[2] ?? 0)];
  };
  const names = ["Club", "Light mace", "Longbow", "Greatsword", "Longsword"];
  const baseline = Object.fromEntries(names.map(name => [name, attacks(name)]));
  const assertTraining = (name: string, value: number) => assert.deepEqual(attacks(name), baseline[name].map(bonus => bonus + value));

  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Weapon Training 1 level 5"), "weapon-group-thrown");
  const secondGroup = screen.getByLabelText("Weapon Training 2 level 9") as HTMLSelectElement;
  assert.ok(!Array.from(secondGroup.options).some(({ value }) => value === "weapon-group-thrown"));
  await user.selectOptions(secondGroup, "weapon-group-hammers");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assertTraining("Club", 2);
  assertTraining("Light mace", 1);
  assertTraining("Longbow", 0);

  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const clubRoll = screen.getByRole("button", { name: "Roll Club attack" });
  assert.match(clubRoll.closest("article")?.textContent ?? "", new RegExp("Attack \\+" + (baseline.Club[0] + 2)));
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-archer");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assertTraining("Club", 0);
  assertTraining("Light mace", 0);
  assertTraining("Longbow", 2);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-two-handed-fighter");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Weapon Training 1 level 5"), "weapon-group-heavy-blades");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assertTraining("Greatsword", 2);
  assertTraining("Longsword", 0);
});

test("applies Fighter Armor Mastery when armored or shielded and respects bypass damage", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  const level = screen.getByLabelText("Level");
  fireEvent.change(level, { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "buckler");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const bypass = () => screen.queryByLabelText("Damage bypasses damage reduction");
  assert.equal(bypass(), null);

  fireEvent.change(level, { target: { value: "19" } });
  assert.match(screen.getByText("DR 5/—", { exact: true }).closest("li")?.textContent ?? "", /Fighter Armor Mastery/);
  const hp = screen.getByLabelText("Current HP") as HTMLInputElement;
  const temporary = screen.getByLabelText("Temporary HP") as HTMLInputElement;
  fireEvent.change(hp, { target: { value: "30" } });
  fireEvent.change(temporary, { target: { value: "2" } });
  fireEvent.change(screen.getByLabelText("Hit point adjustment"), { target: { value: "8" } });
  await user.click(screen.getByRole("button", { name: "Take 8 damage" }));
  assert.equal(hp.value, "29");
  assert.equal(temporary.value, "0");
  await user.click(bypass()!);
  await user.click(screen.getByRole("button", { name: "Take 8 damage" }));
  assert.equal(hp.value, "21");

  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(bypass(), null);
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "leather-armor");
  await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.ok(bypass());
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-archer");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(bypass(), null);
});

test("rolls combat maneuvers against CMD with weapon training and protects a mastered weapon", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  const level = screen.getByLabelText("Level");
  fireEvent.change(level, { target: { value: "9" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Weapon Training 1 level 5"), "weapon-group-thrown");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "club");
  await user.selectOptions(screen.getByLabelText("Club enhancement"), "1");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await openDisclosure(user, "Combat maneuvers");
  const [baseCmb, baseCmd] = (screen.getByText("CMB / CMD").nextElementSibling?.textContent ?? "").split(" / ").map(Number);
  const target = await screen.findByLabelText("Opponent CMD");
  const control = screen.getByLabelText("Maneuver");
  const weapon = () => screen.getByLabelText("Maneuver weapon");
  const roll = (name: string) => screen.getByRole("button", { name: new RegExp("^Roll " + name) });
  const result = (name: string) => screen.getAllByLabelText(name + " maneuver total")[0];
  const verdict = (name: string) => result(name).closest("li")?.textContent ?? "";
  assert.match(screen.getByRole("list", { name: "Equipped weapon defenses" }).textContent ?? "", new RegExp("Disarm CMD " + (baseCmd + 2)));
  await user.selectOptions(weapon(), "club");
  fireEvent.change(screen.getByLabelText("Situational CMB modifier"), { target: { value: "1" } });
  fireEvent.change(target, { target: { value: String(11 + baseCmb + 4) } });

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(roll("trip"));
    assert.equal(result("Trip").textContent, String(11 + baseCmb + 4));
    assert.match(verdict("Trip"), /Success against CMD.*The target falls prone/);

    await user.selectOptions(control, "grapple");
    assert.equal(screen.queryByLabelText("Maneuver weapon"), null);
    await user.click(roll("grapple"));
    assert.equal(result("Grapple").textContent, String(11 + baseCmb + 1));
    assert.match(verdict("Grapple"), /Failure against CMD/);

    await user.selectOptions(control, "disarm");
    await user.selectOptions(weapon(), "unarmed-strike");
    assert.ok(screen.getByText(/Unarmed disarm takes a −4 penalty/));
    fireEvent.change(target, { target: { value: "1" } });
    Math.random = () => 0;
    await user.click(roll("disarm"));
    assert.equal(result("Disarm").textContent, String(1 + baseCmb + 1 - 4));
    assert.match(verdict("Disarm"), /natural 1.*Failure against CMD 1/);
    fireEvent.change(target, { target: { value: "999" } });
    Math.random = () => 0.99;
    await user.click(roll("disarm"));
    assert.match(verdict("Disarm"), /natural 20.*Success against CMD 999/);
  } finally {
    Math.random = oldRandom;
  }

  fireEvent.change(level, { target: { value: "20" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Weapon Mastery level 20"), "fighter-mastery-club");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await openDisclosure(user, "Combat maneuvers");
  assert.match((await screen.findByRole("list", { name: "Equipped weapon defenses" })).textContent ?? "", /Club \+1 · Immune to disarm · Sunder CMD/);
});

test("applies Improved and Greater maneuver feats only to their own checks and defenses", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "7" } });
  fireEvent.change(screen.getByLabelText("Intelligence base score"), { target: { value: "13" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Combat Expertise");
  await chooseFeat(user, "Feat 1", "Improved Trip");
  await chooseFeat(user, "Feat 3", "Improved Dirty Trick");
  await chooseFeat(user, "Feat 4", "Greater Trip");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  const maneuver = await screen.findByLabelText("Maneuver");
  const [baseCmb, baseCmd] = (screen.getByText("CMB / CMD").nextElementSibling?.textContent ?? "").split(" / ").map(Number);
  const oldRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await user.click(screen.getByRole("button", { name: /^Roll trip/ }));
    assert.equal(screen.getByLabelText("Trip maneuver total").textContent, String(11 + baseCmb + 4));
    assert.ok(screen.getByText(new RegExp("Your CMD against trip is " + (baseCmd + 2))));
    assert.ok(screen.getByText(/prevents the usual attack of opportunity/));

    await user.selectOptions(maneuver, "dirty-trick");
    await user.click(screen.getByRole("button", { name: /^Roll dirty trick/ }));
    assert.equal(screen.getByLabelText("Dirty trick maneuver total").textContent, String(11 + baseCmb + 2));
    assert.ok(screen.getByText(new RegExp("Your CMD against dirty trick is " + (baseCmd + 2))));

    await user.selectOptions(maneuver, "sunder");
    await user.click(screen.getByRole("button", { name: /^Roll sunder/ }));
    assert.equal(screen.getByLabelText("Sunder maneuver total").textContent, String(11 + baseCmb));
    assert.ok(screen.getByText(new RegExp("Your CMD against sunder is " + baseCmd)));
    assert.equal(screen.queryByText(/prevents the usual attack of opportunity/), null);
  } finally {
    Math.random = oldRandom;
  }
});

test("applies Agile Maneuvers, Defensive Combat Training, and eligible AC adjustments to combat maneuvers", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "16" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const maneuverStats = () => (screen.getByText("CMB / CMD").nextElementSibling?.textContent ?? "").split(" / ").map(Number);
  const [baseCmb, baseCmd] = maneuverStats();

  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Agile Maneuvers");
  await chooseFeat(user, "Feat 1", "Defensive Combat Training");
  await chooseFeat(user, "Feat 3", "Dodge");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.deepEqual(maneuverStats(), [baseCmb + 3, baseCmd + 4]);

  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["ring-protection-1", "ring-protection-2", "amulet-natural-armor-2", "leather-armor", "buckler"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.deepEqual(maneuverStats(), [baseCmb + 3, baseCmd + 6]);
  const effectName = screen.getByLabelText("Effect name");
  await user.type(effectName, "Armor Class penalty");
  fireEvent.change(within(effectName.closest(".effect-form")!).getByLabelText("Modifier"), { target: { value: "-2" } });
  await user.click(screen.getByRole("button", { name: "Add effect" }));
  assert.deepEqual(maneuverStats(), [baseCmb + 3, baseCmd + 4]);
});

test("uses Weapon Finesse for eligible attacks and maneuvers with the applicable shield penalty", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "rogue");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Weapon Finesse");
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  for (const id of ["rapier", "longsword", "longbow", "buckler"]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    if (id !== "buckler") await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }
  const gear = (name: string) => screen.getByLabelText(name + " quantity").closest("article")!;
  assert.match(gear("Rapier").textContent ?? "", /Attack \+5 · Damage 1d6 ·/);
  assert.match(gear("Longsword").textContent ?? "", /Attack \+1 · Damage 1d8 ·/);
  assert.match(gear("Longbow").textContent ?? "", /Attack \+5 · Damage 1d8 ·/);

  await user.click(within(gear("Buckler")).getByLabelText("Equipped"));
  assert.match(gear("Rapier").textContent ?? "", /Attack \+4 · Damage 1d6 ·/);
  assert.match(gear("Longsword").textContent ?? "", /Attack \+1 · Damage 1d8 ·/);
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(screen.getByRole("button", { name: "Roll Rapier attack" }).closest("article")?.textContent ?? "", /Attack \+4/);
  await openDisclosure(user, "Combat maneuvers");
  await user.selectOptions(await screen.findByLabelText("Maneuver weapon"), "rapier");
  assert.ok(screen.getByRole("button", { name: "Roll trip (+4)" }));
  await user.selectOptions(screen.getByLabelText("Maneuver weapon"), "longsword");
  assert.ok(screen.getByRole("button", { name: "Roll trip (+1)" }));

  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Feat 1", "Agile Maneuvers");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await openDisclosure(user, "Combat maneuvers");
  await user.selectOptions(await screen.findByLabelText("Maneuver weapon"), "rapier");
  assert.ok(screen.getByRole("button", { name: "Roll trip (+5)" }));

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.match(gear("Rapier").textContent ?? "", /Attack -1 · Damage 1d6/);
});

test("handles grapple stages and distinguishes maneuver rolls from Escape Artist", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  await user.click(screen.getByLabelText(/Humanoid without two free hands/));
  assert.ok(screen.getByRole("button", { name: "Roll grapple (−3)" }));
  await user.click(screen.getByLabelText(/Humanoid without two free hands/));

  const step = screen.getByLabelText("Grapple action");
  const target = screen.getByLabelText("Opponent CMD");
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const armorClass = () => screen.getByText("AC / touch / flat-footed").nextElementSibling?.textContent;
  const latest = (name: string) => screen.getAllByLabelText(name)[0].closest("li")?.textContent ?? "";
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(screen.getByRole("button", { name: "Roll grapple (+1)" }));
    assert.match(latest("Grapple maneuver total"), /Both creatures become grappled/);
    assert.equal(condition.value, "grappled");
    assert.equal(armorClass(), "12 / 12 / 10");

    await user.selectOptions(step, "pin");
    fireEvent.change(target, { target: { value: "15" } });
    await user.click(screen.getByRole("button", { name: "Roll grapple maintenance (+6)" }));
    assert.match(latest("Grapple maintenance maneuver total"), /target becomes pinned/);
    assert.equal(condition.value, "pinning");
    assert.equal(armorClass(), "10 / 10 / 10");
    await user.click(screen.getByLabelText(/Hold continues from an earlier round/));
    await user.click(screen.getByRole("button", { name: "Roll grapple maintenance (+1)" }));
    assert.match(latest("Grapple maintenance maneuver total"), /Failure against CMD 15/);
    assert.equal(condition.value, "pinning");

    await user.selectOptions(step, "damage");
    const weapon = screen.getByLabelText("Grapple damage weapon") as HTMLSelectElement;
    assert.equal(weapon.value, "unarmed-strike");
    await user.click(screen.getByLabelText("Deal nonlethal grapple damage"));
    fireEvent.change(target, { target: { value: "10" } });
    await user.click(screen.getByRole("button", { name: "Roll grapple maintenance (+1)" }));
    assert.match(latest("Grapple damage total"), /1d3 .*Unarmed strike.*Nonlethal damage/);
    assert.equal(condition.value, "grappled");
    fireEvent.change(target, { target: { value: "999" } });
    await user.click(screen.getByRole("button", { name: "Roll grapple maintenance (+1)" }));
    assert.equal(screen.getAllByLabelText("Grapple damage total").length, 1);

    await user.selectOptions(step, "escape");
    await user.click(screen.getByLabelText("Take control of the grapple on success"));
    fireEvent.change(target, { target: { value: "999" } });
    Math.random = () => 0.99;
    await user.click(screen.getByRole("button", { name: /^Roll grapple escape/ }));
    assert.match(latest("Grapple escape maneuver total"), /Success against CMD 999.*You take control of the grapple/);
    assert.equal(condition.value, "grappled");
    await user.click(screen.getByLabelText("Use Escape Artist"));
    await user.click(screen.getByRole("button", { name: /^Roll Escape Artist/ }));
    assert.match(latest("Escape Artist grapple escape check total"), /Failure against CMD 999/);

    fireEvent.change(target, { target: { value: "1" } });
    Math.random = () => 0;
    await user.click(screen.getByRole("button", { name: /^Roll Escape Artist/ }));
    assert.match(latest("Escape Artist grapple escape check total"), /Success against CMD 1.*You escape the grapple/);
    assert.equal(condition.value, "none");

    await user.selectOptions(condition, "pinned");
    await user.click(screen.getByLabelText("Use Escape Artist"));
    assert.equal(screen.queryByLabelText("Take control of the grapple on success"), null);
    Math.random = () => 0.5;
    await user.click(screen.getByRole("button", { name: /^Roll grapple escape/ }));
    assert.match(latest("Grapple escape maneuver total"), /Success against CMD 1.*You escape the grapple/);
    assert.equal(condition.value, "none");
  } finally {
    Math.random = oldRandom;
  }
});

test("applies dwarven maneuver traits only against their listed conditions and opponents", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "dwarf");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const baseCmd = Number(screen.getByText("CMB / CMD").nextElementSibling?.textContent?.split(" / ")[1]);
  const open = async () => {
    await openDisclosure(user, "Combat maneuvers");
    return screen.findByLabelText("Maneuver");
  };
  const defense = (name: string, value: number) => assert.ok(screen.getByText(new RegExp("Your CMD against " + name + " is " + value + "\\.")));
  let maneuver = await open();
  defense("trip", baseCmd + 4);
  await user.click(screen.getByLabelText("You stand on the ground"));
  defense("trip", baseCmd);
  await user.selectOptions(maneuver, "drag");
  await user.click(screen.getByLabelText("You stand on the ground"));
  defense("drag", baseCmd + 4);
  await user.selectOptions(maneuver, "reposition");
  defense("reposition", baseCmd);
  await user.selectOptions(screen.getByLabelText("Opponent type"), "giant");
  defense("reposition", baseCmd + 4);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.click(screen.getByRole("checkbox", { name: "Relentless" }));
  await user.click(screen.getByRole("checkbox", { name: "Deep Warrior" }));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  maneuver = await open();
  await user.selectOptions(maneuver, "trip");
  defense("trip", baseCmd);
  await user.selectOptions(maneuver, "overrun");
  assert.ok(screen.getByRole("button", { name: "Roll overrun (+3)" }));
  await user.click(screen.getByLabelText("Both creatures stand on the ground"));
  assert.ok(screen.getByRole("button", { name: "Roll overrun (+1)" }));

  await user.selectOptions(maneuver, "grapple");
  await user.selectOptions(screen.getByLabelText("Opponent type"), "aberration");
  assert.ok(screen.getByRole("button", { name: "Roll grapple (+3)" }));
  defense("grapple", baseCmd + 2);
  await user.selectOptions(screen.getByLabelText("Grapple action"), "escape");
  assert.ok(screen.getByRole("button", { name: "Roll grapple escape (+1)" }));
});

test("calculates flat-footed CMD while retaining deflection and honoring Uncanny Dodge", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "16" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Dodge");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "ring-protection-2");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const baseCmd = () => Number(screen.getByText("CMB / CMD").nextElementSibling?.textContent?.split(" / ")[1]);
  const open = async () => {
    await openDisclosure(user, "Combat maneuvers");
    await screen.findByLabelText("Maneuver");
  };
  const defense = (value: number) => assert.ok(screen.getByText(new RegExp("Your CMD against trip is " + value + "\\.")));
  await open();
  const flatFooted = await screen.findByLabelText("Use flat-footed CMD");
  const normal = baseCmd();
  defense(normal);
  await user.click(flatFooted);
  defense(normal - 4);
  await user.click(flatFooted);
  defense(normal);

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Class"), "rogue");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await open();
  assert.equal(screen.queryByLabelText("Use flat-footed CMD"), null);
  defense(baseCmd());
});

test("applies Monk Maneuver Training only to CMB and keeps other classes' BAB", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "10" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "monk");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "3" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const stats = () => screen.getByText("CMB / CMD").nextElementSibling?.textContent;
  assert.equal(stats(), "+6 / 15");
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Monk archetype"), "monk-zen-archer");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(stats(), "+5 / 15");
});

test("scales each Brawler maneuver choice and removes replaced training", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "brawler");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "7" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Maneuver Training level 3"), "brawler-trip");
  const second = screen.getByLabelText("Maneuver Training level 7") as HTMLSelectElement;
  assert.ok(!Array.from(second.options).some(({ value }) => value === "brawler-trip"));
  await user.selectOptions(second, "brawler-grapple");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const open = async () => {
    await openDisclosure(user, "Combat maneuvers");
    return screen.findByLabelText("Maneuver");
  };
  const maneuver = await open();
  assert.ok(screen.getByRole("button", { name: "Roll trip (+9)" }));
  assert.ok(screen.getByText(/Your CMD against trip is 20\./));
  await user.selectOptions(maneuver, "grapple");
  assert.ok(screen.getByRole("button", { name: "Roll grapple (+8)" }));
  assert.ok(screen.getByText(/Your CMD against grapple is 19\./));
  await user.selectOptions(maneuver, "drag");
  assert.ok(screen.getByRole("button", { name: "Roll drag (+7)" }));

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "brawler-exemplar");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.selectOptions(await open(), "trip");
  assert.ok(screen.getByRole("button", { name: "Roll trip (+7)" }));
  assert.ok(screen.getByText(/Your CMD against trip is 17\./));
});

test("applies Monk and Brawler defenses at the correct levels and equipment states", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const stat = (name: string) => screen.getByText(name, { exact: true }).nextElementSibling?.textContent;
  const setLevel = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "16" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(stat("AC / touch / flat-footed"), "13 / 13 / 13");
  assert.ok(stat("CMB / CMD")?.endsWith(" / 13"));
  setLevel("4");
  assert.equal(stat("AC / touch / flat-footed"), "14 / 14 / 14");
  assert.ok(stat("CMB / CMD")?.endsWith(" / 17"));
  const suspend = screen.getByLabelText(/Suspend class defense bonuses/);
  await user.click(suspend);
  assert.equal(stat("AC / touch / flat-footed"), "10 / 10 / 10");
  assert.ok(stat("CMB / CMD")?.endsWith(" / 13"));
  await user.click(suspend);
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "buckler");
  const buckler = screen.getByLabelText("Buckler quantity").closest("article")!;
  await user.click(within(buckler).getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(stat("AC / touch / flat-footed"), "11 / 10 / 11");
  assert.ok(stat("CMB / CMD")?.endsWith(" / 13"));

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Class"), "brawler");
  setLevel("8");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(stat("AC / touch / flat-footed"), "12 / 11 / 11");
  const levelEightCmd = Number(stat("CMB / CMD")?.split(" / ")[1]);
  setLevel("9");
  assert.equal(stat("AC / touch / flat-footed"), "13 / 12 / 11");
  assert.equal(Number(stat("CMB / CMD")?.split(" / ")[1]), levelEightCmd + 2);
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.click(await screen.findByLabelText("Use flat-footed CMD"));
  assert.ok(screen.getByText(new RegExp("Your CMD against trip is " + levelEightCmd)));

  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "chainmail");
  const armor = screen.getByLabelText("Chainmail quantity").closest("article")!;
  await user.click(within(armor).getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(stat("AC / touch / flat-footed"), "17 / 10 / 17");
  assert.equal(Number(stat("CMB / CMD")?.split(" / ")[1]), levelEightCmd);
});

test("applies Tetori grapple base attack, progression feats, and Break Free", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  const maneuver = await screen.findByLabelText("Maneuver");
  await user.selectOptions(maneuver, "grapple");
  assert.ok(screen.getByRole("button", { name: "Roll grapple (+3)" }));
  assert.ok(screen.getByText(/Your CMD against grapple is 13\./));
  assert.ok(screen.getByText(/Your Improved feat prevents/));

  const step = screen.getByLabelText("Grapple action");
  await user.selectOptions(step, "escape");
  await user.click(screen.getByLabelText("Use Escape Artist"));
  assert.ok(screen.getByRole("button", { name: "Roll Escape Artist (+0)" }));
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  assert.ok(screen.getByRole("button", { name: "Roll Escape Artist (+5)" }));
  await user.click(screen.getByLabelText("Use Escape Artist"));
  assert.ok(screen.getByRole("button", { name: "Roll grapple escape (+10)" }));

  await user.selectOptions(step, "start");
  assert.ok(screen.getByRole("button", { name: "Roll grapple (+7)" }));
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  assert.ok(screen.getByRole("button", { name: "Roll grapple (+10)" }));
  await user.selectOptions(step, "maintain");
  assert.ok(screen.getByText(/Greater Grapple lets you maintain as a move action/));
  await user.selectOptions(maneuver, "trip");
  assert.ok(screen.getByRole("button", { name: "Roll trip (+6)" }));

  await user.selectOptions(maneuver, "grapple");
  await user.selectOptions(screen.getByLabelText("Grapple action"), "damage");
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    fireEvent.change(screen.getByLabelText("Level"), { target: { value: "14" } });
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.equal(screen.queryByLabelText("Tetori constrict damage total"), null);
    fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    const constrict = screen.getByLabelText("Tetori constrict damage total");
    assert.equal(constrict.textContent, "9");
    assert.match(constrict.closest("li")?.textContent ?? "", /2d6 \+ 1 .*Unarmed strike/);
    assert.equal(screen.getAllByLabelText("Grapple damage total").length, 2);
  } finally {
    Math.random = oldRandom;
  }
});

test("shares Stunning Fist attempts between unarmed attacks and Stunning Pin", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "14" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const attack = () => screen.getByRole("button", { name: "Roll Stunning Fist attack" }) as HTMLButtonElement;
  const pin = () => screen.getByRole("button", { name: "Use Stunning Pin (swift)" }) as HTMLButtonElement;
  const save = () => screen.queryByRole("button", { name: "Roll Stunning Fist Fortitude save" });
  assert.ok(screen.getByText(/Uses remaining 8 \/ 8 · Fortitude DC 16/));
  assert.equal(pin().disabled, true);

  const oldRandom = Math.random;
  try {
    Math.random = () => 0;
    await user.click(attack());
    assert.ok(screen.getByText(/Uses remaining 7 \/ 8.*Used this round/));
    assert.equal(attack().disabled, true);
    assert.equal(save(), null);

    await user.click(screen.getByRole("button", { name: "Next round" }));
    await user.selectOptions(screen.getByLabelText("Stunning Fist condition"), "Sickened");
    Math.random = () => 0.5;
    await user.click(attack());
    assert.equal(save(), null);
    await user.selectOptions(screen.getByLabelText("Stunning Fist condition"), "Fatigued");
    await user.click(screen.getByRole("button", { name: "Roll Unarmed strike damage" }));
    assert.ok(save());
    await user.click(save()!);
    assert.match(screen.getByLabelText("Stunning Fist Fortitude save total").closest("li")?.textContent ?? "", /Failure against DC 16 · Sickened for 1 minute/);
    assert.equal(save(), null);

    await user.click(screen.getByRole("button", { name: "Next round" }));
    await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
    await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
    await user.click(screen.getByRole("button", { name: /^Roll grapple \(/ }));
    await user.selectOptions(screen.getByLabelText("Grapple action"), "pin");
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.equal(pin().disabled, false);
    await user.click(pin());
    assert.match(screen.getByLabelText("Stunning Pin Fortitude save total").closest("li")?.textContent ?? "", /Failure against DC 16 · Fatigued/);
    assert.ok(screen.getByText(/Uses remaining 5 \/ 8.*Used this round/));
    assert.equal(pin().disabled, true);
    assert.equal(attack().disabled, true);
  } finally {
    Math.random = oldRandom;
  }
});

test("maintains Tetori Chokehold and resolves a suffocating opponent's turns", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "14" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
  const action = screen.getByLabelText("Grapple action");
  await user.selectOptions(action, "chokehold");
  const chokehold = () => screen.getByRole("button", { name: /^Roll Chokehold/ }) as HTMLButtonElement;
  assert.equal(chokehold().disabled, true);

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.selectOptions(action, "start");
    const grapple = screen.getByRole("button", { name: /^Roll grapple \(/ });
    await user.click(grapple);
    await user.selectOptions(action, "chokehold");
    await user.click(screen.getByLabelText("Target is more than one size category larger than you"));
    assert.equal(chokehold().disabled, true);
    await user.click(screen.getByLabelText("Target is more than one size category larger than you"));
    await user.click(screen.getByLabelText(/Target does not breathe or is immune to bleed/));
    await user.click(chokehold());
    assert.match(screen.getByLabelText("Chokehold maneuver total").closest("li")?.textContent ?? "", /pinned and immune/);
    assert.equal(screen.queryByText("Active chokehold"), null);

    await user.click(screen.getByLabelText(/Target does not breathe or is immune to bleed/));
    fireEvent.change(screen.getByLabelText("Chokehold target Constitution"), { target: { value: "1" } });
    await user.click(chokehold());
    assert.ok(screen.getByText("Breath remaining 2 rounds."));
    await user.selectOptions(action, "damage");
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.equal((screen.getByLabelText("Current grapple condition") as HTMLSelectElement).value, "pinning");
    await user.click(screen.getByLabelText("Opponent took a standard or full-round action this turn"));
    const resolveTurn = screen.getByRole("button", { name: "Resolve opponent’s turn" });
    await user.click(resolveTurn);
    assert.ok(screen.getByText("Opponent Constitution check DC 10."));
    Math.random = () => 0.7;
    await user.click(resolveTurn);
    assert.ok(screen.getByText("Opponent Constitution check DC 11."));
    Math.random = () => 0;
    await user.click(resolveTurn);
    assert.ok(screen.getByText("Opponent is unconscious."));
    await user.click(resolveTurn);
    assert.ok(screen.getByText("Opponent is dying."));
    await user.click(resolveTurn);
    assert.equal(screen.queryByText("Active chokehold"), null);
    assert.equal((screen.getByLabelText("Current grapple condition") as HTMLSelectElement).value, "none");
  } finally {
    Math.random = oldRandom;
  }
});

test("resolves the Tetori Neckbreaker feat using a Stunning Fist attempt", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
  const attack = () => screen.getByRole("button", { name: "Roll Neckbreaker attack" }) as HTMLButtonElement;
  assert.equal(attack().disabled, true);

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(screen.getByRole("button", { name: /^Roll grapple \(/ }));
    assert.equal(attack().disabled, true);
    await user.selectOptions(screen.getByLabelText("Grapple action"), "pin");
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.equal(attack().disabled, false);
    await user.click(screen.getByLabelText("Neckbreaker target is larger than you"));
    assert.equal(attack().disabled, true);
    await user.click(screen.getByLabelText("Neckbreaker target is larger than you"));
    await user.selectOptions(screen.getByLabelText("Neckbreaker target ability"), "Dexterity");
    fireEvent.change(screen.getByLabelText("Neckbreaker target current Dexterity score"), { target: { value: "3" } });
    await user.click(attack());
    assert.ok(screen.getByText(/Uses remaining 17 \/ 18.*Used this round/));
    assert.equal(attack().disabled, true);
    assert.equal(screen.queryByRole("button", { name: "Roll Neckbreaker Fortitude save" }), null);
    await user.click(screen.getByRole("button", { name: "Roll Unarmed strike damage" }));
    await user.click(screen.getByRole("button", { name: "Roll Neckbreaker Fortitude save" }));
    assert.match(screen.getByLabelText("Neckbreaker ability damage total").closest("li")?.textContent ?? "", /3 Dexterity damage and 5 Constitution damage/);
    assert.equal(screen.queryByLabelText("Stunning Fist Fortitude save total"), null);
  } finally {
    Math.random = oldRandom;
  }
});

test("spends Tetori ki on Iron Body and expires its combat modifiers after ten rounds", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "19" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "14" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const stat = (name: string) => screen.getByText(name, { exact: true, selector: "dt" }).nextElementSibling?.textContent ?? "";
  const speed = Number.parseInt(stat("Land speed"), 10);
  const initiative = Number(stat("Initiative"));
  const cmb = Number(stat("CMB / CMD").split(" / ")[0]);
  const unarmed = () => screen.getByRole("button", { name: "Roll Unarmed strike damage" }).closest("article")?.textContent ?? "";
  assert.match(unarmed(), /Damage 2d8/);

  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.click(screen.getByRole("button", { name: "Cast iron body", exact: true }));
  const [remaining, maximum] = (screen.getByLabelText("Monk Ki Pool remaining").textContent?.match(/\d+/g) ?? []).map(Number);
  assert.equal(maximum - remaining, 3);
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(stat("Land speed"), `${Math.floor(speed / 2)} ft.`);
  assert.equal(Number(stat("Initiative")), initiative - 3);
  assert.equal(Number(stat("CMB / CMD").split(" / ")[0]), cmb + 3);
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /Armor check penalty -6/);
  assert.match(unarmed(), /Damage 1d6/);
  assert.ok(screen.getByText("DR 15/adamantine"));

  const currentHp = screen.getByLabelText("Current HP") as HTMLInputElement;
  fireEvent.change(currentHp, { target: { value: "50" } });
  fireEvent.change(screen.getByLabelText("Hit point adjustment"), { target: { value: "17" } });
  await user.click(screen.getByRole("button", { name: "Take 17 damage" }));
  assert.equal(currentHp.value, "48");
  await user.selectOptions(screen.getByLabelText("Incoming damage type"), "fire");
  await user.click(screen.getByRole("button", { name: "Take 17 damage" }));
  assert.equal(currentHp.value, "40");
  await user.selectOptions(screen.getByLabelText("Incoming damage type"), "electricity");
  await user.click(screen.getByRole("button", { name: "Take 17 damage" }));
  assert.equal(currentHp.value, "40");
  const nextRound = screen.getByRole("button", { name: "Next round" });
  for (let round = 0; round < 9; round++) await user.click(nextRound);
  assert.ok(screen.getByText("DR 15/adamantine"));
  await user.click(nextRound);
  assert.equal(screen.queryByText("DR 15/adamantine"), null);
  assert.equal(stat("Land speed"), `${speed} ft.`);
  assert.match(unarmed(), /Damage 2d8/);
});

test("resolves Savage Slam and Lifting Hand's increased throw range", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-lifting-hand");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(screen.queryByRole("button", { name: "Roll Stunning Fist attack" }), null);
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
  const action = screen.getByLabelText("Grapple action");
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const slam = () => screen.getByRole("button", { name: /^Roll Savage Slam/ }) as HTMLButtonElement;
  await user.selectOptions(action, "savage-slam");
  assert.equal(slam().disabled, true);
  const oldRandom = Math.random;
  Math.random = () => 0.75;
  try {
    await user.selectOptions(action, "start");
    await user.click(screen.getByRole("button", { name: /^Roll grapple \(/ }));
    await user.selectOptions(action, "savage-slam");
    assert.equal(slam().disabled, true);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.equal(slam().disabled, false);
    await user.click(screen.getByLabelText("Hold continues from an earlier round (+5)"));
    assert.equal(slam().disabled, true);
    await user.click(screen.getByLabelText("Hold continues from an earlier round (+5)"));
    await user.click(screen.getByLabelText("Slam the opponent into a hazard"));
    assert.ok(screen.getByText(/increases the opponent’s CMD to 14/));
    await user.click(slam());
    assert.equal(condition.value, "none");
    const result = () => screen.getAllByLabelText("Savage Slam maneuver total")[0].closest("li")?.textContent ?? "";
    assert.match(result(), /CMD 14.*falls prone.*adjacent to you/);
    assert.ok(screen.getByLabelText("Savage Slam damage total"));

    fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
    await user.selectOptions(condition, "grappled");
    assert.ok(screen.getByText("Savage Toss removes the hazard bonus to CMD."));
    await user.click(screen.getByLabelText("Opponent lands on a solid surface"));
    await user.click(slam());
    assert.match(result(), /CMD 10.*falls prone.*up to \d+ ft. away/);
    assert.equal(screen.getAllByLabelText("Savage Slam damage total").length, 1);
    assert.equal(condition.value, "none");
  } finally {
    Math.random = oldRandom;
  }
});

test("tracks Lifting Hand Joint Lock through maintenance, escape, and fatigue", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-lifting-hand");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "9" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
  const action = screen.getByLabelText("Grapple action");
  assert.equal(within(action).queryByRole("option", { name: "Joint Lock" }), null);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
  await user.selectOptions(action, "joint-lock");
  const lock = () => screen.getByRole("button", { name: /^Roll Joint Lock/ }) as HTMLButtonElement;
  assert.equal(lock().disabled, true);

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.selectOptions(action, "start");
    await user.click(screen.getByRole("button", { name: /^Roll grapple \(/ }));
    await user.selectOptions(action, "joint-lock");
    await user.click(screen.getByLabelText("Target lacks a limb you can lock"));
    assert.equal(lock().disabled, true);
    await user.click(screen.getByLabelText("Target lacks a limb you can lock"));
    await user.click(screen.getByLabelText("Target is immune to pain effects"));
    await user.click(lock());
    assert.equal(screen.queryByText("Active Joint Lock"), null);
    await user.click(screen.getByLabelText("Target is immune to pain effects"));
    await user.click(lock());
    assert.ok(screen.getByText("Active Joint Lock"));
    assert.equal(lock().disabled, true);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    await user.selectOptions(action, "maintain");
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.ok(screen.getByText("Active Joint Lock"));

    await user.click(screen.getByRole("button", { name: /^Roll opponent escape/ }));
    assert.equal(screen.getByLabelText("Opponent grapple escape total").textContent, "9");
    assert.ok(screen.getByText("Active Joint Lock"));
    Math.random = () => 0.95;
    await user.click(screen.getByRole("button", { name: /^Roll opponent escape/ }));
    assert.equal(screen.queryByText("Active Joint Lock"), null);
    assert.match(screen.getByLabelText("Joint Lock ended total").closest("li")?.textContent ?? "", /fatigued for 10 rounds/);
    const fatigue = () => screen.queryByText("Joint Lock fatigue")?.closest("li")?.textContent ?? "";
    assert.match(fatigue(), /10 rounds/);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.match(fatigue(), /· 9 rounds/);
  } finally {
    Math.random = oldRandom;
  }
});

test("resolves a readied Counter-Throw and its optional immediate Savage Slam", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-lifting-hand");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "11" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
  const action = screen.getByLabelText("Grapple action");
  assert.equal(within(action).queryByRole("option", { name: "Counter-Throw" }), null);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "12" } });
  const regular = Number(screen.getByRole("button", { name: /^Roll grapple \(/ }).textContent?.match(/\(([+−]\d+)\)/)?.[1]?.replace("−", "-"));
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const ready = () => screen.getByRole("button", { name: "Ready Counter-Throw" });
  const resolve = () => screen.getByRole("button", { name: /^Roll Counter-Throw/ }) as HTMLButtonElement;
  const slam = () => screen.getByRole("button", { name: /^Roll immediate Savage Slam/ }) as HTMLButtonElement;
  await user.selectOptions(action, "counter-throw");
  assert.equal(screen.queryByRole("button", { name: /^Roll Counter-Throw/ }), null);

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(ready());
    assert.match(resolve().textContent ?? "", new RegExp(`\\(\\+${regular + 2}\\)`));
    fireEvent.change(screen.getByLabelText("Opponent CMD"), { target: { value: "999" } });
    await user.click(resolve());
    assert.match(screen.getByLabelText("Counter-Throw maneuver total").closest("li")?.textContent ?? "", /triggering attack proceeds/);
    assert.equal(condition.value, "none");
    assert.equal(resolve().disabled, true);

    await user.click(screen.getByRole("button", { name: "Next round" }));
    fireEvent.change(screen.getByLabelText("Opponent CMD"), { target: { value: "10" } });
    await user.click(ready());
    await user.click(resolve());
    assert.match(screen.getAllByLabelText("Counter-Throw maneuver total")[0].closest("li")?.textContent ?? "", /negate the triggering attack/);
    assert.equal(condition.value, "grappled");
    await user.click(screen.getByLabelText("You are flat-footed"));
    assert.equal(slam().disabled, true);
    await user.click(screen.getByLabelText("You are flat-footed"));
    await user.click(slam());
    assert.equal(condition.value, "none");
    assert.match(screen.getByLabelText("Savage Slam maneuver total").closest("li")?.textContent ?? "", /immediate action.*falls prone/);
    assert.ok(screen.getByLabelText("Savage Slam damage total"));
    assert.ok(screen.getByText("Your next turn’s swift action is spent on the immediate Savage Slam."));
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.ok(screen.getByText("Swift action used this turn."));
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.equal(screen.queryByText("Swift action used this turn."), null);
  } finally {
    Math.random = oldRandom;
  }
});

test("keeps Lifting Hand's earned Monk feat slots and removes the slot replaced by Joint Lock", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const choices = (level: number) => within(screen.getByLabelText(`Bonus Feat level ${level}`));
  const assertLiftingHandList = () => {
    assert.ok(choices(1).getByRole("option", { name: "Whirling Hold" }));
    assert.ok(choices(1).getByRole("option", { name: "Improved Grapple" }));
    assert.ok(choices(2).getByRole("option", { name: "Whirling Hold" }));
    assert.equal(choices(2).queryByRole("option", { name: "Dramatic Slam" }), null);
    assert.ok(choices(6).getByRole("option", { name: "Dramatic Slam" }));
    assert.ok(choices(6).getByRole("option", { name: "Overhead Flip" }));
    assert.equal(choices(6).queryByRole("option", { name: "Savage Leap" }), null);
    assert.equal(screen.queryByLabelText("Bonus Feat level 10"), null);
    assert.ok(choices(14).getByRole("option", { name: "Savage Leap" }));
  };
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-lifting-hand");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "14" } });
  await tab("Features");
  assertLiftingHandList();

  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Class"), "rogue");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "monk");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "14" } });
  await user.selectOptions(screen.getByLabelText("Monk archetype"), "monk-lifting-hand");
  await tab("Features");
  assertLiftingHandList();
});

test("resolves Overhead Flip and Savage Leap from successful slams", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-lifting-hand");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "14" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Bonus Feat level 6"), "overhead-flip");
  await user.selectOptions(screen.getByLabelText("Bonus Feat level 14"), "savage-leap");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const defenses = () => (screen.getByText("AC / touch / flat-footed").nextElementSibling?.textContent ?? "").split(" / ").map(Number);
  const originalAc = defenses()[0];
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
  await user.selectOptions(screen.getByLabelText("Grapple action"), "savage-slam");
  const condition = screen.getByLabelText("Current grapple condition");
  await user.selectOptions(condition, "grappled");
  const leap = screen.getByLabelText(/Move up to \d+ ft. with Savage Leap/);
  await user.click(leap);
  fireEvent.change(screen.getByLabelText("Overhead Flip target Fortitude bonus"), { target: { value: "5" } });

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(screen.getByRole("button", { name: /^Roll Savage Slam/ }));
    assert.match(screen.getByLabelText("Savage Slam maneuver total").closest("li")?.textContent ?? "", /before releasing.*provoke attacks of opportunity/);
    assert.match(screen.getByLabelText("Overhead Flip Fortitude save total").closest("li")?.textContent ?? "", /Failure against DC 20.*staggered/);
    assert.ok(screen.getByText("Overhead Flip staggered"));
    assert.ok(screen.getByText("Savage Leap shaken"));
    assert.ok(screen.getByText("Savage Leap flat-footed"));
    assert.equal(defenses()[0], defenses()[2]);
    assert.ok(defenses()[0] < originalAc);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.equal(screen.queryByText("Savage Leap flat-footed"), null);
    assert.equal(screen.queryByText("Savage Leap shaken"), null);
    assert.equal(screen.queryByText("Overhead Flip staggered"), null);
    assert.equal(defenses()[0], originalAc);

    await user.selectOptions(condition, "grappled");
    await user.click(leap);
    await user.click(screen.getByLabelText(/Overhead Flip target is an ooze/));
    fireEvent.change(screen.getByLabelText("Savage Slam target damage reduction"), { target: { value: "99" } });
    await user.click(screen.getByRole("button", { name: /^Roll Savage Slam/ }));
    assert.equal(screen.getAllByLabelText("Savage Slam damage total")[0].textContent, "0");
    assert.equal(screen.getAllByLabelText("Overhead Flip Fortitude save total").length, 1);
    assert.equal(screen.queryByText("Savage Leap shaken"), null);
  } finally {
    Math.random = oldRandom;
  }
});

test("tracks Whirling Hold sickness and rolls Dramatic Slam once against multiple foes", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-lifting-hand");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "14" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Bonus Feat level 1"), "whirling-hold");
  await user.selectOptions(screen.getByLabelText("Bonus Feat level 6"), "dramatic-slam");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "grapple");
  const action = screen.getByLabelText("Grapple action");
  const condition = screen.getByLabelText("Current grapple condition");
  await user.selectOptions(action, "whirling-hold");
  const whirl = () => screen.getByRole("button", { name: /^Roll Whirling Hold/ }) as HTMLButtonElement;
  assert.equal(whirl().disabled, true);
  assert.equal(screen.queryByText("Dramatic Slam", { selector: "legend" }), null);

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.75;
    await user.selectOptions(condition, "grappled");
    await user.click(whirl());
    assert.match(screen.getByLabelText("Whirling Hold maneuver total").closest("li")?.textContent ?? "", /adjacent square.*sickened for \d+ rounds/);
    await user.click(screen.getByRole("button", { name: "Roll opponent escape" }));
    assert.equal(screen.getByLabelText("Opponent grapple escape total").textContent, "14");

    await user.selectOptions(action, "savage-slam");
    await user.click(screen.getByRole("button", { name: /^Roll Savage Slam/ }));
    assert.ok(screen.getByText("Whirling Hold sickened"));
    fireEvent.change(screen.getByLabelText("Foe 1 name"), { target: { value: "Guard" } });
    await user.click(screen.getByRole("button", { name: "Add foe" }));
    fireEvent.change(screen.getByLabelText("Foe 2 name"), { target: { value: "Captain" } });
    fireEvent.change(screen.getByLabelText("Foe 2 Hit Dice"), { target: { value: "30" } });
    await user.click(screen.getByRole("button", { name: "Add foe" }));
    await user.click(screen.getByLabelText("Foe 3 is immune to demoralize"));
    await user.click(screen.getByRole("button", { name: /^Roll Dramatic Slam Intimidate/ }));
    assert.match(screen.getByLabelText("Dramatic Slam Intimidate total").closest("li")?.textContent ?? "", /Guard is shaken.*Captain resists against DC 40.*Foe 3 is immune/);
    assert.ok(screen.getByText("Dramatic Slam · Guard"));
    assert.equal(screen.queryByText("Dramatic Slam · Captain"), null);
    assert.equal(screen.queryByRole("button", { name: /^Roll Dramatic Slam Intimidate/ }), null);
    assert.ok(screen.getByText("Swift action used this turn."));

    await user.selectOptions(condition, "grappled");
    await user.click(screen.getByRole("button", { name: "Roll opponent escape" }));
    assert.equal(screen.getAllByLabelText("Opponent grapple escape total")[0].textContent, "16");
  } finally {
    Math.random = oldRandom;
  }
});

test("Underfoot Grace applies its full-speed adjustment to movement Acrobatics checks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const move = () => user.click(screen.getByText("Move past enemies (Acrobatics)", { selector: "summary" }));
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const button = () => screen.getByRole("button", { name: /Roll movement Acrobatics/ }) as HTMLButtonElement;
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "halfling");
  await tab("Actions");
  await move();
  await user.selectOptions(screen.getByLabelText("Acrobatics movement pace"), "full");
  assert.match(button().textContent ?? "", /DC 20/);
  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-underfoot-adept");
  await tab("Actions");
  await move();
  await user.selectOptions(screen.getByLabelText("Acrobatics movement pace"), "full");
  assert.match(button().textContent ?? "", /DC 15/);
  await user.selectOptions(screen.getByLabelText("Acrobatics route"), "space");
  assert.equal(button().disabled, true);
  await tab("Skills");
  edit("Acrobatics ranks", "1");
  await tab("Basic info");
  edit("Level", "5");
  await tab("Actions");
  await move();
  await user.selectOptions(screen.getByLabelText("Acrobatics route"), "space");
  await user.selectOptions(screen.getByLabelText("Acrobatics movement pace"), "full");
  edit("Previous opponents this round", "1");
  assert.match(button().textContent ?? "", /DC 17/);
  const originalRandom = Math.random;
  Math.random = () => 0;
  try {
    await user.click(button());
    assert.match(screen.getByLabelText("Movement Acrobatics total").closest("li")?.textContent ?? "", /action is spent/);
    await user.selectOptions(screen.getByLabelText("Acrobatics movement pace"), "prone");
    assert.match(button().textContent ?? "", /DC 22/);
  } finally {
    Math.random = originalRandom;
  }
  await tab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "chainmail");
  await user.click(within(screen.getByLabelText("Chainmail quantity").closest("article")!).getByLabelText("Equipped"));
  await tab("Actions");
  await move();
  assert.equal(button().disabled, true);
  assert.ok(screen.getByText(/Armor or encumbrance prevents Acrobatics movement/));
});

test("Underfoot Trip grants Improved Trip and scales standard and flurry trip maneuvers", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const open = (name: string) => openDisclosure(user, name);
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const rollTrip = () => screen.getByRole("button", { name: /^Roll trip \(/ }) as HTMLButtonElement;
  const cmb = () => Number(rollTrip().textContent?.match(/\(([+−]\d+)\)/)?.[1]?.replace("−", "-"));
  const cmd = () => Number(screen.getByText(/Your CMD against trip is/).textContent?.match(/trip is (\d+)/)?.[1]);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Ancestry"), "halfling");
  edit("Level", "4");
  await tab("Actions");
  await open("Combat maneuvers");
  const baseCmb = cmb(), baseCmd = cmd();
  await user.selectOptions(screen.getByLabelText("Trip target size"), "large");
  assert.equal(rollTrip().disabled, true);
  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-underfoot-adept");
  await tab("Actions");
  await open("Combat maneuvers");
  assert.equal(cmb(), baseCmb + 3);
  assert.equal(cmd(), baseCmd + 3);
  assert.ok(screen.getByText(/Your Improved feat prevents the usual attack of opportunity/));
  await user.selectOptions(screen.getByLabelText("Trip target size"), "large");
  assert.equal(rollTrip().disabled, false);
  await user.selectOptions(screen.getByLabelText("Trip target size"), "huge");
  assert.equal(rollTrip().disabled, true);
  await open("Flurry of Blows");
  await user.selectOptions(screen.getByLabelText("Flurry unarmed substitution"), "trip");
  await user.selectOptions(screen.getByLabelText("Flurry trip target size"), "huge");
  const flurry = () => screen.getByRole("button", { name: /^Roll flurry trip 1 of 2/ }) as HTMLButtonElement;
  assert.equal(flurry().disabled, true);
  await user.selectOptions(screen.getByLabelText("Flurry trip target size"), "large");
  edit("Flurry trip target legs", "4");
  edit("Flurry opponent CMD", "5");
  const originalRandom = Math.random;
  Math.random = () => 0.6;
  try {
    await user.click(flurry());
    assert.match(screen.getByLabelText("Flurry trip maneuver total").closest("li")?.textContent ?? "", /CMD 9.*falls prone/);
  } finally { Math.random = originalRandom; }
  await tab("Basic info");
  edit("Level", "20");
  await tab("Actions");
  await open("Combat maneuvers");
  assert.ok(within(screen.getByLabelText("Maneuver").closest("details")!).getByText(/Count as colossal for trip. Largest trippable size is colossal/));
});

test("Core Monk Fast Movement applies by monk level while unarmored and unencumbered", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const setLevel = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  const speed = () => screen.getByText("Land speed").parentElement?.textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  setLevel("2");
  await tab("Actions");
  assert.match(speed(), /30 ft\./);
  await tab("Basic info");
  setLevel("6");
  await tab("Actions");
  assert.match(speed(), /50 ft\./);
  assert.match(screen.getByLabelText("Land speed calculation").textContent ?? "", /Monk Fast Movement: \+20 ft/);
  await tab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "heavy-wooden-shield");
  const shield = () => within(screen.getByLabelText("Heavy wooden shield quantity").closest("article")!).getByLabelText("Equipped");
  await user.click(shield());
  await tab("Actions");
  assert.match(speed(), /30 ft\./);
  await tab("Storage");
  await user.click(shield());
  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-sohei");
  await tab("Actions");
  assert.doesNotMatch(screen.getByLabelText("Land speed calculation").textContent ?? "", /Monk Fast Movement/);
});

test("Windstep Hurricane Punch requires two unarmed hits on the same target and a free swift action", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" });
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const punch = () => button("Roll Hurricane Punch (swift)") as HTMLButtonElement;
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-windstep-master");
  edit("Level", "8");
  edit("Strength base score", "10");
  await tab("Actions");
  edit("Target Armor Class", "1");
  edit("Hurricane Punch target name", "Guard");
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await user.click(button("Roll Unarmed strike attack"));
    edit("Hurricane Punch target name", "Scout");
    await user.click(button("Roll Unarmed strike attack"));
    assert.equal(punch().disabled, true);
    edit("Hurricane Punch target name", "Guard");
    await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
    await user.click(button(/^Roll flurry attack 1 of 4/));
    assert.equal(punch().disabled, false);
    await user.selectOptions(screen.getByLabelText("Hurricane Punch target size"), "gargantuan");
    assert.equal(punch().disabled, true);
    await user.selectOptions(screen.getByLabelText("Hurricane Punch target size"), "huge");
    assert.equal(punch().disabled, false);
    assert.ok(screen.getByText(/You avoid the usual attack of opportunity from the bull rush/));
    edit("Hurricane Punch target CMD", "1");
    Math.random = () => 0.95;
    await user.click(punch());
    assert.match(screen.getByLabelText("Hurricane Punch against Guard maneuver total").closest("li")?.textContent ?? "",
      /swift action.*Push the target up to 35 ft.*follow up to 25 ft/);
    assert.equal(punch().disabled, true);
    await user.click(button("Next round"));
    assert.equal(punch().disabled, true);
    assert.ok(screen.getByText("0 / 2 unarmed hits on this target this round"));
  } finally { Math.random = originalRandom; }
});

test("Wind Step tracks support, wind drift, swift ki boosts and shared flurry ki", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const move = () => user.click(button("Use Wind Step (move action)"));
  const nextRound = () => user.click(button("Next round"));
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-windstep-master");
  edit("Level", "3");
  edit("Wisdom base score", "14");
  await tab("Actions");
  assert.equal(screen.queryByRole("button", { name: "Use Wind Step (move action)" }), null);
  await tab("Basic info");
  edit("Level", "4");
  await tab("Actions");
  assert.ok(screen.getByText("10 ft. air movement per move action."));
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  assert.ok(screen.getByLabelText("Spend 1 ki and a swift action for an extra flurry attack"));
  edit("Wind speed (mph)", "22");
  await move();
  await nextRound();
  assert.equal(screen.getByLabelText("Wind Step drift total").textContent, "20");
  assert.match(screen.getByLabelText("Wind Step fall total").closest("li")?.textContent ?? "", /fall from your current elevation/);
  await user.click(button("Spend 1 ki to sustain Wind Step (swift)"));
  assert.equal(button("Spend 1 ki for 20 ft. more Wind Step (swift)").disabled, true);
  assert.equal((screen.getByLabelText("Spend 1 ki and a swift action for an extra flurry attack") as HTMLInputElement).disabled, true);
  await move();
  await nextRound();
  assert.ok(screen.getByText(/Sustained for 9 more rounds/));
  assert.equal(screen.getAllByLabelText("Wind Step fall total").length, 1);
  await user.click(button("Spend 1 ki for 20 ft. more Wind Step (swift)"));
  assert.match(screen.getByText("Land speed").parentElement?.textContent ?? "", /40 ft\./);
  await user.click(screen.getByLabelText(/Ascend or descend/));
  assert.equal((screen.getByLabelText("Wind Step movement distance") as HTMLInputElement).value, "15");
  await move();
  assert.equal(screen.getAllByLabelText("Wind Step movement total")[0].textContent, "15");
  await nextRound();
  assert.equal((screen.getByLabelText("Wind Step movement distance") as HTMLInputElement).value, "5");
  await user.click(button("Record landing on a solid, level surface"));
  await nextRound();
  assert.equal(screen.getAllByLabelText("Wind Step fall total").length, 1);
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^2\/4/);
});

test("Core Monk ki speed and dodge spend the shared swift action and expire after one round", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const stat = (name: string) => screen.getByText(name).nextElementSibling?.textContent ?? "";
  const ac = () => stat("AC / touch / flat-footed").split(" / ").map(Number);
  const cmd = () => Number(screen.getByText(/Your CMD against trip is/).textContent?.match(/trip is (\d+)/)?.[1]);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "14" } });
  await tab("Actions");
  const speed = "Spend 1 ki for +20 ft. land speed (swift)";
  const dodge = "Spend 1 ki for +4 dodge AC (swift)";
  assert.equal(stat("Land speed"), "40 ft.");
  await user.click(button(speed));
  assert.equal(stat("Land speed"), "60 ft.");
  assert.equal(button(dodge).disabled, true);
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  assert.equal((screen.getByLabelText("Spend 1 ki and a swift action for an extra flurry attack") as HTMLInputElement).disabled, true);
  await user.click(button("Next round"));
  assert.equal(stat("Land speed"), "40 ft.");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  const originalDefense = cmd(), originalAc = ac();
  await user.click(button(dodge));
  assert.deepEqual(ac(), [originalAc[0] + 4, originalAc[1] + 4, originalAc[2]]);
  assert.equal(cmd(), originalDefense + 4);
  await user.click(button("Next round"));
  assert.deepEqual(ac(), originalAc);
  assert.equal(cmd(), originalDefense);
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^2\/4/);
  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-windstep-master");
  await tab("Actions");
  assert.equal(screen.queryByRole("button", { name: speed }), null);
  assert.equal(button(dodge).disabled, false);
  assert.equal(button("Spend 1 ki for 20 ft. more Wind Step (swift)").disabled, false);
  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Alignment"), "lawful-neutral");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-hamatulatsu-master");
  await tab("Actions");
  assert.equal(screen.queryByRole("button", { name: speed }), null);
  assert.equal(screen.queryByRole("button", { name: dodge }), null);
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  assert.ok(screen.getByLabelText("Spend 1 ki and a swift action for an extra flurry attack"));
});

test("Maneuver Master adds level-gated feat choices and identifies incoming opportunities", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const choice = (level: number) => screen.getByLabelText(`Bonus Feat level ${level}`);
  const option = (level: number, name: string) => within(choice(level)).queryByRole("option", { name });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-maneuver-master");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
  await tab("Features");
  assert.ok(option(1, "Dodge"));
  assert.ok(option(1, "Improved Overrun"));
  assert.equal(option(1, "Greater Grapple"), null);
  assert.ok(option(6, "Greater Grapple"));
  assert.equal(option(6, "Tripping Strike"), null);
  assert.ok(option(10, "Tripping Strike"));
  await user.selectOptions(choice(1), "improved-trip");
  await user.selectOptions(choice(6), "greater-grapple");
  await user.selectOptions(choice(10), "tripping-strike");
  await user.click(screen.getByRole("button", { name: "Save", exact: true }));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").selectedOptions["monk-monk-bonus-feat-10"], "tripping-strike");
  await tab("Actions");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  assert.ok(screen.getByText(/An opponent attempting trip against you provokes/));
  await user.selectOptions(screen.getByLabelText("Maneuver"), "overrun");
  assert.equal(screen.queryByText(/An opponent attempting overrun against you provokes/), null);
});

test("Flurry of Maneuvers rolls the three bonus penalties and separate replacement attacks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
  const option = (name: string, value: string) => user.selectOptions(screen.getByLabelText(name), value);
  const mod = (roll: HTMLButtonElement) => Number(roll.textContent?.match(/\(([+−]\d+)\)/)?.[1]?.replace("−", "-"));
  await option("Class", "monk");
  await option("Archetype", "monk-maneuver-master");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  await tab("Actions");
  assert.equal(screen.queryByText("Flurry of Blows", { selector: "summary" }), null);
  const open = () => openDisclosure(user, "Combat maneuvers");
  await open();
  await option("Maneuver", "dirty-trick");
  const dirtyTrick = () => button(/^Roll dirty trick/);
  const ordinary = mod(dirtyTrick());
  await option("Maneuver action", "flurry-replacement");
  assert.equal(dirtyTrick().disabled, true);
  await option("Maneuver action", "flurry-bonus");
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    for (const [index, penalty] of [2, 5, 9].entries()) {
      assert.equal(mod(dirtyTrick()), ordinary - penalty);
      await user.click(dirtyTrick());
      assert.match(screen.getAllByLabelText("Dirty trick maneuver total")[0].closest("li")?.textContent ?? "",
        new RegExp(`Flurry bonus maneuver ${index + 1}`));
    }
    assert.equal(dirtyTrick().disabled, true);
    await option("Maneuver", "sunder");
    await option("Maneuver action", "flurry-replacement");
    fireEvent.change(screen.getByLabelText("Maneuver target item hardness"), { target: { value: "99" } });
    await user.click(button(/^Roll sunder/));
    assert.equal(screen.getByLabelText("Maneuver Master sunder damage total").textContent, "0");
    await user.click(button(/^Next round$/));
    await option("Maneuver action", "flurry-bonus");
    assert.equal(button(/^Roll sunder/).disabled, false);
  } finally { Math.random = originalRandom; }
  await tab("Storage");
  await option("Equipment catalogue", "chainmail");
  await user.click(within(screen.getByLabelText("Chainmail quantity").closest("article")!).getByLabelText("Equipped"));
  await tab("Actions");
  await open();
  await option("Maneuver", "trip");
  await option("Maneuver action", "flurry-bonus");
  assert.equal(button(/^Roll trip/).disabled, true);
});

test("Reliable and Meditative Maneuver affect one check with the shared swift action", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" }) as HTMLButtonElement;
  const result = () => screen.getAllByLabelText("Trip maneuver total")[0];
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-maneuver-master");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "16" } });
  await tab("Actions");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  const check = () => button(/^Roll trip \(/);
  const reliable = () => button("Prepare Reliable Maneuver (1 ki, swift)");
  const meditative = () => button("Prepare Meditative Maneuver (swift)");
  const originalRandom = Math.random;
  try {
    await user.click(reliable());
    assert.equal(meditative().disabled, true);
    assert.equal(button("Spend 1 ki for +4 dodge AC (swift)").disabled, true);
    fireEvent.change(screen.getByLabelText("Opponent CMD"), { target: { value: "999" } });
    const dice = [0, 0.99];
    Math.random = () => dice.shift() ?? 0.5;
    await user.click(check());
    assert.match(result().closest("li")?.textContent ?? "", /Best of 2d20.*Reliable Maneuver.*Success against CMD 999/);
    assert.equal(screen.queryByText("Roll twice for your next combat maneuver and keep the higher die."), null);
    await user.click(button("Next round"));
    await user.click(meditative());
    Math.random = () => 0.5;
    await user.click(check());
    const boosted = Number(result().textContent);
    assert.match(result().closest("li")?.textContent ?? "", /Meditative Maneuver/);
    await user.click(check());
    assert.equal(Number(result().textContent), boosted - 3);
    assert.doesNotMatch(result().closest("li")?.textContent ?? "", /Meditative Maneuver/);
    await user.click(button("Next round"));
    await user.click(meditative());
    await user.click(button("Next round"));
    await user.click(check());
    assert.equal(Number(result().textContent), boosted - 3);
  } finally { Math.random = originalRandom; }
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^4\/5/);
});

test("Sweeping Maneuver enforces stationary maneuvers and both legal pairings", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
  const option = (name: string, value: string) => user.selectOptions(screen.getByLabelText(name), value);
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const result = (name: string) => screen.getAllByLabelText(`${name} maneuver total`)[0].closest("li")?.textContent ?? "";
  await option("Class", "monk");
  await option("Archetype", "monk-maneuver-master");
  edit("Level", "11");
  await tab("Actions");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await option("Maneuver action", "sweeping");
  edit("Sweeping target 1 name", "Guard");
  await option("Maneuver", "drag");
  assert.equal(button(/^Roll drag/).disabled, true);
  await option("Maneuver", "trip");
  const originalRandom = Math.random;
  Math.random = () => 0.6;
  try {
    await user.click(button(/^Roll trip/));
    assert.match(result("Trip"), /Sweeping Maneuver 1.*Guard.*standard action/);
    assert.equal(button(/^Roll trip/).disabled, true);
    await option("Maneuver", "disarm");
    await user.click(button(/^Roll disarm/));
    assert.match(result("Disarm"), /Sweeping Maneuver 2.*Guard.*standard action/);
    assert.equal(button(/^Roll disarm/).disabled, true);
    await option("Maneuver action", "flurry-bonus");
    assert.equal(button(/^Roll disarm/).disabled, true);
    await user.click(button(/^Next round$/));
    await option("Maneuver action", "sweeping");
    await option("Sweeping Maneuver targets", "two");
    edit("Sweeping target 2 name", "Scout");
    await option("Maneuver", "trip");
    assert.equal(button(/^Roll trip/).disabled, true);
    await user.click(screen.getByLabelText("Both targets are adjacent to you"));
    await user.click(button(/^Roll trip/));
    await option("Maneuver", "disarm");
    assert.equal(button(/^Roll disarm/).disabled, true);
    await option("Maneuver", "trip");
    await user.click(button(/^Roll trip/));
    assert.match(result("Trip"), /Sweeping Maneuver 2.*Scout.*standard action/);
  } finally { Math.random = originalRandom; }
});

test("Whirlwind Maneuver resolves multiple opponents from one check and saves the daily use", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" }) as HTMLButtonElement;
  const option = (name: string, value: string) => user.selectOptions(screen.getByLabelText(name), value);
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  await option("Class", "monk");
  await option("Archetype", "monk-maneuver-master");
  edit("Level", "15");
  edit("Strength base score", "10");
  await tab("Actions");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await option("Maneuver action", "whirlwind");
  edit("Whirlwind opponent 1 name", "Guard");
  edit("Whirlwind opponent 1 CMD", "25");
  await user.click(button("Add threatened opponent"));
  edit("Whirlwind opponent 2 name", "Scout");
  edit("Whirlwind opponent 2 CMD", "24");
  edit("Whirlwind opponent 2 legs", "4");
  await user.click(button("Add threatened opponent"));
  edit("Whirlwind opponent 3 name", "Giant");
  await option("Whirlwind opponent 3 size", "huge");
  await option("Maneuver", "overrun");
  assert.equal(button(/^Roll Whirlwind overrun/).disabled, true);
  await option("Maneuver", "trip");
  const trip = () => button(/^Roll Whirlwind trip/);
  let rolls = 0;
  const originalRandom = Math.random;
  Math.random = () => { rolls++; return 0.5; };
  try {
    await user.click(trip());
  } finally { Math.random = originalRandom; }
  assert.equal(rolls, 1);
  const log = screen.getByLabelText("Whirlwind Trip maneuver total").closest("li")?.textContent ?? "";
  assert.match(log, /1 check.*Guard is affected \(CMD 25\).*Scout resists \(CMD 28\).*Giant is too large to trip/);
  await user.click(button("Next round"));
  assert.equal(trip().disabled, true);
  assert.ok(screen.getByText("The daily use of Whirlwind Maneuver is spent."));
  await user.click(button("Save"));
  const draft = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(draft.classResourceUsesByClass.monk.whirlwindManeuver, 1);
});

test("Maneuver Defense spends an opportunity attack and deducts its damage from the incoming CMB", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-maneuver-master");
  edit("Level", "3");
  await tab("Features");
  await user.selectOptions(screen.getByLabelText("Bonus Feat level 1"), "improved-trip");
  await tab("Actions");
  edit("Target Armor Class", "1");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  edit("Incoming maneuver CMB", "10");
  const reaction = () => button("Roll Maneuver Defense opportunity attack");
  assert.equal(reaction().disabled, true);
  await user.click(screen.getByLabelText("You threaten the provoking opponent"));
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await user.click(reaction());
    assert.ok(screen.getByText("0 opportunity attacks remaining this round."));
    assert.match(screen.getByLabelText("Maneuver Defense opportunity attack total").closest("li")?.textContent ?? "", /Hit against AC 1/);
    await user.click(button("Roll Unarmed strike damage"));
    edit("Damage dealt by the opportunity attack", "10");
    const incoming = () => screen.getAllByLabelText("Incoming trip maneuver total")[0].closest("li")?.textContent ?? "";
    await user.click(button("Resolve incoming maneuver"));
    assert.match(incoming(), /10 damage penalty.*Failure against your CMD/);
    assert.equal(reaction().disabled, true);
    await user.click(button("Roll incoming maneuver without reacting"));
    assert.match(incoming(), /Success against your CMD.*You are knocked prone/);
    await user.click(button("Next round"));
    assert.equal(reaction().disabled, false);
  } finally { Math.random = originalRandom; }
});

test("Disciple Healing Ki heals self or a touched creature with the correct ki options", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const btn = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-disciple-of-wholeness");
  edit("Level", "4");
  edit("Wisdom base score", "14");
  await tab("Actions");
  edit("Current HP", "10");
  edit("Nonlethal damage", "7");
  assert.equal(screen.queryByRole("button", { name: /Heal 1d8/ }), null);
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await user.click(btn("Heal 1d4 + 2 HP (1 ki, swift)"));
    assert.equal(input("Current HP").value, "15");
    assert.equal(input("Nonlethal damage").value, "2");
    assert.equal(btn("Spend 1 ki for +4 dodge AC (swift)").disabled, true);
    await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
    assert.equal(screen.queryByLabelText(/swift action for an extra flurry attack/), null);
    await tab("Basic info");
    edit("Level", "7");
    await tab("Actions");
    await user.click(btn("Next round"));
    await user.selectOptions(screen.getByLabelText("Healing Ki recipient"), "other");
    edit("Healing Ki recipient name", "Iria");
    await user.click(btn("Heal 1d8 + 7 HP (2 ki, swift)"));
    assert.equal(input("Current HP").value, "15");
    assert.match(screen.getAllByLabelText("Healing Ki total")[0].closest("li")?.textContent ?? "", /Iria can recover up to 12 HP/);
  } finally { Math.random = originalRandom; }
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^2\/5/);
});

test("Hone Body checks hit points and ability score damage for its passive immunities", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const disease = () => screen.queryByText("Immune to supernatural and magical diseases", { exact: true });
  const poison = () => screen.queryByText("Immune to poison", { exact: true });
  const damage = () => screen.getByRole("checkbox", { name: "You have ability score damage" }) as HTMLInputElement;
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-disciple-of-wholeness");
  edit("Level", "5");
  await tab("Actions");
  assert.ok(disease());
  assert.equal(poison(), null);
  edit("Current HP", "1");
  assert.equal(disease(), null);
  await user.click(button("Heal to full"));
  assert.ok(disease());
  await user.click(damage());
  await user.click(button("Save"));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").hasAbilityDamage, true);
  await user.click(damage());
  await user.click(button("Load"));
  assert.equal(damage().checked, true);
  assert.equal(disease(), null);
  await tab("Basic info");
  edit("Level", "11");
  await tab("Actions");
  await user.click(button("Heal to full"));
  await user.click(damage());
  assert.ok(disease());
  assert.ok(poison());
});

test("Hone Body grants one-day wards to unafflicted touched creatures", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const wardText = (name: string) => screen.queryByText(name, { exact: true })?.closest("li")?.textContent ?? "";
  const diseaseButton = "Grant disease immunity for 1 day (1 ki, swift)";
  const poisonButton = "Grant poison immunity for 1 day (1 ki, swift)";
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-disciple-of-wholeness");
  edit("Level", "11");
  edit("Wisdom base score", "14");
  await tab("Actions");
  edit("Current HP", "1");
  const afflicted = screen.getByRole("checkbox", { name: "Recipient already has a disease" });
  await user.click(afflicted);
  assert.equal(button(diseaseButton).disabled, true);
  await user.click(afflicted);
  await user.click(button(diseaseButton));
  assert.ok(screen.getByText("Immune to all diseases", { exact: true }));
  assert.equal(button(poisonButton).disabled, true);
  assert.equal(button("Heal 1d4 + 5 HP (1 ki, swift)").disabled, true);
  await user.click(button("Next round"));
  assert.ok(screen.getByText("Immune to all diseases", { exact: true }));
  await user.selectOptions(screen.getByLabelText("Hone Body recipient"), "other");
  assert.equal(button(poisonButton).disabled, true);
  edit("Hone Body recipient name", "Iria");
  await user.click(button(poisonButton));
  assert.match(wardText("Greater Hone Body poison immunity"), /Iria gains immunity to poison\. · 1 day/);
  assert.equal(screen.queryByText("Immune to poison", { exact: true }), null);
  await user.click(button("Save"));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(saved.activeEffects.filter(({ daysRemaining }: { daysRemaining?: number }) => daysRemaining === 1).length, 2);
  await user.click(button("Advance day for active effects"));
  assert.equal(screen.queryByText("Immune to all diseases", { exact: true }), null);
  assert.equal(wardText("Greater Hone Body poison immunity"), "");
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^5\/7/);
});

test("Hone Soul uses one Monk caster-level check, honors spell order, and can target a single effect", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  const add = async (name: string, spellLevel: number, casterLevel: number, curseDc?: number) => {
    edit("Dispel effect name", name);
    edit("Dispel effect spell level", String(spellLevel));
    edit("Dispel effect caster level", String(casterLevel));
    if (curseDc !== undefined) edit("Removable curse DC (optional)", String(curseDc));
    await user.click(button("Add dispel effect"));
  };
  const dispel = () => button("Roll Hone Soul dispel (1 ki, standard)");
  const verdict = () => screen.getAllByLabelText("Hone Soul total")[0].closest("li")?.textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-disciple-of-wholeness");
  edit("Level", "12");
  edit("Wisdom base score", "14");
  await tab("Actions");
  assert.equal(screen.queryByRole("button", { name: /Roll Hone Soul/ }), null);
  await tab("Basic info");
  edit("Level", "13");
  await tab("Actions");
  assert.equal(dispel().disabled, true);
  edit("Touched living creature", "Iria");
  await add("Shield", 1, 2);
  await add("Haste", 3, 5);
  await add("Bestow curse", 3, 7, 22);
  await add("Fly", 3, 6);
  await add("Stoneskin", 4, 20);
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await user.click(dispel());
    assert.equal(screen.getByLabelText("Hone Soul total").textContent, "24");
    assert.match(verdict(), /Iria.*Stoneskin resists \(DC 31\).*Bestow curse dispelled \(DC 22\).*Fly dispelled \(DC 17\).*Haste dispelled \(DC 16\).*Shield remains \(dispel limit reached\)/);
    assert.equal(dispel().disabled, true);
    assert.equal(button("Heal 1d4 + 6 HP (1 ki, swift)").disabled, false);
    await user.click(button("Next round"));
    await user.selectOptions(screen.getByLabelText("Hone Soul target effect"), "5");
    await user.click(dispel());
    assert.match(verdict(), /Stoneskin resists \(DC 31\)/);
    assert.doesNotMatch(verdict(), /Shield/);
    assert.ok(button("Remove Shield"));
    await user.click(button("Next round"));
    await user.click(screen.getByRole("checkbox", { name: "You cast this effect and choose automatic success" }));
    await add("Personal spell", 9, 40);
    await user.selectOptions(screen.getByLabelText("Hone Soul target effect"), "6");
    await user.click(dispel());
    assert.match(verdict(), /Personal spell dispelled \(automatic success\)/);
  } finally { Math.random = originalRandom; }
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^5\/8/);
});

test("Soul Shepherd applies scaling defenses and resolves both Calming Strike targets", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  const select = (name: string, value: string) => user.selectOptions(input(name), value);
  const ward = (target: string) => screen.queryByText(`Calming Strike · ${target}`, { exact: true })?.closest("li");
  await select("Class", "monk");
  await select("Archetype", "monk-soul-shepherd");
  edit("Level", "2");
  edit("Wisdom base score", "14");
  await tab("Actions");
  assert.ok(screen.getByText("DR 2/adamantine", { exact: true }));
  assert.ok(screen.getByText("Cold resistance 5", { exact: true }));
  edit("Current HP", "20");
  edit("Hit point adjustment", "10");
  await user.click(button("Take 10 damage"));
  assert.equal(input("Current HP").value, "12");
  await select("Incoming damage type", "cold");
  await user.click(button("Take 10 damage"));
  assert.equal(input("Current HP").value, "7");
  const strike = button("Roll Calming Strike Will save (DC 13, immediate)");
  edit("Calming Strike target name", "Wraith");
  assert.equal(strike.disabled, true);
  await user.click(input("Your unarmed strike just hit this incorporeal undead"));
  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    await user.click(strike);
    assert.match(ward("Wraith")?.textContent ?? "", /10 rounds/);
    await select("Calming Strike target", "haunt");
    edit("Calming Strike target name", "Echo");
    edit("Haunt CR", "3");
    edit("Rounds of concentration", "1");
    const touch = button("Roll Calming Strike touch attack (AC 13, immediate)");
    assert.equal(touch.disabled, true);
    await user.click(input("Use Calming Strike outside your turn"));
    Math.random = () => 0.99;
    await user.click(touch);
    assert.match(ward("Echo")?.textContent ?? "", /2 rounds/);
    assert.ok(screen.getByText("Your next turn’s swift action is spent on the immediate Calming Strike."));
    assert.equal(touch.disabled, true);
    await user.click(button("End concentration on Calming Strike · Echo"));
    assert.match(ward("Echo")?.textContent ?? "", /1 round/);
    await user.click(button("Next round"));
    assert.equal(ward("Echo"), undefined);
    assert.match(ward("Wraith")?.textContent ?? "", /9 rounds/);
    assert.equal(touch.disabled, true);
  } finally { Math.random = originalRandom; }
  await user.click(button("Save"));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").classResourceUsesByClass.monk.calmingStrike, 2);
  await tab("Basic info");
  edit("Level", "9");
  await tab("Actions");
  assert.ok(screen.getByText("DR 5/adamantine", { exact: true }));
  assert.ok(screen.getByText("Cold resistance 10", { exact: true }));
  assert.ok(screen.getByText("Electricity resistance 10", { exact: true }));
});

test("Soul Shepherd spends shared ki for timed Spirit Sense and either Yamaraj judgment check", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name, { exact: true });
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  const judgment = (boost = false) => button(boost ? "Use Yamaraj's Judgment with +4 (2 ki, standard)" : "Use Yamaraj's Judgment (1 ki, standard)");
  const result = () => screen.getAllByLabelText("Yamaraj's Judgment total")[0];
  await user.selectOptions(input("Class"), "monk");
  await user.selectOptions(input("Archetype"), "monk-soul-shepherd");
  edit("Level", "15");
  edit("Wisdom base score", "14");
  await tab("Actions");
  assert.equal(screen.queryByText("Spiritsense 30 ft.", { exact: true }), null);
  await user.click(button("Activate Spirit Sense for 2 rounds (1 ki, swift)"));
  assert.ok(screen.getByText("Spiritsense 30 ft.", { exact: true }));
  assert.equal(button("Spend 1 ki for +4 dodge AC (swift)").disabled, true);
  edit("Imprisoned soul name", "Iria");
  edit("Imprisoning spell caster level", "16");
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(judgment());
    assert.equal(result().textContent, "26");
    assert.match(result().closest("li")?.textContent ?? "", /Iria remains imprisoned \(DC 27\)/);
    assert.equal(judgment(true).disabled, true);
    await user.click(button("Next round"));
    assert.ok(screen.getByText("Spiritsense 30 ft.", { exact: true }));
    await user.selectOptions(input("What confines the soul?"), "other");
    edit("Imprisoning creature or effect CR", "19");
    await user.click(judgment(true));
    assert.equal(result().textContent, "30");
    assert.match(result().closest("li")?.textContent ?? "", /Iria is freed \(DC 30\)/);
    await user.click(button("Next round"));
    assert.equal(screen.queryByText("Spiritsense 30 ft.", { exact: true }), null);
    await user.selectOptions(input("What confines the soul?"), "spell");
    await user.click(input("You cast the imprisoning spell"));
    await user.click(judgment());
    assert.match(result().closest("li")?.textContent ?? "", /Iria is freed automatically/);
  } finally { Math.random = originalRandom; }
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^4\/9/);
});

test("Treetop Monk scales climb speed and temporarily restores a broken wooden weapon", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const input = (name: string) => screen.getByLabelText(name, { exact: true });
  const choose = (name: string, value: string) => user.selectOptions(input(name), value);
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  const spearStats = () => button("Roll Spear attack").closest("article")?.textContent ?? "";
  await choose("Class", "monk");
  await choose("Ancestry", "vanara");
  await choose("Archetype", "monk-treetop-monk");
  edit("Level", "5");
  await tab("Actions");
  assert.equal(input("Climb speed").textContent, "25 ft.");
  await tab("Storage");
  await choose("Equipment catalogue", "spear");
  const equipped = input("Spear quantity").closest("article")?.querySelector("input[type=checkbox]");
  assert.ok(equipped);
  await user.click(equipped);
  await tab("Actions");
  const intact = spearStats();
  assert.match(intact, /Critical ×3/);
  await tab("Storage");
  await user.click(input("Spear broken"));
  await tab("Actions");
  const broken = spearStats();
  assert.notEqual(broken, intact);
  assert.match(broken, /Damage 1d8 -2.*Critical ×2/);
  assert.equal(screen.queryByRole("button", { name: /Wood Affinity Lunge/ }), null);
  await choose("Broken wooden object", "spear");
  await user.click(button("Suppress broken for 1 minute (1 ki, free)"));
  assert.equal(spearStats(), intact);
  assert.match(screen.getByText("Wood Affinity · Spear", { exact: true }).closest("li")?.textContent ?? "", /10 rounds/);
  await user.click(button("Save"));
  const draft = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(draft.inventory.find(({ itemId }: { itemId: string }) => itemId === "spear").broken, true);
  await user.click(button("Remove Wood Affinity · Spear"));
  assert.equal(spearStats(), broken);
  await user.click(button("Load"));
  assert.equal(spearStats(), intact);
  for (let round = 0; round < 10; round += 1) await user.click(button("Next round"));
  assert.equal(spearStats(), broken);
  await tab("Basic info");
  edit("Level", "9");
  await tab("Actions");
  assert.equal(input("Climb speed").textContent, "35 ft.");
});

test("Treetop Monk uses wooden Lunge reach and escapes grapples with one-round Freedom of Movement", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name, { exact: true });
  const choose = (name: string, value: string) => user.selectOptions(input(name), value);
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  const defense = () => Number(screen.getByText("AC / touch / flat-footed", { exact: true }).nextElementSibling?.textContent?.split(" / ")[0]);
  const lunge = () => button("Use Wood Affinity Lunge (1 ki, free)");
  await choose("Class", "monk");
  await choose("Ancestry", "vanara");
  await choose("Archetype", "monk-treetop-monk");
  edit("Level", "12");
  await tab("Storage");
  for (const [id, name] of [["spear", "Spear"], ["rapier", "Rapier"]]) {
    await choose("Equipment catalogue", id);
    const equipped = input(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(equipped);
    await user.click(equipped);
  }
  await tab("Actions");
  const normalAc = defense();
  await user.click(button("Roll Spear attack"));
  assert.equal(lunge().disabled, true);
  await tab("Storage");
  await tab("Actions");
  assert.equal(lunge().disabled, true);
  await user.click(button("Next round"));
  edit("Target distance in feet", "10");
  assert.equal(button("Roll Spear attack").disabled, true);
  await user.click(lunge());
  assert.equal(defense(), normalAc - 2);
  assert.equal(button("Roll Spear attack").disabled, false);
  assert.equal(button("Roll Rapier attack").disabled, true);
  await user.click(button("Roll Spear attack"));
  assert.equal(screen.getAllByLabelText("Spear attack total", { exact: true }).length, 2);
  await user.click(button("End Lunge reach for this turn"));
  assert.equal(button("Roll Spear attack").disabled, true);
  assert.equal(defense(), normalAc - 2);
  await user.click(button("Next round"));
  assert.equal(defense(), normalAc);

  await choose("Current grapple condition", "pinned");
  await user.click(button("Activate Treetop Freedom of Movement (1 ki, swift)"));
  assert.equal(button("Spend 1 ki for +4 dodge AC (swift)").disabled, true);
  await user.click(button("Escape grapple or pin automatically"));
  assert.equal((input("Current grapple condition") as HTMLSelectElement).value, "none");
  assert.equal((screen.getByRole("option", { name: "Grappled", exact: true }) as HTMLOptionElement).disabled, true);
  await user.click(button("Next round"));
  assert.equal((screen.getByRole("option", { name: "Grappled", exact: true }) as HTMLOptionElement).disabled, false);
  await tab("Features");
  assert.equal(screen.queryByRole("button", { name: /Use Freedom of Movement|Cast freedom of movement/i }), null);
  assert.match(input("Monk Ki Pool remaining").textContent ?? "", /^5\/7/);
});

test("Student of Stone resolves grounded bonuses and incoming critical defenses", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const btn = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  const confirmationResult = () => input("Hard as Stone confirmation total").closest("li")?.textContent ?? "";
  const attack = () => btn("Roll Unarmed strike attack").closest("article")?.textContent ?? "";
  await user.selectOptions(input("Class"), "monk");
  await user.selectOptions(input("Ancestry"), "oread");
  await user.selectOptions(input("Archetype"), "monk-student-of-stone");
  edit("Level", "9");
  await tab("Actions");
  assert.ok(screen.getByText("Fortification 25% (critical hits and sneak attacks)", { exact: true }));
  const baseAc = Number(screen.getByText("AC / touch / flat-footed").nextElementSibling?.textContent?.split(" / ")[0]);
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.5;
    edit("Opponent critical confirmation modifier", String(baseAc - 8));
    await user.click(btn(`Roll incoming critical confirmation (AC ${baseAc + 4})`));
    assert.match(confirmationResult(), /ordinary hit/);
    const oldAttack = Number(attack().match(/Attack ([+-]\d+)/)?.[1]);
    const oldDamage = Number(attack().match(/Damage \d+d\d+ ([+-]\d+)/)?.[1] ?? 0);
    await user.click(input("You and your opponent are touching the ground"));
    assert.match(attack(), new RegExp(`Attack \\+${oldAttack + 1} · Damage .* \\+${oldDamage + 1}`));
    await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
    await user.selectOptions(input("Maneuver"), "trip");
    assert.ok(screen.getByText(/Strength of Stone adds \+1 to the check and CMD/));
    await user.selectOptions(input("Maneuver"), "dirty-trick");
    assert.equal(screen.queryByText(/Strength of Stone adds \+1 to the check and CMD/), null);
    Math.random = () => 0;
    edit("Current HP", "40");
    edit("Hit point adjustment", "15");
    edit("Extra damage from critical or sneak attack", "5");
    await user.click(btn("Take 15 damage"));
    assert.equal(input("Current HP").value, "30");
    assert.match(input("Body of Stone fortification total").closest("li")?.textContent ?? "", /negates 5 extra damage/);
  } finally { Math.random = originalRandom; }
});

test("Student of Stone shares timed ki defenses and applies the Stone Self capstone", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const btn = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  await user.selectOptions(input("Class"), "monk");
  await user.selectOptions(input("Ancestry"), "oread");
  await user.selectOptions(input("Archetype"), "monk-student-of-stone");
  edit("Level", "12");
  await tab("Actions");
  edit("Current HP", "40");
  edit("Hit point adjustment", "10");
  await user.click(btn("Gain DR 2/magic (1 ki, swift)"));
  assert.ok(screen.getByText("DR 2/magic", { exact: true, selector: "strong" }));
  assert.equal(btn("Gain tremorsense 15 ft. (1 ki, swift)").disabled, true);
  await user.click(btn("Take 10 damage"));
  assert.equal(input("Current HP").value, "32");
  await user.click(input("Incoming attack is magical"));
  await user.click(btn("Take 10 damage"));
  assert.equal(input("Current HP").value, "22");
  await user.click(btn("Next round"));
  assert.equal(screen.queryByText("DR 2/magic", { exact: true, selector: "strong" }), null);
  await user.click(btn("Gain DR 2/chaotic (1 ki, swift)"));
  await user.click(btn("Take 10 damage"));
  assert.equal(input("Current HP").value, "14");
  await user.click(btn("Next round"));
  await user.click(btn("Gain tremorsense 15 ft. (1 ki, swift)"));
  assert.ok(screen.getByText("Tremorsense 15 ft.", { exact: true }));
  await user.click(btn("Next round"));
  assert.equal(screen.queryByText("Tremorsense 15 ft.", { exact: true }), null);
  await tab("Basic info");
  edit("Level", "20");
  await tab("Actions");
  assert.equal(input("Burrow speed").textContent, "20 ft.");
  await user.click(btn("Apply Haste"));
  assert.equal(input("Burrow speed").textContent, "40 ft.");
  await user.click(btn("Next round"));
  assert.equal(input("Burrow speed").textContent, "20 ft.");
  assert.ok(screen.getByText("Outsider (native, earth)", { exact: true }));
  assert.ok(screen.getByText("DR 5/chaotic", { exact: true, selector: "strong" }));
  assert.ok(screen.getByText("Tremorsense 20 ft.", { exact: true }));
  await user.click(btn("Gain tremorsense 30 ft. (1 ki, swift)"));
  assert.ok(screen.getByText("Tremorsense 30 ft.", { exact: true }));
  await user.click(btn("Next round"));
  assert.ok(screen.getByText("Tremorsense 20 ft.", { exact: true }));
});

test("Student of Stone retains tiered bonus feats and spends acid-only Elemental Fist attempts", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const btn = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name, { exact: true });
  const option = (level: number, name: string) => within(input(`Bonus Feat level ${level}`)).queryByRole("option", { name, exact: true });
  await user.selectOptions(input("Class"), "monk");
  await user.selectOptions(input("Ancestry"), "oread");
  await user.selectOptions(input("Archetype"), "monk-student-of-stone");
  fireEvent.change(input("Level"), { target: { value: "18" } });
  await tab("Features");
  assert.ok(option(1, "Dodge"));
  assert.equal(option(2, "Elemental Fist"), null);
  assert.ok(option(6, "Elemental Fist"));
  assert.equal(option(6, "Shaitan Style"), null);
  assert.ok(option(10, "Shaitan Style"));
  assert.ok(option(14, "Shaitan Skin"));
  assert.ok(option(18, "Shaitan Earthblast"));
  await user.selectOptions(input("Bonus Feat level 6"), "elemental-fist");
  await tab("Actions");
  assert.ok(screen.getByText("Energy type Acid", { exact: true }));
  const declare = () => btn("Declare Elemental Fist for next unarmed attack");
  const lastDamage = () => screen.getAllByLabelText("Elemental Fist damage total")[0];
  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    await user.click(declare());
    await user.click(btn("Roll Unarmed strike attack"));
    assert.equal(lastDamage().textContent, "0");
    assert.equal(declare().disabled, true);
    await user.click(btn("Next round"));
    Math.random = () => 0.5;
    await user.click(declare());
    await user.click(btn("Roll Unarmed strike attack"));
    assert.equal(lastDamage().textContent, "4");
    assert.match(lastDamage().closest("li")?.textContent ?? "", /1d6 acid/);
  } finally { Math.random = originalRandom; }
  await user.click(btn("Save"));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").elementalFistUsed, 2);
  await tab("Features");
  assert.match(input("Elemental Fist remaining").textContent ?? "", /^16\/18/);
});

test("Student of Stone resolves Shaitan misses, acid resistance, and Earthblast saves", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const btn = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const input = (name: string) => screen.getByLabelText(name, { exact: true });
  const select = (name: string, value: string) => user.selectOptions(input(name), value);
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  const exact = (name: string) => screen.queryByText(name, { exact: true });
  await select("Class", "monk");
  await select("Ancestry", "oread");
  await select("Archetype", "monk-student-of-stone");
  edit("Level", "18");
  edit("Wisdom base score", "16");
  await tab("Features");
  await select("Bonus Feat level 6", "elemental-fist");
  await select("Bonus Feat level 10", "shaitan-style");
  await select("Bonus Feat level 14", "shaitan-skin");
  await select("Bonus Feat level 18", "shaitan-earthblast");
  await tab("Actions");
  assert.ok(exact("Acid resistance 5"));
  await user.click(btn("Enter Shaitan Style (swift)"));
  assert.match(screen.getByText("Shaitan Style", { exact: true, selector: "strong" }).closest("li")?.textContent ?? "", /Until ended/);
  assert.equal(btn("Gain DR 5/chaotic (1 ki, swift)").disabled, true);
  assert.ok(exact("Acid resistance 18"));
  await select("Current grapple condition", "pinned");
  assert.ok(exact("Acid resistance 5"));
  assert.equal(exact("Acid resistance 18"), null);
  await select("Current grapple condition", "none");
  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    edit("Elemental Fist target name", "Guard");
    await user.click(btn("Declare Elemental Fist for next unarmed attack"));
    await user.click(btn("Roll Unarmed strike attack"));
    assert.match(input("Elemental Fist damage total").closest("li")?.textContent ?? "", /Guard.*acid damage despite the miss/);
    assert.ok(exact("Shaitan Skin staggered · Guard"));
    await user.click(btn("Next round"));
    assert.equal(exact("Shaitan Skin staggered · Guard"), null);
    assert.ok(exact("Acid resistance 18"));
    edit("Earthblast origin distance in feet", "31");
    edit("Earthblast target 1 name", "Guard");
    const blast = btn("Use Shaitan Earthblast (2 attempts, standard)");
    assert.equal(blast.disabled, true);
    edit("Earthblast origin distance in feet", "30");
    await user.click(btn("Add Earthblast target"));
    edit("Earthblast target 2 name", "Scout");
    edit("Earthblast target 2 Reflex modifier", "40");
    Math.random = () => 0.5;
    await user.click(blast);
    const outcome = input("Shaitan Earthblast total");
    const total = Number(outcome.textContent);
    assert.match(outcome.closest("li")?.textContent ?? "", new RegExp(`Guard takes ${total} acid damage and is staggered.*Scout takes ${Math.floor(total / 2)} acid damage\\.`));
    assert.ok(exact("Shaitan Earthblast staggered · Guard"));
    assert.equal(exact("Shaitan Earthblast staggered · Scout"), null);
    assert.equal(blast.disabled, true);
  } finally { Math.random = originalRandom; }
  await tab("Features");
  assert.match(input("Elemental Fist remaining").textContent ?? "", /^17\/20/);
});

test("queues Monk of the Mantis follow-up conditions after a Stunning Fist stun", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-monk-of-the-mantis");
  const setLevel = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const effect = (name: string) => screen.queryByText(name, { exact: true })?.closest("li")?.textContent ?? "";
  const attempt = async () => {
    await user.click(button("Roll Stunning Fist attack"));
    await user.click(button("Roll Unarmed strike damage"));
    await user.click(button("Roll Stunning Fist Fortitude save"));
  };
  const kiRemaining = () => Number(screen.getByLabelText("Monk Ki Pool remaining").textContent?.match(/\d+/)?.[0]);
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "18" } });
  setLevel("6");
  await tab("Actions");
  assert.equal(screen.queryByText("Debilitating Blows", { selector: "legend" }), null);

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    setLevel("7");
    await attempt();
    assert.match(effect("Debilitating Blows entangled"), /1 round · Starts in 1 round/);
    assert.equal(effect("Debilitating Blows exhausted"), "");
    await user.click(button("Next round"));
    assert.equal(effect("Stunning Fist stun"), "");
    assert.match(effect("Debilitating Blows entangled"), /1 round/);
    assert.doesNotMatch(effect("Debilitating Blows entangled"), /Starts in/);
    await user.click(button("Next round"));
    assert.equal(effect("Debilitating Blows entangled"), "");

    setLevel("13");
    await tab("Features");
    const before = kiRemaining();
    await tab("Actions");
    await user.click(screen.getByLabelText("Spend 1 ki on the unarmed attack for 4 rounds of Debilitating Blows"));
    Math.random = () => 0;
    await user.click(button("Roll Stunning Fist attack"));
    await tab("Features");
    assert.equal(kiRemaining(), before - 1);
    await tab("Actions");
    await user.click(button("Next round"));

    Math.random = () => 0.5;
    const boost = screen.getByLabelText("Spend 1 ki on the unarmed attack for 4 rounds of Debilitating Blows") as HTMLInputElement;
    if (!boost.checked) await user.click(boost);
    await attempt();
    assert.match(effect("Debilitating Blows entangled"), /4 rounds · Starts in 1 round/);
    assert.match(effect("Debilitating Blows exhausted"), /4 rounds · Starts in 1 round/);
    await user.click(button("Next round"));
    assert.doesNotMatch(effect("Debilitating Blows exhausted"), /Starts in/);
    await user.click(button("Next round"));
    assert.match(effect("Debilitating Blows exhausted"), /3 rounds/);
    await tab("Features");
    assert.equal(kiRemaining(), before - 2);
  } finally {
    Math.random = oldRandom;
  }
});

test("tracks Quivering Palm from the declared strike through the delayed Fortitude save", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "14" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  assert.equal(screen.queryByRole("group", { name: "Quivering Palm" }), null);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  const attack = () => button("Roll Quivering Palm attack") as HTMLButtonElement;
  const confirm = "Confirm Quivering Palm mark";
  const nameTarget = (name: string) => fireEvent.change(screen.getByLabelText("Quivering Palm target name"), { target: { value: name } });

  const oldRandom = Math.random;
  try {
    nameTarget("Guard");
    Math.random = () => 0.5;
    await user.click(attack());
    assert.equal(attack().disabled, true);
    assert.equal(screen.queryByRole("button", { name: confirm }), null);
    await user.click(button("Roll Unarmed strike damage"));
    await user.click(button(confirm));
    assert.ok(screen.getByText("Marked target Guard · 15 days remaining"));
    await user.click(button("Advance Quivering Palm day"));
    assert.ok(screen.getByText("Marked target Guard · 14 days remaining"));
    assert.equal(attack().disabled, false);

    nameTarget("Scout");
    Math.random = () => 0;
    await user.click(attack());
    assert.equal(screen.queryByText(/Marked target Guard/), null);
    assert.equal(screen.queryByRole("button", { name: confirm }), null);
    await user.click(button("Advance Quivering Palm day"));

    Math.random = () => 0.5;
    await user.click(screen.getByLabelText("Quivering Palm target is immune to critical hits"));
    await user.click(attack());
    await user.click(button("Roll Unarmed strike damage"));
    assert.equal(screen.queryByRole("button", { name: confirm }), null);
    assert.match(screen.getByLabelText("Quivering Palm mark total").closest("li")?.textContent ?? "", /Scout is immune/);
    await user.click(button("Advance Quivering Palm day"));
    await user.click(screen.getByLabelText("Quivering Palm target is immune to critical hits"));
    await user.click(attack());
    await user.click(button("Roll Unarmed strike damage"));
    await user.click(button(confirm));
    Math.random = () => 0;
    await user.click(button("Trigger Quivering Palm (free)"));
    assert.match(screen.getByLabelText("Quivering Palm Fortitude save total").closest("li")?.textContent ?? "", /Scout dies/);
    assert.equal(screen.queryByRole("button", { name: "Trigger Quivering Palm (free)" }), null);
  } finally {
    Math.random = oldRandom;
  }
});

test("resolves Disabling Palm and Incapacitating Palm as timed unconsciousness", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const effect = (name: string) => screen.queryByText(name, { exact: true })?.closest("li")?.textContent ?? "";
  const mark = async (ability: string) => {
    fireEvent.change(screen.getByLabelText(`${ability} target name`), { target: { value: "Guard" } });
    await user.click(button(`Roll ${ability} attack`));
    await user.click(button("Roll Unarmed strike damage"));
    await user.click(button(`Confirm ${ability} mark`));
  };
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-monk-of-the-mantis");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  await tab("Actions");

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await mark("Disabling Palm");
    const outcome = screen.getByLabelText("Disabling Palm outcome");
    assert.equal((outcome as HTMLSelectElement).value, "unconscious");
    await user.click(button("Trigger Disabling Palm (free)"));
    assert.match(effect("Disabling Palm unconscious"), /Guard is unconscious.*150 rounds/);
    await user.click(button("Advance Disabling Palm day"));
    assert.equal(effect("Disabling Palm unconscious"), "");
    await mark("Disabling Palm");
    await user.selectOptions(screen.getByLabelText("Disabling Palm outcome"), "lethal");
    await user.click(button("Trigger Disabling Palm (free)"));
    assert.match(screen.getAllByLabelText("Disabling Palm Fortitude save total")[0].closest("li")?.textContent ?? "", /Guard dies/);

    await tab("Basic info");
    await user.selectOptions(screen.getByLabelText("Archetype"), "monk-softstrike-monk");
    await tab("Actions");
    await user.click(button("Advance Incapacitating Palm day"));
    await mark("Incapacitating Palm");
    assert.equal(screen.queryByLabelText("Disabling Palm outcome"), null);
    await user.click(button("Trigger Incapacitating Palm (free)"));
    assert.match(effect("Incapacitating Palm unconscious"), /Guard is unconscious.*150 rounds/);
  } finally {
    Math.random = oldRandom;
  }
});

test("Softstrike Monk declares nonlethal weapon attacks and retains each hit's unarmed damage mode", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" });
  const result = (name: string) => screen.getAllByLabelText(`${name} total`)[0].closest("li")?.textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-softstrike-monk");
  await tab("Storage");
  for (const [id, name] of [["nunchaku", "Nunchaku"], ["sling", "Sling"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(within(screen.getByLabelText(`${name} quantity`).closest("article")!).getByLabelText("Equipped"));
  }
  await tab("Actions");
  fireEvent.change(screen.getByLabelText("Target Armor Class"), { target: { value: "1" } });
  const nonlethal = screen.getByLabelText("Use Feather Touch for nonlethal attacks");
  const weapon = button("Roll Nunchaku attack").closest("article")!;
  const attackLine = () => within(weapon).getByText(/^Attack /).textContent;
  const nonlethalAttackLine = attackLine();
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    await user.click(button("Roll Unarmed strike attack"));
    await user.click(nonlethal);
    assert.equal(attackLine(), nonlethalAttackLine);
    assert.equal(screen.queryByRole("button", { name: "Roll Stunning Fist with Nunchaku" }), null);
    await user.click(button("Roll Unarmed strike damage"));
    assert.match(result("Unarmed strike damage"), /1d8.*Nonlethal damage/);
    await user.click(button("Roll Unarmed strike attack"));
    await user.click(nonlethal);
    await user.click(button("Roll Unarmed strike damage"));
    assert.match(result("Unarmed strike damage"), /1d6/);
    assert.doesNotMatch(result("Unarmed strike damage"), /Nonlethal damage/);
    assert.equal(screen.queryByRole("button", { name: "Roll Stunning Fist with Sling" }), null);
    await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
    await user.selectOptions(screen.getByLabelText("Flurry weapon"), "nunchaku");
    await user.click(screen.getByLabelText("Declare Stunning Fist on this strike"));
    await user.click(button(/^Roll flurry attack 1 of 2/));
    await user.click(button("Roll Nunchaku damage"));
    assert.match(result("Nunchaku damage"), /Flurry strike 1.*Nonlethal damage/);
    assert.ok(button("Roll Stunning Fist Fortitude save"));
  } finally {
    Math.random = originalRandom;
  }
  await tab("Basic info");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "20" } });
  await tab("Actions");
  assert.match(button("Roll Unarmed strike attack").closest("article")?.textContent ?? "", /4d8/);
});

test("Softstrike weapon proficiency follows the selected physical damage type", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const attack = (name: string) => screen.getByRole("button", { name: `Roll ${name} attack` });
  const card = (name: string) => attack(name).closest("article")?.textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-softstrike-monk");
  await tab("Storage");
  for (const [id, name] of [["monks-spade", "Monk's spade"], ["sai", "Sai"], ["kama", "Kama"], ["sap", "Sap"], ["bolas", "Bolas"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(within(screen.getByLabelText(`${name} quantity`).closest("article")!).getByLabelText("Equipped"));
  }
  await tab("Actions");
  for (const name of ["Monk's spade", "Sai", "Sap", "Bolas"]) assert.doesNotMatch(card(name), /nonproficiency/);
  assert.match(card("Kama"), /Weapon nonproficiency -4/);
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    fireEvent.change(screen.getByLabelText("Target Armor Class"), { target: { value: "1" } });
    await user.click(attack("Monk's spade"));
    const attackTotal = () => Number(screen.getAllByLabelText("Monk's spade attack total")[0].textContent);
    const bludgeoning = attackTotal();
    await user.selectOptions(screen.getByLabelText("Monk's spade damage type"), "slashing");
    assert.match(card("Monk's spade"), /Weapon nonproficiency -4/);
    await user.click(attack("Monk's spade"));
    assert.equal(attackTotal(), bludgeoning - 4);
    const damage = () => user.click(screen.getByRole("button", { name: "Roll Monk's spade damage" }));
    const damageLog = () => screen.getAllByLabelText("Monk's spade damage total")[0].closest("li")?.textContent ?? "";
    await damage();
    assert.match(damageLog(), /bludgeoning damage/);
    await damage();
    assert.match(damageLog(), /slashing damage/);
    await user.click(attack("Bolas"));
    assert.match(screen.getByLabelText("Bolas attack total").closest("li")?.textContent ?? "", /Nonlethal attack/);
  } finally {
    Math.random = originalRandom;
  }
});

test("Softstrike Life-Giving Blows removes nonlethal immunity only after a qualifying hit and spends ki", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const remaining = () => Number(screen.getByLabelText("Monk Ki Pool remaining").textContent?.match(/\d+/)?.[0]);
  const targetName = (value: string) => fireEvent.change(screen.getByLabelText("Life-Giving Blows target name"), { target: { value } });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-softstrike-monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "14" } });
  await tab("Features");
  const ki = remaining();
  await tab("Actions");
  await user.selectOptions(screen.getByLabelText("Life-Giving Blows target type"), "construct");
  targetName("Sentinel");
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    fireEvent.change(screen.getByLabelText("Target Armor Class"), { target: { value: "1" } });
    await user.click(button("Roll Unarmed strike attack"));
    assert.equal(screen.queryByRole("button", { name: /Spend 1 ki on Life-Giving Blows/ }), null);
    await user.click(button("Roll Unarmed strike damage"));
    assert.equal(screen.getByLabelText("Unarmed strike damage total").textContent, "0");
    await user.selectOptions(screen.getByLabelText("Life-Giving Blows target type"), "undead");
    targetName("Wight");
    await user.click(button("Roll Unarmed strike attack"));
    await user.click(button("Spend 1 ki on Life-Giving Blows against Wight (free)"));
    assert.ok(screen.getByText("Wight can take nonlethal damage for 20 more rounds."));
    await user.click(button("Roll Unarmed strike damage"));
    assert.ok(Number(screen.getAllByLabelText("Unarmed strike damage total")[0].textContent) > 0);
    await user.click(button("Next round"));
    assert.ok(screen.getByText("Wight can take nonlethal damage for 19 more rounds."));
    fireEvent.change(screen.getByLabelText("Target current hit points"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText("Target accumulated nonlethal damage"), { target: { value: "10" } });
    const destroy = button("Record Wight destroyed by Life-Giving Blows") as HTMLButtonElement;
    assert.equal(destroy.disabled, true);
    fireEvent.change(screen.getByLabelText("Target accumulated nonlethal damage"), { target: { value: "11" } });
    await user.click(destroy);
    assert.match(screen.getByLabelText("Life-Giving Blows destruction total").closest("li")?.textContent ?? "", /Wight is destroyed/);
    await tab("Features");
    assert.equal(remaining(), ki - 1);
    await tab("Basic info");
    fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
    await tab("Actions");
    await user.selectOptions(screen.getByLabelText("Life-Giving Blows target type"), "construct");
    targetName("Sentinel");
    await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
    await user.click(button(/^Roll flurry attack 1 of 4/));
    assert.ok(button("Spend 1 ki on Life-Giving Blows against Sentinel (free)"));
  } finally {
    Math.random = originalRandom;
  }
});

test("Softstrike Wholeness heals only nonlethal damage and tracks a failed pact save in days", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const edit = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-softstrike-monk");
  edit("Level", "7");
  edit("Wisdom base score", "14");
  await tab("Actions");
  edit("Current HP", "12");
  edit("Nonlethal damage", "10");
  await user.click(button("Use Wholeness of Body and Spirit (2 ki)"));
  assert.equal((screen.getByLabelText("Current HP") as HTMLInputElement).value, "12");
  assert.equal((screen.getByLabelText("Nonlethal damage") as HTMLInputElement).value, "3");
  await user.selectOptions(screen.getByLabelText("Wholeness recipient"), "foe");
  edit("Wholeness recipient name", "Guard");
  edit("Wholeness recipient nonlethal damage", "9");
  await user.click(screen.getByLabelText("Spend 1 additional ki to attempt a pact of life"));
  assert.ok(screen.getByLabelText("Pact of life Will bonus (DC 15)"));
  const originalRandom = Math.random;
  Math.random = () => 0.1;
  try {
    await user.click(button("Use Wholeness of Body and Spirit (3 ki)"));
  } finally {
    Math.random = originalRandom;
  }
  const pact = () => screen.getByText("Pact of life · Guard", { selector: "strong" }).closest("li")?.textContent ?? "";
  assert.match(pact(), /cannot directly attack.*60 feet.*7 days/);
  assert.match(screen.getAllByLabelText("Wholeness of Body and Spirit total")[0].closest("li")?.textContent ?? "", /Guard healed 7 nonlethal damage/);
  await user.click(button("Next round"));
  assert.match(pact(), /7 days/);
  await user.click(button("Advance day for active effects"));
  assert.match(pact(), /6 days/);
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^0\/5/);
});

test("Softstrike Resilient Body converts only surviving precision damage from a mixed hit", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const input = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
  const edit = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-softstrike-monk");
  edit("Level", "18");
  await tab("Actions");
  assert.equal(screen.queryByLabelText("Incoming precision damage"), null);
  await tab("Basic info");
  edit("Level", "19");
  await tab("Actions");
  edit("Current HP", "20");
  edit("Temporary HP", "2");
  edit("Nonlethal damage", "1");
  edit("Hit point adjustment", "10");
  edit("Incoming precision damage", "4");
  await user.click(button("Take 10 damage"));
  assert.equal(input("Current HP").value, "16");
  assert.equal(input("Temporary HP").value, "0");
  assert.equal(input("Nonlethal damage").value, "5");
  assert.equal(input("Incoming precision damage").value, "0");
  edit("Temporary HP", "8");
  edit("Incoming precision damage", "4");
  await user.click(button("Take 10 damage"));
  assert.equal(input("Current HP").value, "16");
  assert.equal(input("Nonlethal damage").value, "7");
  edit("Nonlethal damage", "16");
  assert.match(screen.getByText(/Nonlethal damage equals current HP/).textContent ?? "", /staggered/);
  edit("Nonlethal damage", "17");
  assert.match(screen.getByText(/Nonlethal damage exceeds current HP/).textContent ?? "", /unconscious/);
});

test("Softstrike Tenet of Life spends bounded ki and applies the tracked shaken penalties", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const roll = async (control: string | RegExp, name: string) => {
    await user.click(button(control));
    return Number(screen.getAllByLabelText(`${name} total`)[0].textContent);
  };
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-softstrike-monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "14" } });
  await tab("Actions");
  await user.selectOptions(screen.getByLabelText("Skill to roll"), "Perception");
  const checks: [string | RegExp, string][] = [
    ["Roll Unarmed strike attack", "Unarmed strike attack"],
    [/^Fortitude roll, modifier/, "Fortitude save"],
    ["Roll selected skill", "Perception"],
    ["Roll ability check", "Strength ability check"],
  ];
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    const regular = [];
    for (const [control, name] of checks) regular.push(await roll(control, name));
    await user.click(button("Record Tenet of Life breach"));
    const effect = () => screen.getByText("Tenet of Life · Shaken", { selector: "strong" }).closest("li")?.textContent ?? "";
    assert.match(effect(), /600 rounds/);
    assert.match(screen.getByLabelText("Tenet of Life breach total").closest("li")?.textContent ?? "", /Lost 3 ki/);
    for (const [index, [control, name]] of checks.entries()) assert.equal(await roll(control, name), regular[index] - 2);
    await user.click(button("Next round"));
    assert.match(effect(), /599 rounds/);
    await user.click(button("Record Tenet of Life breach"));
    assert.equal(screen.getAllByLabelText("Tenet of Life breach total")[0].textContent, "2");
    await user.click(button("Remove Tenet of Life · Shaken"));
    assert.equal(await roll(/^Fortitude roll, modifier/, "Fortitude save"), regular[1]);
  } finally {
    Math.random = originalRandom;
  }
  await tab("Features");
  assert.match(screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "", /^0\/5/);
});

test("rolls a Core Monk flurry with two-handed damage adjustment and the optional ki attack", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await tab("Storage");
  for (const [id, name] of [["quarterstaff", "Quarterstaff"], ["longsword", "Longsword"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(within(screen.getByLabelText(`${name} quantity`).closest("article")!).getByLabelText("Equipped"));
  }
  await tab("Features");
  const kiRemaining = () => Number(screen.getByLabelText("Monk Ki Pool remaining").textContent?.match(/\d+/)?.[0]);
  const priorKi = kiRemaining();
  await tab("Actions");
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  const weapon = screen.getByLabelText("Flurry weapon");
  assert.equal(within(weapon).queryByRole("option", { name: "Longsword" }), null);
  await user.selectOptions(weapon, "quarterstaff");
  assert.match(screen.getByLabelText("Flurry attack modifiers").textContent ?? "", /^\+\d+ \/ \+\d+ \/ \+\d+ \/ \+\d+$/);
  await user.click(screen.getByLabelText("Spend 1 ki and a swift action for an extra flurry attack"));
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(button(/^Roll flurry attack 1 of 5/));
    await user.click(button("Roll Quarterstaff damage"));
    const flurry = screen.getByLabelText("Quarterstaff damage total").closest("li")?.textContent ?? "";
    assert.match(flurry, /Flurry strike 1/);
    await user.click(button("Roll Quarterstaff attack"));
    await user.click(button("Roll Quarterstaff damage"));
    const [regular, flurryDamage] = screen.getAllByLabelText("Quarterstaff damage total").map((output) => Number(output.textContent));
    assert.ok(regular > flurryDamage);
    await user.selectOptions(weapon, "unarmed-strike");
    for (let strike = 2; strike <= 5; strike++) await user.click(button(new RegExp(`^Roll flurry attack ${strike} of 5`)));
    assert.ok(screen.getByText("Flurry complete for this round."));
    await user.click(button("Next round"));
    assert.ok(button(/^Roll flurry attack 1 of 4/));
    await tab("Features");
    assert.equal(kiRemaining(), priorKi - 1);
  } finally {
    Math.random = oldRandom;
  }
});

test("active Haste adds one flurry attack, stacks with ki and expires with no ki cost", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  await tab("Features");
  const kiRemaining = () => Number(screen.getByLabelText("Monk Ki Pool remaining").textContent?.match(/\d+/)?.[0]);
  const priorKi = kiRemaining();
  await tab("Actions");
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  const modifiers = () => (screen.getByLabelText("Flurry attack modifiers").textContent ?? "").split(" / ").map((label) => Number(label.replace("−", "-")));
  const baseline = modifiers();
  assert.equal(baseline.length, 4);

  await user.click(button("Apply Haste"));
  assert.deepEqual(modifiers(), [baseline[0] + 1, ...baseline.map((bonus) => bonus + 1)]);
  await user.click(button("Refresh Haste"));
  assert.equal(modifiers().length, 5);
  const extraKi = screen.getByLabelText("Spend 1 ki and a swift action for an extra flurry attack");
  await user.click(extraKi);
  assert.equal(modifiers().length, 6);
  await user.click(extraKi);
  await user.click(button(/^Roll flurry attack 1 of 5/));

  await user.click(button("Next round"));
  assert.deepEqual(modifiers(), baseline);
  assert.ok(button("Apply Haste"));
  await tab("Features");
  assert.equal(kiRemaining(), priorKi);
});

test("received Haste stacks with ki dodge but drops its defenses when Dexterity is denied", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const stat = (name: string) => screen.getByText(name).nextElementSibling?.textContent ?? "";
  const ac = () => stat("AC / touch / flat-footed").split(" / ").map(Number);
  const cmd = () => Number(stat("CMB / CMD").split(" / ")[1]);
  const maneuverCmd = () => Number(screen.getByText(/Your CMD against trip is/).textContent?.match(/trip is (\d+)/)?.[1]);
  const reflex = () => Number(screen.getByRole("button", { name: /^Reflex roll, modifier / }).getAttribute("aria-label")?.split(" ").at(-1));
  const stats = () => ({ ac: ac(), cmd: cmd(), reflex: reflex() });
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "16" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  const grapple = screen.getByLabelText("Current grapple condition");
  await user.selectOptions(grapple, "pinned");
  const pinned = stats();
  await user.selectOptions(grapple, "none");
  const flatFooted = screen.getByLabelText("Use flat-footed CMD");
  await user.click(flatFooted);
  const flatCmd = maneuverCmd();
  await user.click(flatFooted);
  const base = stats();

  await user.click(button("Apply Haste"));
  const hasted = { ac: [base.ac[0] + 1, base.ac[1] + 1, base.ac[2]], cmd: base.cmd + 1, reflex: base.reflex + 1 };
  assert.deepEqual(stats(), hasted);
  await user.click(button("Refresh Haste"));
  assert.deepEqual(stats(), hasted);
  await user.click(flatFooted);
  assert.equal(maneuverCmd(), flatCmd);
  await user.click(flatFooted);
  await user.selectOptions(grapple, "pinned");
  assert.deepEqual(stats(), pinned);
  await user.selectOptions(grapple, "none");
  assert.deepEqual(stats(), hasted);

  await user.click(button("Spend 1 ki for +4 dodge AC (swift)"));
  assert.deepEqual(stats(), { ac: [base.ac[0] + 5, base.ac[1] + 5, base.ac[2]], cmd: base.cmd + 5, reflex: base.reflex + 1 });
  await user.click(button("Next round"));
  assert.deepEqual(stats(), base);
});

test("adds Pressuring Strikes only to eligible flurry hits without multiplying the dice", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" });
  const lastDamage = (name: string) => screen.getAllByLabelText(`${name} damage total`)[0].closest("li")?.textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-monk-of-the-mantis");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  await tab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "shuriken");
  await user.click(within(screen.getByLabelText("Shuriken quantity").closest("article")!).getByLabelText("Equipped"));
  await tab("Actions");
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  const opening = screen.getByLabelText("Pressuring Strikes opening");
  await user.selectOptions(opening, "flanked");

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.99;
    await user.click(button("Roll Unarmed strike attack"));
    await user.click(button("Roll Unarmed strike damage"));
    assert.doesNotMatch(lastDamage("Unarmed strike"), /Pressuring Strikes/);
    await user.click(button(/^Roll flurry attack 1 of 3/));
    await user.click(button("Roll Unarmed strike damage"));
    assert.match(lastDamage("Unarmed strike"), /×2 \+ 2d6 precision.*Pressuring Strikes \+2d6/);

    await user.selectOptions(screen.getByLabelText("Flurry weapon"), "shuriken");
    await user.selectOptions(opening, "denied-dexterity");
    const distance = screen.getByLabelText("Pressuring Strikes target distance");
    fireEvent.change(distance, { target: { value: "31" } });
    await user.click(button(/^Roll flurry attack 2 of 3/));
    await user.click(button("Roll Shuriken damage"));
    assert.doesNotMatch(lastDamage("Shuriken"), /Pressuring Strikes/);
    fireEvent.change(distance, { target: { value: "30" } });
    await user.click(button(/^Roll flurry attack 3 of 3/));
    await user.click(button("Roll Shuriken damage"));
    assert.match(lastDamage("Shuriken"), /Pressuring Strikes \+2d6/);
  } finally {
    Math.random = oldRandom;
  }
});

test("replaces unarmed flurry strikes with maneuvers and applies sunder hardness", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  const substitution = screen.getByLabelText("Flurry unarmed substitution");
  const cmb = Number(screen.getByText("CMB / CMD").nextElementSibling?.textContent?.split(" / ")[0]);
  const signed = (modifier: number) => modifier < 0 ? `−${Math.abs(modifier)}` : `+${modifier}`;
  const button = (name: string) => screen.getByRole("button", { name, exact: true });

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.selectOptions(substitution, "disarm");
    const disarm = button(`Roll flurry disarm 1 of 2 (${signed(cmb + 1 - 2 - 4)})`);
    fireEvent.change(screen.getByLabelText("Flurry opponent CMD"), { target: { value: "1" } });
    await user.click(disarm);
    assert.match(screen.getByLabelText("Flurry disarm maneuver total").closest("li")?.textContent ?? "", /Flurry strike 1.*drops/);
    await user.selectOptions(substitution, "sunder");
    fireEvent.change(screen.getByLabelText("Flurry target item hardness"), { target: { value: "99" } });
    await user.click(button(`Roll flurry sunder 2 of 2 (${signed(cmb + 1 - 2)})`));
    assert.equal(screen.getByLabelText("Flurry sunder damage total").textContent, "0");
    assert.ok(screen.getByText("Flurry complete for this round."));
    await user.click(button("Next round"));
    await user.selectOptions(screen.getByLabelText("Flurry unarmed substitution"), "trip");
    await user.click(button(`Roll flurry trip 1 of 2 (${signed(cmb + 1 - 2)})`));
    assert.match(screen.getByLabelText("Flurry trip maneuver total").closest("li")?.textContent ?? "", /falls prone/);
  } finally {
    Math.random = oldRandom;
  }
});

test("declares Stunning Fist and Disabling Palm on one flurry strike and spends both ki costs", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const button = (name: string | RegExp) => screen.getByRole("button", { name, exact: typeof name === "string" });
  const kiRemaining = () => Number(screen.getByLabelText("Monk Ki Pool remaining").textContent?.match(/\d+/)?.[0]);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-monk-of-the-mantis");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "14" } });
  await tab("Features");
  const priorKi = kiRemaining();
  await tab("Actions");
  fireEvent.change(screen.getByLabelText("Disabling Palm target name"), { target: { value: "Guard" } });
  await user.click(screen.getByLabelText("Spend 1 ki on the unarmed attack for 2 rounds of Debilitating Blows"));
  await user.click(screen.getByText("Flurry of Blows", { selector: "summary" }));
  await user.click(screen.getByLabelText("Spend 1 ki and a swift action for an extra flurry attack"));
  await user.click(screen.getByLabelText("Declare Stunning Fist on this strike"));
  await user.click(screen.getByLabelText("Declare Disabling Palm on this strike"));

  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(button(/^Roll flurry attack 1 of 7/));
    assert.match(screen.getByLabelText("Flurry attack 1 · Unarmed strike total").closest("li")?.textContent ?? "", /Stunning Fist · Disabling Palm/);
    await user.click(button("Roll Unarmed strike damage"));
    await user.click(button("Confirm Disabling Palm mark"));
    await user.click(button("Roll Stunning Fist Fortitude save"));
    assert.ok(screen.getByText("Marked target Guard · 15 days remaining"));
    assert.match(screen.getByText("Debilitating Blows exhausted", { exact: true }).closest("li")?.textContent ?? "", /2 rounds · Starts in 1 round/);
    assert.equal((screen.getByLabelText("Declare Stunning Fist on this strike") as HTMLInputElement).disabled, true);
    await tab("Features");
    assert.equal(kiRemaining(), priorKi - 2);
  } finally {
    Math.random = oldRandom;
  }
});

test("applies Strangler damage and preserves defenses at the published levels", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "brawler");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const unarmed = () => screen.getByRole("button", { name: "Roll Unarmed strike attack" }).closest("article")?.textContent ?? "";
  assert.match(unarmed(), /Damage 1d6/);
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "brawler-strangler");
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(unarmed(), /Damage 1d3/);
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const ac = () => screen.getByText("AC / touch / flat-footed").nextElementSibling?.textContent;
  await user.selectOptions(condition, "grappled");
  assert.equal(ac(), "12 / 12 / 10");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "2" } });
  assert.equal(ac(), "14 / 14 / 10");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  await user.selectOptions(screen.getByLabelText("Grapple action"), "pin");
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.equal(condition.value, "pinning");
    assert.equal(ac(), "14 / 14 / 10");
    assert.equal(screen.getByLabelText("Strangle damage total").textContent, "8");
    await user.click(screen.getByRole("checkbox", { name: /Apply Strangle precision damage/ }));
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.equal(screen.getAllByLabelText("Strangle damage total").length, 1);
  } finally {
    Math.random = oldRandom;
  }
  await user.selectOptions(condition, "pinned");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  assert.equal(ac(), "6 / 6 / 6");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "9" } });
  assert.equal(ac(), "14 / 14 / 10");
  assert.equal((screen.getByRole("button", { name: "Roll Unarmed strike attack" }) as HTMLButtonElement).disabled, true);
});

test("resolves Sleeper Hold on pinned targets and persists daily uses", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "brawler");
  await user.selectOptions(screen.getByLabelText("Archetype"), "brawler-strangler");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const condition = () => screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const roll = () => screen.getByRole("button", { name: /^Roll Sleeper Hold/ }) as HTMLButtonElement;
  const open = async () => {
    await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
    await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
    await user.selectOptions(screen.getByLabelText("Grapple action"), "sleeper-hold");
  };
  await tab("Actions");
  await open();
  fireEvent.change(screen.getByLabelText("Opponent Fortitude bonus"), { target: { value: "4" } });
  assert.equal(roll().disabled, true);
  await user.selectOptions(condition(), "pinning");
  assert.match(screen.getByText(/Fortitude DC 16/).textContent ?? "", /1 daily use remaining/);
  const immunity = screen.getByLabelText("Target is immune to Sleeper Hold");
  await user.click(immunity);
  assert.equal(roll().disabled, true);
  await user.click(immunity);
  const oldRandom = Math.random;
  try {
    const dice = [0.5, 0, 0.5];
    Math.random = () => dice.shift() ?? 0.5;
    await user.click(roll());
    const save = screen.getByLabelText("Sleeper Hold Fortitude save total").closest("li");
    assert.match(save?.textContent ?? "", /Failure against DC 16.*Unconscious for 4 rounds/);
    assert.equal(condition().value, "pinning");
    assert.equal(roll().disabled, true);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await tab("Features");
    const uses = () => screen.getByLabelText("Brawler Sleeper Hold remaining").textContent;
    assert.equal(uses(), "0/1 use remaining");
    await user.click(screen.getByRole("button", { name: "Refresh brawler sleeper hold" }));
    assert.equal(uses(), "1/1 use remaining");
    await user.click(screen.getByRole("button", { name: "Load" }));
    await waitFor(() => assert.equal(uses(), "0/1 use remaining"));

    fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
    assert.equal(uses(), "1/2 use remaining");
    await tab("Actions");
    await open();
    fireEvent.change(screen.getByLabelText("Opponent Fortitude bonus"), { target: { value: "4" } });
    Math.random = () => 0;
    await user.click(roll());
    assert.match(screen.getByLabelText("Sleeper Hold maneuver total").closest("li")?.textContent ?? "", /Failure against CMD/);
    assert.equal(screen.queryByLabelText("Sleeper Hold Fortitude save total"), null);
    assert.equal(roll().disabled, true);
  } finally {
    Math.random = oldRandom;
  }
});

test("resolves Neckbreaker saves and grapple damage without spending Sleeper Hold", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "brawler");
  await user.selectOptions(screen.getByLabelText("Archetype"), "brawler-strangler");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "15" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  const action = screen.getByLabelText("Grapple action");
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  assert.equal(screen.queryByRole("option", { name: "Neckbreaker" }), null);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "16" } });
  await user.selectOptions(condition, "pinning");
  await user.selectOptions(action, "maintain");
  const regular = Number(screen.getByRole("button", { name: /^Roll grapple maintenance/ }).textContent?.match(/\+([0-9]+)/)?.[1]);
  await user.selectOptions(action, "neckbreaker");
  const roll = () => screen.getByRole("button", { name: /^Roll Neckbreaker/ }) as HTMLButtonElement;
  assert.match(roll().textContent ?? "", new RegExp(`\\+${regular - 5}\\)`));
  assert.ok(screen.getByText(/Uses a standard action and takes a −5 CMB penalty/));
  fireEvent.change(screen.getByLabelText("Opponent Fortitude bonus"), { target: { value: "9" } });
  const immunity = screen.getByLabelText("Target is immune to Neckbreaker");
  await user.click(immunity);
  assert.equal(roll().disabled, true);
  await user.click(immunity);
  const oldRandom = Math.random;
  try {
    let dice = [0.5, 0.99, 0.5];
    Math.random = () => dice.shift() ?? 0.5;
    await user.click(roll());
    const latestSave = () => screen.getAllByLabelText("Neckbreaker Fortitude save total")[0].closest("li")?.textContent ?? "";
    assert.match(latestSave(), /Success against DC 24.*takes grapple damage/);
    assert.ok(screen.getByLabelText("Neckbreaker damage total"));
    assert.equal(screen.getByLabelText("Strangle damage total").textContent, "16");
    assert.equal(condition.value, "pinning");
    dice = [0.5, 0];
    await user.click(roll());
    assert.match(latestSave(), /Failure against DC 24.*target dies/);
    assert.equal(condition.value, "none");
    assert.equal(screen.getAllByLabelText("Neckbreaker damage total").length, 1);
    assert.equal(roll().disabled, true);
    fireEvent.change(screen.getByLabelText("Level"), { target: { value: "20" } });
    assert.ok(screen.getByText(/Uses a move action and takes a −5 CMB penalty/));
    await user.click(screen.getByRole("tab", { name: "Features" }));
    assert.equal(screen.getByLabelText("Brawler Sleeper Hold remaining").textContent, "3/3 use remaining");
  } finally {
    Math.random = oldRandom;
  }
});

test("applies Pinning Knockout and Pinning Rend only to eligible damage checks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "14" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Feat 5", "Pinning Rend");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const condition = screen.getByLabelText("Current grapple condition");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  await user.selectOptions(screen.getByLabelText("Grapple action"), "damage");
  await user.click(screen.getByLabelText("Deal nonlethal grapple damage"));
  const roll = () => user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
  const latest = (name: string) => screen.getAllByLabelText(name)[0];
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await roll();
    assert.equal(latest("Grapple damage total").textContent, "7");
    assert.equal(screen.queryByLabelText("Pinning Rend bleed total"), null);
    await user.selectOptions(condition, "pinning");
    await roll();
    assert.equal(latest("Grapple damage total").textContent, "14");
    assert.match(latest("Grapple damage total").closest("li")?.textContent ?? "", /Pinning Knockout ×2/);
    assert.equal(latest("Pinning Rend bleed total").textContent, "6");
    await user.selectOptions(condition, "pinning");
    await user.click(screen.getByLabelText("Target is immune to critical hits"));
    await roll();
    assert.equal(latest("Grapple damage total").textContent, "7");
    assert.equal(screen.getAllByLabelText("Pinning Rend bleed total").length, 1);
    await user.selectOptions(condition, "pinning");
    await user.click(screen.getByLabelText("Target is immune to critical hits"));
    await user.click(screen.getByLabelText("Deal nonlethal grapple damage"));
    await roll();
    assert.equal(latest("Grapple damage total").textContent, "7");
    assert.equal(screen.getAllByLabelText("Pinning Rend bleed total").length, 2);
  } finally {
    Math.random = oldRandom;
  }
});

test("enforces Counter-Grapple timing, exceptions, and opportunity attacks", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(screen.queryByText("Counter-Grapple", { selector: "summary" }), null);
  const level = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  level("4");
  await user.click(screen.getByText("Counter-Grapple", { selector: "summary" }));
  const roll = () => screen.getByRole("button", { name: "Roll Counter-Grapple", exact: true }) as HTMLButtonElement;
  const concealment = screen.getByLabelText("Attacker concealment");
  await user.click(screen.getByLabelText("Attacker has Greater Grapple"));
  assert.equal(roll().disabled, true);
  await user.click(screen.getByLabelText("Attacker has Greater Grapple"));
  await user.selectOptions(concealment, "50");
  assert.equal(roll().disabled, true);
  level("6");
  assert.equal(roll().disabled, false);
  const oldRandom = Math.random;
  try {
    const dice = [0.5, 0];
    Math.random = () => dice.shift() ?? 0.5;
    await user.click(roll());
    const latest = () => screen.getAllByLabelText("Counter-Grapple attack total")[0].closest("li")?.textContent ?? "";
    assert.match(latest(), /Miss from concealment.*50%/);
    assert.equal(roll().disabled, true);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    await user.selectOptions(concealment, "0");
    await user.click(screen.getByLabelText("You are flat-footed"));
    assert.equal(roll().disabled, true);
    level("8");
    assert.equal(roll().disabled, false);
    await user.click(screen.getByLabelText("Attacker is beyond your reach"));
    assert.equal(roll().disabled, true);
    level("10");
    assert.equal(roll().disabled, false);
    await user.click(roll());
    assert.match(latest(), /Unarmed strike.*Hit against AC 10/);
    assert.equal(roll().disabled, true);
  } finally {
    Math.random = oldRandom;
  }
});

test("tracks Inescapable Grasp and suppresses Freedom of Movement for one round", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "13" } });
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const condition = () => screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const open = async () => {
    await openDisclosure(user, "Combat maneuvers");
    await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
    await user.click(screen.getByLabelText("Opponent has Freedom of Movement"));
  };
  const roll = () => user.click(screen.getByRole("button", { name: /^Roll grapple \(/ }));
  const latest = () => screen.getAllByLabelText("Grapple maneuver total")[0].closest("li")?.textContent ?? "";
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.99;
    await tab("Actions");
    await open();
    await roll();
    assert.match(latest(), /Automatic failure.*Freedom of Movement prevents this grapple/);
    assert.equal(condition().value, "none");
    await tab("Features");
    const remaining = () => (screen.getByLabelText("Monk Ki Pool remaining").textContent?.match(/\d+/g) ?? []).map(Number);
    const activate = screen.getByRole("button", { name: "Activate Inescapable Grasp" }) as HTMLButtonElement;
    await user.click(activate);
    assert.equal(activate.disabled, true);
    const [available, maximum] = remaining();
    assert.equal(maximum - available, 1);
    await tab("Actions");
    assert.ok(screen.getByText("Inescapable Grasp dimensional anchor", { exact: true }));
    assert.ok((screen.getByLabelText("Opponent has Freedom of Movement") as HTMLInputElement).checked);
    assert.ok(screen.getByText(/Inescapable Grasp suppresses the opponent’s Freedom of Movement/));
    await roll();
    assert.match(latest(), /Success against CMD/);
    assert.equal(condition().value, "grappled");
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.equal(screen.queryByText("Inescapable Grasp dimensional anchor", { exact: true }), null);
    await roll();
    assert.match(latest(), /Automatic failure.*Freedom of Movement prevents this grapple/);
  } finally {
    Math.random = oldRandom;
  }
});

test("rolls opponent escapes against grapple CMD and suppresses magical escape bonuses", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "9" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.click(screen.getByRole("button", { name: "Activate Inescapable Grasp" }));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  await user.selectOptions(condition, "pinning");
  await user.selectOptions(screen.getByLabelText("Opponent escape method"), "skill");
  fireEvent.change(screen.getByLabelText("Opponent magical escape bonus"), { target: { value: "99" } });
  const latest = (name: string) => screen.getAllByLabelText(name)[0].closest("li")?.textContent ?? "";
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(screen.getByRole("button", { name: "Roll opponent escape" }));
    assert.match(latest("Opponent Escape Artist total"), /1d20 \+ 0.*Failure against CMD/);
    assert.equal(condition.value, "pinning");
    await user.click(screen.getByRole("button", { name: "Next round" }));
    Math.random = () => 0;
    await user.click(screen.getByRole("button", { name: "Roll opponent escape" }));
    assert.match(latest("Opponent Escape Artist total"), /\+ 99.*Success against CMD.*The opponent escapes/);
    assert.equal(condition.value, "none");
    await user.selectOptions(condition, "pinning");
    await user.click(screen.getByLabelText("Opponent has Freedom of Movement"));
    await user.click(screen.getByRole("button", { name: "Resolve automatic escape" }));
    assert.match(latest("Opponent Escape Artist total"), /Freedom of Movement.*automatically escapes/);
    assert.equal(condition.value, "none");
  } finally {
    Math.random = oldRandom;
  }
});

test("resolves the Inescapable Grasp ghost-touch save on an incorporeal hit", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "16" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "16" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.click(screen.getByRole("button", { name: "Activate Inescapable Grasp" }));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(screen.queryByLabelText("Target is incorporeal"), null);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "17" } });
  const strike = () => user.click(screen.getByRole("button", { name: "Roll Unarmed strike attack" }));
  const latest = () => screen.getAllByLabelText("Inescapable Grasp Reflex save total")[0].closest("li")?.textContent ?? "";
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await strike();
    assert.equal(screen.queryByLabelText("Inescapable Grasp Reflex save total"), null);
    await user.click(screen.getByLabelText("Target is incorporeal"));
    fireEvent.change(screen.getByLabelText("Incorporeal opponent Reflex bonus"), { target: { value: "99" } });
    Math.random = () => 0;
    await strike();
    assert.equal(screen.queryByLabelText("Inescapable Grasp Reflex save total"), null);
    let dice = [0.5, 0];
    Math.random = () => dice.shift() ?? 0.5;
    await strike();
    assert.match(latest(), /Failure against DC 21.*incorporeal opponent becomes grappled/);
    assert.equal((screen.getByLabelText("Current grapple condition") as HTMLSelectElement).value, "none");
    fireEvent.change(screen.getByLabelText("Incorporeal opponent Reflex bonus"), { target: { value: "-99" } });
    dice = [0.5, 0.99];
    await strike();
    assert.match(latest(), /Success against DC 21/);
    assert.equal(screen.queryByText("Grab available under Combat maneuvers."), null);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.equal(screen.queryByLabelText("Target is incorporeal"), null);
  } finally {
    Math.random = oldRandom;
  }
});

test("unlocks Rapid Grappler only after successful move-action maintenance", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "16" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Feat 5", "Rapid Grappler");
  assert.ok(screen.getByRole("button", { name: "Replace Feat 5" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Remove Feat 5" }));
  assert.ok(screen.getByRole("button", { name: "Choose Feat 5" }));
  await user.click(screen.getByRole("button", { name: "Load" }));
  await screen.findByRole("button", { name: "Replace Feat 5" });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  await user.selectOptions(screen.getByLabelText("Current grapple condition"), "grappled");
  await user.selectOptions(screen.getByLabelText("Grapple action"), "maintain");
  const timing = screen.getByLabelText("Maintenance action");
  const swift = screen.getByRole("option", { name: "Swift (Rapid Grappler)" }) as HTMLOptionElement;
  const roll = () => screen.getByRole("button", { name: /^Roll grapple maintenance/ }) as HTMLButtonElement;
  const ordinaryBonus = Number(roll().textContent?.match(/\+([0-9]+)/)?.[1]);
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(roll());
    assert.equal(swift.disabled, true);
    await user.selectOptions(timing, "move");
    Math.random = () => 0;
    await user.click(roll());
    assert.equal(swift.disabled, true);
    Math.random = () => 0.5;
    await user.click(roll());
    assert.equal(swift.disabled, false);
    await user.selectOptions(timing, "swift");
    assert.equal(roll().textContent, `Roll grapple maintenance (+${ordinaryBonus - 5})`);
    await user.click(roll());
    assert.match(screen.getAllByLabelText("Grapple maintenance maneuver total")[0].closest("li")?.textContent ?? "", /swift action.*Success/);
    assert.equal(roll().disabled, true);
    await user.selectOptions(timing, "move");
    await user.click(roll());
    assert.equal(swift.disabled, true);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    await user.click(roll());
    assert.equal(swift.disabled, false);
  } finally {
    Math.random = oldRandom;
  }
});

test("uses adjusted land speed for grapple movement and offers one free hazard escape", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "chainmail");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.equal(screen.getByText("Land speed").nextElementSibling?.textContent, "20 ft.");
  const condition = screen.getByLabelText("Current grapple condition");
  await user.selectOptions(condition, "grappled");
  assert.equal(screen.getByText("Land speed").nextElementSibling?.textContent, "0 ft.");
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  await user.selectOptions(screen.getByLabelText("Grapple action"), "move");
  assert.ok(screen.getByText(/moves both creatures up to 10 ft./));
  await user.click(screen.getByLabelText("Move the opponent into a hazard"));
  const maintenance = () => user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
  const latest = (name: string) => screen.getAllByLabelText(name)[0].closest("li")?.textContent ?? "";
  const oldRandom = Math.random;
  try {
    Math.random = () => 0;
    await maintenance();
    assert.equal(screen.queryByRole("button", { name: "Roll free hazard escape (+4)" }), null);
    Math.random = () => 0.5;
    await maintenance();
    assert.match(latest("Grapple maintenance maneuver total"), /Move up to 10 ft.*free escape attempt with a \+4 bonus/);
    Math.random = () => 0;
    await user.click(screen.getByRole("button", { name: "Roll free hazard escape (+4)" }));
    assert.match(latest("Opponent grapple escape total"), /1d20 \+ 4.*Failure against CMD/);
    await user.click(screen.getByRole("button", { name: "Roll opponent escape" }));
    assert.match(latest("Opponent grapple escape total"), /1d20 \+ 0.*Failure against CMD/);
    Math.random = () => 0.5;
    await maintenance();
    await user.click(screen.getByRole("button", { name: "Decline free escape" }));
    assert.equal(screen.queryByRole("button", { name: "Roll free hazard escape (+4)" }), null);
  } finally {
    Math.random = oldRandom;
  }
});

test("links Tetori Grab to an unarmed hit and spends ki for the target size", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "7" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  assert.equal(screen.queryByRole("option", { name: "Grab after an unarmed hit" }), null);
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  const action = screen.getByLabelText("Grapple action");
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const normalBonus = Number(screen.getByRole("button", { name: /^Roll grapple \(/ }).textContent?.match(/\+([0-9]+)/)?.[1]);
  await user.selectOptions(action, "grab");
  const grab = () => screen.getByRole("button", { name: /^Roll Tetori Grab/ }) as HTMLButtonElement;
  assert.match(grab().textContent ?? "", new RegExp(`\\+${normalBonus + 4}\\)`));
  assert.equal(grab().disabled, true);
  const strike = () => user.click(screen.getByRole("button", { name: "Roll Unarmed strike attack" }));
  const oldRandom = Math.random;
  try {
    Math.random = () => 0;
    await strike();
    assert.equal(grab().disabled, true);
    Math.random = () => 0.5;
    await strike();
    assert.equal(grab().disabled, false);
    await user.click(screen.getByRole("button", { name: "Next round" }));
    assert.equal(grab().disabled, true);
    await strike();
    await user.click(grab());
    assert.equal(condition.value, "grappled");
    assert.equal(grab().disabled, true);
    assert.match(screen.getByLabelText("Tetori Grab maneuver total").closest("li")?.textContent ?? "", /Both creatures become grappled/);
    await user.selectOptions(action, "maintain");
    assert.match(screen.getByRole("button", { name: /^Roll grapple maintenance/ }).textContent ?? "", new RegExp(`\\+${normalBonus + 9}\\)`));
    await user.selectOptions(condition, "none");
    await user.selectOptions(action, "grab");
    await user.click(screen.getByLabelText("Target is larger than you"));
    fireEvent.change(screen.getByLabelText("Opponent CMD"), { target: { value: "999" } });
    await strike();
    await user.click(grab());
    assert.match(screen.getAllByLabelText("Tetori Grab maneuver total")[0].closest("li")?.textContent ?? "", /Failure against CMD 999/);
    assert.equal(condition.value, "none");
    assert.equal(grab().disabled, true);
    await user.click(screen.getByRole("tab", { name: "Features" }));
    const ki = screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "";
    const [remaining, maximum] = (ki.match(/\d+/g) ?? []).map(Number);
    assert.equal(maximum - remaining, 3);
  } finally {
    Math.random = oldRandom;
  }
});

test("tracks one-limb Grab maintenance and restores the hold from a save", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  await user.selectOptions(await screen.findByLabelText("Maneuver"), "grapple");
  const action = screen.getByLabelText("Grapple action");
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const walkingSpeed = () => screen.getByText("Land speed").nextElementSibling?.textContent;
  const originalSpeed = walkingSpeed();
  await user.selectOptions(action, "maintain");
  const normalMaintenance = Number(screen.getByRole("button", { name: /^Roll grapple maintenance/ }).textContent?.match(/\+([0-9]+)/)?.[1]);
  await user.selectOptions(action, "grab");
  await user.click(screen.getByLabelText("Hold with one limb (−20 CMB)"));
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.99;
    await user.click(screen.getByRole("button", { name: "Roll Unarmed strike attack" }));
    await user.click(screen.getByRole("button", { name: /^Roll Tetori Grab/ }));
    assert.match(screen.getByLabelText("Tetori Grab maneuver total").closest("li")?.textContent ?? "", /You hold it with one limb/);
    assert.equal(condition.value, "none");
    assert.equal(walkingSpeed(), originalSpeed);
    await user.selectOptions(action, "maintain");
    const penalty = normalMaintenance - 16;
    assert.equal(screen.getByRole("button", { name: /^Roll grapple maintenance/ }).textContent, `Roll grapple maintenance (${penalty >= 0 ? "+" : "−"}${Math.abs(penalty)})`);
    await user.click(screen.getByRole("button", { name: /^Roll grapple maintenance/ }));
    assert.equal(condition.value, "none");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Release Grab hold" }));
    assert.equal(screen.queryByText("Holding an opponent with one limb."), null);
    await user.click(screen.getByRole("button", { name: "Load" }));
    await waitFor(() => assert.ok(screen.getByText("Holding an opponent with one limb.")));
    assert.equal(walkingSpeed(), originalSpeed);
  } finally {
    Math.random = oldRandom;
  }
});

test("resolves Tetori Break Free and Form Lock checks through the ki pool", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  await user.selectOptions(screen.getByLabelText("Archetype"), "monk-tetori");
  fireEvent.change(screen.getByLabelText("Wisdom base score"), { target: { value: "16" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "13" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const action = "Attempt a new saving throw with Break Free";
  const retry = screen.getByRole("button", { name: action, exact: true }) as HTMLButtonElement;
  assert.equal(retry.disabled, true);
  await user.click(screen.getByLabelText("I failed a save against becoming entangled, paralyzed, slowed, or staggered"));
  fireEvent.change(screen.getByLabelText(action + " modifier"), { target: { value: "8" } });
  const oldRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(retry);
    assert.match(screen.getByLabelText(action + " result").textContent ?? "", /11 \+ 8 = 19/);
    const formLock = screen.getByRole("button", { name: "Roll Form Lock", exact: true });
    const casterLevel = screen.getByLabelText(/Roll Form Lock effect caster level/);
    assert.equal(screen.getByLabelText("Roll Form Lock roll profile").textContent, "1d20+16");
    fireEvent.change(casterLevel, { target: { value: "16" } });
    await user.click(formLock);
    const result = () => screen.getByLabelText("Roll Form Lock result").textContent ?? "";
    assert.match(result(), /27 vs DC 27.*Polymorph effect negated/);
    fireEvent.change(casterLevel, { target: { value: "18" } });
    await user.click(formLock);
    assert.match(result(), /27 vs DC 29.*Polymorph effect continues/);
    const ki = screen.getByLabelText("Monk Ki Pool remaining").textContent ?? "";
    const [remaining, maximum] = (ki.match(/\d+/g) ?? []).map(Number);
    assert.equal(maximum - remaining, 5);
  } finally {
    Math.random = oldRandom;
  }
});

test("tracks grappled and pinned defenses, checks, and save restoration", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Dodge");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "longbow");
  await user.click(screen.getByLabelText("Equipped"));
  for (const [id, name] of [["greatsword", "Greatsword"], ["light-crossbow", "Light crossbow"], ["dagger", "Dagger"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(within(screen.getByLabelText(`${name} quantity`).closest("article")!).getByLabelText("Equipped"));
  }
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const stat = (name: string) => screen.getByText(name, { exact: true }).nextElementSibling?.textContent;
  const condition = screen.getByLabelText("Current grapple condition") as HTMLSelectElement;
  const attack = screen.getByRole("button", { name: "Roll Longbow attack" }) as HTMLButtonElement;
  const attackButton = (name: string) => screen.getByRole("button", { name: `Roll ${name} attack` }) as HTMLButtonElement;
  const lightCrossbow = attackButton("Light crossbow");
  assert.equal(stat("AC / touch / flat-footed"), "15 / 15 / 10");
  assert.match(attack.closest("article")?.textContent ?? "", /Attack \+5/);
  assert.match(lightCrossbow.closest("article")?.textContent ?? "", /Attack \+5/);

  await user.selectOptions(condition, "grappled");
  assert.equal(stat("AC / touch / flat-footed"), "13 / 13 / 10");
  assert.equal(stat("CMB / CMD"), "-1 / 14");
  assert.equal(stat("Land speed"), "0 ft.");
  assert.match(attack.closest("article")?.textContent ?? "", /Attack \+1/);
  assert.equal(attack.disabled, true);
  assert.equal(attackButton("Greatsword").disabled, true);
  assert.equal(lightCrossbow.disabled, false);
  assert.match(lightCrossbow.closest("article")?.textContent ?? "", /Attack -1.*already loaded/);
  assert.equal(attackButton("Dagger").disabled, false);
  assert.equal(attackButton("Unarmed strike").disabled, false);
  assert.ok(screen.getByRole("button", { name: "Reflex roll, modifier +2" }));
  await user.click(screen.getByText("Combat maneuvers", { selector: "summary" }));
  const maneuver = await screen.findByLabelText("Maneuver") as HTMLSelectElement;
  const maneuverWeapons = within(screen.getByLabelText("Maneuver weapon"));
  assert.ok(!maneuverWeapons.queryByRole("option", { name: "Greatsword", exact: true }));
  assert.ok(maneuverWeapons.getByRole("option", { name: "Dagger", exact: true }));
  await user.selectOptions(maneuver, "grapple");
  assert.ok(screen.getByRole("button", { name: "Roll grapple (+1)" }));

  await user.selectOptions(condition, "pinned");
  assert.equal(stat("AC / touch / flat-footed"), "6 / 6 / 6");
  assert.equal(stat("CMB / CMD"), "+1 / 7");
  assert.equal(maneuver.disabled, true);
  assert.equal((screen.getByLabelText("Grapple action") as HTMLSelectElement).value, "escape");
  assert.equal(attack.disabled, true);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(condition, "none");
  assert.equal(attack.disabled, false);
  assert.match(lightCrossbow.closest("article")?.textContent ?? "", /Attack \+5/);
  assert.equal(stat("AC / touch / flat-footed"), "15 / 15 / 10");
  await user.click(screen.getByRole("button", { name: "Load" }));
  await waitFor(() => assert.equal((screen.getByLabelText("Current grapple condition") as HTMLSelectElement).value, "pinned"));
  assert.equal(stat("CMB / CMD"), "+1 / 7");
});

test("makes Monk available with its full-save progression", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "monk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Ki Pool (Magic)"));
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  assert.equal(screen.getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+4");
  assert.equal(screen.getByText("Reflex").closest("article")?.querySelector("strong")?.textContent, "+4");
  assert.equal(screen.getByText("Will").closest("article")?.querySelector("strong")?.textContent, "+4");
});

test("makes Paladin available with its martial chassis and divine features", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "paladin");
  assert.equal(screen.getByText("BAB").closest("article")?.querySelector("strong")?.textContent, "+1");
  assert.equal(screen.getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+2");
  assert.equal(screen.getByText("Will").closest("article")?.querySelector("strong")?.textContent, "+2");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Aura of Good"));
  assert.ok(screen.getByText("Detect Evil"));
  assert.ok(screen.getByText("Smite Evil"));

  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  fireEvent.change(screen.getByLabelText("Charisma base score"), { target: { value: "14" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getAllByText("Divine Bond").length >= 2);
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.ok(screen.getByRole("button", { name: "Add Bless" }));
});

test("makes Bard selectable with spontaneous casting and Versatile Performance choices", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "bard");
  assert.equal(screen.getByText("BAB").closest("article")?.querySelector("strong")?.textContent, "+0");
  assert.equal(screen.getByText("Reflex").closest("article")?.querySelector("strong")?.textContent, "+2");
  assert.equal(screen.getByText("Will").closest("article")?.querySelector("strong")?.textContent, "+2");
  fireEvent.change(screen.getByLabelText("Charisma base score"), { target: { value: "14" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Bardic Knowledge"));
  assert.ok(screen.getByText("Bardic Performance"));
  assert.ok(screen.getByText("Suggestion"));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "16/16 round remaining");
  await user.click(screen.getByRole("button", { name: "Spend 1 round" }));
  await user.click(screen.getByRole("button", { name: "Spend 1 round" }));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "14/16 round remaining");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Refresh performance rounds" }));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "16/16 round remaining");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal(screen.getByLabelText("Performance rounds remaining").textContent, "14/16 round remaining");
  const versatile1 = screen.getByLabelText(/Versatile Performance 1/);
  const versatile2 = screen.getByLabelText(/Versatile Performance 2/);
  await user.selectOptions(versatile1, "bard-versatile-performance-oratory");
  assert.equal((versatile1 as HTMLSelectElement).value, "bard-versatile-performance-oratory");
  assert.equal(
    [...versatile2.options].find((option) => option.value === "bard-versatile-performance-oratory")?.disabled,
    true,
  );
  await user.selectOptions(versatile2, "bard-versatile-performance-dance");
  assert.equal((versatile2 as HTMLSelectElement).value, "bard-versatile-performance-dance");
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.match(screen.getByText(/Bard slots/).textContent ?? "", /1st-level/);
  await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
  assert.ok(screen.getByRole("button", { name: "Learn Charm Person" }));
});

test("makes Druid selectable with prepared divine casting and Nature Bond", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "druid");
  assert.equal(screen.getByText("BAB").closest("article")?.querySelector("strong")?.textContent, "+0");
  assert.equal(screen.getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+2");
  assert.equal(screen.getByText("Will").closest("article")?.querySelector("strong")?.textContent, "+2");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "4" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Nature Sense"));
  assert.equal(screen.getByLabelText("Wild Shape remaining").textContent, "1/1 use remaining");
  await user.click(screen.getByRole("button", { name: "Spend 1 use" }));
  assert.equal(screen.getByLabelText("Wild Shape remaining").textContent, "0/1 use remaining");
  const natureBond = screen.getByLabelText(/Nature Bond/);
  const animalCompanion = screen.getByLabelText(/Animal Companion Choice/);
  const natureDomain = screen.getByLabelText(/Nature Domain/);
  assert.equal((animalCompanion as HTMLSelectElement).disabled, true);
  assert.equal((natureDomain as HTMLSelectElement).disabled, true);
  await user.selectOptions(natureBond, "druid-nature-bond-animal");
  assert.equal((natureBond as HTMLSelectElement).value, "druid-nature-bond-animal");
  assert.equal((animalCompanion as HTMLSelectElement).disabled, false);
  assert.equal((natureDomain as HTMLSelectElement).disabled, true);
  await user.selectOptions(animalCompanion, "ranger-animal-companion-wolf");
  assert.ok(screen.getByText(/bite 1d6 plus trip/));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "Refresh wild shape" }));
  assert.equal(screen.getByLabelText("Wild Shape remaining").textContent, "1/1 use remaining");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal(screen.getByLabelText("Wild Shape remaining").textContent, "0/1 use remaining");
  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.match(screen.getByText(/Druid slots/).textContent ?? "", /1st-level/);
});

test("makes Ranger selectable with persistent Core feature choices", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "ranger");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const favoredEnemy = screen.getByLabelText(/Favored Enemy 1/);
  const combatStyle = screen.getByLabelText(/Combat Style level 2/);
  const favoredTerrain = screen.getByLabelText(/Favored Terrain 1/);
  const huntersBond = screen.getByLabelText(/Hunter's Bond/);
  const animalCompanion = screen.getByLabelText(/Animal Companion Choice/);
  assert.equal((animalCompanion as HTMLSelectElement).disabled, true);
  const styleFeat1 = screen.getByLabelText(/Combat Style Feat 1/);
  const styleFeat2 = screen.getByLabelText(/Combat Style Feat 2/);
  await user.selectOptions(favoredEnemy, "ranger-enemy-dragon");
  await user.selectOptions(combatStyle, "ranger-combat-style-archery");
  assert.equal([...styleFeat1.options].some((option) => option.value === "ranger-style-feat-rapid-shot"), true);
  assert.equal([...styleFeat1.options].some((option) => option.value === "ranger-style-feat-two-weapon-fighting"), false);
  await user.selectOptions(styleFeat1, "ranger-style-feat-rapid-shot");
  await user.selectOptions(styleFeat2, "ranger-style-feat-manyshot");
  await user.selectOptions(favoredTerrain, "ranger-terrain-forest");
  await user.selectOptions(huntersBond, "ranger-hunters-bond-animal");
  assert.equal((animalCompanion as HTMLSelectElement).disabled, false);
  await user.selectOptions(animalCompanion, "ranger-animal-companion-wolf");
  assert.equal((favoredEnemy as HTMLSelectElement).value, "ranger-enemy-dragon");
  assert.equal((combatStyle as HTMLSelectElement).value, "ranger-combat-style-archery");
  assert.equal((favoredTerrain as HTMLSelectElement).value, "ranger-terrain-forest");
  assert.equal((huntersBond as HTMLSelectElement).value, "ranger-hunters-bond-animal");
  assert.equal((animalCompanion as HTMLSelectElement).value, "ranger-animal-companion-wolf");
  assert.ok(screen.getByText(/bite 1d6 plus trip/));
  assert.equal((styleFeat1 as HTMLSelectElement).value, "ranger-style-feat-rapid-shot");
  assert.equal(
    [...styleFeat2.options].find((option) => option.value === "ranger-style-feat-rapid-shot")?.disabled,
    true,
  );
  await user.selectOptions(combatStyle, "ranger-combat-style-two-weapon");
  assert.equal((styleFeat1 as HTMLSelectElement).value, "");
  assert.equal((styleFeat2 as HTMLSelectElement).value, "");
  assert.equal([...styleFeat1.options].some((option) => option.value === "ranger-style-feat-two-weapon-fighting"), true);
  await user.selectOptions(huntersBond, "ranger-hunters-bond-companions");
  assert.equal((animalCompanion as HTMLSelectElement).value, "");
  assert.equal((animalCompanion as HTMLSelectElement).disabled, true);
});

test("explains class-specific archetype availability", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const archetype = screen.getByLabelText("Archetype") as HTMLSelectElement;
  assert.equal(archetype.disabled, false);
  assert.equal([...archetype.options].filter((option) => option.value).length, 15);
  assert.match(screen.getByText(/class-specific archetypes available/).textContent ?? "", /class-specific archetypes available/);
  await user.selectOptions(screen.getByLabelText("Class"), "cleric");
  assert.equal(archetype.disabled, false);
  assert.equal([...archetype.options].filter((option) => option.value).length, 35);
  assert.match(screen.getByText(/class-specific archetypes available/).textContent ?? "", /class-specific archetypes available/);
  await user.selectOptions(screen.getByLabelText("Class"), "ranger");
  assert.equal(archetype.disabled, false);
  assert.ok(archetype.options.length > 1);
  assert.match(screen.getByText(/class-specific archetypes available/).textContent ?? "", /class-specific archetypes available/);
});

test("exposes the complete archetype catalogue for every supported base class", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const expected = { arcanist: 15, barbarian: 41, bard: 73, cleric: 35, druid: 75, fighter: 67, monk: 56, oracle: 26, paladin: 47, ranger: 62, rogue: 78, sorcerer: 13, wizard: 35 };
  const classSelect = screen.getByLabelText("Class");
  const archetype = screen.getByLabelText("Archetype") as HTMLSelectElement;
  for (const [classId, count] of Object.entries(expected)) {
    await user.selectOptions(classSelect, classId);
    assert.equal([...archetype.options].filter((option) => option.value).length, count, classId);
    const first = [...archetype.options].find((option) => option.value && !option.disabled);
    assert.ok(first);
    await user.selectOptions(archetype, first.value);
    assert.equal(archetype.value, first.value);
  }
  await user.click(screen.getByRole("button", { name: "Save" }));
  assert.ok(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").archetypeId);
});

test("stacks compatible archetypes and restores the complete stack", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-archer");
  const additional = screen.getByLabelText("Add compatible archetype") as HTMLSelectElement;
  const compatible = [...additional.options].find(option => option.value && !option.disabled);
  assert.ok(compatible);
  await user.selectOptions(additional, compatible.value);
  await user.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.deepEqual(saved.archetypeStacksByClass.fighter, ["fighter-archer", compatible.value]);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal(document.querySelectorAll(".selected-archetypes article").length, 2);
});

test("checks concentration and component restrictions in prepared and spontaneous spellbooks", async () => {
  const user = userEvent.setup();
  for (const [classId, ability, selection, total] of [
    ["wizard", "Intelligence", "Add", 12],
    ["sorcerer", "Charisma", "Learn", 11],
  ] as const) {
    const sheet = render(<Home />);
    try {
      await user.selectOptions(screen.getByLabelText("Class"), classId);
      fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
      fireEvent.change(screen.getByLabelText(`${ability} base score`), { target: { value: "16" } });
      await user.click(screen.getByRole("tab", { name: "Feats" }));
      await chooseFeat(user, "Human bonus feat", "Combat Casting");
      await user.click(screen.getByRole("tab", { name: "Spells" }));
      await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
      for (const name of ["Magic Missile", "Hold Portal"]) {
        const learn = screen.getByRole("button", { name: `${selection} ${name}` }) as HTMLButtonElement;
        assert.equal(learn.disabled, false, `${classId} can select ${name}`);
        await user.click(learn);
      }

      await user.click(screen.getByRole("tab", { name: "Actions" }));
      await user.selectOptions(screen.getByLabelText("Current grapple condition"), "pinned");
      await user.click(screen.getByRole("tab", { name: "Spells" }));
      await user.selectOptions(screen.getByLabelText("Spell level filter"), "1");
      const verbalSpell = screen.getByRole("button", { name: "Cast Hold Portal", exact: true }) as HTMLButtonElement;
      const somaticSpell = screen.getByRole("button", { name: "Cast Magic Missile", exact: true }) as HTMLButtonElement;
      assert.equal(verbalSpell.disabled, true);
      fireEvent.change(screen.getByLabelText("Grappler CMB"), { target: { value: "-2" } });
      assert.equal(verbalSpell.disabled, false, `${classId} can cast Hold Portal when pinned`);
      assert.equal(somaticSpell.disabled, true);
      const slots = screen.getByText(classId === "wizard" ? /Wizard slots:/ : /Sorcerer slots:/);
      const before = Number(slots.textContent?.match(/(\d+)(?:\/\d+)? 1st-level/)?.[1]);
      const oldRandom = Math.random;
      try {
        Math.random = () => 0;
        await user.click(verbalSpell);
        assert.match(screen.getByLabelText("Grapple concentration result").textContent ?? "", new RegExp(`concentration ${total} against DC 9.*Success`), classId);
        fireEvent.change(screen.getByLabelText("Grappler CMB"), { target: { value: "10" } });
        await user.click(verbalSpell);
        assert.match(screen.getByLabelText("Grapple concentration result").textContent ?? "", /DC 21.*Spell lost/);
        assert.equal(Number(slots.textContent?.match(/(\d+)\/\d+ 1st-level/)?.[1]), before - 2);
      } finally {
        Math.random = oldRandom;
      }
    } finally {
      sheet.unmount();
    }
  }
});

test("makes Wizard selectable with prepared arcane spells and class features", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getAllByText("Arcane Bond").length >= 2);
  assert.ok(screen.getAllByText("Arcane School").length >= 2);
  assert.ok(screen.getAllByText("Spellbook").length >= 1);
  assert.ok(screen.getByText("Scribe Scroll"));

  await user.click(screen.getByRole("tab", { name: "Spells" }));
  assert.match(screen.getByText(/Wizard slots/).textContent ?? "", /2 1st-level \(1 base \+ 1 Intelligence\)/);
  assert.ok(screen.getByRole("button", { name: "Add Magic Missile" }));
  assert.equal(screen.queryByLabelText("Arcane Reservoir points"), null);

  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Wizard Bonus Feat"));
});

test("guides Wizard school and opposition school choices", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "wizard");
  await user.click(screen.getByRole("tab", { name: "Features" }));

  const school = screen.getAllByText("Arcane School").at(-1)!.closest("label")?.querySelector("select");
  const firstOpposition = screen.getAllByText("First Opposition School").at(-1)!.closest("label")?.querySelector("select");
  const secondOpposition = screen.getAllByText("Second Opposition School").at(-1)!.closest("label")?.querySelector("select");
  assert.ok(school);
  assert.ok(firstOpposition);
  assert.ok(secondOpposition);
  assert.equal(firstOpposition.disabled, true);
  assert.equal(firstOpposition.options[0].text, "Choose an arcane school first");

  await user.selectOptions(school, "wizard-school-evocation");
  assert.ok(screen.getByText("Intense Spells"));
  assert.ok(screen.getByText("Force Missile"));
  assert.ok(screen.getByText("Elemental Wall"));
  assert.equal(firstOpposition.disabled, false);
  assert.equal([...firstOpposition.options].some((option) => option.value === "wizard-opposition-evocation"), false);

  await user.selectOptions(firstOpposition, "wizard-opposition-abjuration");
  assert.equal((secondOpposition.querySelector("option[value='wizard-opposition-abjuration']") as HTMLOptionElement).disabled, true);
  await user.selectOptions(secondOpposition, "wizard-opposition-conjuration");
  assert.equal(firstOpposition.value, "wizard-opposition-abjuration");
  assert.equal(secondOpposition.value, "wizard-opposition-conjuration");

  await user.selectOptions(school, "wizard-school-universalist");
  assert.ok(screen.getByText("Hand of the Apprentice"));
  assert.ok(screen.getByText("Metamagic Mastery"));
  assert.equal(firstOpposition.disabled, true);
  assert.equal(secondOpposition.disabled, true);
  assert.equal(firstOpposition.value, "");
  assert.equal(secondOpposition.value, "");
  assert.equal(firstOpposition.options[0].text, "Universalists have no opposition schools");
});

test("uses labelled icon tabs to show focused builder sections", async () => {
  const user = userEvent.setup();
  render(<Home />);
  assert.equal(screen.getByRole("tab", { name: "Basic info" }).getAttribute("aria-selected"), "true");
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  assert.ok(screen.getByText("Equipment and carried items"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.ok(screen.getByText("Core statistics"));
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Arcanist features"));
  assert.ok(screen.getByText("Configure class features"));
  await user.click(screen.getByRole("tab", { name: "Options" }));
  assert.ok(screen.getByText("Choose background traits"));
  assert.equal(screen.queryByText("Configure class features"), null);
});

test("supports arrow, Home, and End keyboard navigation across character tabs", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const basicInfo = screen.getByRole("tab", { name: "Basic info" });
  basicInfo.focus();
  await user.keyboard("{ArrowRight}");
  assert.equal(screen.getByRole("tab", { name: "Actions" }).getAttribute("aria-selected"), "true");
  assert.equal(document.activeElement, screen.getByRole("tab", { name: "Actions" }));
  await user.keyboard("{End}");
  assert.equal(screen.getByRole("tab", { name: "Options" }).getAttribute("aria-selected"), "true");
  await user.keyboard("{Home}");
  assert.equal(screen.getByRole("tab", { name: "Basic info" }).getAttribute("aria-selected"), "true");
  assert.equal(screen.getByRole("tabpanel").getAttribute("aria-labelledby"), "character-tab-overview");
});

test("tracks hit points and expires temporary combat effects by round", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const armorClass = screen.getByText("AC / touch / flat-footed").closest("div");
  assert.match(armorClass?.textContent ?? "", /10 \/ 10 \/ 10/);
  fireEvent.change(screen.getByLabelText("Current HP"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Temporary HP"), { target: { value: "5" } });
  fireEvent.change(screen.getByLabelText("Nonlethal damage"), { target: { value: "2" } });
  await user.type(screen.getByLabelText("Effect name"), "Shield");
  await user.selectOptions(screen.getByLabelText("Affects"), "armorClass");
  fireEvent.change(screen.getByLabelText("Rounds"), { target: { value: "2" } });
  await user.click(screen.getByRole("button", { name: "Add effect" }));
  assert.match(armorClass?.textContent ?? "", /11 \/ 11 \/ 11/);
  await user.click(screen.getByRole("button", { name: "Next round" }));
  assert.ok(screen.getByText(/1 round$/));
  await user.click(screen.getByRole("button", { name: "Next round" }));
  assert.match(armorClass?.textContent ?? "", /10 \/ 10 \/ 10/);
  await user.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(saved.currentHitPoints, 3);
  assert.equal(saved.temporaryHitPoints, 5);
  assert.equal(saved.nonlethalDamage, 2);
});

test("uses equipped attacks and quick hit point controls during combat", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "longsword");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const rollLongsword = screen.getByRole("button", { name: "Roll Longsword attack" });
  assert.match(rollLongsword.closest("article")?.textContent ?? "", /Attack -4 · Damage 1d8/);
  fireEvent.change(screen.getByLabelText("Target Armor Class"), { target: { value: "15" } });
  const originalRandom = Math.random;
  Math.random = () => 0.999;
  try {
    await user.click(rollLongsword);
  } finally {
    Math.random = originalRandom;
  }
  assert.ok(screen.getByLabelText("Longsword attack total"));
  assert.match(screen.getByLabelText("Longsword attack total").closest("li")?.textContent ?? "", /(Hit|Miss|Critical threat) against AC 15/);
  assert.match(screen.getByLabelText("Longsword critical confirmation total").closest("li")?.textContent ?? "", /Critical confirmed.*AC 15/);
  await user.click(screen.getByRole("button", { name: "Roll Longsword damage" }));
  assert.ok(screen.getByLabelText("Longsword damage total"));
  await user.click(screen.getByRole("button", { name: "Initiative roll, modifier +0" }));
  assert.ok(screen.getByLabelText("Initiative total"));
  await user.selectOptions(screen.getByLabelText("Skill to roll"), "Perception");
  await user.click(screen.getByRole("button", { name: "Roll selected skill" }));
  assert.ok(screen.getByLabelText("Perception total"));
  fireEvent.change(screen.getByLabelText("Custom dice count"), { target: { value: "2" } });
  await user.selectOptions(screen.getByLabelText("Custom die sides"), "6");
  fireEvent.change(screen.getByLabelText("Custom roll modifier"), { target: { value: "3" } });
  await user.click(screen.getByRole("button", { name: "Roll custom dice" }));
  assert.match(screen.getByLabelText("Custom roll total").closest("li")?.textContent ?? "", /2d6.*3/);
  assert.equal(screen.getAllByRole("listitem").filter(item => item.closest(".roll-history")).length, 6);
  await user.click(screen.getByRole("button", { name: "Clear rolls" }));
  assert.ok(screen.getByText("Your latest 20 rolls will appear here."));
  fireEvent.change(screen.getByLabelText("Current HP"), { target: { value: "5" } });
  fireEvent.change(screen.getByLabelText("Temporary HP"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Hit point adjustment"), { target: { value: "4" } });
  await user.click(screen.getByRole("button", { name: "Take 4 damage" }));
  assert.equal((screen.getByLabelText("Temporary HP") as HTMLInputElement).value, "0");
  assert.equal((screen.getByLabelText("Current HP") as HTMLInputElement).value, "4");
  await user.click(screen.getByRole("button", { name: "Heal 4 HP" }));
  assert.equal((screen.getByLabelText("Current HP") as HTMLInputElement).value, "6");
});

test("selects, applies, and persists traits from different categories", async () => {
  render(<Home />);
  await userEvent.click(screen.getByRole("tab", { name: "Options" }));
  await userEvent.selectOptions(screen.getByLabelText("Trait 1"), "reactionary");
  await userEvent.selectOptions(screen.getByLabelText("Trait 2"), "caretaker");
  await userEvent.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(screen.getByText("Core statistics").closest("article")?.textContent ?? "", /Initiative\+2/);
  await userEvent.click(screen.getByRole("tab", { name: "Skills" }));
  assert.ok(screen.getByText("Heal").closest("label")?.textContent?.includes("Class skill"));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  assert.deepEqual(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").selectedTraitIds, ["reactionary", "caretaker"]);
});

test("Framed grants a campaign class skill, never doubles a trait bonus, and persists", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await tab("Skills");
  const spellcraft = () => screen.getByLabelText("Spellcraft ranks").closest("label")!;
  fireEvent.change(screen.getByLabelText("Spellcraft ranks"), { target: { value: "1" } });
  const spellcraftTotal = () => Number(spellcraft().querySelector(".skill-total strong")?.firstChild?.textContent?.replace("−", "-"));
  const baseline = spellcraftTotal();
  assert.equal(within(spellcraft()).queryByText("Class skill"), null);

  await tab("Options");
  await user.selectOptions(screen.getByLabelText("Trait 1"), "framed-dropout");
  assert.ok(screen.getByRole("link", { name: /2016 Pathfinder RPG revision/ }));
  const second = screen.getByLabelText("Trait 2");
  assert.equal((within(second).getByRole("option", { name: "Framed (Family Honor) (Campaign)" }) as HTMLOptionElement).disabled, true);
  await user.selectOptions(second, "classically-schooled");
  await tab("Skills");
  assert.equal(spellcraftTotal(), baseline + 4);
  await user.click(screen.getByRole("button", { name: "Save" }));
  assert.deepEqual(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").selectedTraitIds,
    ["framed-dropout", "classically-schooled"]);

  await tab("Options");
  await user.selectOptions(screen.getByLabelText("Trait 1"), "framed-family-honor");
  await user.selectOptions(screen.getByLabelText("Trait 2"), "");
  await tab("Skills");
  assert.equal(spellcraftTotal(), baseline);
  assert.ok(within(screen.getByLabelText("Bluff ranks").closest("label")!).getByText("Class skill"));
  await user.click(screen.getByRole("button", { name: "Load" }));
  await tab("Options");
  assert.equal((screen.getByLabelText("Trait 1") as HTMLSelectElement).value, "framed-dropout");
});

test("Framed Dropout gives an Arcanist only the Spellcraft trait bonus", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  await user.selectOptions(screen.getByLabelText("Class"), "arcanist");
  await tab("Skills");
  const spellcraft = () => screen.getByLabelText("Spellcraft ranks").closest("label")!;
  const total = () => Number(spellcraft().querySelector(".skill-total strong")?.firstChild?.textContent?.replace("−", "-"));
  fireEvent.change(screen.getByLabelText("Spellcraft ranks"), { target: { value: "1" } });
  assert.ok(within(spellcraft()).getByText("Class skill"));
  const baseline = total();
  await tab("Options");
  await user.selectOptions(screen.getByLabelText("Trait 1"), "framed-dropout");
  await tab("Skills");
  assert.equal(total(), baseline + 1);
});

test("applies the expanded social trait skill bonuses", async () => {
  render(<Home />);
  await userEvent.click(screen.getByRole("tab", { name: "Options" }));
  await userEvent.selectOptions(screen.getByLabelText("Trait 1"), "poverty-stricken");
  await userEvent.click(screen.getByRole("tab", { name: "Skills" }));
  const survival = screen.getByText("Survival").closest("label");
  assert.ok(survival?.textContent?.includes("+1"));
  assert.ok(survival?.textContent?.includes("Class skill"));
});

test("lists conditional trait modifiers without applying them as permanent saves", async () => {
  render(<Home />);
  await userEvent.click(screen.getByRole("tab", { name: "Options" }));
  await userEvent.selectOptions(screen.getByLabelText("Trait 1"), "courageous");
  await userEvent.selectOptions(screen.getByLabelText("Trait 2"), "birthmark");
  await userEvent.click(screen.getByRole("tab", { name: "Actions" }));
  const modifiers = screen.getByText("Conditional modifiers").closest("section");
  assert.match(modifiers?.textContent ?? "", /\+2 Saving throwsagainst fear effects · Courageous/);
  assert.match(modifiers?.textContent ?? "", /Divine focusthe birthmark can serve as a divine focus · Birthmark/);
  await userEvent.click(screen.getByRole("tab", { name: "Basic info" }));
  assert.equal(within(screen.getByRole("tabpanel", { name: "Basic info" }).querySelector(".sheet-grid")!).getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+0");
});

test("selects and persists a trait-specific granted class skill", async () => {
  render(<Home />);
  await userEvent.click(screen.getByRole("tab", { name: "Options" }));
  await userEvent.selectOptions(screen.getByLabelText("Trait 1"), "mathematical-prodigy");
  await userEvent.selectOptions(screen.getByLabelText("Granted class skill"), "Knowledge (engineering)");
  await userEvent.click(screen.getByRole("tab", { name: "Skills" }));
  assert.ok(screen.getByText("Knowledge (engineering)").closest("label")?.textContent?.includes("Class skill"));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.deepEqual(saved.selectedTraitChoices, { "mathematical-prodigy": "Knowledge (engineering)" });
});

test("selects, displays, and persists a trait-specific spell modifier", async () => {
  render(<Home />);
  await userEvent.click(screen.getByRole("tab", { name: "Options" }));
  await userEvent.selectOptions(screen.getByLabelText("Trait 1"), "gifted-adept");
  await userEvent.selectOptions(screen.getByLabelText("Affected spell"), "mage-hand");
  await userEvent.click(screen.getByRole("tab", { name: "Spells" }));
  await userEvent.type(screen.getByLabelText("Search spells"), "Mage Hand");
  assert.ok(screen.getByText("Mage Hand").closest("article")?.textContent?.includes("trait: +1 caster level"));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.deepEqual(saved.selectedTraitChoices, { "gifted-adept": "mage-hand" });
});

test("clears a trait spell choice when the character changes to an ineligible class", async () => {
  render(<Home />);
  await userEvent.click(screen.getByRole("tab", { name: "Options" }));
  await userEvent.selectOptions(screen.getByLabelText("Trait 1"), "gifted-adept");
  await userEvent.selectOptions(screen.getByLabelText("Affected spell"), "mage-hand");
  await userEvent.selectOptions(screen.getByLabelText("Class"), "barbarian");
  assert.equal((screen.getByLabelText("Affected spell") as HTMLSelectElement).value, "");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  const saved = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.deepEqual(saved.selectedTraitChoices, {});
});

test("tracks persistent equipment, encumbrance, currency, and equipped armor", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  const catalogue = screen.getByLabelText("Equipment catalogue");
  assert.equal((catalogue as HTMLSelectElement).options.length, coreEquipment.items.length + 1);
  await user.type(screen.getByLabelText("Find equipment"), "spyglass");
  assert.equal((catalogue as HTMLSelectElement).options.length, 2);
  assert.equal((catalogue as HTMLSelectElement).options[1].value, "spyglass");
  await user.clear(screen.getByLabelText("Find equipment"));
  await user.selectOptions(catalogue, "longbow");
  assert.ok(screen.getByText(/Critical .* Range 100 ft\./));
  await user.click(screen.getByRole("button", { name: "Remove" }));
  await user.selectOptions(catalogue, "chain-shirt");
  assert.ok(screen.getByText((content) => content.includes("25 lb. carried") && content.includes("light load")));
  await user.click(screen.getByLabelText("Equipped"));
  fireEvent.change(screen.getByLabelText("GP"), { target: { value: "125" } });
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(screen.getByText("AC / touch / flat-footed").closest("div")?.textContent ?? "", /14 \/ 10 \/ 14/);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.click(screen.getByRole("button", { name: "Remove" }));
  fireEvent.change(screen.getByLabelText("GP"), { target: { value: "0" } });
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getByLabelText("GP") as HTMLInputElement).value, "125");
  assert.equal((screen.getByLabelText("Equipped") as HTMLInputElement).checked, true);
  assert.ok(screen.getByText((content) => content.includes("25 lb. carried") && content.includes("light load")));
});

test("applies, prices, and restores magic equipment without stacking like bonuses", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  const catalogue = screen.getByLabelText("Equipment catalogue");
  await user.selectOptions(catalogue, "longsword");
  await user.selectOptions(screen.getByLabelText("Longsword enhancement"), "2");
  assert.match(screen.getByText("Longsword +2").closest("article")?.textContent ?? "", /8315 gp/);
  assert.match(screen.getByText("Longsword +2").closest("article")?.textContent ?? "", /Attack -2 .* Damage 1d8 \+2/);

  await user.selectOptions(catalogue, "chain-shirt");
  await user.selectOptions(screen.getByLabelText("Chain shirt enhancement"), "2");
  await user.click(screen.getAllByLabelText("Equipped")[1]);
  for (const itemId of ["ring-protection-1", "ring-protection-2", "cloak-resistance-1", "cloak-resistance-3"]) {
    await user.selectOptions(catalogue, itemId);
    await user.click(screen.getAllByLabelText("Equipped").at(-1)!);
  }

  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(screen.getByText("AC / touch / flat-footed").closest("div")?.textContent ?? "", /18 \/ 12 \/ 18/);
  await user.click(screen.getByRole("tab", { name: "Basic info" }));
  const overview = within(screen.getByRole("tabpanel", { name: "Basic info" }).querySelector(".sheet-grid")!);
  assert.equal(overview.getByText("Fortitude").closest("article")?.querySelector("strong")?.textContent, "+3");
  assert.equal(overview.getByText("Reflex").closest("article")?.querySelector("strong")?.textContent, "+3");
  assert.equal(overview.getByText("Will").closest("article")?.querySelector("strong")?.textContent, "+5");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Longsword enhancement"), "0");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getByLabelText("Longsword enhancement") as HTMLSelectElement).value, "2");
});

test("uses the stricter armor or load penalty for AC and physical skills", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const combatAC = () => screen.getByText("AC / touch / flat-footed", { exact: true }).nextElementSibling?.textContent;
  const skillTotal = (name: string) =>
    screen.getByLabelText(`${name} ranks`).closest("label")?.querySelector(".skill-total strong")?.firstChild?.textContent;
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "14" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await openTab("Storage");
  const catalogue = screen.getByLabelText("Equipment catalogue");
  for (const [itemId, name] of [["chainmail", "Chainmail"], ["heavy-wooden-shield", "Heavy wooden shield"]]) {
    await user.selectOptions(catalogue, itemId);
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    await user.click(checkbox);
  }
  await openTab("Actions");
  assert.equal(combatAC(), "20 / 12 / 18");
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /penalty -7/);
  await openTab("Skills");
  assert.equal(skillTotal("Acrobatics"), "-3");
  assert.equal(skillTotal("Climb"), "-5");
  assert.equal(skillTotal("Perception"), "+0");

  await openTab("Storage");
  await user.selectOptions(screen.getByLabelText("Chainmail enhancement"), "1");
  await user.selectOptions(screen.getByLabelText("Heavy wooden shield enhancement"), "1");
  await openTab("Actions");
  assert.equal(combatAC(), "22 / 12 / 20");
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /penalty -5/);

  await openTab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "tent");
  fireEvent.change(screen.getByLabelText("Tent quantity"), { target: { value: "4" } });
  await openTab("Actions");
  assert.equal(combatAC(), "21 / 11 / 20");
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /penalty -6/);
  assert.ok(screen.getByRole("option", { name: "Acrobatics (-2)" }));
});

test("uses the active Fighter Armor Training rank for armor penalties and speed", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const defense = (name: string) => screen.getByText(name, { exact: true }).nextElementSibling?.textContent;
  const level = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  const addArmor = async (id: string, name: string) => {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    await user.click(checkbox);
  };
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  level("3");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await openTab("Storage");
  await addArmor("chainmail", "Chainmail");
  await addArmor("heavy-wooden-shield", "Heavy wooden shield");
  await openTab("Actions");
  assert.equal(defense("AC / touch / flat-footed"), "21 / 13 / 18");
  assert.equal(defense("Land speed"), "30 ft.");
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /penalty -6/);

  await openTab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "tent");
  fireEvent.change(screen.getByLabelText("Tent quantity"), { target: { value: "3" } });
  await openTab("Actions");
  assert.equal(defense("Land speed"), "20 ft.");
  assert.match(screen.getByLabelText("Land speed calculation").textContent ?? "", /medium load/);

  await openTab("Storage");
  const tent = screen.getByLabelText("Tent quantity").closest("article");
  const remove = tent?.querySelector("button");
  assert.ok(remove);
  await user.click(remove);
  await addArmor("full-plate", "Full plate");
  await openTab("Actions");
  assert.equal(defense("Land speed"), "20 ft.");
  await openTab("Basic info");
  level("7");
  await openTab("Actions");
  assert.equal(defense("AC / touch / flat-footed"), "24 / 13 / 21");
  assert.equal(defense("Land speed"), "30 ft.");
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /penalty -6/);

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-archer");
  await openTab("Actions");
  assert.equal(defense("AC / touch / flat-footed"), "22 / 11 / 21");
  assert.equal(defense("Land speed"), "20 ft.");
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /penalty -8/);
});

test("applies the equipped armor and shield penalties until a class or feat grants proficiency", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const addItem = async (id: string, name: string) => {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    await user.click(checkbox);
  };
  const daggerAttack = () => screen.getByRole("button", { name: "Roll Dagger attack" }).closest("article")?.textContent ?? "";
  const armorLimits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "arcanist");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await openTab("Storage");
  await addItem("dagger", "Dagger");
  await addItem("chain-shirt", "Chain shirt");
  await addItem("tower-shield", "Tower shield");
  assert.match(screen.getByLabelText("Dagger quantity").closest("article")?.textContent ?? "", /Attack -10 /);
  await openTab("Actions");
  assert.match(daggerAttack(), /Attack -10 /);
  assert.match(armorLimits(), /Armor check penalty -12.*Equipment attack penalty -14/);

  await openTab("Feats");
  await chooseFeat(user, "Feat 1", "Armor Proficiency (Light)");
  await openTab("Actions");
  assert.match(daggerAttack(), /Attack -8 /);
  assert.match(armorLimits(), /Armor check penalty -12.*Equipment attack penalty -12/);

  await openTab("Storage");
  await user.selectOptions(screen.getByLabelText("Tower shield enhancement"), "1");
  await openTab("Actions");
  assert.match(daggerAttack(), /Attack -7 /);
  assert.match(armorLimits(), /Armor check penalty -11.*Equipment attack penalty -11/);

  await openTab("Basic info");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "2" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "fighter");
  await openTab("Actions");
  assert.match(daggerAttack(), /Attack \+3 /);
  assert.match(armorLimits(), /Armor check penalty -11.*Equipment attack penalty -2/);
});

test("applies proficiency losses from an equipped Ecclesitheurge's class archetype", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  await user.selectOptions(screen.getByLabelText("Class"), "cleric");
  await openTab("Storage");
  for (const [id, name] of [["chain-shirt", "Chain shirt"], ["heavy-wooden-shield", "Heavy wooden shield"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const equipped = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(equipped);
    await user.click(equipped);
  }
  await openTab("Actions");
  assert.doesNotMatch(screen.getByLabelText("Armor and load limits").textContent ?? "", /Equipment attack penalty/);

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "cleric-ecclesitheurge");
  await openTab("Actions");
  await waitFor(() => assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /Equipment attack penalty -4/));
});

test("updates equipped attack penalties for fighter archetypes with different proficiencies", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const expectPenalty = async (penalty: number) => {
    await openTab("Actions");
    await waitFor(() => assert.ok(screen.getByLabelText("Armor and load limits").textContent?.includes(`Equipment attack penalty ${penalty}.`)));
  };
  const selectArchetype = async (id: string) => {
    await openTab("Basic info");
    await user.selectOptions(screen.getByLabelText("Archetype"), id);
  };
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await openTab("Storage");
  for (const [id, name] of [["chainmail", "Chainmail"], ["tower-shield", "Tower shield"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const equipped = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(equipped);
    await user.click(equipped);
  }
  await expectPenalty(-2);

  await selectArchetype("fighter-cad");
  await expectPenalty(-17);
  await openTab("Storage");
  const rules = screen.getByRole("region", { name: "Archetype equipment rules" });
  assert.match(rules.textContent ?? "", /Loses proficiency.*Medium armor, Heavy armor.*Loses proficiency.*Tower shields/);

  await selectArchetype("fighter-gloomblade");
  await expectPenalty(-12);

  await selectArchetype("fighter-warlord");
  await expectPenalty(-17);
});

test("resolves different shield and armor proficiencies for Cavalier and Cleric archetypes", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  const equip = async (id: string, name: string) => {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    await user.click(checkbox);
  };
  const selectArchetype = async (id: string) => {
    await openTab("Basic info");
    await user.selectOptions(screen.getByLabelText("Archetype"), id);
    await openTab("Actions");
  };

  await user.selectOptions(screen.getByLabelText("Class"), "cavalier");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await openTab("Storage");
  await equip("chainmail", "Chainmail");
  await equip("heavy-wooden-shield", "Heavy wooden shield");
  await openTab("Actions");
  assert.doesNotMatch(limits(), /Equipment attack penalty/);
  await selectArchetype("cavalier-daring-champion");
  assert.match(limits(), /Equipment attack penalty -2\./);
  await openTab("Storage");
  const heavyShield = screen.getByLabelText("Heavy wooden shield quantity").closest("article")?.querySelector("input[type=checkbox]");
  assert.ok(heavyShield);
  await user.click(heavyShield);
  await equip("buckler", "Buckler");
  await openTab("Actions");
  assert.doesNotMatch(limits(), /Equipment attack penalty/);

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Class"), "cleric");
  await selectArchetype("cleric-sacred-attendant");
  assert.match(limits(), /Equipment attack penalty -5\./);
  await selectArchetype("cleric-evangelist");
  assert.match(limits(), /Equipment attack penalty -6\./);
});

test("applies Paladin and Warpriest archetype proficiencies to equipped heavy armor and tower shields", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  const equip = async (id: string, name: string) => {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    await user.click(checkbox);
  };
  await user.selectOptions(screen.getByLabelText("Class"), "paladin");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await tab("Storage");
  await equip("full-plate", "Full plate");
  await equip("tower-shield", "Tower shield");
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -12\./);

  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "paladin-virtuous-bravo");
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -18\./);

  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Class"), "warpriest");
  await user.selectOptions(screen.getByLabelText("Archetype"), "warpriest-sixth-wing-bulwark");
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -2\./);
});

test("grants Deep Marshal armor proficiency at the published Magus levels", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  const setLevel = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  const equip = async (id: string, name: string) => {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    await user.click(checkbox);
  };
  await user.selectOptions(screen.getByLabelText("Class"), "magus");
  await user.selectOptions(screen.getByLabelText("Archetype"), "magus-deep-marshal");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await tab("Storage");
  await equip("chainmail", "Chainmail");
  await equip("heavy-wooden-shield", "Heavy wooden shield");
  await tab("Actions");
  assert.doesNotMatch(limits(), /Equipment attack penalty/);

  await tab("Storage");
  await equip("full-plate", "Full plate");
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -6\./);
  await tab("Basic info");
  setLevel("9");
  await tab("Actions");
  assert.doesNotMatch(limits(), /Equipment attack penalty/);

  await tab("Basic info");
  setLevel("13");
  await user.selectOptions(screen.getByLabelText("Archetype"), "magus-sigilus");
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -8\./);
});

test("adds equipped armor and the highest enhanced shield bonus to AC", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const gearToggle = (name: string) => {
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    return checkbox;
  };
  const expectArmorClass = (expected: string) => assert.equal(screen.getByText("AC / touch / flat-footed", { exact: true }).nextElementSibling?.textContent, expected);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "10" } });
  await tab("Storage");
  for (const [id, name] of [["chainmail", "Chainmail"], ["tower-shield", "Tower shield"], ["heavy-wooden-shield", "Heavy wooden shield"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    await user.click(gearToggle(name));
  }
  await tab("Actions");
  expectArmorClass("20 / 10 / 20");

  await tab("Storage");
  await user.selectOptions(screen.getByLabelText("Heavy wooden shield enhancement"), "3");
  await tab("Actions");
  expectArmorClass("21 / 10 / 21");
  await tab("Storage");
  await user.click(gearToggle("Heavy wooden shield"));
  await tab("Actions");
  expectArmorClass("20 / 10 / 20");
});

test("applies armor and shield proficiency losses from Sea Reaver and Velvet Blade", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  await tab("Storage");
  for (const [id, name] of [["chainmail", "Chainmail"], ["heavy-wooden-shield", "Heavy wooden shield"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const checkbox = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(checkbox);
    await user.click(checkbox);
  }
  await tab("Actions");
  assert.doesNotMatch(limits(), /Equipment attack penalty/);

  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-sea-reaver");
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -5\./);

  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Class"), "slayer");
  await user.selectOptions(screen.getByLabelText("Archetype"), "slayer-velvet-blade");
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -7\./);
});

test("uses a Wildborn's individual armor proficiency without granting its armor category", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  const equipArmor = async (id: string, name: string) => {
    await tab("Storage");
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const armor = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(armor);
    await user.click(armor);
    await tab("Actions");
  };
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-wildborn");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });

  await equipArmor("hide-armor", "Hide armor");
  assert.match(limits(), /Armor check penalty -3\./);
  assert.doesNotMatch(limits(), /Equipment attack penalty/);

  await equipArmor("chainmail", "Chainmail");
  assert.match(limits(), /Equipment attack penalty -5\./);
  await equipArmor("studded-leather", "Studded leather");
  assert.match(limits(), /Equipment attack penalty -1\./);
});

test("uses Kineticist class levels for a Kinetic Knight's armor and shield proficiency", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "kineticist");
  await user.selectOptions(screen.getByLabelText("Archetype"), "kineticist-kinetic-knight");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "wizard");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "2" } });

  await tab("Storage");
  for (const [id, name] of [["full-plate", "Full plate"], ["heavy-wooden-shield", "Heavy wooden shield"]]) {
    await user.selectOptions(screen.getByLabelText("Equipment catalogue"), id);
    const gear = screen.getByLabelText(`${name} quantity`).closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(gear);
    await user.click(gear);
  }
  assert.match(screen.getByRole("region", { name: "Archetype equipment rules" }).textContent ?? "", /From class level 2/);
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -8\./);

  await tab("Basic info");
  fireEvent.change(screen.getByLabelText("Additional class levels"), { target: { value: "1" } });
  await tab("Actions");
  assert.doesNotMatch(limits(), /Equipment attack penalty/);
});

test("new and existing ancestries unlock the matching archetypes and apply the new racial traits", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const select = (name: string, value: string) => user.selectOptions(screen.getByLabelText(name, { exact: true }), value);
  const option = (name: string) => screen.getByRole("option", { name, exact: true }) as HTMLOptionElement;
  const skillTotal = (name: string) => screen.getByLabelText(`${name} ranks`).closest("label")?.querySelector(".skill-total strong")?.textContent ?? "";
  await select("Class", "alchemist");
  assert.equal(option("Fire Bomber").disabled, true);
  await select("Ancestry", "goblin");
  assert.equal(option("Fire Bomber").disabled, false);
  assert.equal(option("Alchemical Trapper").disabled, true);
  await select("Archetype", "alchemist-fire-bomber");
  await tab("Skills");
  assert.match(skillTotal("Ride"), /^\+6\b/);
  assert.match(skillTotal("Stealth"), /^\+10\b/);
  await select("Ancestry", "kobold");
  assert.equal(option("Fire Bomber").disabled, true);
  assert.equal(option("Alchemical Trapper").disabled, false);
  await select("Class", "monk");
  await select("Ancestry", "vanara");
  assert.equal(option("Treetop Monk").disabled, false);
  assert.equal(option("Student of Stone").disabled, true);
  assert.match(skillTotal("Climb"), /^\+8\b/);
  await select("Ancestry", "oread");
  assert.equal(option("Treetop Monk").disabled, true);
  assert.equal(option("Student of Stone").disabled, false);
  await tab("Actions");
  assert.ok(screen.getByText("Acid resistance 5", { exact: true }));
  assert.ok(screen.getByText("Darkvision 60 ft.", { exact: true }));
  await select("Ancestry", "hobgoblin");
  assert.equal(option("Ironskin Monk").disabled, false);
});

test("Catfolk unlock ancestry archetypes and use Cat's Luck before a Reflex save", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const select = (name: string, value: string) => user.selectOptions(screen.getByLabelText(name, { exact: true }), value);
  const option = (name: string) => screen.getByRole("option", { name, exact: true }) as HTMLOptionElement;
  await select("Class", "rogue");
  assert.equal(option("Cat Burglar").disabled, true);
  await select("Ancestry", "catfolk");
  assert.equal(option("Cat Burglar").disabled, false);
  await select("Class", "monk");
  assert.equal(option("Nimble Guardian").disabled, false);

  await tab("Actions");
  assert.ok(screen.getByText("Low-Light Vision", { exact: true }));
  assert.match(screen.getByText("Speed when charging, running, or withdrawing").parentElement?.textContent ?? "", /40 ft\./);
  const luck = () => screen.getByRole("button", { name: "Roll Reflex with Cat's Luck" }) as HTMLButtonElement;
  const originalRandom = Math.random;
  const dice = [0, 0.95];
  try {
    Math.random = () => dice.shift() ?? 0.5;
    fireEvent.click(luck());
  } finally {
    Math.random = originalRandom;
  }
  assert.equal(luck().disabled, true);
  assert.ok(screen.getByText(/2d20, keep the higher/));
  assert.ok(screen.getByText(/Natural 20/i));
  await user.click(screen.getByRole("button", { name: "Save", exact: true }));
  assert.equal(JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}").catsLuckUsed, true);
  await user.click(screen.getByRole("button", { name: "Refresh Cat's Luck" }));
  await user.click(screen.getByRole("button", { name: "Load", exact: true }));
  assert.equal(luck().disabled, true);
  await user.click(screen.getByRole("button", { name: "Refresh Cat's Luck" }));
  assert.equal(luck().disabled, false);
  await select("Ancestry", "human");
  assert.equal(option("Nimble Guardian").disabled, true);
  assert.equal(screen.queryByRole("button", { name: "Roll Reflex with Cat's Luck" }), null);
});

test("Nimble Guardian spends Defensive Aid and applies action timing and Defensive Mastery", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const set = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  await user.selectOptions(input("Class"), "monk");
  await user.selectOptions(input("Ancestry"), "catfolk");
  await user.selectOptions(input("Archetype"), "monk-nimble-guardian");
  set("Wisdom base score", "16");
  set("Level", "2");
  await tab("Actions");
  assert.ok(screen.getByText(/^2 uses left today/));
  set("Level", "5");
  assert.ok(screen.getByText(/^5 uses left today/));
  const aid = () => button("Use Defensive Aid and roll");
  set("Ally name", "Ilya");
  assert.equal(aid().disabled, true);
  await user.click(input("Ally is adjacent"));
  set("Enemy attack modifier", "1");
  set("Ally AC before aid", "10");
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await user.click(aid());
    assert.match(screen.getByLabelText("Defensive Aid attack total").closest("li")?.textContent ?? "", /AC 14.*misses Ilya/);
    assert.ok(screen.getByText(/^4 uses left today/));
    assert.equal(aid().disabled, true);
    await user.click(button("Next round"));
    await user.click(input("Outside your turn"));
    assert.equal(aid().disabled, true);
    await user.click(button("Next round"));
    await user.selectOptions(input("Incoming threat"), "reflex");
    set("Reflex save DC against the ally", "14");
    set("Damage on a successful save", "9");
    await user.click(aid());
    assert.match(screen.getByLabelText("Defensive Aid Reflex save total").closest("li")?.textContent ?? "", /Ilya succeeds/);
    assert.ok(screen.getByText("Ilya succeeded and would take 9 damage."));
    await user.click(button("Negate damage with Defensive Mastery (1 ki)"));
    assert.equal(screen.getByLabelText("Defensive Mastery total").textContent, "0");
    assert.ok(screen.getByText("Defensive Mastery negates 9 damage to Ilya."));
    assert.equal(aid().disabled, true);
  } finally {
    Math.random = originalRandom;
  }
  await user.click(button("Save"));
  const state = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(state.classResourceUsesByClass.monk.defensiveAid, 2);
  assert.equal(state.classResourceUsesByClass.monk.kiPool, 1);
  await tab("Storage");
  await user.selectOptions(input("Equipment catalogue"), "breastplate");
  const equipped = input("Breastplate quantity").closest("article")?.querySelector("input[type=checkbox]");
  assert.ok(equipped);
  await user.click(equipped);
  await tab("Actions");
  assert.ok(screen.getByText("Defensive Aid requires light armor or no armor."));
  assert.equal(aid().disabled, true);
});

test("Nimble Guardian regains Evasion and resolves Reflex half-damage with Cat's Luck", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const change = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  await user.selectOptions(input("Class"), "monk");
  await user.selectOptions(input("Ancestry"), "catfolk");
  await user.selectOptions(input("Archetype"), "monk-nimble-guardian");
  change("Level", "8");
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  const roll = () => screen.getByRole("button", { name: "Resolve Reflex half-damage" });
  assert.equal(screen.queryByRole("button", { name: "Resolve Reflex half-damage" }), null);
  change("Level", "9");
  assert.ok(screen.getByText("Evasion", { exact: true, selector: "strong" }));
  change("Current HP", "30");
  change("Hit point adjustment", "10");
  change("Incoming Reflex DC", "20");
  await user.click(input("Use Cat's Luck on this save"));
  const originalRandom = Math.random;
  const dice = [0, 0.95];
  try {
    Math.random = () => dice.shift() ?? 0;
    fireEvent.click(roll());
    assert.equal(input("Current HP").value, "30");
    assert.ok(screen.getByText(/Evasion avoids all damage/));
    assert.equal(screen.queryByLabelText("Use Cat's Luck on this save"), null);
    fireEvent.click(roll());
    assert.equal(input("Current HP").value, "20");
  } finally {
    Math.random = originalRandom;
  }
});

test("Guardian Feline applies forms by Monk level and persists the ki cost and timer", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const select = (name: string, value: string) => user.selectOptions(input(name), value);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name, exact: true }));
  await select("Class", "monk");
  await select("Ancestry", "catfolk");
  await select("Archetype", "monk-nimble-guardian");
  fireEvent.change(input("Level"), { target: { value: "7" } });
  await tab("Storage");
  await select("Equipment catalogue", "club");
  const club = input("Club quantity").closest("article")?.querySelector("input[type=checkbox]");
  assert.ok(club);
  await user.click(club);
  await tab("Actions");
  assert.ok(button("Roll Club attack"));
  assert.equal(screen.queryByRole("option", { name: "Krenshar" }), null);
  const transform = () => button("Assume feline form (2 ki, standard)");
  const revert = () => button("Return to Catfolk form (standard)");
  await select("Feline form", "margay");
  await user.click(transform());
  assert.ok(screen.getByText("Margay cat (tiny animal)", { exact: true }));
  assert.equal(input("Climb speed").textContent, "20 ft.");
  assert.equal(screen.queryByRole("button", { name: "Roll Club attack" }), null);
  assert.equal(button("Roll Feline bite attack").disabled, true);
  fireEvent.change(input("Target distance in feet"), { target: { value: "0" } });
  assert.equal(button("Roll Feline bite attack").disabled, false);
  assert.equal(revert().disabled, true);
  await user.click(button("Next round"));
  assert.ok(screen.getByText("Margay cat form, 599 rounds remaining."));
  await user.click(button("Save"));
  const state = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
  assert.equal(state.classResourceUsesByClass.monk.kiPool, 2);
  assert.equal(state.activeEffects.find(({ id }: { id: string }) => id === "guardian-feline-margay").roundsRemaining, 599);
  await user.click(revert());
  assert.ok(button("Roll Club attack"));
  assert.equal(transform().disabled, true);
  await user.click(button("Load"));
  assert.ok(screen.getByText("Margay cat form, 599 rounds remaining."));
  await user.click(button("Next round"));
  await user.click(revert());
  fireEvent.change(input("Level"), { target: { value: "9" } });
  await user.click(button("Next round"));
  await select("Feline form", "krenshar");
  await user.click(transform());
  assert.ok(screen.getByText("Krenshar (medium magical beast)", { exact: true }));
  assert.ok(screen.getByText("Darkvision 60 ft.", { exact: true }));
  assert.ok(screen.getByText("Strength +4, Dexterity +0, natural armor +4.", { exact: true }));
});

test("Climb speed grants Take 10 under pressure and updates with Guardian Feline forms", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const label = (name: string) => screen.getByLabelText(name, { exact: true });
  const button = (name: string) => screen.getByRole("button", { name, exact: true });
  const select = (name: string, value: string) => user.selectOptions(label(name), value);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name, exact: true }));
  const change = (name: string, value: string) => fireEvent.change(label(name), { target: { value } });
  const noTake10 = () => assert.equal(screen.queryByRole("button", { name: "Take 10", exact: true }), null);
  const take10 = async () => {
    await user.click(button("Take 10"));
    const total = screen.getAllByLabelText("Climb — Climb Speed total", { exact: true })[0];
    assert.equal(total.textContent, "18");
    assert.match(total.closest("li")?.textContent ?? "", /Take 10 \+ 8.*Core Rulebook.*Usable while distracted or endangered/);
  };

  await select("Ancestry", "vanara");
  await tab("Actions");
  assert.equal(label("Climb speed").textContent, "20 ft.");
  await select("Skill to roll", "Climb");
  await take10();
  await select("Skill to roll", "Swim");
  noTake10();

  await tab("Basic info");
  await select("Class", "monk");
  await select("Ancestry", "catfolk");
  await select("Archetype", "monk-nimble-guardian");
  change("Level", "7");
  change("Strength base score", "8"); // Medium Beast Shape adds +2 Strength.
  change("Wisdom base score", "14"); // Enough ki to test both forms.
  await tab("Actions");
  await select("Skill to roll", "Climb");
  noTake10();
  await select("Feline form", "leopard");
  await user.click(button("Assume feline form (2 ki, standard)"));
  assert.equal(label("Climb speed").textContent, "20 ft.");
  await take10();

  await user.click(button("Next round"));
  await user.click(button("Return to Catfolk form (standard)"));
  noTake10();
  await user.click(button("Next round"));
  await select("Feline form", "cheetah");
  await user.click(button("Assume feline form (2 ki, standard)"));
  assert.ok(screen.getByText("Cheetah (medium animal)", { exact: true }));
  noTake10();
});

test("Haste does not stack on a level-nine feline charge or override a grapple or pin", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const select = (name: string, value: string) => user.selectOptions(input(name), value);
  await select("Class", "monk");
  await select("Ancestry", "catfolk");
  await select("Archetype", "monk-nimble-guardian");
  fireEvent.change(input("Level"), { target: { value: "9" } });
  await user.click(screen.getByRole("tab", { name: "Actions", exact: true }));
  await select("Feline form", "lion");
  await user.click(button("Assume feline form (2 ki, standard)"));
  await user.click(button("Next round"));
  await user.click(input("Clear charge path to the target"));
  const distance = input("Pounce movement in feet");
  const pounce = () => button("Pounce with natural attacks");
  const land = () => parseInt(screen.getByText("Land speed", { exact: true }).nextElementSibling?.textContent ?? "");
  const baseSpeed = land();
  assert.equal(Number(distance.max), 2 * baseSpeed);
  fireEvent.change(distance, { target: { value: String(2 * baseSpeed) } });
  assert.equal(pounce().disabled, false);
  await user.click(button("Apply Haste"));
  assert.equal(land(), baseSpeed);
  assert.equal(Number(distance.max), 2 * land());
  assert.equal(pounce().disabled, false);
  await select("Current grapple condition", "grappled");
  assert.equal(pounce().disabled, true);
  await select("Current grapple condition", "pinned");
  assert.equal(pounce().disabled, true);
  await select("Current grapple condition", "none");
  assert.equal(pounce().disabled, false);
  await user.click(button("Next round"));
  assert.equal(land(), baseSpeed);
  assert.equal(pounce().disabled, false);
});

test("Guardian Feline resolves pounce, rake, and natural grab with distinct target limits", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const select = (name: string, value: string) => user.selectOptions(input(name), value);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name, exact: true }));
  await select("Class", "monk");
  await select("Ancestry", "catfolk");
  await select("Archetype", "monk-nimble-guardian");
  fireEvent.change(input("Level"), { target: { value: "9" } });
  await tab("Actions");
  await select("Feline form", "lion");
  await user.click(button("Assume feline form (2 ki, standard)"));
  const ac = () => Number(screen.getByText("AC / touch / flat-footed").nextElementSibling?.textContent?.split(" / ")[0]);
  const unchargedAc = ac();
  const pounce = () => button("Pounce with natural attacks");
  await user.click(input("Clear charge path to the target"));
  assert.equal(pounce().disabled, true);
  await user.click(button("Next round"));
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.65;
    fireEvent.click(pounce());
    assert.match(input("Feline bite attack total").closest("li")?.textContent ?? "", /Pounce/);
    assert.ok(input("Feline rake 1 attack total"));
    assert.ok(input("Feline rake 2 attack total"));
    assert.equal(ac(), unchargedAc - 2);
    const grab = () => button("Grab after feline bite");
    await select("Feline maneuver target size", "huge");
    assert.equal(grab().disabled, true);
    await select("Feline maneuver target size", "large");
    fireEvent.click(grab());
    assert.ok(screen.getByText("The opponent is grappled."));
    assert.equal(screen.queryByRole("button", { name: "Grab after feline bite", exact: true }), null);
    assert.equal(button("Rake the held opponent").disabled, true);
    await user.click(button("Next round"));
    assert.equal(button("Rake the held opponent").disabled, false);
    await user.click(button("Rake the held opponent"));
    assert.equal(screen.getAllByLabelText("Feline rake 1 attack total", { exact: true }).length, 2);
  } finally {
    Math.random = originalRandom;
  }
});

test("Warcat Trample resolves each smaller target's chosen response and one full-round action", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const input = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const select = (name: string, value: string) => user.selectOptions(input(name), value);
  const set = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
  await select("Class", "monk");
  await select("Ancestry", "catfolk");
  await select("Archetype", "monk-nimble-guardian");
  set("Level", "9");
  await user.click(screen.getByRole("tab", { name: "Actions", exact: true }));
  await select("Feline form", "warcat");
  await user.click(button("Assume feline form (2 ki, standard)"));
  await user.click(button("Next round"));
  await user.click(button("Add trample target"));
  set("Trample target 1 name", "Ilya");
  set("Trample target 2 name", "Miro");
  await select("Trample target 2 reaction", "attack");
  await select("Trample target 2 size", "huge");
  const trample = () => button("Resolve trample (full-round)");
  assert.equal(trample().disabled, true);
  await select("Trample target 2 size", "large");
  set("Trample Reflex DC", "10");
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.5;
    fireEvent.click(trample());
    assert.ok(input("Trample Reflex save for Ilya total"));
    const half = Number(input("Trample damage to Ilya total").textContent);
    const full = Number(input("Trample damage to Miro total").textContent);
    assert.equal(half, Math.floor(full / 2));
    assert.match(input("Trample damage to Miro total").closest("li")?.textContent ?? "", /attack of opportunity at -4/);
    assert.equal(screen.queryByLabelText("Trample Reflex save for Miro total"), null);
    assert.equal(trample().disabled, true);
    assert.equal(button("Pounce with natural attacks").disabled, true);
  } finally {
    Math.random = originalRandom;
  }
});

test("Cat Burglar takes 10, handles lock and trap checks, and tracks successful suppression", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const label = (name: string) => screen.getByLabelText(name, { exact: true }) as HTMLInputElement;
  const button = (name: string) => screen.getByRole("button", { name, exact: true }) as HTMLButtonElement;
  const select = (name: string, value: string) => user.selectOptions(label(name), value);
  const set = (name: string, value: string) => fireEvent.change(label(name), { target: { value } });
  const tab = (name: string) => user.click(screen.getByRole("tab", { name, exact: true }));
  await select("Class", "rogue");
  await select("Ancestry", "catfolk");
  await select("Archetype", "rogue-cat-burglar");
  set("Dexterity base score", "14");
  set("Level", "4");
  await tab("Actions");
  assert.ok(screen.getByText("You leave no trail and cannot be tracked here."));
  await user.click(label("Choose to leave a trail"));
  assert.ok(screen.getByText("You are leaving a trail and can be tracked."));
  await select("Environment", "other");
  assert.ok(screen.getByText("Use the normal tracking rules in this environment."));
  await select("Skill to roll", "Stealth");
  const rule = screen.getByText("Phantom Presence", { exact: true, selector: "strong" }).closest("article");
  assert.ok(rule);
  await user.click(within(rule).getByRole("button", { name: "Take 10", exact: true }));
  assert.ok(screen.getByText("Usable while distracted or endangered."));
  assert.equal(screen.queryByRole("button", { name: "Roll open lock (standard)", exact: true }), null);
  set("Level", "8");
  set("Device name", "Decoy chest");
  assert.equal(button("Roll open lock (standard)").disabled, true);
  await tab("Skills");
  set("Disable Device ranks", "8");
  await tab("Actions");
  set("Device name", "Decoy chest");
  await select("Lock quality", "superior");
  await select("Tools", "masterwork");
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.95;
    fireEvent.click(button("Roll open lock (standard)"));
    assert.match(label("Open lock total").closest("li")?.textContent ?? "", /DC 40.*standard action.*Decoy chest opens/);
    await select("Device", "trap");
    set("Device name", "Hallway plate");
    set("Trap Disable Device DC", "20");
    await user.click(label("Bypass the trap without disarming it"));
    fireEvent.click(button("Resolve trap check"));
    assert.match(label("Trap Saboteur total").closest("li")?.textContent ?? "", /4 rounds.*Hallway plate was bypassed/);
    set("Suppress for rounds", "2");
    await user.click(button("Suppress trap trigger"));
    assert.match(screen.getByText("Suppressed trap: Hallway plate", { exact: true }).closest("li")?.textContent ?? "", /2 rounds/);
    await user.click(button("Save"));
    const draft = JSON.parse(localStorage.getItem("pf1e-character-draft") ?? "{}");
    assert.equal(draft.activeEffects.find(({ id }: { id: string }) => id === "trap-saboteur-hallway plate").roundsRemaining, 2);
    await user.click(button("Next round"));
    await user.click(button("Next round"));
    assert.equal(screen.queryByText("Suppressed trap: Hallway plate", { exact: true }), null);
    await user.click(button("Load"));
    await user.click(button("End Suppressed trap: Hallway plate (free action)"));
    assert.equal(screen.queryByText("Suppressed trap: Hallway plate", { exact: true }), null);
  } finally {
    Math.random = originalRandom;
  }
});

test("applies a Purifier's Celestial Armor weight, training, and heavy armor proficiency at their levels", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  const setLevel = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  await user.selectOptions(screen.getByLabelText("Ancestry"), "aasimar");
  await user.selectOptions(screen.getByLabelText("Class"), "oracle");
  await user.selectOptions(screen.getByLabelText("Archetype"), "oracle-purifier");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  setLevel("6");
  await tab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "full-plate");
  const quantity = screen.getByLabelText("Full plate quantity");
  fireEvent.change(quantity, { target: { value: "2" } });
  const fullPlate = quantity.closest("article")?.querySelector("input[type=checkbox]");
  assert.ok(fullPlate);
  await user.click(fullPlate);
  assert.ok(screen.getByText(/100 lb\. carried/));
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -6\./);

  await tab("Basic info");
  setLevel("7");
  await tab("Storage");
  assert.ok(screen.getByText(/75 lb\. carried/));
  assert.match(screen.getByLabelText("Full plate quantity").closest("article")?.textContent ?? "", /75 lb\./);
  await tab("Actions");
  assert.match(limits(), /Equipment attack penalty -5\./);

  await tab("Basic info");
  setLevel("11");
  await tab("Actions");
  assert.match(limits(), /Armor check penalty -4\./);
  assert.doesNotMatch(limits(), /Equipment attack penalty/);
});

test("applies both Shield Focus feats as part of the equipped shield bonus", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const tab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const ac = () => screen.getByText("AC / touch / flat-footed", { exact: true }).nextElementSibling?.textContent;
  const toggleTowerShield = () => {
    const shield = screen.getByLabelText("Tower shield quantity").closest("article")?.querySelector("input[type=checkbox]");
    assert.ok(shield);
    return user.click(shield);
  };
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "9" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "10" } });
  await tab("Feats");
  await chooseFeat(user, "Feat 1", "Shield Focus");
  await chooseFeat(user, "Feat 2", "Greater Shield Focus");
  await tab("Actions");
  assert.equal(ac(), "10 / 10 / 10");

  await tab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "tower-shield");
  await user.selectOptions(screen.getByLabelText("Tower shield enhancement"), "1");
  await toggleTowerShield();
  await tab("Actions");
  assert.equal(ac(), "17 / 10 / 17");

  await tab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-tower-shield-specialist");
  await tab("Actions");
  await waitFor(() => assert.equal(ac(), "17 / 17 / 17"));

  await tab("Storage");
  await toggleTowerShield();
  await tab("Actions");
  assert.equal(ac(), "10 / 10 / 10");
});

test("uses Fighter proficiency to qualify for the Tower Shield Specialist feat and apply it", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const limits = () => screen.getByLabelText("Armor and load limits").textContent ?? "";
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await openTab("Storage");
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "tower-shield");
  const shield = screen.getByLabelText("Tower shield quantity").closest("article")?.querySelector("input[type=checkbox]");
  assert.ok(shield);
  await user.click(shield);
  await openTab("Actions");
  assert.match(limits(), /Maximum Dexterity bonus to AC \+2.*Armor check penalty -10.*Equipment attack penalty -2\./);

  await openTab("Feats");
  await chooseFeat(user, "Feat 1", "Shield Focus");
  await chooseFeat(user, "Feat 2", "Tower Shield Specialist");
  await openTab("Actions");
  assert.match(limits(), /Maximum Dexterity bonus to AC \+4.*Armor check penalty -5.*Equipment attack penalty -2\./);

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-cad");
  await openTab("Actions");
  await waitFor(() => assert.match(limits(), /Maximum Dexterity bonus to AC \+2.*Armor check penalty -10.*Equipment attack penalty -12\./));
});

test("applies a tower shield's attack penalty and the specialist's equipped-shield benefits", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  const level = (value: string) => fireEvent.change(screen.getByLabelText("Level"), { target: { value } });
  const gear = (name: string) => screen.getByLabelText(`${name} quantity`).closest("article");
  const check = (name: string) => {
    const checkbox = gear(name)?.querySelector<HTMLInputElement>("input[type=checkbox]");
    assert.ok(checkbox);
    return checkbox;
  };
  const attack = () => screen.getByRole("button", { name: "Roll Longsword attack" }).closest("article")?.textContent ?? "";
  const armorClass = () => screen.getByText("AC / touch / flat-footed", { exact: true }).nextElementSibling?.textContent;
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  level("5");
  fireEvent.change(screen.getByLabelText("Strength base score"), { target: { value: "18" } });
  fireEvent.change(screen.getByLabelText("Dexterity base score"), { target: { value: "18" } });
  await openTab("Storage");
  const catalogue = screen.getByLabelText("Equipment catalogue");
  await user.selectOptions(catalogue, "longsword");
  await user.click(check("Longsword"));
  await user.selectOptions(catalogue, "tower-shield");
  await user.click(check("Tower shield"));
  assert.match(gear("Longsword")?.textContent ?? "", /Attack \+7 /);
  await openTab("Actions");
  assert.match(attack(), /Attack \+7 /);
  const unarmed = screen.getByRole("button", { name: "Roll Unarmed strike attack" }).closest("article");
  assert.match(unarmed?.textContent ?? "", /Attack \+7 /);
  assert.match(screen.getByLabelText("Armor and load limits").textContent ?? "", /Equipment attack penalty -2/);
  assert.equal(armorClass(), "16 / 12 / 14");

  await openTab("Basic info");
  await user.selectOptions(screen.getByLabelText("Archetype"), "fighter-tower-shield-specialist");
  await openTab("Actions");
  assert.match(attack(), /Attack \+9 /);
  assert.equal(armorClass(), "16 / 12 / 14");
  await openTab("Basic info");
  level("9");
  await openTab("Storage");
  await user.selectOptions(screen.getByLabelText("Tower shield enhancement"), "1");
  await openTab("Actions");
  assert.equal(armorClass(), "17 / 17 / 15");

  await openTab("Storage");
  await user.click(check("Tower shield"));
  await openTab("Actions");
  assert.equal(armorClass(), "14 / 14 / 10");
});

test("previews and confirms a guided level up without losing selections", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.type(screen.getByLabelText("Character name"), "Leveler");
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  await user.click(screen.getByRole("button", { name: "Review level 4" }));
  assert.ok(screen.getByRole("region", { name: "Level up to 4" }));
  assert.ok(screen.getByText("Choose a +1 increase to one ability score."));
  assert.ok(screen.getByText(/Allocate 4 new skill ranks/));
  assert.ok(screen.getByText(/Bonus Combat Feat/));
  await user.click(screen.getByRole("button", { name: "Advance to level 4" }));
  assert.equal((screen.getByLabelText("Level") as HTMLInputElement).value, "4");
  assert.equal((screen.getByLabelText("Character name") as HTMLInputElement).value, "Leveler");
  assert.ok(screen.getByText(/Advanced to level 4/));
});

test("selects and persists the Barbarian Breaker archetype", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-breaker");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Destructive"));
  assert.ok(screen.getByText("Battle Scavenger +1"));
  assert.equal(screen.queryByText("Fast Movement"), null);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getByLabelText("Archetype") as HTMLSelectElement).value, "barbarian-breaker");
});

test("Armored Hulk updates land speed and conditional defenses from equipped armor", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-armored-hulk");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "2" } });
  await user.click(screen.getByRole("tab", { name: "Storage" }));
  await user.selectOptions(screen.getByLabelText("Equipment catalogue"), "full-plate");
  await user.click(screen.getByLabelText("Equipped"));
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.match(screen.getByText("Land speed").parentElement?.textContent ?? "", /25 ft/);
  assert.match(screen.getByLabelText("Land speed calculation").textContent ?? "", /heavy armor.*Armored Swiftness/);
  assert.ok(screen.getByText("+1 CMB and CMD"));
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "5" } });
  assert.match(screen.getByText("Land speed").parentElement?.textContent ?? "", /30 ft/);
  assert.match(screen.getByLabelText("Land speed calculation").textContent ?? "", /Improved Armored Swiftness/);
  assert.equal(screen.getAllByText("+1 AC", { selector: ".conditional-modifiers strong" }).length, 2);
});

test("Untamed Rager applies its scaling Intimidate and dirty trick bonuses", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-untamed-rager");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "18" } });
  await user.click(screen.getByRole("tab", { name: "Skills" }));
  assert.match(screen.getByLabelText("Intimidate ranks").closest("label")?.textContent ?? "", /Total\+6/);
  await user.click(screen.getByRole("tab", { name: "Actions" }));
  assert.ok(screen.getByText("+4 CMB and CMD"));
  assert.match(screen.getByText("+4 CMB and CMD").parentElement?.textContent ?? "", /dirty trick combat maneuvers/);
});

test("archetypes add specialized skills and their calculated bonuses to the skill list", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "alchemist");
  await user.selectOptions(screen.getByLabelText("Archetype"), "alchemist-alchemical-sapper");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "10" } });
  await user.click(screen.getByRole("tab", { name: "Skills" }));
  assert.match(screen.getByLabelText("Craft (traps) ranks").closest("label")?.textContent ?? "", /Total\+6/);
  assert.match(screen.getByLabelText("Knowledge (engineering) ranks").closest("label")?.textContent ?? "", /Total\+6/);
});

test("switches between the Drunken Brute and Hurler archetypes", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-drunken-brute");
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Raging Drunk"));
  assert.equal(screen.queryByText("Fast Movement"), null);
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-hurler");
  assert.ok(screen.getByText("Skilled Thrower"));
  assert.equal(screen.queryByText("Raging Drunk"), null);
});

test("shows the Barbarian Damage Reduction progression through level 19", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "19" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  assert.ok(screen.getByText("Damage Reduction 5/-"));
});

test("configures and restores Invulnerable Rager Extreme Endurance", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-invulnerable-rager");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText(/Extreme Endurance/), "invulnerable-rager-endurance-cold");
  assert.ok(screen.getByText(/gain cold resistance/i));
  assert.equal(screen.queryByText("Uncanny Dodge"), null);
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(screen.getByLabelText(/Extreme Endurance/), "invulnerable-rager-endurance-heat");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getByLabelText(/Extreme Endurance/) as HTMLSelectElement).value, "invulnerable-rager-endurance-cold");
});

test("switches among the remaining progression-only Barbarian archetypes", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "19" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-elemental-kin");
  assert.ok(screen.getByText("Elemental Fury"));
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-savage-barbarian");
  assert.ok(screen.getByText("Natural Toughness"));
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-superstitious");
  assert.ok(screen.getByText("Keen Senses — Blindsight"));
  assert.equal(screen.queryByText("Damage Reduction 5/-"), null);
});

test("configures and restores distinct Brutal Pugilist maneuver specialties", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-brutal-pugilist");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "6" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const pitFighterChoices = screen.getAllByLabelText(/Pit Fighter/);
  assert.equal(pitFighterChoices.length, 2);
  await user.selectOptions(pitFighterChoices[0], "brutal-pugilist-grapple-cmb");
  await user.selectOptions(pitFighterChoices[1], "brutal-pugilist-grapple-cmd");
  assert.ok(screen.getByText(/bonus on grapple checks/));
  assert.ok(screen.getByText(/CMD against grapple/));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(pitFighterChoices[0], "brutal-pugilist-trip-cmb");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getAllByLabelText(/Pit Fighter/)[0] as HTMLSelectElement).value, "brutal-pugilist-grapple-cmb");
});

test("filters Mounted Fury bestial mounts by ancestry size and level", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "barbarian");
  await user.selectOptions(screen.getByLabelText("Archetype"), "barbarian-mounted-fury");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "8" } });
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const mount = screen.getByLabelText(/Bestial Mount/) as HTMLSelectElement;
  assert.deepEqual(Array.from(mount.options).slice(1).map(option => option.text), ["Camel", "Horse"]);
  await user.selectOptions(screen.getByLabelText("Ancestry"), "halfling");
  assert.deepEqual(Array.from(mount.options).slice(1).map(option => option.text), ["Pony", "Wolf", "Boar", "Dog"]);
  await user.selectOptions(mount, "mounted-fury-mount-dog");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.selectOptions(mount, "mounted-fury-mount-pony");
  await user.click(screen.getByRole("button", { name: "Load" }));
  assert.equal((screen.getByLabelText(/Bestial Mount/) as HTMLSelectElement).value, "mounted-fury-mount-dog");
});

test("previews and advances the selected multiclass entry", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "3" } });
  await user.selectOptions(screen.getByLabelText("Additional class"), "rogue");
  await user.click(screen.getByRole("button", { name: "Review level 4" }));
  await user.selectOptions(screen.getByLabelText("Class receiving this level"), "rogue");
  assert.ok(screen.getByRole("heading", { name: "Review Rogue level 2" }));
  assert.ok(screen.getByText(/Rogue Talent/));
  await user.click(screen.getByRole("button", { name: "Advance to level 4" }));
  assert.equal((screen.getByLabelText("Additional class levels") as HTMLInputElement).value, "2");
  assert.match(screen.getByText(/Advanced Rogue to level 2/).textContent ?? "", /Advanced Rogue to level 2/);
});

test("reviews any level without changing the character level", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const characterLevel = screen.getByLabelText("Level") as HTMLInputElement;
  await user.click(screen.getByRole("button", { name: "View all 20 levels" }));
  await user.click(screen.getByRole("button", { name: /^Advancement step 10\b/ }));
  assert.ok(screen.getByRole("heading", { name: "Upcoming level" }));
  assert.equal(characterLevel.value, "1");
  assert.equal(screen.getByRole("button", { name: /^Advancement step 10\b/ }).getAttribute("aria-pressed"), "true");
});

test("routes progression review actions to the existing character tabs", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("button", { name: /^Advancement step 1\b/ }));
  await user.click(screen.getByRole("button", { name: "Feats" }));
  assert.equal(screen.getByRole("tab", { name: "Feats" }).getAttribute("aria-selected"), "true");
  assert.ok(screen.getByRole("heading", { name: "Feat manager" }));
});

test("searches the feat catalog and assigns an eligible feat to an open slot", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await user.click(screen.getByRole("button", { name: "Choose Human bonus feat" }));
  const search = screen.getByRole("searchbox", { name: "Search feats" });
  await user.type(search, "Toughness");
  assert.match(screen.getByText(/1 of 3447 feats shown/).textContent ?? "", /1 of 3447/);
  await user.click(screen.getByText("Toughness", { selector: "summary strong" }));
  assert.ok(screen.getByText(/You gain \+3 hit points/));
  await user.click(screen.getByRole("button", { name: "Choose for Human bonus feat" }));
  assert.ok(screen.getByText("Selected", { selector: ".feat-status" }));
  assert.ok(screen.getByText("Toughness", { selector: ".selected-feat-summary > strong" }));
  assert.equal(document.querySelectorAll(".feat-slots option").length, 0);
});

test("unlocks nature-summoning feats only for a focused eligible caster", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "druid");
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  await chooseFeat(user, "Human bonus feat", "Spell Focus");
  await user.selectOptions(screen.getByLabelText("Spell Focus School"), "conjuration");
  await user.click(screen.getByRole("button", { name: "Choose Feat 1" }));
  await user.type(screen.getByRole("searchbox", { name: "Search feats" }), "Moonlight Summons");
  await user.click(screen.getByText("Moonlight Summons", { selector: "summary strong", exact: true }));
  assert.equal((screen.getByRole("button", { name: "Choose for Feat 1" }) as HTMLButtonElement).disabled, false);
  await user.selectOptions(screen.getByLabelText("Spell Focus School"), "evocation");
  assert.equal(screen.queryByText("Moonlight Summons", { selector: "summary strong", exact: true }), null);
});

test("opens and closes the responsive character drawer", async () => {
  const user = userEvent.setup();
  render(<Home />);
  const trigger = screen.getByRole("button", { name: "Character & levels" });
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  await user.click(trigger);
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  assert.ok(screen.getByRole("complementary", { name: "Character creation and progression" }).classList.contains("is-open"));
  await user.click(screen.getByRole("button", { name: "Close" }));
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
});

