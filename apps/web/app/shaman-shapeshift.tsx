import { useState } from "react";
import type { ActiveEffect, CharacterAncestry } from "../../../packages/types/src/index.js";
import { activeBeastShapeFeline, beastShapeForms } from "./guardian-feline";

export const shapeshiftPrefix = "shaman-shapeshift-";
export const shapeshiftMinutesId = "shaman-shapeshift-minutes-used";
const humanoidPrefix = shapeshiftPrefix + "humanoid-";
const beastPrefix = shapeshiftPrefix + "beast-";

export function shamanShapeshiftTier(level: number) {
  if (level >= 20) return 4;
  if (level >= 16) return 3;
  if (level >= 12) return 2;
  return level >= 8 ? 1 : 0;
}

export const humanoidPolymorphForms = (ancestries: CharacterAncestry[]) => ancestries.filter(({ type, size }) =>
  (!type || type === "humanoid") && (size === "small" || size === "medium"))
  .sort((left, right) => left.name.localeCompare(right.name));

export function activeHumanoidPolymorph(effects: ActiveEffect[], ancestries: CharacterAncestry[], prefix: string) {
  const effect = effects.find(({ id, target }) => target === "self" && id.startsWith(prefix));
  const form = effect && humanoidPolymorphForms(ancestries).find(({ id }) => effect.id === prefix + id);
  if (!effect || !form) return;
  return {
    name: form.name, size: form.size, speed: form.speed, swim: form.swimSpeed ? Math.min(form.swimSpeed, 30) : undefined,
    strength: form.size === "medium" ? 2 : 0, dexterity: form.size === "small" ? 2 : 0,
    senses: form.traits.flatMap(({ sense }) => !sense ? [] : sense.kind === "darkvision" ? [{ ...sense, range: Math.min(sense.range ?? 60, 60) }]
      : [sense]), effect,
  };
}

export const shamanHumanoidForm = (effects: ActiveEffect[], level: number, ancestries: CharacterAncestry[]) =>
  shamanShapeshiftTier(level) ? undefined : activeHumanoidPolymorph(effects, ancestries, humanoidPrefix);

export const shamanBeastForm = (effects: ActiveEffect[], level: number) =>
  activeBeastShapeFeline(effects, shamanShapeshiftTier(level), beastPrefix);

export function ShamanShapeshift({ level, ancestries, used, active, restriction, onShape, onEnd }: {
  level: number;
  ancestries: CharacterAncestry[];
  used: number;
  active?: ActiveEffect;
  restriction?: string;
  onShape: (effect: ActiveEffect, minutes: number) => void;
  onEnd: () => void;
}) {
  const [picked, setPicked] = useState("");
  const [minutes, setMinutes] = useState("1");
  const tier = shamanShapeshiftTier(level);
  const spell = tier ? `Beast Shape ${["", "I", "II", "III", "IV"][tier]}` : "Alter Self";
  const forms = (tier ? beastShapeForms(tier) : humanoidPolymorphForms(ancestries))
    .map(({ id, name, size }) => ({ id: (tier ? beastPrefix : humanoidPrefix) + id, name, size }))
    .sort((left, right) => left.name.localeCompare(right.name));
  const form = forms.find(({ id }) => id === picked);
  const remaining = Math.max(0, level - used);
  const duration = Number(minutes);
  const canShape = !restriction && form && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  return <section className="class-options" aria-label="Shaman Shapeshift">
    <article>
      <h3>Shapeshift</h3>
      <p>{spell} · changing form is a standard action</p>
      <p aria-label="Shapeshift minutes left">{remaining}/{level} minutes remaining today</p>
      <label>Shapeshift form<select value={form?.id ?? ""} onChange={(event) => setPicked(event.target.value)}>
        <option value="">Choose a form</option>
        {forms.map(({ id, name, size }) => <option value={id} key={id}>{name} ({size})</option>)}
      </select></label>
      <label>Shapeshift duration in minutes<input type="number" min="1" max={Math.max(1, remaining)}
        value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
      <button type="button" disabled={!canShape} title={restriction} onClick={() => {
        if (!form || !canShape) return;
        onShape({ id: form.id, name: `Shapeshift · ${form.name}`, target: "self", bonus: 0,
          roundsRemaining: duration * 10, description: `${spell} form.` }, duration);
      }}>Change form</button>
      {active && <>
        <output aria-label="Active Shapeshift">{active.name} · {active.roundsRemaining} rounds remaining</output>
        <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={onEnd}>Return to your form</button>
      </>}
    </article>
  </section>;
}
