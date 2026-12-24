import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { JSDOM } from "jsdom";
import { FeatChoices } from "../apps/web/app/feat-choices";

let render: typeof import("@testing-library/react").render;
let screen: typeof import("@testing-library/react").screen;
let cleanup: typeof import("@testing-library/react").cleanup;
let within: typeof import("@testing-library/react").within;
let fireEvent: typeof import("@testing-library/react").fireEvent;
let userEvent: typeof import("@testing-library/user-event").default;
let Home: typeof import("../apps/web/app/page").default;

test.before(async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, localStorage: dom.window.localStorage });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.window.navigator });
  Object.assign(globalThis, { React });
  ({ render, screen, cleanup, fireEvent, within } = await import("@testing-library/react"));
  userEvent = (await import("@testing-library/user-event")).default;
  Home = (await import("../apps/web/app/page")).default;
});

test.afterEach(() => { cleanup(); localStorage.clear(); });

function findFeat(name: string) {
  fireEvent.change(screen.getByLabelText("Availability"), { target: { value: "all" } });
  fireEvent.change(screen.getByLabelText("Search feats"), { target: { value: name } });
  return within(screen.getByText(name, { selector: "summary strong" }).closest("summary")!);
}

test("changing a fighter's worship updates feat eligibility immediately", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "fighter");
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  assert.ok(findFeat("Potion Glutton").getByText("Locked"));

  await user.selectOptions(screen.getByLabelText("Worshipped deity"), "deity-urgathoa");
  assert.ok(findFeat("Potion Glutton").getByText("Eligible"));
  assert.ok(findFeat("Wave Master").getByText("Locked"));

  await user.selectOptions(screen.getByLabelText("Worshipped deity"), "deity-gozreh");
  assert.ok(findFeat("Wave Master").getByText("Eligible"));
  assert.ok(findFeat("Potion Glutton").getByText("Locked"));
});

test("a cleric's class deity controls the feat without a second worship picker", async () => {
  const user = userEvent.setup();
  render(<Home />);
  await user.selectOptions(screen.getByLabelText("Class"), "cleric");
  assert.equal(screen.queryByLabelText("Worshipped deity"), null);
  await user.click(screen.getByRole("tab", { name: "Features" }));
  const deity = screen.getAllByText("Deity").at(-1)!.closest("label")?.querySelector("select");
  assert.ok(deity);
  await user.selectOptions(deity, "deity-gozreh");
  await user.click(screen.getByRole("tab", { name: "Feats" }));
  assert.ok(findFeat("Wave Master").getByText("Eligible"));
  assert.ok(findFeat("Potion Glutton").getByText("Locked"));
});

test("opening a feat card survives a preceding catalogue result being added", () => {
  const source = { title: "Core Rulebook", page: null, url: "https://legacy.aonprd.com/coreRulebook/feats.html" };
  const existing = { id: "improved-initiative", name: "Improved Initiative", type: "combat", prerequisites: [], benefit: "Gain a bonus on initiative.", source };
  const inserted = { id: "alertness", name: "Alertness", type: "general", prerequisites: [], benefit: "Gain bonuses on Perception and Sense Motive.", source };
  const props = { choices: [], level: 1, selectedFeatIds: [], selectedFeatChoices: {}, onFeatChange: () => {}, onFeatChoiceChange: () => {} };
  const { rerender } = render(<FeatChoices {...props} feats={[existing]} />);
  fireEvent.change(screen.getByLabelText("Availability"), { target: { value: "all" } });
  const detail = screen.getByText("Improved Initiative", { exact: true }).closest("details");
  assert.ok(detail);
  detail.open = true;
  rerender(<FeatChoices {...props} feats={[inserted, existing]} />);
  const updated = screen.getByText("Improved Initiative", { exact: true }).closest("details");
  assert.equal(updated?.open, true);
});
