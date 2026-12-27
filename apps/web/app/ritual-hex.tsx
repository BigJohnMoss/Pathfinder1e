import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterOption } from "../../../packages/types/src/index.js";

const pendingSuccess = "ritual-hex-pending-pass-";
const pendingFailure = "ritual-hex-pending-fail-";
const grantedPrefix = "ritual-hex-granted-";
export const ritualHexFailureId = "ritual-hex-spell-failure";
export const ritualHexFatiguePrefix = "ritual-hex-fatigue-";
export const ritualHexFailureChance = 10;

export function useRitualSpellFailure(active: boolean) {
  const [lostSpell, setLostSpell] = useState("");
  return {
    resolve(spellName: string) {
      const failed = active && Math.floor(Math.random() * 100) < ritualHexFailureChance;
      setLostSpell(failed ? spellName : "");
      return !failed;
    },
    feedback: active && lostSpell && <output aria-label="Spell failure result" aria-live="polite">{lostSpell} was lost during casting.</output>,
  };
}

export function ritualHexState(effects: ActiveEffect[]) {
  const pending = effects.find(({ id }) => id.startsWith(pendingSuccess) || id.startsWith(pendingFailure));
  const granted = effects.find(({ id }) => id.startsWith(grantedPrefix));
  const hiddenFailure = Boolean(pending?.id.startsWith(pendingFailure));
  const revealedFailure = effects.some(({ id }) => id === ritualHexFailureId);
  return {
    pending,
    pendingId: pending?.id.slice((hiddenFailure ? pendingFailure : pendingSuccess).length),
    grantedId: granted?.id.slice(grantedPrefix.length),
    hiddenFailure,
    revealedFailure,
  };
}

export function completeRitualHex(hex: CharacterOption, successful: boolean, effects: ActiveEffect[]): ActiveEffect[] {
  const fatigue = (["strength", "dexterity"] as const).map((ability) => ({
    id: ritualHexFatiguePrefix + ability,
    name: `Ritual backlash (${ability})`,
    description: "Fatigued for one hour. The score is reduced by 2, and you cannot run or charge.",
    target: ability,
    bonus: -2,
    roundsRemaining: 600,
  }));
  return [...effects.filter(({ id }) => !id.startsWith(ritualHexFatiguePrefix)), ...fatigue, {
    id: (successful ? pendingSuccess : pendingFailure) + hex.id,
    name: `Beseeching the Patron · ${hex.name}`,
    description: "Attempt the ritual hex to learn whether the patron granted it.",
    target: "self",
    bonus: 0,
    roundsRemaining: 1,
    daysRemaining: 1,
  }];
}

export function revealRitualHex(effects: ActiveEffect[]): ActiveEffect[] {
  const state = ritualHexState(effects);
  if (!state.pending || !state.pendingId) return effects;
  const nextId = state.hiddenFailure ? ritualHexFailureId : grantedPrefix + state.pendingId;
  return [
    ...effects.filter(({ id }) => id !== state.pending?.id && (state.hiddenFailure ? id !== ritualHexFailureId : !id.startsWith(grantedPrefix))),
    {
      ...state.pending,
      id: nextId,
      name: state.hiddenFailure ? "Beseeching the Patron spell failure" : state.pending.name,
      description: state.hiddenFailure ? "Spells have a 10% chance to fail for one day." : "One additional hex is available until the ritual expires.",
    },
  ];
}

type RitualSkill = { name: string; total: number; effectiveRanks: number; usableUntrained?: boolean };

export function RitualHex({ eligibleHexes, skills, casterLevel, insightBonus, effects, onEffectsChange }: {
  eligibleHexes: CharacterOption[];
  skills: RitualSkill[];
  casterLevel: number;
  insightBonus: number;
  effects: ActiveEffect[];
  onEffectsChange: (update: (current: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const [hexId, setHexId] = useState("");
  const [hasFocus, setHasFocus] = useState(false);
  const [additionalModifier, setAdditionalModifier] = useState("");
  const [result, setResult] = useState("");
  const state = ritualHexState(effects);
  const choices = eligibleHexes.filter(({ id }) => id !== state.grantedId);
  const chosen = choices.find(({ id }) => id === hexId);
  const pending = eligibleHexes.find(({ id }) => id === state.pendingId);
  const granted = eligibleHexes.find(({ id }) => id === state.grantedId);
  const arcana = skills.find(({ name }) => name === "Knowledge (arcana)");
  const history = skills.find(({ name }) => name === "Knowledge (history)");
  const canCheck = (skill?: RitualSkill) => Boolean(skill && (skill.effectiveRanks > 0 || skill.usableUntrained));
  const modifier = (skill: RitualSkill) => skill.total + (casterLevel > 0 ? Math.min(5, 1 + Math.floor(casterLevel / 5)) : 0)
    + insightBonus + Number(additionalModifier || "0");
  const canPerform = chosen && hasFocus && canCheck(arcana) && canCheck(history) && Number.isInteger(Number(additionalModifier));
  const perform = () => {
    if (!canPerform || !chosen || !arcana || !history || state.pending) return;
    const successful = [arcana, arcana, history, history].map((skill) => rollD20Check(modifier(skill)).total >= 20).every(Boolean);
    onEffectsChange((current) => ritualHexState(current).pending ? current : completeRitualHex(chosen, successful, current));
    setResult("The ritual is finished. Attempt the hex to reveal the outcome.");
  };
  return <section className="class-options" aria-label="Beseeching the Patron">
    <article>
      <h3>Beseeching the Patron</h3>
      <p>Roll two secret DC 20 checks each for Knowledge (arcana) and Knowledge (history). The ritual takes 40 minutes and causes an hour of fatigue.</p>
      {effects.some(({ id }) => id.startsWith(ritualHexFatiguePrefix)) && <button type="button" onClick={() =>
        onEffectsChange((current) => current.filter(({ id }) => !id.startsWith(ritualHexFatiguePrefix)))}>Record one hour since ritual</button>}
      {state.revealedFailure && <p>Ritual failure gives your spells a 10% failure chance for one day.</p>}
      {granted && <p><strong>Extra hex: {granted.name}.</strong> {granted.benefit}</p>}
      {state.pending ? <>
        <p>Try the selected hex to reveal whether the ritual worked.</p>
        <button type="button" onClick={() => {
          onEffectsChange(revealRitualHex);
          setResult(state.hiddenFailure ? "The patron did not grant the hex." : `${pending?.name ?? "Your hex"} is available for the rest of the ritual’s duration.`);
        }}>Attempt ritual hex</button>
      </> : <>
        <label>Ritual hex<select value={chosen?.id ?? ""} onChange={(event) => setHexId(event.target.value)}>
          <option value="">Choose an eligible hex</option>
          {choices.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select></label>
        <label><input type="checkbox" checked={hasFocus} onChange={(event) => setHasFocus(event.target.checked)} /> Occult lore book worth at least 150 gp</label>
        <label>Other ritual check modifier<input type="number" step="1" value={additionalModifier}
          onChange={(event) => setAdditionalModifier(event.target.value)} /></label>
        <button type="button" disabled={!canPerform} onClick={perform}>Complete ritual (40 minutes)</button>
      </>}
      {result && <output aria-label="Ritual Hex result" aria-live="polite">{result}</output>}
    </article>
  </section>;
}
