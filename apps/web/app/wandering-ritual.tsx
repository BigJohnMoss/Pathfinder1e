import { useState } from "react";
import type { ActiveEffect, CharacterOption } from "../../../packages/types/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";

export const wanderingRitualPrefix = "wandering-ritual-";

export function WanderingRitual({ spirits, primary, active, resource, onStart, onEnd, onAdvance }: {
  spirits: CharacterOption[];
  primary?: string;
  active?: ActiveEffect;
  resource: { used: number; maximum: number | null };
  onStart: (spirit: CharacterOption) => void;
  onEnd: () => void;
  onAdvance: (rounds: number) => void;
}) {
  const [spiritId, setSpiritId] = useState("");
  const [minutes, setMinutes] = useState("1");
  const available = spirits.filter(({ id }) => id !== primary);
  const spirit = available.find(({ id }) => id === spiritId);
  const maximum = resource.maximum ?? 0;
  const rounds = Number(minutes) * roundsPerMinute;
  const canAdvance = Number.isSafeInteger(rounds) && rounds > 0;
  return <section className="class-options" aria-label="Wandering Ritual">
    <article>
      <h3>Wandering Ritual</h3>
      <p>{Math.max(0, maximum - resource.used)} of {maximum} uses remaining.</p>
      {active ? <>
        <p>{active.name} · {Math.ceil(active.roundsRemaining / roundsPerMinute)} minutes remaining.</p>
        <label>Wandering Ritual minutes elapsed<input type="number" min="1" step="1" value={minutes}
          onChange={(event) => setMinutes(event.target.value)} /></label>
        <button type="button" disabled={!canAdvance} onClick={() => onAdvance(rounds)}>Advance Wandering Ritual time</button>
        <button type="button" onClick={onEnd}>Dismiss wandering spirit (free action)</button>
      </> : <>
        <label>Nearby spirit<select value={spirit?.id ?? ""} onChange={(event) => setSpiritId(event.target.value)}>
          <option value="">Choose a nearby spirit</option>
          {available.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select></label>
        <button type="button" disabled={!spirit || resource.used >= maximum}
          onClick={() => spirit && onStart(spirit)}>Complete Wandering Ritual (1 minute)</button>
      </>}
    </article>
  </section>;
}
