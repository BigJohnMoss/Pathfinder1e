import type { CharacterOption } from "../../../packages/types/src/index";
import { minorHexesConflict, unswornAnimalBonusId, unswornPendingBondId, unswornSecondSpiritId, unswornWanderingSpiritId } from "../../../packages/engine/src/shaman-spirit-hexes.js";
import type { unswornMinorHexSlots } from "../../../packages/engine/src/shaman-spirit-hexes.js";

export function UnswornWanderingPreparation({ classLevel, spirits, active, next, onChange }: {
  classLevel: number;
  spirits: CharacterOption[];
  active: Record<string, string>;
  next: Record<string, string>;
  onChange: (id: string, value: string) => void;
}) {
  if (classLevel < 2) return null;
  const rows = [
    { id: unswornWanderingSpiritId, title: "Wandering Spirit level 2", empty: "Choose a spirit", options: spirits.filter(({ id }) => id !== next[unswornSecondSpiritId]) },
    ...(classLevel >= 6 ? [{ id: unswornSecondSpiritId, title: "Second Wandering Spirit level 6", empty: "Choose a spirit",
      options: spirits.filter(({ id }) => id !== next[unswornWanderingSpiritId]) }] : []),
    { id: unswornAnimalBonusId, title: "Spirit Animal Bonus level 2", empty: "First bound spirit", options: spirits.filter(({ id }) =>
      id === next[unswornWanderingSpiritId] || id === next[unswornSecondSpiritId]) },
  ];
  return (
    <section className="class-options" aria-label="Wandering Spirit preparation">
      <header>
        <h2>Wandering Spirit preparation</h2>
        <p>These choices take effect when you refresh the Shaman’s day in Spells.</p>
      </header>
      {rows.map(({ id, title, empty, options }) => {
        const activeId = id === unswornAnimalBonusId ? active[id] || active[unswornWanderingSpiritId] || active[unswornSecondSpiritId] : active[id];
        const activeName = spirits.find((spirit) => spirit.id === activeId)?.name ?? "Unbound";
        return (
          <article key={id}>
            <label>
              {title}
              <select value={next[id] ?? ""} onChange={(event) => onChange(unswornPendingBondId(id), event.target.value)}>
                <option value="">{empty}</option>
                {options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </select>
            </label>
            <p>Active spirit · {activeName}</p>
          </article>
        );
      })}
    </section>
  );
}

export function UnswornMinorSpirits({ slots, options, activeOptions, selected, casterLevel, saveDc, onChange }: {
  slots: ReturnType<typeof unswornMinorHexSlots>;
  options: CharacterOption[];
  activeOptions: CharacterOption[];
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
        <p>Each name can be bound once. Choose either Chant or Cackle.</p>
        <p>Both lists use Shaman level {casterLevel} and Wisdom. Hex save DC {saveDc}.</p>
      </header>
      {slots.map(({ id, pendingId, level }) => {
        const active = activeOptions.find((option) => option.id === selected[id]);
        const otherHexes = slots.filter((slot) => slot.id !== id)
          .map((slot) => options.find((option) => option.id === (selected[slot.pendingId] || selected[slot.id])));
        const next = options.filter((option) => !otherHexes.some((other) => minorHexesConflict(option, other))
          && (!option.shamanHexRequiresOptionId || otherHexes.some((other) => other?.id === option.shamanHexRequiresOptionId)));
        return (
          <article key={id}>
            <label>
              Minor Spirit level {level}
              <select value={selected[pendingId] ?? ""} onChange={(event) => onChange(pendingId, event.target.value)}>
                <option value="">{active && options.some((option) => option.id === active.id) ? "Keep current hex" : "Choose a hex"}</option>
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
