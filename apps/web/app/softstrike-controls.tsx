import { useState } from "react";

export const tenetOfLifeEffectId = "softstrike-tenet-of-life-shaken";

export type LifeGivingTarget = { name: string; kind: "other" | "undead" | "construct" };

export function lifeGivingBlowsEffectId(target: LifeGivingTarget) {
  return `life-giving-${target.kind[0]}-${target.name.trim().toLowerCase().slice(0, 60)}`;
}

export function legacyLifeGivingBlowsEffectId(target: LifeGivingTarget) {
  return `softstrike-life-giving-${target.kind}-${encodeURIComponent(target.name.trim().toLowerCase().toWellFormed())}`;
}

export function LifeGivingBlowsDamage({ target, rounds, onDestroy }: {
  target: string;
  rounds: number;
  onDestroy: (nonlethal: number) => void;
}) {
  const [hitPoints, setHitPoints] = useState<number | undefined>();
  const [nonlethal, setNonlethal] = useState<number | undefined>();
  const readAmount = (value: string) => value === "" ? undefined : Math.min(99999, Math.max(0, Math.trunc(Number(value)) || 0));
  const destroyed = hitPoints !== undefined && nonlethal !== undefined && nonlethal > hitPoints;
  return <>
    <p>{target} can take nonlethal damage for {rounds} more {rounds === 1 ? "round" : "rounds"}.</p>
    <label>Target current hit points<input type="number" min="0" max="99999"
      value={hitPoints ?? ""} onChange={(event) => setHitPoints(readAmount(event.target.value))} /></label>
    <label>Target accumulated nonlethal damage<input type="number" min="0" max="99999"
      value={nonlethal ?? ""} onChange={(event) => setNonlethal(readAmount(event.target.value))} /></label>
    <button type="button" disabled={!destroyed} onClick={() => { if (destroyed) onDestroy(nonlethal); }}>
      Record {target} destroyed by Life-Giving Blows
    </button>
  </>;
}

export type WholenessRecipient = { name: string; nonlethalDamage: number; willBonus?: number };

export function WholenessOfBodyControls({ spirit, kiRemaining, monkLevel, dc, selfCanHeal, unconsciousFromNonlethal, onHeal }: {
  spirit: boolean;
  kiRemaining: number;
  monkLevel: number;
  dc: number;
  selfCanHeal: boolean;
  unconsciousFromNonlethal: boolean;
  onHeal: (recipient?: WholenessRecipient) => void;
}) {
  const [recipient, setRecipient] = useState<"self" | "other" | "foe">("self");
  const [name, setName] = useState("");
  const [damage, setDamage] = useState(0);
  const [pact, setPact] = useState(false);
  const [willBonus, setWillBonus] = useState(0);
  const self = !spirit || recipient === "self";
  const attemptsPact = !self && recipient === "foe" && pact;
  const cost = attemptsPact ? 3 : 2;
  const canHeal = !unconsciousFromNonlethal && kiRemaining >= cost && (self ? selfCanHeal : Boolean(name.trim()) && (damage > 0 || attemptsPact));
  const title = spirit ? "Wholeness of Body and Spirit" : "Wholeness of Body";
  return <fieldset className="precision-damage-controls">
    <legend>{title}</legend>
    {unconsciousFromNonlethal && <p className="hint">You are unconscious from nonlethal damage and cannot use {title}.</p>}
    <p>{kiRemaining} ki available · Heal up to {monkLevel} {spirit ? "nonlethal damage" : "HP"}.</p>
    {spirit && <label>Wholeness recipient<select value={recipient} onChange={(event) => {
      setRecipient(event.target.value as typeof recipient);
      setPact(false);
    }}>
      <option value="self">Self</option><option value="other">Another creature</option><option value="foe">Unconscious foe</option>
    </select></label>}
    {!self && <>
      <label>Wholeness recipient name<input maxLength={60} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>Wholeness recipient nonlethal damage<input type="number" min="0" max="99999" value={damage}
        onChange={(event) => setDamage(Math.max(0, Math.min(99999, Math.trunc(Number(event.target.value)) || 0)))} /></label>
      {recipient === "foe" && <label className="attack-damage-toggle">
        <input type="checkbox" checked={pact} onChange={(event) => setPact(event.target.checked)} />
        Spend 1 additional ki to attempt a pact of life
      </label>}
      {attemptsPact && <label>Pact of life Will bonus (DC {dc})<input type="number" min="-99" max="99" value={willBonus}
        onChange={(event) => setWillBonus(Math.max(-99, Math.min(99, Math.trunc(Number(event.target.value)) || 0)))} /></label>}
    </>}
    <button type="button" disabled={!canHeal} onClick={() => {
      if (!canHeal) return;
      onHeal(self ? undefined : { name: name.trim(), nonlethalDamage: damage, willBonus: attemptsPact ? willBonus : undefined });
      if (!self) setDamage(Math.max(0, damage - monkLevel));
      setPact(false);
    }}>Use {title} ({cost} ki)</button>
  </fieldset>;
}
