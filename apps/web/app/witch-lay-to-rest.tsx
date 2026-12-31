import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

const prefix = "witch-lay-to-rest-";
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export function LayToRestHex({ level, casterLevel, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  casterLevel: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [undead, setUndead] = useState(false);
  const [distance, setDistance] = useState("0");
  const [hitDice, setHitDice] = useState("1");
  const [spellResistance, setSpellResistance] = useState("0");
  const [will, setWill] = useState("0");
  const name = target.trim().replace(/\s+/g, " ");
  const id = prefix + name.toLowerCase();
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const maxRange = witchHexRange(effects, name, 100 + casterLevel * 10);
  const budgetDice = Math.min(20, casterLevel);
  const spent = effects.find((effect) => effect.id === id);
  const canUse = !spent && !restriction && name && undead && valid(distance, 0, maxRange) && valid(hitDice, 1, 8)
    && valid(spellResistance, 0, 999) && valid(will, -99, 99) && budgetDice > 0;
  const apply = () => {
    if (!canUse) return;
    const sr = Number(spellResistance);
    const check = sr > 0 ? rollD20Check(casterLevel) : undefined;
    const resistanceNote = check ? `Caster level ${check.total} vs. SR ${sr}. ` : "";
    let description: string;
    if (check && check.total < sr) {
      description = resistanceNote + "Spell resistance prevents Lay to Rest.";
    } else {
      const capacity = rollDice(budgetDice, 4, 0).total;
      const hitDiceNote = `Rolled ${capacity} Hit Dice of capacity. `;
      if (capacity < Number(hitDice)) {
        description = resistanceNote + hitDiceNote + "The target exceeds that capacity.";
      } else {
        const save = rollD20Check(Number(will));
        const negated = save.natural === 20 || save.natural !== 1 && save.total >= dc;
        description = resistanceNote + hitDiceNote
          + `Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated ? "Negates Lay to Rest." : "The undead is destroyed."}`;
      }
    }
    const effect: ActiveEffect = {
      id, name: `Lay to Rest · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1, daysRemaining: 1, description,
    };
    onEffectsChange((current) => current.some((entry) => entry.id === id) ? current : [...current, effect].slice(-20));
  };

  return <section className="class-options" aria-label="Witch Lay to Rest">
    <article>
      <h3>Lay to Rest</h3>
      <p>Standard action · range {maxRange} feet · one undead creature with up to 8 Hit Dice · Will DC {dc} · spell resistance applies</p>
      <label>Lay to Rest target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setUndead(false);
      }} /></label>
      <label><input type="checkbox" checked={undead} onChange={(event) => setUndead(event.target.checked)} /> Target is undead</label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Hit Dice<input type="number" min="1" value={hitDice} onChange={(event) => setHitDice(event.target.value)} /></label>
      <label>Target spell resistance<input type="number" min="0" max="999" value={spellResistance}
        onChange={(event) => setSpellResistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={apply}>Use Lay to Rest</button>
      {spent && <>
        <output aria-label="Lay to Rest result">{spent.name} · {spent.description}</output>
        <p>This creature cannot be targeted again today.</p>
      </>}
    </article>
  </section>;
}
