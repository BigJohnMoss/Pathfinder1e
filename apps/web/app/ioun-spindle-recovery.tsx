import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { SpindleRecovery } from "../../../packages/types/src/index.js";

export const emptySpindleRecovery: SpindleRecovery = { damage: 0, nonlethal: 0, elapsedRounds: 0 };

export function trackSpindleWound(eligible: number, damageTaken: number, isEligible: boolean) {
  return Math.max(0, eligible + (damageTaken < 0 || isEligible ? damageTaken : 0));
}

export function SpindleRecoveryControls({ recovery, interval, onAdvance, onRegrow }: {
  recovery: SpindleRecovery;
  interval: number;
  onAdvance: (rounds: number) => void;
  onRegrow: (name: string, rounds: number) => void;
}) {
  const [minutes, setMinutes] = useState("10");
  const [partName, setPartName] = useState("");
  const [partPresent, setPartPresent] = useState(false);
  const elapsed = Number(minutes);
  const eligibleWounds = recovery.damage > 0 || recovery.nonlethal > 0;
  const regrowing = recovery.regrowing ?? [];
  const eligible = eligibleWounds || regrowing.length > 0;
  const valid = Number.isSafeInteger(elapsed) && elapsed > 0 && elapsed <= 1440;
  const roundsLeft = interval - recovery.elapsedRounds % interval;
  const part = partName.trim();
  const canRecord = Boolean(part) && regrowing.length < 20 &&
    !regrowing.some(({ name }) => name.toLowerCase() === part.toLowerCase());
  return <section className="class-options" aria-label="Pearly white spindle">
    <article>
      <h3>Pearly white spindle</h3>
      <p role="status">{recovery.damage} lethal and {recovery.nonlethal} nonlethal damage eligible for recovery.</p>
      {eligibleWounds && <p>{roundsLeft} round{roundsLeft === 1 ? "" : "s"} until the next point heals.</p>}
      <label>Minutes worn<input type="number" min="1" max="1440" value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
      <button type="button" disabled={!eligible || !valid} onClick={() => onAdvance(elapsed * roundsPerMinute)}>Advance spindle time</button>
      <p>Advance this item’s recovery between encounters. Combat rounds count toward it automatically.</p>
    </article>
    <article>
      <h3>Regrowth</h3>
      <label>Body part lost while using the spindle<input value={partName} maxLength={60}
        onChange={(event) => setPartName(event.target.value)} /></label>
      <label><input type="checkbox" checked={partPresent}
        onChange={(event) => setPartPresent(event.target.checked)} /> The severed part is present and touching</label>
      <button type="button" disabled={!canRecord} onClick={() => {
        if (!canRecord) return;
        onRegrow(part, partPresent ? 1 : rollDice(2, 10).total);
        setPartName("");
        setPartPresent(false);
      }}>Record regrowth</button>
      {regrowing.length > 0 && <ul aria-label="Parts regrowing">{regrowing.map(({ name, roundsRemaining }) =>
        <li key={name}>{name} · {roundsRemaining} round{roundsRemaining === 1 ? "" : "s"}</li>)}</ul>}
      {Boolean(recovery.lastRegrowth?.length) && <output aria-label="Completed regrowth">Regrown {recovery.lastRegrowth?.join(", ")}.</output>}
    </article>
  </section>;
}
