import { pastPathfinderFocusId, pastPathfinderSpiritIds } from "../../../packages/engine/src/shaman-spirit-magic.js";
import type { CharacterOption } from "../../../packages/types/src/index.js";

export function PathfindersPast({ level, options, spirits, onChange }: {
  level: number;
  options: Record<string, string>;
  spirits: CharacterOption[];
  onChange: (id: string, value: string) => void;
}) {
  const focus = options[pastPathfinderFocusId] ?? "";
  const primary = options["shaman-spirit-1"];
  const choiceIds = pastPathfinderSpiritIds.slice(0, level >= 12 ? 2 : 1);
  return <section className="class-options" aria-label="Pathfinders Past">
    <article>
    <h3>Pathfinders Past</h3>
    <label>
      Pathfinder focus
      <select value={focus} onChange={(event) => onChange(pastPathfinderFocusId, event.target.value)}>
        <option value="">Choose a daily focus</option>
        <option value="spells">Spells</option>
      </select>
    </label>
    {focus === "spells" && choiceIds.map((id, index) => {
      const available = spirits.filter((spirit) => spirit.id !== primary
        && !choiceIds.some((other) => other !== id && options[other] === spirit.id));
      const value = available.some((spirit) => spirit.id === options[id]) ? options[id] : "";
      return <label key={id}>
        {`Pathfinders Past spirit ${index + 1}`}
        <select value={value} onChange={(event) => onChange(id, event.target.value)}>
          <option value="">Choose a spirit spell list</option>
          {available.map((spirit) => <option value={spirit.id} key={spirit.id}>{spirit.name}</option>)}
        </select>
      </label>;
    })}
    </article>
  </section>;
}
