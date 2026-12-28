import { useState } from "react";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { SpindleRecovery } from "../../../packages/types/src/index.js";

export const emptySpindleRecovery: SpindleRecovery = { damage: 0, nonlethal: 0, elapsedRounds: 0 };

export function trackSpindleWound(eligible: number, damageTaken: number, isEligible: boolean) {
  return Math.max(0, eligible + (damageTaken < 0 || isEligible ? damageTaken : 0));
}

export function SpindleRecoveryControls({ recovery, interval, onAdvance }: {
  recovery: SpindleRecovery;
  interval: number;
  onAdvance: (rounds: number) => void;
}) {
  const [minutes, setMinutes] = useState("10");
  const elapsed = Number(minutes);
  const eligible = recovery.damage > 0 || recovery.nonlethal > 0;
  const valid = Number.isSafeInteger(elapsed) && elapsed > 0 && elapsed <= 1440;
  const roundsLeft = interval - recovery.elapsedRounds % interval;
  return <section className="class-options" aria-label="Pearly white spindle">
    <article>
      <h3>Pearly white spindle</h3>
      <p role="status">{recovery.damage} lethal and {recovery.nonlethal} nonlethal damage eligible for recovery.</p>
      {eligible && <p>{roundsLeft} round{roundsLeft === 1 ? "" : "s"} until the next point heals.</p>}
      <label>Minutes worn<input type="number" min="1" max="1440" value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
      <button type="button" disabled={!eligible || !valid} onClick={() => onAdvance(elapsed * roundsPerMinute)}>Advance spindle time</button>
      <p>Advance this item’s recovery between encounters. Combat rounds count toward it automatically.</p>
    </article>
  </section>;
}
