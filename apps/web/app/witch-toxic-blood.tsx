import { useState, type Dispatch, type SetStateAction } from "react";
import type { CharacterSpell } from "../../../packages/types/src/index.js";
import { poisonProfile, type FamiliarPoisonDelivery } from "./witch-familiar-poison";
import type { SpellCastingEnhancement } from "./spell-casting-enhancement";

const pendingKey = "witch-toxic-blood-pending";
export const toxicBloodUsesKey = "witch-toxic-blood-uses";
export const toxicBloodFeatureId = "witch-venom-siphoner-toxic-blood-ex-6";
type OptionsSetter = Dispatch<SetStateAction<Record<string, string>>>;
type PendingDose = { id: string; spell: string; poisonId: string; dc: number; rounds: number };

function readPending(raw?: string): PendingDose[] {
  try {
    const pending = JSON.parse(raw ?? "[]");
    if (Array.isArray(pending)) return pending.filter((dose): dose is PendingDose => dose && typeof dose.id === "string"
      && typeof dose.spell === "string" && poisonProfile(dose.poisonId) && Number.isSafeInteger(dose.dc) && dose.dc > 0
      && Number.isSafeInteger(dose.rounds) && dose.rounds > 0);
  } catch { return []; }
  return [];
}

export function toxicBloodSpellDoses(options: Record<string, string>) {
  return readPending(options[pendingKey]).flatMap((dose) => {
    const profile = poisonProfile(dose.poisonId);
    return profile ? [{ ...dose, poison: {
      id: dose.poisonId, profile: { ...profile, dc: dose.dc, rounds: dose.rounds }, delivery: dose.spell,
    } satisfies FamiliarPoisonDelivery }] : [];
  });
}

export function clearToxicBloodSpellDose(id: string, onOptions: OptionsSetter) {
  onOptions((current) => ({ ...current, [pendingKey]: JSON.stringify(readPending(current[pendingKey]).filter((dose) => dose.id !== id)) }));
}

function requiresSingleFortitudeTarget(spell: CharacterSpell) {
  const target = spell.target?.trim() ?? "";
  const singleCreature = /^(?:one (?:[\w-]+ )*(?:creature|humanoid|animal|foe)|(?:[\w-]+ )*creature touched)[.]?$/i.test(target);
  return singleCreature && !spell.area && /^fortitude\b/i.test(spell.savingThrow?.trim() ?? "");
}

export function useToxicBlood({ poison, maximum, options, onOptions, restriction }: {
  poison?: FamiliarPoisonDelivery;
  maximum: number;
  options: Record<string, string>;
  onOptions: OptionsSetter;
  restriction?: string;
}): SpellCastingEnhancement {
  const [armed, setArmed] = useState(false);
  const [result, setResult] = useState("");
  const used = Math.max(0, Number(options[toxicBloodUsesKey]) || 0);
  const available = Boolean(poison && used < maximum && !restriction);
  const onCast: SpellCastingEnhancement["onCast"] = (spell, succeeded) => {
    if (!succeeded || !poison || !available || !armed || !requiresSingleFortitudeTarget(spell)) return;
    const dose = {
      id: crypto.randomUUID(), spell: spell.name, poisonId: poison.id, dc: poison.profile.dc, rounds: poison.profile.rounds,
    };
    onOptions((current) => ({
      ...current, [toxicBloodUsesKey]: String(used + 1),
      [pendingKey]: JSON.stringify([...readPending(current[pendingKey]), dose]),
    }));
    setArmed(false);
    setResult(`${spell.name} carried ${poison.profile.name}. Resolve the target’s spell save in Actions.`);
  };
  return {
    onCast,
    panel: <fieldset className="archetype-spell-controls">
      <legend>Toxic Blood</legend>
      <output aria-label="Toxic Blood uses">{Math.max(0, maximum - used)} of {maximum} spell uses remaining</output>
      <label><input type="checkbox" checked={available && armed} disabled={!available}
        onChange={(event) => { setArmed(event.target.checked); setResult(""); }} /> Add venom to the next eligible spell</label>
      <p>The spell must target one creature and require a Fortitude save.</p>
      {!poison && <p>Bind a familiar poison to enable spell delivery.</p>}
      {restriction && <p>{restriction}</p>}
      {result && <output aria-label="Toxic Blood casting result">{result}</output>}
    </fieldset>,
  };
}
