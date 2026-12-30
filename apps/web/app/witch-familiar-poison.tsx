import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";

const poisonOptionsKey = "witch-symbiosis-poison-doses";
export type FamiliarPoisonProfile = { name: string; dc: number; rounds: number; effect: "constitution" | "dexterity" | "strength" | "dazed" | "sickened" };
export type FamiliarPoisonDelivery = { id: string; profile: FamiliarPoisonProfile; delivery: string };
const profiles: Record<string, FamiliarPoisonProfile & { attack: "bite" | "sting" }> = {
  "wizard-familiar-viper": { name: "Viper venom", attack: "bite", dc: 9, rounds: 6, effect: "constitution" },
  "witch-familiar-centipede": { name: "House centipede venom", attack: "bite", dc: 10, rounds: 2, effect: "dazed" },
  "witch-familiar-octopus": { name: "Octopus venom", attack: "bite", dc: 13, rounds: 6, effect: "strength" },
  "witch-familiar-scorpion": { name: "Greensting scorpion venom", attack: "sting", dc: 10, rounds: 6, effect: "sickened" },
  "witch-familiar-spider": { name: "Scarlet spider venom", attack: "bite", dc: 10, rounds: 4, effect: "strength" },
};
type Dose = { id: string; name: string; familiar: string; baseDc: number; dc: number; remaining: number; fortitude: number };
export const siphonerPoisonId = "siphoner-poison";
export const siphonerPoison: FamiliarPoisonProfile = { name: "Siphoner Poison", dc: 10, rounds: 6, effect: "dexterity" };
export function symbiosisPoisonProfile(familiar?: string) {
  return familiar && Object.hasOwn(profiles, familiar) ? profiles[familiar] : undefined;
}

export function poisonProfile(id: string) {
  if (id === siphonerPoisonId) return siphonerPoison;
  return symbiosisPoisonProfile(id);
}

function readDoses(raw?: string): Dose[] {
  try {
    const doses = JSON.parse(raw ?? "[]");
    if (Array.isArray(doses)) return doses.filter((dose): dose is Dose => dose && typeof dose.id === "string"
      && typeof dose.name === "string" && poisonProfile(dose.familiar) && Number.isInteger(dose.dc)
      && Number.isInteger(dose.baseDc) && Number.isInteger(dose.fortitude) && Number.isInteger(dose.remaining) && dose.remaining > 0);
  } catch { return []; }
  return [];
}

export const hasSymbiosisPoison = (options: Record<string, string>) => readDoses(options[poisonOptionsKey]).length > 0;

function poisonEffect(profile: FamiliarPoisonProfile) {
  switch (profile.effect) {
    case "constitution":
    case "dexterity": {
      const amount = rollDice(1, 2).total;
      const ability = profile.effect === "constitution" ? "Constitution" : "Dexterity";
      return `Takes ${amount} ${amount === 1 ? "point" : "points"} of ${ability} damage.`;
    }
    case "strength": return "Takes 1 point of Strength damage.";
    case "dazed": return "Dazed for 1 round.";
    case "sickened": return "Sickened for 1 round.";
  }
}

