import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { rollDice, spellHasDescriptor } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

const frostfootId = "witch-winter-frostfoot-active";
const caressReadyId = "witch-winter-caress-ready";
const caressSpentId = "witch-winter-caress-spent";
const isCaress = ({ id }: ActiveEffect) => id === caressReadyId || id === caressSpentId;
export const isFrostfoot = ({ id }: ActiveEffect) => id === frostfootId;

type EffectSetter = Dispatch<SetStateAction<ActiveEffect[]>>;

export function Frostfoot({ casterLevel, landSpeed, effects, restriction, onEffects }: {
  casterLevel: number; landSpeed: number; effects: ActiveEffect[]; restriction?: string; onEffects: EffectSetter;
}) {
  const active = effects.find(isFrostfoot);
  const [surface, setSurface] = useState("ice");
  const climbing = surface === "ice-climb";
  const speed = climbing ? (active && landSpeed > 0 ? 20 : 0)
    : surface === "heavy-snow" ? Math.floor(landSpeed / 10) * 5 : landSpeed;
  const activate = () => {
    const effect: ActiveEffect = {
      id: frostfootId, name: "Frostfoot", target: "self", bonus: 0,
      roundsRemaining: casterLevel * 10 * roundsPerMinute, description: "Spider Climb on icy surfaces only.",
    };
    onEffects((current) => [...current.filter((entry) => !isFrostfoot(entry)), effect].slice(-20));
  };

  return <section className="class-options" aria-label="Winter Witch Frostfoot">
    <article>
      <h3>Frostfoot</h3>
      <label>Ice or snow terrain<select value={surface} onChange={(event) => setSurface(event.target.value)}>
        <option value="ice">Ice on the ground</option><option value="snow">Regular snow</option>
        <option value="heavy-snow">Heavy snow</option><option value="ice-climb">Icy wall or ceiling</option>
      </select></label>
      <button type="button" disabled={Boolean(restriction) || casterLevel < 1} title={restriction} onClick={activate}>Activate Frostfoot (standard action)</button>
      {active && <output aria-label="Frostfoot duration">{active.roundsRemaining} rounds remaining</output>}
      <output aria-label="Frostfoot movement">{climbing && !active ? "Activate Frostfoot to climb this surface." : `${speed} ft. per move`}</output>
      {climbing && active && <p>Keep both hands free. You can climb without checks, gain +8 racial on other Climb checks on ice, and keep Dexterity to AC while climbing. You cannot run while climbing.</p>}
      {surface === "ice" && <p>Running or charging across this ice requires no Acrobatics check.</p>}
    </article>
  </section>;
}

export type FrozenCaressCasting = {
  panel: ReactNode;
  feedback: ReactNode;
  appliesTo: (spell: CharacterSpell) => boolean;
  resolve: (spell: CharacterSpell, saveDc: number, succeeded: boolean) => void;
};

export function useFrozenCaress({ effects, restriction, onEffects }: {
  effects: ActiveEffect[]; restriction?: string; onEffects: EffectSetter;
}): FrozenCaressCasting {
  const [result, setResult] = useState("");
  const ready = effects.some(({ id }) => id === caressReadyId);
  const activate = () => {
    if (restriction || effects.some(isCaress)) return;
    const effect: ActiveEffect = {
      id: caressReadyId, name: "Frozen Caress", target: "self", bonus: 0, roundsRemaining: 1,
      description: "Infuse your next Witch touch spell this round with cold.",
    };
    onEffects((current) => [...current, effect].slice(-20));
    setResult("");
  };
  const appliesTo = (spell: CharacterSpell) => ready && spell.range?.trim().toLowerCase() === "touch";
  const resolve = (spell: CharacterSpell, saveDc: number, succeeded: boolean) => {
    const spent: ActiveEffect = {
      id: caressSpentId, name: "Frozen Caress used", target: "self", bonus: 0, roundsRemaining: 1,
      description: "You used your swift action on Frozen Caress this round.",
    };
    onEffects((current) => [...current.filter((effect) => !isCaress(effect)), spent].slice(-20));
    if (!succeeded) {
      setResult(`${spell.name} was lost. Frozen Caress deals no damage.`);
      return;
    }
    const damage = rollDice(1, 4).total;
    const dc = saveDc + (spellHasDescriptor(spell, "cold") ? 0 : 1);
    setResult(`${spell.name} gains the cold descriptor and deals ${damage} extra cold damage. ${spell.savingThrow?.trim().toLowerCase() === "none"
      ? "No saving throw." : `If the spell allows a save, use DC ${dc}. A successful save negates the added cold damage.`}`);
  };

  return {
    appliesTo, resolve,
    panel: <section className="class-options" aria-label="Winter Witch Frozen Caress"><article>
      <h3>Frozen Caress</h3>
      <button type="button" disabled={Boolean(restriction) || effects.some(isCaress)} title={restriction} onClick={activate}>
        Infuse next touch spell (swift action)
      </button>
      {ready && <output aria-label="Frozen Caress ready">Ready for your next Witch touch spell this round.</output>}
    </article></section>,
    feedback: result && <output aria-label="Frozen Caress result">{result}</output>,
  };
}
