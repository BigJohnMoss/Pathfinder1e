import { useState } from "react";
import type { ActiveEffect, CharacterClass, CharacterOption } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";
import { hasteAttackEffect } from "./haste-effect";

export const speakerMysteriesFeatureId = "shaman-speaker-for-the-past-mysteries-of-the-past-1";
export const speakerRevelationGroupId = "shaman-speaker-revelations";
export const speakerContemplationOptionId = "shaman-speaker-contemplation-time";
const revelationSlotPrefix = "shaman-speaker-revelation-slot-";

export function normalizeSpeakerRevelations(shaman: CharacterClass | undefined, classLevel: number,
  selections: Record<string, string>, options: CharacterOption[]) {
  const keys = Object.keys(selections).filter((key) => key.startsWith(revelationSlotPrefix));
  if (!keys.length) return selections;
  const slots = (shaman?.features ?? []).filter(({ optionGroupId, level }) =>
    optionGroupId === speakerRevelationGroupId && level <= classLevel).sort((left, right) => left.level - right.level);
  const validKeys = new Set<string>();
  const taken = new Set<string>();
  for (const slot of slots) {
    const option = options.find(({ id, minimumLevel }) => id === selections[slot.id] && minimumLevel <= slot.level);
    if (!option || taken.has(option.id)) continue;
    validKeys.add(slot.id);
    taken.add(option.id);
  }
  return keys.every((key) => validKeys.has(key)) ? selections
    : Object.fromEntries(Object.entries(selections).filter(([key]) => !key.startsWith(revelationSlotPrefix) || validKeys.has(key)));
}

export function SpeakerContemplation({ time, onChange }: { time?: string; onChange: (time: string) => void }) {
  return <section className="class-options" aria-label="Daily contemplation">
    <article>
      <h3>Daily contemplation</h3>
      <label>Contemplation start time<input type="time" value={time ?? ""} onChange={(event) => onChange(event.target.value)} /></label>
      <p>Spend one hour in quiet contemplation at the chosen time to prepare Shaman spells for the day.</p>
    </article>
  </section>;
}

export function SpeakerSpeedOrSlowTime({ level, wisdomModifier, resource, onAddEffect }: {
  level: number;
  wisdomModifier: number;
  resource: DailyResource;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const [includeSelf, setIncludeSelf] = useState(true);
  const [result, setResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const range = 25 + 5 * Math.floor(level / 2);
  const dc = 13 + wisdomModifier;
  const cast = (spell: "Haste" | "Slow") => {
    if (remaining === 0) return;
    resource.onUsedChange(resource.used + 1);
    if (spell === "Haste" && includeSelf) onAddEffect(hasteAttackEffect(level));
    setResult(spell === "Slow"
      ? `Used Slow for ${level} rounds at Will DC ${dc} (spell resistance applies).`
      : `Used Haste for ${level} rounds.`);
  };

  return <section className="class-options" aria-label="Speed or Slow Time">
    <article>
      <h3>Speed or Slow Time</h3>
      <p>{remaining} of {maximum} uses remaining · Standard action</p>
      <p>Range {range} ft. · {level} rounds · Up to {level} creatures within 30 ft. of one another</p>
      <p>Haste: Fortitude DC {dc} (harmless). Slow: Will DC {dc}.</p>
      <label><input type="checkbox" checked={includeSelf} onChange={(event) => setIncludeSelf(event.target.checked)} /> Include yourself in Haste</label>
      <button type="button" disabled={remaining === 0} onClick={() => cast("Haste")}>Use Haste</button>
      <button type="button" disabled={remaining === 0} onClick={() => cast("Slow")}>Use Slow</button>
      {result && <output aria-label="Speed or Slow Time result">{result}</output>}
    </article>
  </section>;
}

export function SpeakerTimeHop({ resource }: { resource: DailyResource }) {
  const [distance, setDistance] = useState("5");
  const [passengers, setPassengers] = useState("0");
  const [inSight, setInSight] = useState(false);
  const [result, setResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const feet = Number(distance);
  const companionCount = Number(passengers);
  const validTrip = Number.isSafeInteger(feet) && feet >= 5 && feet % 5 === 0
    && passengers.trim() !== "" && Number.isSafeInteger(companionCount) && companionCount >= 0;
  const cost = feet * (1 + companionCount);
  const canHop = inSight && validTrip && cost <= remaining;
  const hop = () => {
    if (!canHop) return;
    resource.onUsedChange(resource.used + cost);
    setResult(`Teleported ${feet} ft. with ${companionCount} willing passengers. Spent ${cost} ft.`);
    setInSight(false);
  };

  return <section className="class-options" aria-label="Time Hop">
    <article>
      <h3>Time Hop</h3>
      <p>{remaining} of {maximum} ft. remaining · Move action · No attack of opportunity</p>
      <label>Teleport distance (ft.)<input type="number" min={5} step={5} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Willing passengers<input type="number" min={0} step={1} value={passengers} onChange={(event) => setPassengers(event.target.value)} /></label>
      <label><input type="checkbox" checked={inSight} onChange={(event) => setInSight(event.target.checked)} /> Destination is in sight</label>
      <p>{validTrip ? `Distance cost: ${cost} ft.` : "Use 5-foot increments and enter the number of willing passengers."}</p>
      <button type="button" disabled={!canHop} onClick={hop}>Use Time Hop</button>
      {result && <output aria-label="Time Hop result">{result}</output>}
    </article>
  </section>;
}
