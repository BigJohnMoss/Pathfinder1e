"use client";

import { Fragment } from "react";
import { weaponOptionsForCategories } from "./weapon-proficiencies";
import type { CharacterAncestry } from "../../../packages/types/src/index.js";

export function AncestryTraits({ ancestry, selectedIds, choices, onChange, onChoiceChange }: {
  ancestry: CharacterAncestry;
  selectedIds: string[];
  choices: Record<string, string>;
  onChoiceChange: (id: string, value: string) => void;
  onChange: (ids: string[]) => void;
}) {
  const alternateTraits = ancestry.alternateTraits ?? [];
  const selected = alternateTraits.filter((trait) => selectedIds.includes(trait.id));
  const replacedIds = new Set(selected.flatMap((trait) => trait.replaces));
  const standardTraits = ancestry.traits.filter((trait) => !replacedIds.has(trait.id));
  const automaticLanguages = selected.find(({ automaticLanguages }) => automaticLanguages !== undefined)?.automaticLanguages ?? ancestry.languages.automatic;
  const bonusLanguages = Array.isArray(ancestry.languages.bonus) ? ancestry.languages.bonus.join(", ") : ancestry.languages.bonus;
  return <section className="sheet-panel ancestry-traits">
    <h2>{ancestry.name} ancestry traits</h2>
    <dl className="feature-list">
      {standardTraits.map((trait) => <div key={trait.id} className="feature-row-copy">
        <dt><strong>{trait.name}</strong></dt>
        <dd className="feature-row-summary">{trait.summary}</dd>
      </div>)}
      <div className="feature-row-copy">
        <dt><strong>Automatic languages</strong></dt>
        <dd className="feature-row-summary">{automaticLanguages.length ? automaticLanguages.join(", ") : "None"}</dd>
      </div>
      {bonusLanguages && <div className="feature-row-copy">
        <dt><strong>Bonus language options</strong></dt>
        <dd className="feature-row-summary">{bonusLanguages}</dd>
      </div>}
    </dl>
    {alternateTraits.length > 0 && <>
    <h3>Alternate racial traits</h3>
    <p>Traits that replace the same ability cannot be combined.</p>
    <div className="feature-list">
      {alternateTraits.map((trait) => {
        const checked = selectedIds.includes(trait.id);
        const conflicts = !checked && trait.replaces.some((id) => replacedIds.has(id));
        const replacedNames = [
          ...trait.replaces.map((id) => ancestry.traits.find((base) => base.id === id)?.name ?? id),
          ...(trait.automaticLanguages !== undefined ? ["Automatic languages"] : []),
        ].join(", ");
        const categories = trait.weaponProficiencyChoice;
        const weapon = choices[trait.id] ?? "";
        const custom = categories?.some((category) => weapon === "other-" + category);
        return <Fragment key={trait.id}><label className="feature-row">
          <span className="feature-row-copy">
            <strong>{trait.name}</strong>
            <small className="feature-row-summary">{trait.summary}</small>
            <small className="feature-row-replaces"><b>Replaces:</b> {replacedNames}</small>
          </span>
          <input aria-label={trait.name} type="checkbox" checked={checked} disabled={conflicts}
            onChange={() => onChange(checked ? selectedIds.filter((id) => id !== trait.id) : [...selectedIds, trait.id])} />
        </label>
        {checked && categories && <div className="feature-list">
          <label>{trait.name} weapon
            <select value={weapon} onChange={(event) => onChoiceChange(trait.id, event.target.value)}>
              <option value="">Choose a weapon</option>
              {weaponOptionsForCategories(categories).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              {categories.map((category) => <option key={category} value={"other-" + category}>Other {category} weapon</option>)}
            </select>
          </label>
          {custom && <label>{trait.name} weapon name
            <input maxLength={80} value={choices[trait.id + "-weapon-name"] ?? ""}
              onChange={(event) => onChoiceChange(trait.id + "-weapon-name", event.target.value)} />
          </label>}
        </div>}
        </Fragment>;
      })}
    </div>
    </>}
  </section>;
}
