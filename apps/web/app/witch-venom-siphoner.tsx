import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { familiarAttackKinds } from "./witch-symbiosis-attacks";
import { FamiliarPoison, siphonerPoison, siphonerPoisonId, symbiosisPoisonProfile } from "./witch-familiar-poison";
import { harvestConKey, harvestedVenom, restedSiphonerFamiliar, siphonerHarvestAttempts, VenomHarvest, type EffectSetter } from "./witch-venom-harvest";
import { clearToxicBloodSpellDose, toxicBloodSpellDoses } from "./witch-toxic-blood";

export const poisonousFamiliarFeatureId = "witch-venom-siphoner-poisonous-familiar-ex-1";
const modeKey = "witch-venom-siphoner-delivery";
const poisonKey = "witch-venom-siphoner-poison-doses";
const labels = { bite: "Bite", claw: "Claws", spit: "Spit", empower: "Empower existing venom" };
type Mode = keyof typeof labels;
const isDelivery = (kind: string): kind is "bite" | "claw" => kind === "bite" || kind === "claw";

export function replaceSiphonerFamiliar(options: Record<string, string>) {
  const updated = restedSiphonerFamiliar(options);
  delete updated[modeKey];
  delete updated[harvestConKey];
  return updated;
}

function availableModes(familiar: string) {
  const attacks: Mode[] = familiarAttackKinds(familiar).filter(isDelivery);
  if (!attacks.length) attacks.push("spit");
  if (symbiosisPoisonProfile(familiar)) attacks.push("empower");
  return attacks;
}

function modeFor(familiar: string, options: Record<string, string>) {
  if (!familiar) return undefined;
  const modes = availableModes(familiar);
  return modes.length === 1 ? modes[0] : modes.find((mode) => options[modeKey] === `${familiar}|${mode}`);
}

function poisonFor(familiar: string, mode: Mode, level: number, intelligence: number) {
  if (mode === "empower") {
    const natural = symbiosisPoisonProfile(familiar);
    if (!natural) return undefined;
    return { id: familiar, profile: { ...natural, rounds: Math.floor(natural.rounds * 1.5) }, delivery: `${natural.attack} injury` };
  }
  return {
    id: siphonerPoisonId, profile: { ...siphonerPoison, dc: Math.max(1, 10 + Math.floor(level / 2) + intelligence) },
    delivery: mode === "spit" ? "ranged touch, no damage" : `${labels[mode].toLowerCase()} injury`,
  };
}

export function siphonerFamiliarPoison(familiar: string, level: number, intelligence: number, options: Record<string, string>) {
  const mode = modeFor(familiar, options);
  return mode ? poisonFor(familiar, mode, level, intelligence) : undefined;
}

export function VenomSiphoner({ familiar = "", level, intelligence, options, onOptions, effects, onEffects, toxicBlood }: {
  familiar?: string;
  level: number;
  intelligence: number;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
  effects: ActiveEffect[];
  onEffects: EffectSetter;
  toxicBlood: boolean;
}) {
  const [selection, setSelection] = useState("");
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const [sourceId, setSourceId] = useState("");
  const mode = modeFor(familiar, options);
  const modes = familiar ? availableModes(familiar) : [];
  const poison = mode ? poisonFor(familiar, mode, level, intelligence) : undefined;
  const limit = Math.max(1, Number(options[harvestConKey]) || 0);
  const exhausted = siphonerHarvestAttempts(options) >= limit;
  const vials = harvestedVenom(effects);
  const vial = vials.find(({ effect }) => effect.id === sourceId);
  const spellDoses = toxicBloodSpellDoses(options);
  const spellDose = spellDoses.find(({ id }) => id === sourceId);
  const bleed = toxicBlood && sourceId === "bleed";
  const activePoison = vial?.poison ?? spellDose?.poison ?? (bleed && poison
    ? { ...poison, delivery: "Toxic Blood exposure" } : exhausted ? undefined : poison);
  const resolveSpellDose = () => {
    if (!spellDose) return;
    clearToxicBloodSpellDose(spellDose.id, onOptions);
    setSourceId("");
  };
  const choose = () => {
    const chosen = modes.find((value) => value === selection);
    if (!chosen) return;
    onOptions((current) => modeFor(familiar, current) ? current : { ...current, [modeKey]: `${familiar}|${chosen}` });
  };

  return <>
    <section className="class-options" aria-label="Poisonous Familiar">
      <article>
        <h3>Poisonous Familiar</h3>
        {!familiar ? <p>Select your Witch familiar in Features.</p> : mode
          ? <p>{labels[mode]} · fixed for this familiar.</p>
          : <>
            <label>Poison delivery <select value={selection} onChange={(event) => setSelection(event.target.value)}>
              <option value="">Choose delivery</option>
              {modes.map((value) => <option key={value} value={value}>{labels[value]}</option>)}
            </select></label>
            <button type="button" disabled={!modes.includes(selection as Mode)} onClick={choose}>Bind familiar poison</button>
          </>}
        {Boolean(mode) && <>
          <label><input type="checkbox" checked={confirmReplacement} onChange={(event) => setConfirmReplacement(event.target.checked)} />
            The familiar has been replaced with another of the same kind</label>
          <button type="button" disabled={!confirmReplacement} onClick={() => {
            setSelection("");
            setConfirmReplacement(false);
            onOptions(replaceSiphonerFamiliar);
          }}>Record replacement familiar</button>
        </>}
      </article>
    </section>
    {level >= 2 && familiar && <VenomHarvest poison={poison} options={options} onOptions={onOptions} onEffects={onEffects} limit={limit}
      onLimitChange={(value) => onOptions((current) => ({ ...current, [harvestConKey]: String(value) }))} />}
    {(vials.length > 0 || toxicBlood || spellDoses.length > 0) && <label>Poison source
      <select value={vial?.effect.id ?? spellDose?.id ?? (bleed ? "bleed" : "")} onChange={(event) => setSourceId(event.target.value)}>
      <option value="">Familiar attack</option>
      {toxicBlood && poison && <option value="bleed">Toxic Blood retaliation</option>}
      {vials.map(({ effect, poison: dose }, index) => <option key={effect.id} value={effect.id}>{effect.name} {index + 1} (DC {dose.profile.dc})</option>)}
      {spellDoses.map((dose, index) => <option key={dose.id} value={dose.id}>Toxic Blood spell {index + 1} · {dose.spell}</option>)}
    </select></label>}
    {spellDose && <button type="button" onClick={resolveSpellDose}>The target succeeded on the spell’s save</button>}
    <FamiliarPoison title="Familiar poison" poisonKey={poisonKey} active={activePoison} editableDc={!vial && !spellDose && mode === "empower"}
      sourceKey={sourceId}
      injuryLabel="Exposed creature"
      confirmation={vial ? "A weapon carrying this dose injured the creature"
        : spellDose ? "The target failed the spell’s Fortitude save"
        : bleed ? "This creature dealt bleed damage to me with a natural, light, or one-handed weapon"
        : mode === "spit" ? "The ranged touch attack hit this creature" : "The poison attack injured this creature"}
      options={options} onOptions={onOptions} onExposure={vial ? () => {
        onEffects((current) => current.filter(({ id }) => id !== vial.effect.id));
        setSourceId("");
      } : spellDose ? resolveSpellDose : undefined} />
  </>;
}
