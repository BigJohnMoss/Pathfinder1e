import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type Caster = "Shaman" | "Witch";
export const disguiseEffectId = (caster: Caster) => `${caster.toLowerCase()}-disguise-hex`;
export const disguiseHoursId = (caster: Caster) => `${disguiseEffectId(caster)}-hours-used`;

export function DisguiseHex({ caster, level, abilityModifier, used, effect, restriction, onUse, onEnd }: {
  caster: Caster;
  level: number;
  abilityModifier: number;
  used: number;
  effect?: ActiveEffect;
  restriction?: string;
  onUse: (effect: ActiveEffect, hours: number) => void;
  onEnd: () => void;
}) {
  const [appearance, setAppearance] = useState("");
  const [hours, setHours] = useState("1");
  const [will, setWill] = useState("0");
  const [observerResult, setObserverResult] = useState("");
  const remaining = Math.max(0, level - used);
  const duration = Number(hours);
  const name = appearance.trim().replace(/\s+/g, " ");
  const canUse = !restriction && !effect && Boolean(name) && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  const dc = 10 + Math.floor(level / 2) + abilityModifier;
  const saveDc = effect?.disguiseDc ?? dc;
  const saveModifier = Number(will);
  const canRoll = Boolean(will.trim()) && Number.isInteger(saveModifier) && Math.abs(saveModifier) <= 99;
  return <section className="class-options" aria-label={`${caster} Disguise`}>
    <article>
      <h3>Disguise</h3>
      <p>Standard action · visual illusion · +10 on Disguise checks to pass as your chosen appearance</p>
      <p>Use your creature type and an apparent height within one foot of your own.</p>
      <p aria-label="Disguise hours remaining">{remaining}/{level} hours remaining today</p>
      <label>Disguise appearance<input maxLength={54} value={appearance} onChange={(event) => setAppearance(event.target.value)} /></label>
      <label>Disguise duration in hours<input type="number" min="1" max={Math.max(1, remaining)} value={hours}
        onChange={(event) => setHours(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={() => {
        if (!canUse) return;
        setObserverResult("");
        onUse({ id: disguiseEffectId(caster), name: `Disguise · ${name}`, target: "self",
          bonus: 0, roundsRemaining: duration * 600, disguiseDc: dc,
          description: "Visual illusion. An observer who interacts with the disguise can attempt a Will save to disbelieve." }, duration);
      }}>Use Disguise</button>
      {effect && <>
        <output aria-label="Active Disguise">{effect.name} · {effect.roundsRemaining} rounds remaining</output>
        <button type="button" onClick={() => { setObserverResult(""); onEnd(); }}>Dismiss Disguise</button>
        <label>Observer Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
        <button type="button" disabled={!canRoll} onClick={() => {
          const save = rollD20Check(saveModifier);
          const succeeds = save.natural === 20 || (save.natural !== 1 && save.total >= saveDc);
          setObserverResult(`Will ${save.total} (rolled ${save.natural}) vs. DC ${saveDc}. ${succeeds ? "Disbelieves the illusion." : "Believes the disguise."}`);
        }}>Roll observer’s Will save</button>
        {observerResult && <output aria-label="Disguise disbelief result">{observerResult}</output>}
      </>}
    </article>
  </section>;
}
