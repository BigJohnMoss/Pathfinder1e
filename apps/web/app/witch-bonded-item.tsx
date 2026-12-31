import { useState, type Dispatch, type SetStateAction } from "react";
import type { CoinPurse } from "./equipment-panel";
import { payCoinCost } from "./coin-payment";
import { EnchantmentCrafting, readCraftedPowers } from "./enchantment-crafting";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

export const witchBondedItemFeature = "witch-bonded-witch-bonded-item-sp-1";
export const witchBondedItemResource = "witchBondedItemSpell";
const unavailableKey = "witch-bonded-item-unavailable";
const statusKey = "witch-bonded-item-status";
const damageKey = "witch-bonded-item-damage";
const daysKey = "witch-bonded-item-days";
const replacementWait = 7;
const enchantmentCasterLevel: Record<string, number> = { amulet: 3, weapon: 5, wand: 5, ring: 7, staff: 11 };
const craftingFeat: Record<string, string> = {
  amulet: "Craft Wondrous Item", weapon: "Craft Magic Arms and Armor", wand: "Craft Wand", ring: "Forge Ring", staff: "Craft Staff",
};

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

function bondStatus(choices: Record<string, string>) {
  const status = choices[statusKey];
  return status === "lost" || status === "destroyed" ? status : "present";
}

export function witchBondedItemAvailable(choices: Record<string, string>) {
  return Boolean(witchBondedItem(choices)) && bondStatus(choices) === "present" && choices[unavailableKey] !== "yes";
}

export function repairWitchBondedItem(choices: Record<string, string>) {
  return witchBondedItemAvailable(choices) && choices[damageKey] ? { ...choices, [damageKey]: "0" } : choices;
}

const positiveCount = (value: string | undefined) => {
  const count = Number(value);
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
};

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

