import { prerequisitesMet, type PrerequisiteContext } from "../../../packages/engine/src/index.js";
import type { CharacterFeat } from "../../../packages/types/src/index.js";

export const pastCombatFeatSlots = ["shaman-name-keeper-past-combat-first", "shaman-name-keeper-past-combat-second"];
export const pastCombatChoiceId = (id: string) => `${id}-choice`;
export const isPastCombatFeat = (feat: CharacterFeat) => feat.type === "combat" || Boolean(feat.types?.includes("combat"));

export function eligiblePastCombatFeat(feat: CharacterFeat, context: PrerequisiteContext, choice?: string) {
  if (!isPastCombatFeat(feat) || (!feat.repeatable && context.selectedIds?.includes(feat.id))) return false;
  const choices = { ...context.selectedFeatChoices };
  if (choice) choices[feat.id] = choice;
  return prerequisitesMet(feat.prerequisites, { ...context, selectedFeatChoices: choices, candidateId: feat.id });
}

export function PathfindersPastCombatFeats({ feats, options, context, onChange }: {
  feats: CharacterFeat[];
  options: Record<string, string>;
  context: PrerequisiteContext;
  onChange: (id: string, value: string) => void;
}) {
  const selectedIds = [...(context.selectedIds ?? [])];
  const selectedChoices = { ...context.selectedFeatChoices };
  return pastCombatFeatSlots.map((id, index) => {
    const choiceId = pastCombatChoiceId(id);
    const currentContext = { ...context, selectedIds: [...selectedIds], selectedFeatChoices: { ...selectedChoices } };
    const available = feats.filter((feat) => eligiblePastCombatFeat(feat, currentContext));
    const selected = available.find((feat) => feat.id === options[id]);
    if (selected) {
      selectedIds.push(selected.id);
      if (options[choiceId]) selectedChoices[selected.id] = options[choiceId];
    }
    const choice = selected?.choice;
    return <div key={id}>
      <label>
        {`Pathfinders Past combat feat ${index + 1}`}
        <select value={selected?.id ?? ""} onChange={(event) => onChange(id, event.target.value)}>
          <option value="">Choose a combat feat</option>
          {available.map(({ id: featId, name }) => <option value={featId} key={featId}>{name}</option>)}
        </select>
      </label>
      {choice && <label>
        {`Combat feat ${index + 1} ${choice.label}`}
        {choice.options?.length && !choice.allowCustom
          ? <select value={options[choiceId] ?? ""} onChange={(event) => onChange(choiceId, event.target.value)}>
            <option value="">Choose an option</option>
            {choice.options.filter(({ minimumLevel }) => !minimumLevel || (context.classLevel ?? 0) >= minimumLevel)
              .map(({ id: optionId, name }) => <option value={optionId} key={optionId}>{name}</option>)}
          </select>
          : <input key={selected.id} defaultValue={options[choiceId] ?? ""} onBlur={(event) => onChange(choiceId, event.target.value.trim())} />}
      </label>}
      {selected && <p>{selected.benefit}</p>}
    </div>;
  });
}
