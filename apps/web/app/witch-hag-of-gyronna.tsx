import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";

type EffectSetter = Dispatch<SetStateAction<ActiveEffect[]>>;
export const sunderHopeEffectId = "witch-gyronna-sunder-hope";
export const hagCronyEffectId = "witch-gyronna-hag-crony";
const hagHitPoints = 92;

export function SunderHope({ level, intelligence, resource, effects, onEffects, restriction }: {
  level: number;
  intelligence: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffects: EffectSetter;
  restriction?: string;
}) {
  const [victim, setVictim] = useState("");
  const [distance, setDistance] = useState("");
  const [effectId, setEffectId] = useState("");
  const [effectName, setEffectName] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [responding, setResponding] = useState(false);
  const [caster, setCaster] = useState("");
  const [will, setWill] = useState("0");
  const [result, setResult] = useState("");
  const active = effects.filter(({ target }) => target === "enemy");
  const linkedEffect = active.find(({ id }) => id === effectId);
  const effect = linkedEffect?.name ?? effectName.trim();
  const spentAction = effects.some(({ id }) => id === sunderHopeEffectId);
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const dc = 10 + Math.floor(level / 2) + intelligence;
  const eligibleResponse = !responding || (caster.trim() && will.trim() && Number.isSafeInteger(Number(will)));
  const canDismiss = remaining > 0 && !restriction && !spentAction && victim.trim() && effect && confirmed
    && (!effectId || linkedEffect) && distance.trim() && Number(distance) >= 0 && Number(distance) <= 30 && eligibleResponse;
  const dismiss = () => {
    if (!canDismiss) return;
    resource.onUsedChange(resource.used + 1);
    const spent: ActiveEffect = {
      id: sunderHopeEffectId, name: "Sunder Hope", target: "self",
      bonus: 0, roundsRemaining: 1, description: "You used Sunder Hope as an immediate action.",
    };
    onEffects((current) => [...current.filter(({ id }) => id !== linkedEffect?.id && id !== sunderHopeEffectId), spent].slice(-20));
    setConfirmed(false);
    setEffectId("");
    const outcome = `${effect} ends on ${victim.trim()}.`;
    if (!responding) {
      setResult(outcome);
      return;
    }
    const save = rollD20Check(Number(will));
    const passed = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const response = passed ? "The beneficial effect proceeds." : `The beneficial effect is wasted. ${victim.trim()} takes ${rollDice(1, 4).total} Wisdom damage.`;
    setResult(`${outcome} ${caster.trim()} rolled Will ${save.total} (natural ${save.natural}) vs. DC ${dc}. ${response}`);
  };
  return <section className="class-options" aria-label="Sunder Hope"><article>
    <h3>Sunder Hope</h3>
    <output aria-label="Sunder Hope daily uses">{remaining} of {maximum} uses remaining · Will DC {dc}</output>
    <label>Affected creature <input value={victim} maxLength={70} onChange={(event) => {
      setVictim(event.target.value);
      setConfirmed(false);
    }} /></label>
    <label>Distance to affected creature (feet) <input type="number" min={0} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
    {active.length > 0 && <label>Tracked effect to dismiss <select value={linkedEffect?.id ?? ""} onChange={(event) => {
      setEffectId(event.target.value);
      setConfirmed(false);
    }}>
      <option value="">Enter a table effect</option>
      {active.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </select></label>}
    {!linkedEffect && <label>Mind-affecting effect <input value={effectName} maxLength={70} onChange={(event) => {
      setEffectName(event.target.value);
      setEffectId("");
      setConfirmed(false);
    }} /></label>}
    <label><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
      My mind-affecting spell, spell-like ability, or hex still affects this creature and originally lasted longer than 1 round</label>
    <label><input type="checkbox" checked={responding} onChange={(event) => setResponding(event.target.checked)} />
      Another creature is targeting it with a beneficial spell or ability</label>
    {responding && <>
      <label>Beneficial effect’s caster <input maxLength={70} value={caster} onChange={(event) => setCaster(event.target.value)} /></label>
      <label>Caster’s Will modifier <input type="number" step={1} value={will} onChange={(event) => setWill(event.target.value)} /></label>
    </>}
    <button type="button" disabled={!canDismiss} title={restriction} onClick={dismiss}>Dismiss with Sunder Hope (immediate action)</button>
    {result && <output aria-label="Sunder Hope result">{result}</output>}
  </article></section>;
}

export function HagCrony({ level, resource, effects, onEffects, restriction }: {
  level: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffects: EffectSetter;
  restriction?: string;
}) {
  const [startingHp, setStartingHp] = useState(String(hagHitPoints));
  const [result, setResult] = useState("");
  const hag = effects.find(({ id }) => id === hagCronyEffectId);
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const hp = Number(startingHp);
  const departureHp = Math.floor(hagHitPoints / 2);
  const canCall = remaining > 0 && !hag && !restriction && Number.isSafeInteger(hp) && hp > departureHp && hp <= hagHitPoints;
  const end = () => onEffects((current) => current.filter(({ id }) => id !== hagCronyEffectId));
  const summon = () => {
    if (!canCall) return;
    resource.onUsedChange(resource.used + 1);
    const summoned: ActiveEffect = {
      id: hagCronyEffectId, name: "Hag Crony", target: "allies",
      bonus: 0, summonedHitPoints: hp, roundsRemaining: level, description: "Summoned night hag from the Shadow Plane.",
    };
    onEffects((current) => [...current.filter(({ id }) => id !== hagCronyEffectId), summoned].slice(-20));
    setResult("");
  };
  const currentHp = (hp: number) => {
    if (!Number.isSafeInteger(hp) || hp < 0 || hp > hagHitPoints) return;
    setStartingHp(String(hp));
    if (hp <= departureHp) {
      end();
      setResult(`The night hag falls to ${hp} HP and flees to the Shadow Plane.`);
      return;
    }
    onEffects((current) => current.map((effect) => effect.id === hagCronyEffectId ? { ...effect, summonedHitPoints: hp } : effect));
  };
  return <section className="class-options" aria-label="Hag Crony"><article>
    <h3>Hag Crony</h3>
    <output aria-label="Hag Crony weekly uses">{remaining} of {maximum} calls remaining this week</output>
    {hag ? <>
      <output aria-label="Hag Crony duration">{hag.roundsRemaining} rounds remaining</output>
      <p>Night hag · AC 25 · SR 24 · up to {hagHitPoints} HP · leaves at {departureHp} HP.</p>
      <label>Night hag current HP <input type="number" min={0} max={hagHitPoints} value={hag.summonedHitPoints ?? hagHitPoints}
        onChange={(event) => { if (event.target.value) currentHp(Number(event.target.value)); }} /></label>
    </> : <>
      <label>Night hag starting HP <input type="number" min={departureHp + 1} max={hagHitPoints} value={startingHp}
        onChange={(event) => setStartingHp(event.target.value)} /></label>
      <button type="button" disabled={!canCall} title={restriction} onClick={summon}>Call night hag (full-round action)</button>
    </>}
    <p>The night hag follows commands compatible with her alignment and goals.</p>
    <button type="button" disabled={resource.used === 0} onClick={() => {
      end();
      resource.onUsedChange(0);
      setResult("A week has passed. Hag Crony calls are restored.");
    }}>Record a week passed</button>
    {result && <output aria-label="Hag Crony result">{result}</output>}
  </article></section>;
}
