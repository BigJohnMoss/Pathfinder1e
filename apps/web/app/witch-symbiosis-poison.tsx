import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";

const poisonOptionsKey = "witch-symbiosis-poison-doses";
type Profile = { name: string; attack: "bite" | "sting"; dc: number; rounds: number; effect: "constitution" | "strength" | "dazed" | "sickened" };
const profiles: Record<string, Profile> = {
  "wizard-familiar-viper": { name: "Viper venom", attack: "bite", dc: 9, rounds: 6, effect: "constitution" },
  "witch-familiar-centipede": { name: "House centipede venom", attack: "bite", dc: 10, rounds: 2, effect: "dazed" },
  "witch-familiar-octopus": { name: "Octopus venom", attack: "bite", dc: 13, rounds: 6, effect: "strength" },
  "witch-familiar-scorpion": { name: "Greensting scorpion venom", attack: "sting", dc: 10, rounds: 6, effect: "sickened" },
  "witch-familiar-spider": { name: "Scarlet spider venom", attack: "bite", dc: 10, rounds: 4, effect: "strength" },
};
type Dose = { id: string; name: string; familiar: string; baseDc: number; dc: number; remaining: number; fortitude: number };
export function symbiosisPoisonProfile(familiar?: string) {
  return familiar && Object.hasOwn(profiles, familiar) ? profiles[familiar] : undefined;
}

function readDoses(raw?: string): Dose[] {
  try {
    const doses = JSON.parse(raw ?? "[]");
    if (Array.isArray(doses)) return doses.filter((dose): dose is Dose => dose && typeof dose.id === "string"
      && typeof dose.name === "string" && symbiosisPoisonProfile(dose.familiar) && Number.isInteger(dose.dc)
      && Number.isInteger(dose.baseDc) && Number.isInteger(dose.fortitude) && Number.isInteger(dose.remaining) && dose.remaining > 0);
  } catch { return []; }
  return [];
}

export const hasSymbiosisPoison = (options: Record<string, string>) => readDoses(options[poisonOptionsKey]).length > 0;

function poisonEffect(profile: Profile) {
  switch (profile.effect) {
    case "constitution": {
      const amount = rollDice(1, 2).total;
      return `Takes ${amount} ${amount === 1 ? "point" : "points"} of Constitution damage.`;
    }
    case "strength": return "Takes 1 point of Strength damage.";
    case "dazed": return "Dazed for 1 round.";
    case "sickened": return "Sickened for 1 round.";
  }
}

export function SymbiosisPoison({ familiar, options, onOptions }: {
  familiar?: string;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [target, setTarget] = useState("");
  const [fortitude, setFortitude] = useState("0");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState("");
  const currentProfile = symbiosisPoisonProfile(familiar);
  const name = target.trim().replace(/\s+/g, " ");
  const selectedDc = currentProfile && familiar ? Number(overrides[familiar] || currentProfile.dc) : 0;
  const id = (familiar ?? "") + "|" + selectedDc + "|" + name.toLowerCase();
  const doses = readDoses(options[poisonOptionsKey]);
  const existing = doses.find((dose) => dose.id === id);
  const replace = (previousId: string, next?: Dose) => onOptions((choices) => {
    const current = readDoses(choices[poisonOptionsKey]);
    const existing = current.some((dose) => dose.id === previousId);
    const updated = current.flatMap((dose) => dose.id === previousId ? next ?? [] : [dose]);
    if (!existing && next) updated.push(next);
    return { ...choices, [poisonOptionsKey]: JSON.stringify(updated) };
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
    if (!enabled || !familiar || !currentProfile) return;
    const dc = existing ? existing.dc + 2 : selectedDc;
    const save = savingThrow(Number(fortitude), dc);
    setConfirmed(false);
    if (save.passed) {
      setResult(`${name} · ${save.detail} Resisted the new dose.`);
      return;
    }
    const next = {
      id, name, familiar, baseDc: selectedDc, dc, fortitude: Number(fortitude),
      remaining: existing ? existing.remaining + Math.floor(currentProfile.rounds / 2) : currentProfile.rounds,
    };
    replace(id, next);
    const extension = existing ? ` Another dose extends the duration at DC ${next.dc}.` : "";
    setResult(`${name} · ${save.detail} ${poisonEffect(currentProfile)}${extension}`);
  };
  const tick = (dose: Dose) => {
    const profile = symbiosisPoisonProfile(dose.familiar);
    if (!profile) return;
    const save = savingThrow(dose.fortitude, dose.dc);
    replace(dose.id, !save.passed && dose.remaining > 1 ? { ...dose, remaining: dose.remaining - 1 } : undefined);
    const outcome = save.passed ? "All doses cured." : poisonEffect(profile) + (dose.remaining === 1 ? " The poison has run its course." : "");
    setResult(`${dose.name} · ${save.detail} ${outcome}`);
  };

  if (!currentProfile && !doses.length && !result) return null;
  return <section className="class-options" aria-label="Symbiosis poison">
    <article>
      <h3>Symbiosis poison</h3>
      {currentProfile && familiar && <>
        <p>{currentProfile.name} · injury · one save per round · one successful save cures it.</p>
        <label>Injured creature <input maxLength={70} value={target} onChange={(event) => {
          setTarget(event.target.value);
          setConfirmed(false);
        }} /></label>
        <label>Initial Fortitude modifier <input type="number" step={1} value={fortitude} onChange={(event) => setFortitude(event.target.value)} /></label>
        <label>Poison DC <input type="number" step={1} min={1} value={overrides[familiar] ?? ""} placeholder={String(currentProfile.dc)}
          onChange={(event) => setOverrides((current) => ({ ...current, [familiar]: event.target.value }))} /></label>
        <label><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> The poison attack injured this creature</label>
        <button type="button" disabled={!enabled} onClick={expose}>Resolve poison exposure</button>
      </>}
      {doses.map((dose) => <fieldset key={dose.id}>
        <legend>{dose.name} · {symbiosisPoisonProfile(dose.familiar)?.name} (base DC {dose.baseDc})</legend>
        <output aria-label={`Poison status for ${dose.name}`}>{dose.remaining} {dose.remaining === 1 ? "save" : "saves"} remaining · DC {dose.dc}</output>
        <label>Fortitude modifier for {dose.name} <input type="number" step={1} value={dose.fortitude} onChange={(event) => {
          const value = Number(event.target.value);
          if (Number.isInteger(value)) replace(dose.id, { ...dose, fortitude: value });
        }} /></label>
        <button type="button" onClick={() => tick(dose)}>Resolve {dose.name}’s next poison save</button>
        <button type="button" onClick={() => replace(dose.id)}>Clear poison from {dose.name}</button>
      </fieldset>)}
      {result && <output aria-label="Symbiosis poison result" aria-live="polite">{result}</output>}
    </article>
  </section>;
}
