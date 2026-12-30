import type { Dispatch, SetStateAction } from "react";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

export const witchBondedItemFeature = "witch-bonded-witch-bonded-item-sp-1";
export const witchBondedItemResource = "witchBondedItemSpell";
const unavailableKey = "witch-bonded-item-unavailable";

export const bondedItemTables: Record<string, readonly (string | { id: string; name: string; level: number; effect: string })[]> = {
  "witch-bonded-amulet": ["stone-fist", "bears-endurance", "burst-of-speed", "mnemonic-enhancer", "stoneskin",
    "monstrous-physique-iv", "firebrand", "iron-body", "overwhelming-presence"],
  "witch-bonded-ring": ["shield", "ablative-barrier", "protection-from-energy", "nondetection", "life-bubble",
    "resinous-skin", "antimagic-field", "deflection", "spell-immunity"],
  "witch-bonded-staff": ["shillelagh", "warp-wood", "plant-growth", "arboreal-hammer", "passwall",
    "move-earth", "changestaff", "control-plants", "wooden-phalanx"],
  "witch-bonded-wand": ["magic-missile", "knock", "fireball", "restoration",
    { id: "scorching-ray", name: "Maximized Scorching Ray", level: 2, effect: "Each ray deals 24 fire damage on a hit." },
    "bulls-strength-mass", "greater-restoration",
    { id: "fireball", name: "Empowered and Maximized Fireball", level: 3, effect: "Deal the maximum fire damage plus half the damage from a separate normal roll." },
    { id: "fire-shield", name: "Empowered and Maximized Fire Shield", level: 4, effect: "Use the maximum fire shield damage plus half the damage from a separate normal roll." }],
  "witch-bonded-weapon": ["warding-weapon", "versatile-weapon", "magic-weapon-greater", "telekinetic-charge",
    "energy-siege-shot", "blade-barrier", "arcane-cannon", "earthquake", "ride-the-lightning"],
};
export function witchBondedItem(choices: Record<string, string>) {
  const id = choices[witchBondedItemFeature];
  return Object.hasOwn(bondedItemTables, id) ? id.slice("witch-bonded-".length) : undefined;
}

export function witchBondedItemAvailable(choices: Record<string, string>) {
  return Boolean(witchBondedItem(choices)) && choices[unavailableKey] !== "yes";
}

export function witchBondedSpells(choice: string, level: number, intelligence: number, spells: CharacterSpell[]) {
  const table = bondedItemTables[choice];
  return table?.slice(0, Math.floor(level / 2)).flatMap((record, index) => {
    const variant = typeof record === "string" ? undefined : record;
    const spell = spells.find(({ id }) => id === (variant?.id ?? record));
    const spellLevel = variant?.level ?? index + 1;
    if (!spell || intelligence < 10 + spellLevel) return [];
    return [{ level: spellLevel, spell: {
      ...spell, id: `bonded-item-${choice}-${index + 1}`, baseSpellId: spell.id, name: variant?.name ?? spell.name,
      summary: variant ? `${spell.summary} ${variant.effect}` : spell.summary,
    } }];
  }) ?? [];
}

export function BondedItemAvailability({ choices, onChoices }: {
  choices: Record<string, string>; onChoices: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const item = witchBondedItem(choices);
  if (!item) return null;
  const worn = item === "ring" || item === "amulet";
  return <section className="class-options" aria-label="Witch Bonded Item">
    <article>
      <h3>Bonded {item}</h3>
      <label><input type="checkbox" checked={witchBondedItemAvailable(choices)}
        onChange={(event) => {
          const value = event.target.checked ? "" : "yes";
          onChoices((current) => ({ ...current, [unavailableKey]: value }));
        }} />The bonded {item} is {worn ? "worn" : "in hand"}</label>
    </article>
  </section>;
}
