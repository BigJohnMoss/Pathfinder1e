import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const hagsEyeId = "witch-hags-eye";
export const hagsEyeMinutesUsedId = "witch-hags-eye-minutes-used";

export function advanceHagsEye(effect: ActiveEffect): ActiveEffect[] {
  return effect.hagsEye && effect.roundsRemaining > 1 ? [{
    ...effect, roundsRemaining: effect.roundsRemaining - 1, hagsEye: { ...effect.hagsEye, moved: false },
  }] : [];
}

export function HagsEyeHex({ level, used, effect, coven, restriction, onCreate, onEffectsChange }: {
  level: number;
  used: number;
  effect?: ActiveEffect;
  coven: boolean;
  restriction?: string;
  onCreate: (effect: ActiveEffect, minutes: number) => void;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [minutesInput, setMinutes] = useState("1");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [distanceInput, setDistance] = useState("");
  const [inspect, setInspect] = useState(false);
  const [clearPath, setClearPath] = useState(false);
  const [observerDistance, setObserverDistance] = useState("10");
  const [observerHasCoven, setObserverHasCoven] = useState(false);
  const minutes = Number(minutesInput);
  const remaining = Math.max(0, level - used);
  const eye = effect?.hagsEye;
  const distance = Number(distanceInput);
  const speed = inspect ? 10 : 30;
  const canCreate = !restriction && !eye && Boolean(origin.trim()) && Number.isInteger(minutes) && minutes > 0 && minutes <= remaining;
  const canMove = !restriction && eye?.concentrating && !eye.moved && Boolean(distanceInput.trim() && destination.trim())
    && clearPath && distance >= 0 && distance <= speed;
  const observerFeet = Number(observerDistance);
  const canObserve = Boolean(eye?.concentrating && coven && observerHasCoven
    && observerDistance.trim() && observerFeet >= 0 && observerFeet <= 10);
  const changeEye = (change: (state: NonNullable<ActiveEffect["hagsEye"]>) => NonNullable<ActiveEffect["hagsEye"]>) =>
    onEffectsChange((current) => current.map((entry) => entry.id === hagsEyeId && entry.hagsEye
      ? { ...entry, hagsEye: change(entry.hagsEye) } : entry));

  return <section className="class-options" aria-label="Witch Hag’s Eye">
    <article>
      <h3>Hag’s Eye</h3>
      <p>Invisible sensor. You see as if you were at its location while concentrating.</p>
      <p aria-label="Hag’s Eye minutes remaining">{remaining}/{level} minutes remaining today</p>
      {!eye && <>
        <label>Visible starting point<input maxLength={100} value={origin}
          onChange={(event) => setOrigin(event.target.value)} /></label>
        <label>Hag’s Eye duration in minutes<input type="number" min="1" max={Math.max(1, remaining)} value={minutesInput}
          onChange={(event) => setMinutes(event.target.value)} /></label>
        <button type="button" disabled={!canCreate} title={restriction} onClick={() => {
          if (!canCreate) return;
          onCreate({
            id: hagsEyeId, name: "Hag’s Eye", target: "area", bonus: 0, roundsRemaining: minutes * 10,
            description: "An invisible sensor controlled by the Witch while concentrating.",
            hagsEye: { location: origin.trim(), pathFeet: 0, moved: false, concentrating: true },
          }, minutes);
        }}>Create Hag’s Eye</button>
      </>}
      {eye && effect && <fieldset>
        <legend>Active Hag’s Eye</legend>
        <output aria-label="Hag’s Eye position">{eye.location} · {eye.pathFeet} feet travelled · {effect.roundsRemaining} rounds remaining</output>
        <button type="button" disabled={Boolean(restriction) && !eye.concentrating} onClick={() =>
          changeEye((current) => ({ ...current, concentrating: !current.concentrating }))}>
          {eye.concentrating ? "Stop concentrating on the eye" : "Resume concentrating on the eye"}
        </button>
        {!eye.concentrating && <p>The sensor is inert.</p>}
        <label><input type="checkbox" checked={inspect} onChange={(event) => setInspect(event.target.checked)} />
          Inspect floor, walls, and ceiling</label>
        <label>Eye destination<input maxLength={100} value={destination}
          onChange={(event) => setDestination(event.target.value)} /></label>
        <label>Eye travel this round in feet<input type="number" min="0" max={speed} value={distanceInput}
          onChange={(event) => setDistance(event.target.value)} /></label>
        <label><input type="checkbox" checked={clearPath} onChange={(event) => setClearPath(event.target.checked)} />
          Path stays on this plane and any opening is at least 1 inch wide</label>
        <p>Travel up to {speed} feet this round. Solid barriers block the eye.</p>
        <button type="button" disabled={!canMove} title={restriction} onClick={() => {
          if (!canMove) return;
          changeEye((current) => current.moved ? current : { ...current, moved: true,
            location: destination.trim(), pathFeet: Math.min(99999, current.pathFeet + distance) });
          setClearPath(false);
        }}>Move Hag’s Eye</button>
        {coven && <fieldset>
          <legend>Share the view with another Coven witch</legend>
          <label>Observer distance from you in feet<input type="number" min="0" max="10" value={observerDistance}
            onChange={(event) => setObserverDistance(event.target.value)} /></label>
          <label><input type="checkbox" checked={observerHasCoven} onChange={(event) => setObserverHasCoven(event.target.checked)} />
            Observer has the Coven hex</label>
          <output aria-label="Hag’s Eye sharing">{canObserve ? "The observer can see through the eye. You still control it." : "The observer cannot see through the eye."}</output>
        </fieldset>}
        <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== hagsEyeId))}>Dismiss Hag’s Eye</button>
      </fieldset>}
    </article>
  </section>;
}
