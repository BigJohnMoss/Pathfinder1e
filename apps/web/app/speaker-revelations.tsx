import type { CharacterClass, CharacterOption } from "../../../packages/types/src/index.js";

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
