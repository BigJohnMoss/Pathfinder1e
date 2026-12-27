import { useState } from "react";
import type { CoinPurse } from "./equipment-panel";

export const secondThroneScarabFeatureId = "shaman-true-silvered-throne-scarab-of-the-second-throne-ex-4";
export const scarabDefenseBonus = 4;
const replacementCostGp = 250;
const replacementDays = 7;
const scarabStatusId = "shaman-second-throne-scarab-status";
const scarabDamageId = "shaman-second-throne-scarab-damage";
const scarabDaysId = "shaman-second-throne-scarab-days";

type Scarab = {
  status: "deployed" | "worn" | "lost" | "destroyed" | "replacing";
  damage: number;
  daysRemaining: number;
};

function storedCount(value?: string) {
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

export function readSecondThroneScarab(options: Record<string, string>, maximumHp: number): Scarab {
  const damage = Math.min(maximumHp, storedCount(options[scarabDamageId]));
  const daysRemaining = Math.min(replacementDays, storedCount(options[scarabDaysId]));
  const status = options[scarabStatusId];
  if (status === "replacing" && daysRemaining > 0) return { status, damage: 0, daysRemaining };
  if (status === "lost" || status === "destroyed") return { status, damage, daysRemaining: 0 };
  return { status: damage >= maximumHp ? "destroyed" : status === "worn" ? "worn" : "deployed", damage, daysRemaining: 0 };
}

export function writeSecondThroneScarab(options: Record<string, string>, scarab: Scarab) {
  return { ...options, [scarabStatusId]: scarab.status, [scarabDamageId]: String(scarab.damage), [scarabDaysId]: String(scarab.daysRemaining) };
}

export function payForScarab(coins: CoinPurse) {
  const remaining = { ...coins };
  const denominations = [["pp", 1000], ["gp", 100], ["sp", 10], ["cp", 1]] as const;
  let cost = replacementCostGp * 100;
  for (const [coin, value] of denominations) {
    const spent = Math.min(remaining[coin], Math.floor(cost / value));
    remaining[coin] -= spent;
    cost -= spent * value;
  }
  return cost === 0 ? remaining : undefined;
}

export function SecondThroneScarab({ scarab, maximumHp, melded, canPay, onChange, onReplace }: {
  scarab: Scarab;
  maximumHp: number;
  melded: boolean;
  canPay: boolean;
  onChange: (scarab: Scarab) => void;
  onReplace: (scarab: Scarab) => void;
}) {
  const [damageInput, setDamageInput] = useState("1");
  const [daysInput, setDaysInput] = useState("1");
  const damageChange = storedCount(damageInput);
  const days = storedCount(daysInput);
  const hp = maximumHp - scarab.damage;
  const present = scarab.status === "worn" || scarab.status === "deployed";
  const adjustDamage = (damage: number) => {
    const next = Math.max(0, Math.min(maximumHp, damage));
    onChange({ ...scarab, damage: next, status: next === maximumHp ? "destroyed" : scarab.status });
  };
  return <section className="class-options" aria-label="Scarab of the Second Throne">
    <article>
      <h3>Scarab of the Second Throne</h3>
      <p>Tiny construct · AC 15, touch 15, flat-footed 12 · Fort +0, Ref +3, Will +0</p>
      <p>Speed 30 ft., fly 30 ft. (clumsy) · Slam +3 (1d2) · Writes and takes dictation.</p>
      {(present || scarab.status === "destroyed") && <p>Half your maximum HP · <output aria-label="Scarab hit points">{scarab.status === "destroyed" ? 0 : hp} / {maximumHp} HP</output></p>}
      {present && <>
        <label><input type="checkbox" checked={scarab.status === "worn"} disabled={melded} onChange={(event) =>
          onChange({ ...scarab, status: event.target.checked ? "worn" : "deployed" })} /> Scarab worn in amulet slot</label>
        {scarab.status === "worn" && !melded && <p>+{scarabDefenseBonus} AC against sneak attacks and attacks of opportunity.</p>}
        <label>Scarab HP adjustment<input type="number" min="1" max={maximumHp} value={damageInput}
          onChange={(event) => setDamageInput(event.target.value)} /></label>
        <button type="button" disabled={!damageChange} onClick={() => adjustDamage(scarab.damage + damageChange)}>Record scarab damage</button>
        <button type="button" disabled={!damageChange || !scarab.damage} onClick={() => adjustDamage(scarab.damage - damageChange)}>Repair scarab HP</button>
        <button type="button" onClick={() => onChange({ ...scarab, status: "lost" })}>Mark scarab lost</button>
      </>}
      {scarab.status === "lost" && <>
        <p>Scarab lost.</p>
        <button type="button" onClick={() => onChange({ ...scarab, status: "deployed" })}>Recover scarab</button>
      </>}
      {scarab.status === "destroyed" && <p>Scarab destroyed.</p>}
      {(scarab.status === "lost" || scarab.status === "destroyed") && <button type="button" disabled={!canPay}
        onClick={() => onReplace({ status: "replacing", damage: 0, daysRemaining: replacementDays })}>Begin replacement ({replacementCostGp} gp)</button>}
      {scarab.status === "replacing" && <>
        <p>{scarab.daysRemaining} {scarab.daysRemaining === 1 ? "day" : "days"} until the replacement is ready.</p>
        <label>Scarab replacement days worked<input type="number" min="1" max={scarab.daysRemaining} value={daysInput}
          onChange={(event) => setDaysInput(event.target.value)} /></label>
        <button type="button" disabled={!days} onClick={() => {
          const daysRemaining = Math.max(0, scarab.daysRemaining - days);
          onChange({ status: daysRemaining ? "replacing" : "deployed", damage: 0, daysRemaining });
        }}>Advance scarab replacement</button>
      </>}
    </article>
  </section>;
}
