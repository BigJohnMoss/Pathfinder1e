import { useHexSaveDc } from "./hex-save-dc";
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
  const remaining = Math.max(0, level - used);
  const duration = Number(hours);
  const name = appearance.trim().replace(/\s+/g, " ");
  const canUse = !restriction && !effect && Boolean(name) && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  const dc = useHexSaveDc(caster, level, abilityModifier);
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
        onUse({ id: disguiseEffectId(caster), name: `Disguise · ${name}`, target: "self",
          bonus: 0, roundsRemaining: duration * 600, disguiseDc: dc,
          description: "Visual illusion. An observer who interacts with the disguise can attempt a Will save to disbelieve." }, duration);
      }}>Use Disguise</button>
      {effect && <>
        <output aria-label="Active Disguise">{effect.name} · {effect.roundsRemaining} rounds remaining</output>
        <button type="button" onClick={onEnd}>Dismiss Disguise</button>
        <DisguiseDisbelief dc={effect.disguiseDc ?? dc} />
      </>}
    </article>
  </section>;
}

export function DisguiseDisbelief({ dc, illusion = "disguise" }: { dc: number; illusion?: "disguise" | "wall" }) {
  const [will, setWill] = useState("0");
  const [result, setResult] = useState("");
  const modifier = Number(will);
  const canRoll = Boolean(will.trim()) && Number.isInteger(modifier) && Math.abs(modifier) <= 99;
  return <>
    <label>Observer Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
    <button type="button" disabled={!canRoll} onClick={() => {
      const save = rollD20Check(modifier);
      const succeeds = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
      setResult(`Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${succeeds ? "Disbelieves the illusion." : `Believes the ${illusion}.`}`);
    }}>Roll observer’s Will save</button>
    {result && <output aria-label={illusion === "wall" ? "Wall disbelief result" : "Disguise disbelief result"}>{result}</output>}
  </>;
}
