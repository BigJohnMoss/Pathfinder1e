import { useState, type Dispatch, type SetStateAction } from "react";
import { familiarAttackKinds } from "./witch-symbiosis-attacks";
import { FamiliarPoison, siphonerPoison, siphonerPoisonId, symbiosisPoisonProfile } from "./witch-familiar-poison";

export const poisonousFamiliarFeatureId = "witch-venom-siphoner-poisonous-familiar-ex-1";
const modeKey = "witch-venom-siphoner-delivery";
const poisonKey = "witch-venom-siphoner-poison-doses";
const labels = { bite: "Bite", claw: "Claws", spit: "Spit", empower: "Empower existing venom" };
type Mode = keyof typeof labels;
const isDelivery = (kind: string): kind is "bite" | "claw" => kind === "bite" || kind === "claw";

export function replaceSiphonerFamiliar(options: Record<string, string>) {
  const updated = { ...options };
  delete updated[modeKey];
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

export function VenomSiphoner({ familiar = "", level, intelligence, options, onOptions }: {
  familiar?: string;
  level: number;
  intelligence: number;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [selection, setSelection] = useState("");
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const mode = modeFor(familiar, options);
  const modes = familiar ? availableModes(familiar) : [];
  const poison = mode ? poisonFor(familiar, mode, level, intelligence) : undefined;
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
        {Boolean(mode && modes.length > 1) && <>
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
    <FamiliarPoison title="Familiar poison" poisonKey={poisonKey} active={poison} editableDc={mode === "empower"}
      injuryLabel="Exposed creature"
      confirmation={mode === "spit" ? "The ranged touch attack hit this creature" : "The poison attack injured this creature"}
      options={options} onOptions={onOptions} />
  </>;
}
