import { useState } from "react";

export type LifeGivingTarget = { name: string; kind: "other" | "undead" | "construct" };

export function lifeGivingBlowsEffectId(target: LifeGivingTarget) {
  return `softstrike-life-giving-${target.kind}-${encodeURIComponent(target.name.trim().toLowerCase())}`;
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
