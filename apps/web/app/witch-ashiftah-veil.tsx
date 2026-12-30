import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

export const protectingVeilFeatureId = "witch-ashiftah-protecting-veil-1";
export const veilDeliveryFeatureId = "witch-ashiftah-deliver-touch-spells-su-3";
export const veilWornId = "witch-ashiftah-veil-worn";
export const veilChargeId = "witch-ashiftah-touch-charge";

export const canDeliverThroughVeil = (spell: CharacterSpell) => spell.range?.trim().toLowerCase() === "touch";

export function veilTouchCharge(spell: CharacterSpell, casterLevel: number, saveDc: number): ActiveEffect {
  const hasSave = spell.savingThrow && !/^none\b/i.test(spell.savingThrow);
  return {
    id: veilChargeId, name: spell.name, target: "self", bonus: 0, roundsRemaining: 1, untilEnded: true,
    description: `Caster level ${casterLevel}${hasSave ? ` · save DC ${saveDc}` : ""}.`,
  };
}

export function ProtectingVeil({ worn, onWornChange }: { worn: boolean; onWornChange: (worn: boolean) => void }) {
  return <section className="class-options" aria-label="Protecting Veil"><article>
    <h3>Protecting Veil</h3>
    <label><input type="checkbox" checked={worn} onChange={(event) => onWornChange(event.target.checked)} /> You are wearing your protecting veil</label>
    <p>Wear your veil and commune with your patron to prepare Witch spells stored in it.</p>
  </article></section>;
}

export function VeilTouchDelivery({ charge, attackModifier, restriction, onRelease }: {
  charge?: ActiveEffect; attackModifier: number; restriction?: string; onRelease: () => void;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("20");
  const [touchAc, setTouchAc] = useState("");
  const [modifier, setModifier] = useState("0");
  const [result, setResult] = useState("");
  const valid = (value: string, minimum: number, maximum: number) => Boolean(value.trim())
    && Number.isInteger(Number(value)) && Number(value) >= minimum && Number(value) <= maximum;
  const totalModifier = attackModifier + Number(modifier);
  const ready = charge && !restriction && target.trim() && valid(distance, 0, 20)
    && valid(touchAc, 0, 999) && valid(modifier, -99, 99);
  const deliver = () => {
    if (!ready) return;
    const roll = rollD20Check(totalModifier);
    const hit = roll.natural === 20 || (roll.natural !== 1 && roll.total >= Number(touchAc));
    onRelease();
    setResult(`${target.trim()} · ranged touch ${roll.total} (rolled ${roll.natural}) vs. touch AC ${touchAc}. ${hit
      ? `${charge.name} hits. ${charge.description ?? ""} The veil mends.`
      : `${charge.name} misses. The scrap is expended and the veil mends.`}`);
  };

  return <section className="class-options" aria-label="Ashiftah touch delivery"><article>
    <h3>Deliver Touch Spells</h3>
    {!charge && <p>Cast a touch spell for veil delivery from the Spells tab.</p>}
    {charge && <>
      <output aria-label="Veil charge">{charge.name} · Held for veil delivery · {charge.description}</output>
      <p>Full-round action · ranged touch attack at up to 20 feet</p>
      <label>Veil delivery target<input maxLength={54} value={target} onChange={(event) => setTarget(event.target.value)} /></label>
      <label>Veil target distance in feet<input type="number" min={0} max={20} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Veil target touch AC<input type="number" min={0} max={999} value={touchAc} onChange={(event) => setTouchAc(event.target.value)} /></label>
      <label>Situational ranged touch modifier<input type="number" min={-99} max={99} value={modifier} onChange={(event) => setModifier(event.target.value)} /></label>
      <p>Ranged touch attack {totalModifier >= 0 ? "+" : ""}{totalModifier}</p>
      <button type="button" disabled={!ready} title={restriction} onClick={deliver}>Deliver spell through veil</button>
      <button type="button" onClick={() => { onRelease(); setResult("Held spell released."); }}>Release held spell</button>
    </>}
    {result && <output aria-label="Veil delivery result">{result}</output>}
  </article></section>;
}
