import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { scarredHexRange } from "./witch-scar-range";

type Caster = "Shaman" | "Witch";
export const protectiveLuckPrefix = (caster: Caster) => `protective-luck-${caster.toLowerCase()}-`;
const cleanName = (value: string) => value.trim().replace(/\s+/g, " ");

export function ProtectiveLuckHex({ caster, level, characterName, effects, restriction, onEffectsChange }: {
  caster: Caster;
  level: number;
  characterName: string;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [recipient, setRecipient] = useState("");
  const [distance, setDistance] = useState("30");
  const [targetId, setTargetId] = useState("");
  const [modifierInput, setModifierInput] = useState("0");
  const [acInput, setAcInput] = useState("10");
  const [result, setResult] = useState("");
  const name = cleanName(recipient);
  const maxRange = caster === "Witch" ? scarredHexRange(effects, name, 30) : 30;
  const targetKey = name.toLowerCase();
  const id = protectiveLuckPrefix(caster) + targetKey;
  const active = effects.filter(({ id: effectId }) => effectId.startsWith(protectiveLuckPrefix(caster)));
  const target = active.find((effect) => effect.id === targetId) ?? active[0];
  const rounds = level >= 16 ? 3 : level >= 8 ? 2 : 1;
  const inRange = Boolean(distance.trim()) && Number(distance) >= 0 && Number(distance) <= maxRange;
  const isSelf = targetKey === cleanName(characterName).toLowerCase() || targetKey === "self" || targetKey === "your character";
  const canGrant = !restriction && Boolean(name) && !isSelf && inRange;
  const modifier = Number(modifierInput);
  const ac = Number(acInput);
  const canRoll = Boolean(target && modifierInput.trim() && Number.isInteger(modifier)
    && Math.abs(modifier) <= 999 && Number.isInteger(ac) && ac >= 1 && ac <= 999);

  const grant = () => {
    if (!canGrant) return;
    onEffectsChange((current) => [...current.filter((effect) => effect.id !== id), {
      id, name: `Protective Luck · Roll twice · ${name}`, target: "allies" as const, bonus: 0,
      roundsRemaining: Math.max(rounds, current.find((effect) => effect.id === id)?.roundsRemaining ?? 0),
      description: "Use the lower d20 for each attack against this creature.",
    }].slice(-20));
    setTargetId(id);
    setResult("");
  };
  const roll = () => {
    if (!canRoll || !target) return;
    const first = rollD20Check(modifier);
    const second = rollD20Check(modifier);
    const worse = first.natural <= second.natural ? first : second;
    const attack = resolveAttackRoll(worse, ac);
    setResult(`Rolled ${first.natural} and ${second.natural}. Use ${worse.natural} for a total of ${worse.total} vs. AC ${ac}. ${attack.hit ? "Hit." : "Miss."}`);
  };

  return <section className="class-options" aria-label={`${caster} Protective Luck`}>
    <article>
      <h3>Protective Luck</h3>
      <p>Standard action · another creature within {maxRange} feet · {rounds} round{rounds === 1 ? "" : "s"}</p>
      <label>Protective Luck recipient<input maxLength={49} value={recipient} onChange={(event) => setRecipient(event.target.value)} /></label>
      <label>Recipient distance in feet<input type="number" min="0" max={maxRange} value={distance}
        onChange={(event) => setDistance(event.target.value)} /></label>
      {name && isSelf && <p>Choose another creature.</p>}
      <button type="button" disabled={!canGrant} title={restriction} onClick={grant}>Grant Protective Luck</button>
      {active.length > 0 && <fieldset>
        <legend>Attack against a protected creature</legend>
        <label>Protected creature<select value={target?.id ?? ""} onChange={(event) => {
          setTargetId(event.target.value);
          setResult("");
        }}>{active.map((effect) => <option key={effect.id} value={effect.id}>
          {effect.name.split(" · ").slice(2).join(" · ")} ({effect.roundsRemaining} round{effect.roundsRemaining === 1 ? "" : "s"} left)
        </option>)}</select></label>
        <label>Incoming attack modifier<input type="number" min="-999" max="999" value={modifierInput}
          onChange={(event) => setModifierInput(event.target.value)} /></label>
        <label>Recipient Armor Class<input type="number" min="1" max="999" value={acInput}
          onChange={(event) => setAcInput(event.target.value)} /></label>
        <button type="button" disabled={!canRoll} onClick={roll}>Roll protected attack</button>
        {result && <output aria-label="Protective Luck attack result">{result}</output>}
      </fieldset>}
    </article>
  </section>;
}
