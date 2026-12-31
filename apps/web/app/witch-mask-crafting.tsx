import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import { payCoinCost } from "./coin-payment";
import type { CoinPurse } from "./equipment-panel";

type MaskPower = { name: string; cursed: boolean };
export const maskPowersKey = "scarred-witch-fetish-mask-powers";

export function readMaskPowers(value: string | undefined): MaskPower[] {
  try {
    const records: unknown = JSON.parse(value ?? "[]");
    if (!Array.isArray(records)) return [];
    return records.filter((row): row is MaskPower =>
      typeof row?.name === "string" && row.name.length <= 80 && typeof row.cursed === "boolean");
  } catch {
    return [];
  }
}

export function MaskCrafting({ coins, spellcraft, powers, onCraft }: {
  coins: CoinPurse;
  spellcraft?: number;
  powers: MaskPower[];
  onCraft: (payment: CoinPurse, power?: MaskPower) => void;
}) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [casterLevel, setCasterLevel] = useState("5");
  const [unmet, setUnmet] = useState("0");
  const [hoursWorked, setHoursWorked] = useState("");
  const [accelerated, setAccelerated] = useState(false);
  const [takeTen, setTakeTen] = useState(false);
  const [result, setResult] = useState("");
  const priceInGp = Number(price);
  const validPrice = Number.isSafeInteger(priceInGp) && priceInGp >= 1 && priceInGp <= 1000000;
  const supplyCost = validPrice ? priceInGp / 2 : 0;
  const hours = validPrice ? Math.ceil(priceInGp / 1000) * (accelerated ? 4 : 8) : 0;
  const level = Number(casterLevel);
  const unmetCount = Number(unmet);
  const validDc = Number.isInteger(level) && level >= 1 && level <= 30 &&
    Number.isInteger(unmetCount) && unmetCount >= 0 && unmetCount <= 20;
  const dc = 5 + level + 5 * unmetCount + (accelerated ? 5 : 0);
  const payment = validPrice ? payCoinCost(coins, supplyCost * 100) : undefined;
  const canCraft = name.trim() && payment && validDc && Number(hoursWorked) >= hours && spellcraft !== undefined;
  const craft = () => {
    if (!canCraft || !payment || spellcraft === undefined) return;
    const total = takeTen ? 10 + spellcraft : rollD20Check(spellcraft).total;
    const cursed = total <= dc - 5;
    const power = total >= dc || cursed ? { name: name.trim(), cursed } : undefined;
    onCraft(payment, power);
    setResult(`Spellcraft ${total} against DC ${dc}. ${total >= dc ? "Added the magical ability." : cursed ? "Recorded a cursed ability." : "Crafting failed."}`);
    setName("");
    setHoursWorked("");
  };
  return <details>
    <summary>Enchant fetish mask</summary>
    {powers.length > 0 && <ul aria-label="Fetish mask abilities">{powers.map((power, index) =>
      <li key={index}>{power.name}{power.cursed ? " (cursed)" : ""}</li>)}</ul>}
    <label>Magical ability<input maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label>
    <label>Base price of added ability (gp)<input type="number" min={1} max={1000000} value={price} onChange={(event) => setPrice(event.target.value)} /></label>
    <label>Item caster level<input type="number" min={1} max={30} value={casterLevel} onChange={(event) => setCasterLevel(event.target.value)} /></label>
    <label>Unmet crafting prerequisites<input type="number" min={0} max={20} value={unmet} onChange={(event) => setUnmet(event.target.value)} /></label>
    <label><input type="checkbox" checked={accelerated} onChange={(event) => setAccelerated(event.target.checked)} />Accelerate crafting (+5 DC)</label>
    {validPrice && <p>{supplyCost} gp in supplies and {hours} hours of work.</p>}
    <label>Hours of crafting completed<input type="number" min={0} value={hoursWorked} onChange={(event) => setHoursWorked(event.target.value)} /></label>
    <label><input type="checkbox" checked={takeTen} onChange={(event) => setTakeTen(event.target.checked)} />Take 10 on Spellcraft</label>
    {validDc && <p>Spellcraft DC {dc}{spellcraft === undefined ? " · Trained Spellcraft required" : ""}.</p>}
    <button type="button" disabled={!canCraft} onClick={craft}>Finish enchanting fetish mask</button>
    {result && <output aria-label="Mask crafting result">{result}</output>}
  </details>;
}