export function FamiliarPoison({ title, poisonKey, active, editableDc = false, injuryLabel, confirmation, sourceKey, options, onOptions, onExposure }: {
  title: string;
  poisonKey: string;
  active?: FamiliarPoisonDelivery;
  editableDc?: boolean;
  injuryLabel: string;
  confirmation: string;
  sourceKey?: string;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
  onExposure?: () => void;
}) {
  const [target, setTarget] = useState("");
  const [fortitude, setFortitude] = useState("0");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [confirmedSource, setConfirmedSource] = useState("");
  const [result, setResult] = useState("");
  const currentProfile = active?.profile;
  const name = target.trim().replace(/\s+/g, " ");
  const selectedDc = active ? Number((editableDc && overrides[active.id]) || active.profile.dc) : 0;
  const deliveryKey = active ? [sourceKey, active.id, active.delivery].join("|") : "";
  const confirmed = Boolean(deliveryKey && confirmedSource === deliveryKey);
  const id = (active?.id ?? "") + "|" + selectedDc + "|" + name.toLowerCase();
  const doses = readDoses(options[poisonKey]);
  const existing = doses.find((dose) => dose.id === id);
  const replace = (previousId: string, next?: Dose) => onOptions((choices) => {
    const current = readDoses(choices[poisonKey]);
    const existing = current.some((dose) => dose.id === previousId);
    const updated = current.flatMap((dose) => dose.id === previousId ? next ?? [] : [dose]);
    if (!existing && next) updated.push(next);
    return { ...choices, [poisonKey]: JSON.stringify(updated) };
  });
  const savingThrow = (modifier: number, dc: number) => {
    const roll = rollD20Check(modifier);
    return {
      passed: roll.natural === 20 || (roll.natural !== 1 && roll.total >= dc),
      detail: `Fortitude ${roll.total} (rolled ${roll.natural}) vs. DC ${dc}.`,
    };
  };
  const enabled = confirmed && name && fortitude.trim() && Number.isInteger(Number(fortitude))
    && Number.isInteger(selectedDc) && selectedDc > 0;
  const expose = () => {
    if (!enabled || !active) return;
    const { profile, id: familiar } = active;
    const dc = existing ? existing.dc + 2 : selectedDc;
    const save = savingThrow(Number(fortitude), dc);
    onExposure?.();
    setConfirmedSource("");
    if (save.passed) {
      setResult(`${name} · ${save.detail} Resisted the new dose.`);
      return;
    }
    const next = {
      id, name, familiar, baseDc: selectedDc, dc, fortitude: Number(fortitude),
      remaining: existing ? existing.remaining + Math.floor(profile.rounds / 2) : profile.rounds,
    };
    replace(id, next);
    const extension = existing ? ` Another dose extends the duration at DC ${next.dc}.` : "";
    setResult(`${name} · ${save.detail} ${poisonEffect(profile)}${extension}`);
  };
  const tick = (dose: Dose) => {
    const profile = poisonProfile(dose.familiar);
    if (!profile) return;
    const save = savingThrow(dose.fortitude, dose.dc);
    replace(dose.id, !save.passed && dose.remaining > 1 ? { ...dose, remaining: dose.remaining - 1 } : undefined);
    const outcome = save.passed ? "All doses cured." : poisonEffect(profile) + (dose.remaining === 1 ? " The poison has run its course." : "");
    setResult(`${dose.name} · ${save.detail} ${outcome}`);
  };

  if (!currentProfile && !doses.length && !result) return null;
  return <section className="class-options" aria-label={title}>
    <article>
      <h3>{title}</h3>
      {active && <>
        <p>{active.profile.name} · {active.delivery} · one save per round · one successful save cures it.</p>
        <label>{injuryLabel} <input maxLength={70} value={target} onChange={(event) => {
          setTarget(event.target.value);
          setConfirmedSource("");
        }} /></label>
        <label>Initial Fortitude modifier <input type="number" step={1} value={fortitude} onChange={(event) => setFortitude(event.target.value)} /></label>
        {editableDc ? <label>Poison DC <input type="number" step={1} min={1} value={overrides[active.id] ?? ""} placeholder={String(active.profile.dc)}
          onChange={(event) => setOverrides((current) => ({ ...current, [active.id]: event.target.value }))} /></label>
          : <p>Fortitude DC {active.profile.dc} · up to {active.profile.rounds} rounds.</p>}
        <label><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmedSource(event.target.checked ? deliveryKey : "")} /> {confirmation}</label>
        <button type="button" disabled={!enabled} onClick={expose}>Resolve poison exposure</button>
      </>}
      {doses.map((dose) => <fieldset key={dose.id}>
        <legend>{dose.name} · {poisonProfile(dose.familiar)?.name} (base DC {dose.baseDc})</legend>
        <output aria-label={`Poison status for ${dose.name}`}>{dose.remaining} {dose.remaining === 1 ? "save" : "saves"} remaining · DC {dose.dc}</output>
        <label>Fortitude modifier for {dose.name} <input type="number" step={1} value={dose.fortitude} onChange={(event) => {
          const value = Number(event.target.value);
          if (Number.isInteger(value)) replace(dose.id, { ...dose, fortitude: value });
        }} /></label>
        <button type="button" onClick={() => tick(dose)}>Resolve {dose.name}’s next poison save</button>
        <button type="button" onClick={() => replace(dose.id)}>Clear poison from {dose.name}</button>
      </fieldset>)}
      {result && <output aria-label={`${title} result`} aria-live="polite">{result}</output>}
    </article>
  </section>;
}

export function SymbiosisPoison({ familiar, options, onOptions }: {
  familiar?: string;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const profile = symbiosisPoisonProfile(familiar);
  return <FamiliarPoison title="Symbiosis poison" poisonKey={poisonOptionsKey}
    active={familiar && profile ? { id: familiar, profile, delivery: "injury" } : undefined}
    injuryLabel="Injured creature" confirmation="The poison attack injured this creature" editableDc options={options} onOptions={onOptions} />;
}
