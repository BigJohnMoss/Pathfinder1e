import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

const readyId = "witch-conduit-surge-ready";
const spentId = "witch-conduit-surge-spent";
const staggeredId = "witch-conduit-surge-staggered";
export const conduitSurgeEffect = ({ id }: ActiveEffect) => id === readyId || id === spentId || id === staggeredId;
export const conduitSurgeStaggered = (effects: ActiveEffect[]) => effects.some(({ id }) => id === staggeredId);
export const conduitSurgeResourceId = "witchConduitSurge";

export type ConduitSpellcasting = {
  casterLevelBonus: number;
  panel?: ReactNode;
  feedback?: ReactNode;
  cast: (spell: CharacterSpell, spellLevel: number, casterLevel: number) => void;
};

type SurgeResource = { maximum: number | null; used: number; onUsedChange: (uses: number) => void };

export function useConduitSurge({ level, resource, effects, fortitude, restriction, onEffects }: {
  level: number; resource?: SurgeResource; effects: ActiveEffect[]; fortitude: number; restriction?: string;
  onEffects: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [result, setResult] = useState("");
  if (!resource) return undefined;
  const ready = effects.find(({ id }) => id === readyId);
  const spent = effects.some(({ id }) => id === spentId);
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const activate = () => {
    if (!remaining || ready || spent || restriction) return;
    const bonus = rollDice(1, 4, level >= 8 ? 0 : -1).total;
    resource.onUsedChange(resource.used + 1);
    setResult("");
    const effect: ActiveEffect = {
      id: readyId, name: "Conduit Surge", target: "self", bonus, roundsRemaining: 1,
      description: `Your next spell this round gains +${bonus} caster level.`,
    };
    onEffects((current) => [...current, effect].slice(-20));
  };
  const cast: ConduitSpellcasting["cast"] = (spell, spellLevel, casterLevel) => {
    if (!ready) return;
    const dc = 10 + spellLevel + ready.bonus;
    const saveEffects = effects.filter(({ target }) => target === "savingThrows");
    const save = rollD20Check(fortitude + saveEffects.reduce((total, effect) => total + effect.bonus, 0));
    const passed = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const staggeredRounds = passed ? 0 : spellLevel * roundsPerMinute;
    const spentEffect: ActiveEffect = {
      id: spentId, name: "Conduit Surge used", target: "self", bonus: 0, roundsRemaining: 1,
      description: "You used your swift action on Conduit Surge this round.",
    };
    onEffects((current) => {
      const afterCast = current.filter(({ id }) => id !== readyId && id !== spentId &&
        !saveEffects.some((effect) => effect.id === id && effect.consumeOnUse));
      if (!staggeredRounds) return [...afterCast, spentEffect].slice(-20);
      const oldDuration = current.find(({ id }) => id === staggeredId)?.roundsRemaining ?? 0;
      const staggered: ActiveEffect = {
        id: staggeredId, name: "Staggered · Conduit Surge", target: "self", bonus: 0,
        roundsRemaining: Math.max(staggeredRounds, oldDuration), description: "Conduit Surge backlash limits your actions.",
      };
      return [...afterCast.filter(({ id }) => id !== staggeredId), spentEffect, staggered].slice(-20);
    });
    const aftermath = staggeredRounds ? `Failed. Staggered for ${spellLevel} minute${spellLevel === 1 ? "" : "s"}.`
      : passed ? "Success." : "Failed. A cantrip causes no staggered duration.";
    setResult(`${spell.name} at caster level ${casterLevel} (+${ready.bonus}). Fortitude ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${aftermath}`);
  };

  return {
    casterLevelBonus: ready?.bonus ?? 0,
    panel: <section className="class-options" aria-label="Witch Conduit Surge">
      <article>
        <h3>Conduit Surge</h3>
        <output aria-label="Conduit Surge remaining">{remaining} of {resource.maximum ?? 0} daily uses</output>
        <button type="button" disabled={!remaining || Boolean(ready || spent || restriction)} title={restriction}
          onClick={activate}>Use Conduit Surge (swift action)</button>
        {ready && <output aria-label="Conduit Surge active">{ready.description}</output>}
      </article>
    </section>,
    feedback: result && <output aria-label="Conduit Surge result">{result}</output>,
    cast,
  } satisfies ConduitSpellcasting;
}
