import { useState, type ReactNode } from "react";
import type { CharacterSpell } from "../../../packages/types/src/index.js";
import { payCoinCost } from "./coin-payment";
import type { CoinPurse } from "./equipment-panel";

export const fetishMaskFeatureId = "witch-scarred-witch-doctor-fetish-mask-su-1";
export const fetishMaskStatusKey = "scarred-witch-fetish-mask-status";
export const maskPowersKey = "scarred-witch-fetish-mask-powers";
type MaskStatus = "stowed" | "worn" | "destroyed" | "ritual-ready";

export function fetishMaskStatus(choices: Record<string, string>): MaskStatus {
  const status = choices[fetishMaskStatusKey];
  return status === "worn" || status === "destroyed" || status === "ritual-ready" ? status : "stowed";
}

export function FetishMask({ level, status, coins, spells, onStatusChange, onReplacement, crafting }: {
  level: number;
  status: MaskStatus;
  coins: CoinPurse;
  spells: CharacterSpell[];
  onStatusChange: (status: MaskStatus) => void;
  onReplacement: (coins: CoinPurse, spellIds: string[]) => void;
  crafting?: ReactNode;
}) {
  const [pickedSpells, setPickedSpells] = useState<Record<string, string>>({});
  const intact = status === "worn" || status === "stowed";
  const price = level * 500;
  const payment = status === "ritual-ready" ? payCoinCost(coins, price * 100) : undefined;
  const levels = [...new Set(spells.map(({ levelByClass }) => levelByClass.witch))].sort((a, b) => a - b);
  const slots = levels.flatMap((spellLevel) => {
    const candidates = spells.filter(({ levelByClass }) => levelByClass.witch === spellLevel);
    return Array.from({ length: Math.min(2, candidates.length) }, (_, index) => ({
      id: `${spellLevel}-${index + 1}`, label: `Replacement level ${spellLevel} spell ${index + 1}`, candidates,
    }));
  });
  const validPicks = slots.every(({ id, candidates }) => candidates.some((spell) => spell.id === pickedSpells[id]));
  const spellIds = slots.map(({ id }) => pickedSpells[id]);
  const canReplace = payment && validPicks && new Set(spellIds).size === spellIds.length;

  return <section className="class-options" aria-label="Fetish Mask"><article>
    <h3>Fetish Mask</h3>
    {intact ? <>
      <label><input type="checkbox" checked={status === "worn"}
        onChange={(event) => onStatusChange(event.target.checked ? "worn" : "stowed")} />Wear fetish mask</label>
      {status === "worn" && <p>+2 circumstance to Heal and Intimidate. +2 on saves against pain.</p>}
      {crafting}
      <button type="button" className="secondary-button" onClick={() => {
        setPickedSpells({});
        onStatusChange("destroyed");
      }}>Record mask destroyed</button>
    </> : <>
      <p>The mask is destroyed. Witch spell preparation requires a replacement.</p>
      {status === "destroyed" ? <button type="button" onClick={() => onStatusChange("ritual-ready")}>
        Record one day since destruction
      </button> : <>
        <p>Choose the spells for the new mask and record the completed 8-hour ritual. Cantrips and patron spells are retained.</p>
        {slots.map(({ id, label, candidates }) => <label key={id}>{label}
          <select value={pickedSpells[id] ?? ""} onChange={(event) => {
            const value = event.target.value;
            setPickedSpells((current) => ({ ...current, [id]: value }));
          }}>
            <option value="">Choose a spell</option>
            {candidates.map((spell) => <option key={spell.id} value={spell.id} disabled={slots.some((slot) => slot.id !== id && pickedSpells[slot.id] === spell.id)}>
              {spell.name}
            </option>)}
          </select>
        </label>)}
        <button type="button" disabled={!canReplace} onClick={() => {
          if (!canReplace) return;
          onReplacement(payment, spellIds);
          setPickedSpells({});
        }}>Complete fetish mask replacement ({price} gp)</button>
        {!payment && <p>The character’s purse cannot cover the ritual cost.</p>}
      </>}
    </>}
  </article></section>;
}
