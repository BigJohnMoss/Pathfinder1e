import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import { poisonProfile, type FamiliarPoisonDelivery } from "./witch-familiar-poison";

const dosePrefix = "witch-venom-harvested-dose:";
const attemptsKey = "witch-venom-siphoner-harvest-attempts";
export const harvestConKey = "witch-venom-siphoner-harvest-con";
export type EffectSetter = Dispatch<SetStateAction<ActiveEffect[]>>;

export function restedSiphonerFamiliar(options: Record<string, string>) {
  const updated = { ...options };
  delete updated[attemptsKey];
  return updated;
}

export function harvestedVenom(effects: ActiveEffect[]) {
  return effects.flatMap((effect) => {
    if (!effect.id.startsWith(dosePrefix)) return [];
    const [, id, rounds, savedDc] = effect.id.split(":");
    const profile = poisonProfile(id);
    const duration = Number(rounds);
    const dc = /^\d+$/.test(savedDc ?? "") ? Number(savedDc) : effect.bonus;
    if (!profile || !Number.isSafeInteger(duration) || duration < 1 || !Number.isSafeInteger(dc) || dc < 1) return [];
    return [{ effect, poison: {
      id, profile: { ...profile, dc, rounds: duration }, delivery: "harvested injury dose",
    } satisfies FamiliarPoisonDelivery }];
  });
}

export const siphonerHarvestAttempts = (options: Record<string, string>) => Math.max(0, Number(options[attemptsKey]) || 0);

export function VenomHarvest({ poison, options, onOptions, onEffects, limit, onLimitChange }: {
  poison?: FamiliarPoisonDelivery;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
  onEffects: EffectSetter;
  limit: number;
  onLimitChange: (limit: number) => void;
}) {
  const [cooperative, setCooperative] = useState(true);
  const [skill, setSkill] = useState("0");
  const [dc, setDc] = useState("10");
  const [result, setResult] = useState("");
  const validCheck = cooperative || (skill.trim() && Number.isSafeInteger(Number(skill)) && Number.isSafeInteger(Number(dc)) && Number(dc) > 0);
  const used = siphonerHarvestAttempts(options);
  const remaining = Math.max(0, limit - used);
  const collect = () => {
    if (!poison || !remaining || !validCheck) return;
    onOptions((current) => ({ ...current, [attemptsKey]: String(siphonerHarvestAttempts(current) + 1) }));
    if (!cooperative) {
      const { total } = rollD20Check(Number(skill));
      if (total < Number(dc)) {
        setResult(`Handle Animal ${total} vs. DC ${dc}. No dose collected. Venom Expert prevents exposure.`);
        return;
      }
    }
    const vial: ActiveEffect = {
      id: dosePrefix + [poison.id, poison.profile.rounds, poison.profile.dc, crypto.randomUUID()].join(":"),
      name: `Harvested ${poison.profile.name}`, target: "self",
      bonus: 0, roundsRemaining: 1, daysRemaining: 1,
      description: `One dose · Fortitude DC ${poison.profile.dc}`,
    };
    onEffects((current) => [...current, vial].slice(-20));
    setResult("Spent 10 minutes and collected one dose without exposure.");
  };
  return <section className="class-options" aria-label="Venom Expert">
    <article>
      <h3>Venom Expert</h3>
      <label>Familiar’s Constitution modifier <input type="number" step={1} value={options[harvestConKey] ?? "0"} onChange={(event) => {
        const value = Number(event.target.value);
        if (Number.isSafeInteger(value)) onLimitChange(value);
      }} /></label>
      <output aria-label="Venom harvest attempts">{remaining} of {limit} attempts remaining until the familiar rests.</output>
      {!remaining && <p>The familiar’s poison attacks are unavailable until it rests.</p>}
      <label><input type="checkbox" checked={cooperative} onChange={(event) => setCooperative(event.target.checked)} /> The familiar cooperates</label>
      {!cooperative && <>
        <label>Handle Animal modifier <input type="number" step={1} value={skill} onChange={(event) => setSkill(event.target.value)} /></label>
        <label>Handle Animal DC (10 + familiar HD + Wisdom modifier) <input type="number" min={1} step={1} value={dc} onChange={(event) => setDc(event.target.value)} /></label>
      </>}
      <button type="button" disabled={!poison || !remaining || !validCheck} onClick={collect}>Spend 10 minutes to collect venom</button>
      <button type="button" disabled={!used} onClick={() => {
        onOptions(restedSiphonerFamiliar);
        setResult("The familiar has rested.");
      }}>Record familiar rest</button>
      {result && <output aria-label="Venom harvest result">{result}</output>}
    </article>
  </section>;
}
