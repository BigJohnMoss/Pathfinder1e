import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const eternalSlumberDoseId = "witch-eternal-slumber-dose";
const sleepPrefix = "witch-eternal-slumber-active-";
const lockPrefix = "witch-eternal-slumber-cooldown-";
const sleepLabel = "Eternal Slumber · ";
const doseLabel = "Eternal Slumber dose · ";
const validInteger = (input: string, minimum: number, maximum: number) => {
  const value = Number(input);
  return Boolean(input.trim()) && Number.isInteger(value) && value >= minimum && value <= maximum;
};

export function EternalSlumberHex({ level, intelligenceModifier, touchModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  touchModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [food, setFood] = useState("");
  const [will, setWill] = useState("0");
  const [touchAc, setTouchAc] = useState("10");
  const [willing, setWilling] = useState(false);
  const [immune, setImmune] = useState(false);
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const sleepId = sleepPrefix + key;
  const lockId = lockPrefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const dose = effects.find(({ id, eternalSlumberDc }) => id === eternalSlumberDoseId && eternalSlumberDc !== undefined);
  const sleeping = effects.filter(({ id }) => id.startsWith(sleepPrefix));
  const locked = effects.some(({ id }) => id === lockId);
  const alreadySleeping = sleeping.some(({ id }) => id === sleepId);
  const hasTarget = Boolean(name) && (immune || validInteger(will, -99, 99));
  const canTouch = hasTarget && !locked && !alreadySleeping && !restriction && (willing || validInteger(touchAc, 1, 999));
  const canPrepare = !dose && !restriction && Boolean(food.trim());

  const resolve = (ingested: boolean) => {
    if (ingested ? !dose || !hasTarget : !canTouch) return;
    if (!ingested && !willing) {
      const touch = rollD20Check(touchModifier);
      if (!resolveAttackRoll(touch, Number(touchAc)).hit) {
        setResult(`${name} · Touch ${touch.total} (rolled ${touch.natural}) vs. AC ${touchAc}. The attack misses.`);
        return;
      }
    }
    const simplyConsume = locked || alreadySleeping;
    const save = immune || simplyConsume ? undefined : rollD20Check(Number(will));
    const saveDc = ingested ? dose?.eternalSlumberDc ?? dc : dc;
    const negated = save && (save.natural === 20 || (save.natural !== 1 && save.total >= saveDc));
    onEffectsChange((current) => {
      if (ingested && !current.some(({ id }) => id === eternalSlumberDoseId)) return current;
      const next = ingested ? current.filter(({ id }) => id !== eternalSlumberDoseId) : current;
      if (simplyConsume || next.some(({ id }) => id === lockId || id === sleepId)) return next;
      const cooldown: ActiveEffect = {
        id: lockId, name: `Eternal Slumber cooldown · ${name}`, target: "enemy",
        bonus: 0, roundsRemaining: 1, daysRemaining: 1, description: "This creature cannot be targeted by Eternal Slumber for 24 hours.",
      };
      const sleep: ActiveEffect = {
        id: sleepId, name: sleepLabel + name, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
        description: "Permanent magical sleep. Wish or comparable magic, or the death of the Witch, ends it.",
      };
      return [...next, cooldown, ...(save && !negated ? [sleep] : [])].slice(-20);
    });
    if (simplyConsume) {
      setResult(`${name} consumes the dose. ${locked ? "The 24-hour limit prevents another attempt." : "Eternal Slumber is already active."}`);
    } else if (!save) {
      setResult(`${name} is immune to this magical sleep.`);
    } else {
      setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${saveDc}. ${negated
        ? "Eternal Slumber negated." : "Asleep until the hex is broken."}`);
    }
  };

  return <section className="class-options" aria-label="Witch Eternal Slumber">
    <article>
      <h3>Eternal Slumber</h3>
      <p>Permanent magical sleep · Will DC {dc} negates · each creature can be targeted once per day</p>
      <fieldset>
        <legend>Prepare one dose in food or drink</legend>
        {dose ? <>
          <output aria-label="Eternal Slumber dose">{dose.name.slice(doseLabel.length)} · Will DC {dose.eternalSlumberDc} · {dose.roundsRemaining} rounds of potency</output>
          <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== eternalSlumberDoseId))}>Discard Eternal Slumber dose</button>
        </> : <>
          <label>Food or drink for Eternal Slumber<input maxLength={54} value={food}
            onChange={(event) => setFood(event.target.value)} /></label>
          <button type="button" disabled={!canPrepare} title={restriction} onClick={() => {
            if (!canPrepare) return;
            const next: ActiveEffect = {
              id: eternalSlumberDoseId, name: doseLabel + food.trim(), target: "area", bonus: 0,
              roundsRemaining: 10, eternalSlumberDc: dc, description: "One dose. Loses potency after 1 minute or after it is consumed.",
            };
            onEffectsChange((current) => current.some(({ id }) => id === eternalSlumberDoseId) ? current : [...current, next].slice(-20));
          }}>Prepare Eternal Slumber dose</button>
        </>}
      </fieldset>
      <label>Eternal Slumber target<input maxLength={54} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will}
        onChange={(event) => setWill(event.target.value)} /></label>
      <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} />
        Target is immune to this magical sleep</label>
      <label><input type="checkbox" checked={willing} onChange={(event) => setWilling(event.target.checked)} /> Target permits the touch</label>
      {!willing && <label>Target touch AC<input type="number" min="1" max="999" value={touchAc}
        onChange={(event) => setTouchAc(event.target.value)} /></label>}
      <button type="button" disabled={!canTouch} title={restriction} onClick={() => resolve(false)}>Use Eternal Slumber by touch</button>
      {dose && <button type="button" disabled={!hasTarget} onClick={() => resolve(true)}>Record dose consumed</button>}
      {locked && <p>This creature cannot be targeted again for 24 hours.</p>}
      {result && <output aria-label="Eternal Slumber result">{result}</output>}
      {sleeping.length > 0 && <fieldset>
        <legend>Creatures in Eternal Slumber</legend>
        <p>Damage, noise, and ordinary attempts to wake these creatures leave the effect in place.</p>
        <ul aria-label="Eternal Slumber sleepers">{sleeping.map((effect) => {
          const sleeper = effect.name.slice(sleepLabel.length);
          return <li key={effect.id}>{sleeper}
            <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== effect.id))}>
              Record wish or similar magic for {sleeper}
            </button>
          </li>;
        })}</ul>
        <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => !id.startsWith(sleepPrefix)))}>
          Record the witch slain
        </button>
      </fieldset>}
    </article>
  </section>;
}
