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
