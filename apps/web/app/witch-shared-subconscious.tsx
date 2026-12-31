import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const sharedSubconsciousFeatureId = "witch-medium-shared-subconscious-su-6";
export const sharedSubconsciousSwiftId = "witch-shared-subconscious-action";
const failedTopicsKey = "witch-shared-subconscious-failed";
const pendingTopicKey = "witch-shared-subconscious-pending";
type Skill = { name: string; effectiveRanks: number; total: number };
type Attempt = { key: string; witch: number; undead: number; dc: number };

function failedTopics(raw?: string): string[] {
  try {
    const saved = JSON.parse(raw ?? "[]");
    if (Array.isArray(saved)) return saved.filter((value): value is string => typeof value === "string");
  } catch { return []; }
  return [];
}

function pendingTopic(raw?: string): Attempt | undefined {
  try {
    const saved = JSON.parse(raw ?? "null");
    if (saved && typeof saved.key === "string" && Number.isSafeInteger(saved.witch)
      && Number.isSafeInteger(saved.undead) && Number.isSafeInteger(saved.dc) && saved.dc > 0) return saved;
  } catch { return undefined; }
}

export function SharedSubconscious({ skills, effects, onEffect, options, onOptions, restriction, immediateActionUsed }: {
  skills: Skill[];
  effects: ActiveEffect[];
  onEffect: (effect: ActiveEffect) => void;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
  restriction?: string;
  immediateActionUsed: boolean;
}) {
  const [skillName, setSkillName] = useState("");
  const [topic, setTopic] = useState("");
  const [dc, setDc] = useState("15");
  const [distance, setDistance] = useState("");
  const [modifier, setModifier] = useState("0");
  const [eligibleTarget, setEligibleTarget] = useState(false);
  const [newCheck, setNewCheck] = useState(false);
  const [result, setResult] = useState("");
  const pending = pendingTopic(options[pendingTopicKey]);
  const trained = skills.filter(({ name, effectiveRanks }) => name.startsWith("Knowledge") && effectiveRanks > 0);
  const skill = trained.find(({ name }) => name === skillName);
  const key = `${skillName} · ${topic.trim().replace(/\s+/g, " ").toLowerCase()}`;
  const alreadyFailed = failedTopics(options[failedTopicsKey]).includes(key);
  const actionSpent = effects.some(({ id }) => id === sharedSubconsciousSwiftId);
  const actualDc = Number(dc);
  const allowed = skill && topic.trim() && !alreadyFailed && !actionSpent && !immediateActionUsed && !restriction && !pending
    && eligibleTarget && newCheck && distance.trim() && Number.isFinite(Number(distance)) && Number(distance) >= 0 && Number(distance) <= 100
    && modifier.trim() && Number.isSafeInteger(Number(modifier)) && Number.isSafeInteger(actualDc) && actualDc > 0;
  const resolve = (attempt: Attempt, chooseUndead = false) => {
    const picked = chooseUndead ? attempt.undead : attempt.witch;
    const passed = picked >= attempt.dc;
    onOptions((current) => ({
      ...current, [pendingTopicKey]: "",
      ...(!passed ? { [failedTopicsKey]: JSON.stringify([...new Set([...failedTopics(current[failedTopicsKey]), attempt.key])]) } : {}),
    }));
    setResult(`Witch ${attempt.witch} · Undead ${attempt.undead} · Used ${chooseUndead ? "undead" : "Witch"} result ${picked} vs. DC ${attempt.dc}. ${passed ? "Success." : "Failed. This check cannot be retried."}`);
  };
  const roll = () => {
    if (!allowed || !skill) return;
    onEffect({
      id: sharedSubconsciousSwiftId, name: "Shared Subconscious", target: "self",
      bonus: 0, roundsRemaining: 1, description: "You spent a swift action on Shared Subconscious.",
    });
    const attempt = { key, witch: rollD20Check(skill.total).total, undead: rollD20Check(Number(modifier)).total, dc: actualDc };
    if (attempt.undead > attempt.witch) {
      onOptions((current) => ({ ...current, [pendingTopicKey]: JSON.stringify(attempt) }));
      setResult("");
    } else resolve(attempt);
  };
  return <section className="class-options" aria-label="Shared Subconscious">
    <article>
      <h3>Shared Subconscious</h3>
      <label>Trained Knowledge skill <select value={skillName} onChange={(event) => {
        setSkillName(event.target.value);
        setEligibleTarget(false);
        setNewCheck(false);
      }}>
        <option value="">Choose a skill</option>
        {trained.map(({ name }) => <option key={name} value={name}>{name}</option>)}
      </select></label>
      <label>Knowledge topic <input maxLength={70} value={topic} onChange={(event) => {
        setTopic(event.target.value);
        setNewCheck(false);
      }} /></label>
      <label>Knowledge DC <input type="number" step={1} min={1} value={dc} onChange={(event) => setDc(event.target.value)} /></label>
      <label>Distance to intelligent undead (feet) <input type="number" min={0} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Undead Knowledge modifier <input type="number" step={1} value={modifier} onChange={(event) => setModifier(event.target.value)} /></label>
      <label><input type="checkbox" checked={eligibleTarget} onChange={(event) => setEligibleTarget(event.target.checked)} /> An intelligent undead target has ranks in this skill</label>
      <label><input type="checkbox" checked={newCheck} onChange={(event) => setNewCheck(event.target.checked)} /> I haven’t failed this Knowledge check before</label>
      {alreadyFailed && <p role="status">This check was already failed.</p>}
      {actionSpent && <p>Shared Subconscious used its swift action this round.</p>}
      {immediateActionUsed && <p>Ectoplasmic Aptitude used your immediate action this round.</p>}
      <button type="button" disabled={!allowed} title={restriction} onClick={roll}>Roll Shared Subconscious (swift action)</button>
      {pending && <>
        <output aria-label="Shared Subconscious result">Witch {pending.witch} · Undead {pending.undead}. Choose a result to compare with DC {pending.dc}.</output>
        <button type="button" onClick={() => resolve(pending, true)}>Use the undead result</button>
        <button type="button" onClick={() => resolve(pending)}>Keep the Witch result</button>
      </>}
      {!pending && result && <output aria-label="Shared Subconscious result">{result}</output>}
    </article>
  </section>;
}