export function BondedItemAvailability({ choices, witchLevel, casterLevel, spellcraft, coins, onCoins, onChoices }: {
  choices: Record<string, string>; witchLevel: number; casterLevel: number; spellcraft?: number;
  coins: CoinPurse; onCoins: (coins: CoinPurse) => void;
  onChoices: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [damageInput, setDamageInput] = useState("1");
  const [priceInput, setPriceInput] = useState("");
  const [existingPowers, setExistingPowers] = useState("");
  const [existingCharges, setExistingCharges] = useState("");
  const [chargesToSpend, setChargesToSpend] = useState("1");
  const item = witchBondedItem(choices);
  if (!item) return null;
  const worn = item === "ring" || item === "amulet";
  const status = bondStatus(choices);
  const powersKey = `witch-bonded-${item}-powers`;
  const chargesKey = `witch-bonded-${item}-charges`;
  const powers = readCraftedPowers(choices[powersKey]);
  const maximumCharges = item === "wand" ? 50 : item === "staff" ? 10 : 0;
  const charges = Math.min(maximumCharges, positiveCount(choices[chargesKey]));
  const chargeCost = item === "staff" ? positiveCount(chargesToSpend) : 1;
  const itemName = `bonded ${item}`;
  const minimumCasterLevel = enchantmentCasterLevel[item];
  const damage = Math.min(999, positiveCount(choices[damageKey]));
  const canAdjustDamage = positiveCount(damageInput) >= 1 && positiveCount(damageInput) <= 999;
  const days = Math.min(replacementWait, positiveCount(choices[daysKey]));
  const priceCopper = /^\d{1,5}(?:\.\d{1,2})?$/.test(priceInput.trim()) ? Math.round(Number(priceInput) * 100) : undefined;
  const costCopper = priceCopper === undefined ? undefined : witchLevel * 20000 + priceCopper;
  const payment = status !== "present" && days === 0 && costCopper !== undefined ? payCoinCost(coins, costCopper) : undefined;
  const removeItem = (next: "lost" | "destroyed") => {
    onChoices((current) => ({ ...current, [statusKey]: next, [daysKey]: String(replacementWait) }));
    setPriceInput("");
    setExistingPowers("");
    setExistingCharges("");
  };
  return <section className="class-options" aria-label="Witch Bonded Item">
    <article>
      <h3>Bonded {item}</h3>
      {status === "present" && <>
        <label><input type="checkbox" checked={witchBondedItemAvailable(choices)}
          onChange={(event) => {
            const value = event.target.checked ? "" : "yes";
            onChoices((current) => ({ ...current, [unavailableKey]: value }));
          }} />The bonded {item} is {worn ? "worn" : "in hand"}</label>
        {powers.length > 0 && <ul aria-label="Bonded item abilities">{powers.map(({ name, cursed }, index) =>
          <li key={index}>{name}{cursed ? " (cursed)" : ""}</li>)}</ul>}
        {maximumCharges > 0 && powers.length > 0 && <div>
          <output aria-label="Bonded item charges">{charges} of {maximumCharges} charges</output>
          {item === "staff" && <label>Staff charges to spend<input type="number" min={1} max={maximumCharges}
            value={chargesToSpend} onChange={(event) => setChargesToSpend(event.target.value)} /></label>}
          <button type="button" disabled={!chargeCost || charges < chargeCost || !witchBondedItemAvailable(choices)}
            onClick={() => onChoices((current) => ({ ...current, [chargesKey]: String(Math.max(0, positiveCount(current[chargesKey]) - chargeCost)) }))}>
            Spend bonded {item} {item === "staff" ? "charges" : "charge"}
          </button>
        </div>}
        {casterLevel < minimumCasterLevel ? <p>{craftingFeat[item]} requires caster level {minimumCasterLevel}.</p>
          : item === "wand" && charges > 0 ? <p>You can craft a new wand when these charges are spent.</p>
            : <EnchantmentCrafting key={item} itemName={itemName} resultLabel="Bonded item crafting result" coins={coins}
              spellcraft={spellcraft} powers={[]} allowUnmetPrerequisites={item !== "wand" && item !== "staff"}
              onCraft={(purse, power) => {
                onCoins(purse);
                if (!power) return;
                onChoices((current) => ({
                  ...current,
                  [powersKey]: JSON.stringify(item === "wand" ? [power] : [...readCraftedPowers(current[powersKey]), power]),
                  [chargesKey]: String(power.cursed ? charges : item === "wand" || !readCraftedPowers(current[powersKey]).length ? maximumCharges : charges),
                }));
              }} />}
        <details>
          <summary>Damage or loss</summary>
          <output aria-label="Bonded item damage">{damage} damage</output>
          {damage > 0 && <p>Witch spell preparation repairs this damage.</p>}
          <label>Damage to the bonded item<input type="number" min="1" max="999" value={damageInput}
            onChange={(event) => setDamageInput(event.target.value)} /></label>
          <button type="button" disabled={!canAdjustDamage} onClick={() => onChoices((current) => ({
            ...current, [damageKey]: String(Math.min(999, positiveCount(current[damageKey]) + positiveCount(damageInput))),
          }))}>Record bonded item damage</button>
          <button type="button" onClick={() => removeItem("lost")}>Mark bonded item lost</button>
          <button type="button" onClick={() => removeItem("destroyed")}>Mark bonded item destroyed</button>
        </details>
      </>}
      {status !== "present" && <>
        <p>Bonded item {status}.</p>
        {status === "lost" && <button type="button" onClick={() => onChoices((current) => ({
          ...current, [statusKey]: "present", [daysKey]: "0", [unavailableKey]: "",
        }))}>Recover lost bonded item</button>}
        {days > 0 ? <>
          <output aria-label="Bond replacement wait">{days} {days === 1 ? "day" : "days"} before the replacement ritual</output>
          <button type="button" onClick={() => onChoices((current) => ({
            ...current, [daysKey]: String(Math.max(0, positiveCount(current[daysKey]) - 1)),
          }))}>Record a day since bond item loss</button>
        </> : <>
          <label>Masterwork replacement item cost (gp)<input type="number" min="0" max="99999.99" step="0.01"
            value={priceInput} onChange={(event) => setPriceInput(event.target.value)} /></label>
          <label>Existing magical abilities on the replacement item<textarea maxLength={500} value={existingPowers}
            onChange={(event) => setExistingPowers(event.target.value)} placeholder="One ability per line" /></label>
          {maximumCharges > 0 && existingPowers.trim() && <label>Charges remaining on the replacement item<input type="number"
            min={0} max={maximumCharges} value={existingCharges} onChange={(event) => setExistingCharges(event.target.value)} /></label>}
          <p>Record the completed 8-hour ritual to bind the replacement and its own abilities.</p>
          <button type="button" disabled={!payment} onClick={() => {
            if (!payment) return;
            onCoins(payment);
            const replacementPowers = existingPowers.split(/\r?\n/).map((name) => name.trim().slice(0, 80)).filter(Boolean);
            onChoices((current) => ({
              ...current, [statusKey]: "present", [damageKey]: "0", [daysKey]: "0", [unavailableKey]: "",
              [powersKey]: JSON.stringify(replacementPowers.map((name) => ({ name, cursed: false }))),
              [chargesKey]: String(replacementPowers.length ? Math.min(maximumCharges, positiveCount(existingCharges)) : 0),
            }));
          }}>Complete replacement{costCopper !== undefined ? ` (${costCopper / 100} gp)` : ""}</button>
          {costCopper !== undefined && !payment && <p>The character’s purse cannot cover this amount in the current denominations.</p>}
        </>}
      </>}
    </article>
  </section>;
}
