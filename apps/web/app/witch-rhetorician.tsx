import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const integerInRange = (value: string, minimum: number, maximum: number) =>
  Boolean(value.trim()) && Number.isInteger(Number(value)) && Number(value) >= minimum && Number(value) <= maximum;

export function Rhetorician({ publicSpeakerBonus, diplomacy, effects, restriction, onEffects }: {
  publicSpeakerBonus: number; diplomacy: number; effects: ActiveEffect[]; restriction?: string;
  onEffects: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [opposed, setOpposed] = useState("15");
  const [circumstance, setCircumstance] = useState("0");
  const [seeAndHear, setSeeAndHear] = useState(false);
  const [result, setResult] = useState("");
  const [listenDc, setListenDc] = useState("15");
  const validOpponent = integerInRange(opposed, -999, 999);
  const validCircumstance = integerInRange(circumstance, -99, 99);
  const rollDebate = () => {
    if (restriction || !validOpponent || !validCircumstance || !seeAndHear) return;
    const applicable = effects.filter(({ target, skillIds }) => target === "skillChecks" &&
      (!skillIds?.length || skillIds.includes("Diplomacy")));
    const modifier = diplomacy + Number(circumstance) + applicable.reduce((total, effect) => total + effect.bonus, 0);
    const roll = rollD20Check(modifier);
    onEffects((current) => current.filter(({ id }) => !applicable.some((effect) => effect.id === id && effect.consumeOnUse)));
    setResult(`Diplomacy ${roll.total} (rolled ${roll.natural}) vs. DC ${opposed}. ${roll.total >= Number(opposed)
      ? "The opponent’s Diplomacy check fails." : "The opponent’s check stands."}`);
  };

  return <section className="class-options" aria-label="Witch Rhetorician">
    <article>
      <h3>Debater</h3>
      <p>Counter an opponent’s attempt to change the listener’s attitude or request aid.</p>
      <label>Opponent’s Diplomacy result<input type="number" min="-999" max="999" value={opposed}
        onChange={(event) => setOpposed(event.target.value)} /></label>
      <label>Debate circumstance modifier<input type="number" min="-99" max="99" value={circumstance}
        onChange={(event) => setCircumstance(event.target.value)} /></label>
      <label><input type="checkbox" checked={seeAndHear} onChange={(event) => setSeeAndHear(event.target.checked)} />
        The listener can see and hear you</label>
      <button type="button" disabled={Boolean(restriction) || !validOpponent || !validCircumstance || !seeAndHear}
        title={restriction} onClick={rollDebate}>Counterargument (immediate action)</button>
      {result && <output aria-label="Debater result">{result}</output>}
    </article>
    <article>
      <h3>Public Speaker</h3>
      <label>DC to hear you in difficult conditions<input type="number" min="-999" max="999" value={listenDc}
        onChange={(event) => setListenDc(event.target.value)} /></label>
      {integerInRange(listenDc, -999, 999) && <output aria-label="Public Speaker listening DC">
        DC {Number(listenDc) - publicSpeakerBonus} to hear you · reduced by {publicSpeakerBonus}
      </output>}
    </article>
  </section>;
}
