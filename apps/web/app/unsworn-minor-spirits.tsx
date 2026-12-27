import type { CharacterOption } from "../../../packages/types/src/index";
import type { unswornMinorHexSlots } from "../../../packages/engine/src/shaman-spirit-hexes.js";

export function UnswornMinorSpirits({ slots, options, selected, casterLevel, saveDc, onChange }: {
  slots: ReturnType<typeof unswornMinorHexSlots>;
  options: CharacterOption[];
  selected: Record<string, string>;
  casterLevel: number;
  saveDc: number;
  onChange: (id: string, value: string) => void;
}) {
  if (!slots.length) return null;
  return (
    <section className="class-options" aria-label="Minor Spirits">
      <header>
        <h2>Minor Spirits</h2>
        <p>Choose your next hexes, then refresh the Shaman’s day in Spells to bind them.</p>
        <p>Both lists use Shaman level {casterLevel} and Wisdom. Hex save DC {saveDc}.</p>
      </header>
      {slots.map(({ id, pendingId, level }) => {
        const active = options.find((option) => option.id === selected[id]);
        const next = options.filter((option) => !slots.some((slot) => slot.id !== id &&
          (selected[slot.id] === option.id || selected[slot.pendingId] === option.id)));
        return (
          <article key={id}>
            <label>
              Minor Spirit level {level}
              <select value={selected[pendingId] ?? ""} onChange={(event) => onChange(pendingId, event.target.value)}>
                <option value="">{active ? "Keep current hex" : "Choose a hex"}</option>
                <optgroup label="Shaman hexes">
                  {next.filter(({ groupId }) => groupId === "shaman-hexes").map(({ id: optionId, name }) =>
                    <option key={optionId} value={optionId}>{name}</option>)}
                </optgroup>
                <optgroup label="Witch hexes">
                  {next.filter(({ groupId }) => groupId === "witch-hexes").map(({ id: optionId, name }) =>
                    <option key={optionId} value={optionId}>{name}</option>)}
                </optgroup>
              </select>
            </label>
            {active ? <p><strong>{active.name} ({active.groupId === "witch-hexes" ? "Witch" : "Shaman"})</strong> {active.benefit}</p>
              : <p>No hex bound.</p>}
          </article>
        );
      })}
    </section>
  );
}
