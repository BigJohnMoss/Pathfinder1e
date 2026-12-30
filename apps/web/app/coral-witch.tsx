import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const coralFamiliarFeatureId = "witch-coral-witch-coral-familiar-ex-1";
export const coralFamiliarDeadId = "witch-coral-familiar-dead";
export const coralImmovabilityFeatureId = "witch-coral-witch-immovability-ex-8";
export const coralImmovabilityEffectId = "witch-coral-immovability-active";
export const coralWavesFeatureId = "witch-coral-witch-waves-spirit-hex-1";

export function CoralFamiliarRecovery({ dead, wounded, onDeathChange, onRestore }: {
  dead: boolean;
  wounded: boolean;
  onDeathChange: (dead: boolean) => void;
  onRestore: () => void;
}) {
  const [reef, setReef] = useState(false);
  return <section aria-label="Coral familiar recovery">
    <p>Aquatic vermin · amphibious · immune to mind-affecting effects.</p>
    <label><input type="checkbox" checked={dead} onChange={(event) => onDeathChange(event.target.checked)} /> Familiar has died</label>
    {dead ? <p>Use the usual familiar replacement rules.</p> : <>
      <label><input type="checkbox" checked={reef} onChange={(event) => setReef(event.target.checked)} /> You are underwater near a coral reef</label>
      <button type="button" disabled={!reef || !wounded} onClick={onRestore}>Restore coral familiar after 8 hours</button>
    </>}
  </section>;
}

export function CoralImmovability({ level, active, onEffectsChange, restriction }: {
  level: number;
  active: boolean;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
  restriction?: string;
}) {
  const [grounded, setGrounded] = useState(false);
  const [stationary, setStationary] = useState(false);
  const canAnchor = grounded && stationary && !active && !restriction;
  const anchor = () => {
    if (!canAnchor) return;
    const effect: ActiveEffect = {
      id: coralImmovabilityEffectId, name: "Coral Witch Immovability", target: "self",
      bonus: level, roundsRemaining: 1, description: `+${level} CMD against attempts to push, pull, or move you.`,
    };
    onEffectsChange((current) => current.some(({ id }) => id === effect.id) ? current : [...current, effect].slice(-20));
    setStationary(false);
  };
  return <section className="class-options" aria-label="Coral Witch Immovability">
    <article>
      <h3>Immovability</h3>
      <label><input type="checkbox" checked={grounded} onChange={(event) => setGrounded(event.target.checked)} /> You stand on solid ground</label>
      <label><input type="checkbox" checked={stationary} onChange={(event) => setStationary(event.target.checked)} /> You stayed in the same space this round</label>
      <button type="button" disabled={!canAnchor} title={restriction} onClick={anchor}>Anchor at the end of your turn</button>
      {active && <output aria-label="Coral Witch Immovability bonus">+{level} CMD against forced movement until your next turn.</output>}
    </article>
  </section>;
}
