import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const flightHexIds = {
  Shaman: { prefix: "unsworn-flight-", fly: "unsworn-flight-fly", featherFall: "unsworn-flight-feather-fall",
    levitate: "unsworn-flight-levitate", minutesUsed: "unsworn-flight-minutes-used", levitateUsed: "unsworn-flight-levitate-used" },
  Witch: { prefix: "witch-flight-", fly: "witch-flight-fly", featherFall: "witch-flight-feather-fall",
    levitate: "witch-flight-levitate", minutesUsed: "witch-flight-minutes-used", levitateUsed: "witch-flight-levitate-used" },
} as const;

export function flightSpellSpeed(armorCategory: string, load: string) {
  if (load === "overloaded") return 0;
  return [armorCategory, load].some((value) => value === "medium" || value === "heavy") ? 40 : 60;
}

export function FlightHex({ caster, level, casterLevel, effects, levitateUsed, minutesUsed, flySpeed, restriction, onActivate, onEnd }: {
  caster: keyof typeof flightHexIds;
  restriction?: string;
  level: number;
  casterLevel: number;
  effects: ActiveEffect[];
  levitateUsed: boolean;
  minutesUsed: number;
  flySpeed: number | undefined;
  onActivate: (effect: ActiveEffect, use?: { id: string; value: string }) => void;
  onEnd: (id: string) => void;
}) {
  const [minutes, setMinutes] = useState("1");
  const ids = flightHexIds[caster];
  const featherFall = effects.find(({ id }) => id === ids.featherFall);
  const levitate = effects.find(({ id }) => id === ids.levitate);
  const fly = effects.find(({ id }) => id === ids.fly);
  const remaining = Math.max(0, level - minutesUsed);
  const duration = Number(minutes);
  const canFly = !restriction && !fly && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  const activate = (id: string, name: string, description: string, roundsRemaining: number, bonus = 0, use?: { id: string; value: string }) =>
    onActivate({ id, name, description, target: "self", bonus, roundsRemaining }, use);

  return (
    <section className="class-options" aria-label={caster === "Witch" ? "Witch Flight hex" : "Flight hex"}>
      <header><h2>Flight</h2><p>Personal effects. Gain a +4 racial bonus on Swim checks while you have this hex.</p></header>
      <article>
        <h3>Feather Fall</h3>
        <p>At will · immediate action while falling · descend 60 feet per round and land safely during the effect.</p>
        <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() => activate(ids.featherFall, "Flight hex Feather Fall",
          "Falls at 60 feet per round. Landing during the effect deals no falling damage.", casterLevel)}>Use Feather Fall</button>
        {featherFall && <p>{featherFall.roundsRemaining} {featherFall.roundsRemaining === 1 ? "round" : "rounds"} of Feather Fall remaining.</p>}
        {featherFall && <button type="button" onClick={() => onEnd(ids.featherFall)}>Record landing</button>}
      </article>
      {level >= 3 && <article>
        <h3>Levitate</h3>
        <p>Once per day · standard action · move vertically up to 20 feet as a move action each round.</p>
        <button type="button" disabled={levitateUsed || Boolean(restriction)} title={restriction} onClick={() => activate(ids.levitate, "Flight hex Levitate",
          "Vertical movement only. Weapon attacks take an increasing penalty from −1 to −5. A full round spent stabilizing resets the penalty to −1.",
          casterLevel * 10, 0, { id: ids.levitateUsed, value: "yes" })}>Use Levitate</button>
        {levitate && <p>{levitate.roundsRemaining} rounds of Levitate remaining.</p>}
        {levitate && <button type="button" onClick={() => onEnd(ids.levitate)}>Dismiss Levitate</button>}
      </article>}
      {level >= 5 && <article>
        <h3>Fly</h3>
        <p aria-label="Flight minutes remaining">{remaining}/{level} minutes remaining today</p>
        <label>Flight duration in minutes<input type="number" min="1" max={Math.max(1, remaining)} value={minutes}
          onChange={(event) => setMinutes(event.target.value)} /></label>
        <button type="button" disabled={!canFly} title={restriction} onClick={() => {
          if (!canFly) return;
          activate(ids.fly, "Flight hex Fly", "Good maneuverability. Ascend at half speed and descend at double speed. When the effect expires aloft, descend 60 feet per round for 1d6 rounds before falling.",
            duration * 10, 4 + Math.floor(casterLevel / 2), { id: ids.minutesUsed, value: String(minutesUsed + duration) });
        }}>Use Fly</button>
        {fly && <p>{fly.roundsRemaining} rounds of flight remaining · {flySpeed ?? 0} feet · good maneuverability.</p>}
        {fly && <button type="button" onClick={() => onEnd(ids.fly)}>End Fly</button>}
      </article>}
    </section>
  );
}
