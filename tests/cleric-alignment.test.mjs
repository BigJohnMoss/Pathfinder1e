import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { alignmentsWithinOneStep, channelEnergyChoices, normalizeSeparatistDomains, separatistDomainFeatureId, separatistDomainOptions, separatistDomainPowerContext } from "../packages/engine/src/cleric-alignment.js";

const alignments = JSON.parse(await readFile(new URL("../packages/data/src/options/cleric-alignments.json", import.meta.url), "utf8")).options;
const channels = JSON.parse(await readFile(new URL("../packages/data/src/options/cleric-channel-energy.json", import.meta.url), "utf8")).options;
const deities = JSON.parse(await readFile(new URL("../packages/data/src/options/cleric-deities.json", import.meta.url), "utf8")).options;
const deity = (id) => deities.find((option) => option.id === id);

test("Cleric alignments remain within one orthogonal step of the deity", () => {
  assert.deepEqual(alignmentsWithinOneStep(alignments, deity("deity-iomedae").alignment).map((option) => option.alignment), ["lawful-good", "neutral-good", "lawful-neutral"]);
  assert.deepEqual(alignmentsWithinOneStep(alignments, deity("deity-abadar").alignment).map((option) => option.alignment), ["lawful-good", "lawful-neutral", "neutral", "lawful-evil"]);
  assert.deepEqual(alignmentsWithinOneStep(alignments, deity("deity-gozreh").alignment).map((option) => option.alignment), ["neutral-good", "lawful-neutral", "neutral", "chaotic-neutral", "neutral-evil"]);
});

test("Channel energy polarity follows Cleric and deity morality", () => {
  assert.deepEqual(channelEnergyChoices(channels, "lawful-good", "lawful-neutral").map((option) => option.polarity), ["positive"]);
  assert.deepEqual(channelEnergyChoices(channels, "lawful-neutral", "lawful-good").map((option) => option.polarity), ["positive"]);
  assert.deepEqual(channelEnergyChoices(channels, "lawful-neutral", "lawful-evil").map((option) => option.polarity), ["negative"]);
  assert.deepEqual(channelEnergyChoices(channels, "lawful-neutral", "lawful-neutral").map((option) => option.polarity), ["positive", "negative"]);
});

test("all Core deity records declare a valid alignment", () => {
  const valid = new Set(alignments.map((option) => option.alignment));
  assert.equal(deities.length, 20);
  assert.ok(deities.every((option) => valid.has(option.alignment)));
});

test("Separatist filters off-list domains and subdomains and keeps the original daily use", () => {
  const deity = { alignment: "neutral-good", domains: ["domain-good", "domain-fire"] };
  const domains = [
    { id: "domain-good" }, { id: "domain-fire" }, { id: "subdomain-ash", parentDomainId: "domain-fire" },
    { id: "domain-law", domainSpells: [{ level: 1, name: "protection from chaos" }] },
    { id: "domain-chaos" }, { id: "domain-evil" }, { id: "domain-luck" },
  ];
  assert.deepEqual(separatistDomainOptions(domains, deity, "lawful-good", "first").map(({ id }) => id),
    ["domain-good", "domain-fire", "subdomain-ash"]);
  assert.deepEqual(separatistDomainOptions(domains, deity, "lawful-good", "second").map(({ id }) => id),
    ["domain-law", "domain-luck"]);
  assert.deepEqual(separatistDomainOptions(domains, deity, "lawful-evil", "second"), []);
  assert.deepEqual(separatistDomainOptions(domains, undefined, "lawful-good", "second"), []);
  const selected = {
    "cleric-domain-1-first": "domain-fire", "cleric-domain-1-second": "domain-good",
    [separatistDomainFeatureId]: "domain-law", "cleric-domain-spell-1": "domain-spell-1-protection-from-chaos",
    "cleric-domain-spell-1-used": "used", "cleric-channel-energy-used": "2",
  };
  assert.equal(normalizeSeparatistDomains(selected, domains, deity, "lawful-good")["cleric-domain-spell-1"], "domain-spell-1-protection-from-chaos");
  const changed = normalizeSeparatistDomains(selected, domains, deity, "neutral-good");
  assert.deepEqual(changed, { "cleric-domain-1-first": "domain-fire", "cleric-domain-spell-1-used": "used", "cleric-channel-energy-used": "2" });
  assert.deepEqual(separatistDomainPowerContext(1, 3, 2), { level: 1, wisdomModifier: 2, charismaModifier: 1 });
  assert.deepEqual(separatistDomainPowerContext(10, 4, 3), { level: 8, wisdomModifier: 3, charismaModifier: 2 });
});
