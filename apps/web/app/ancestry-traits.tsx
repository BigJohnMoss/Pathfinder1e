"use client";

import type { CharacterAncestry } from "../../../packages/types/src/index.js";

export function AncestryTraits({ ancestry, selectedIds, onChange }: {
  ancestry: CharacterAncestry;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const alternateTraits = ancestry.alternateTraits ?? [];
  const selected = alternateTraits.filter((trait) => selectedIds.includes(trait.id));
  const replacedIds = new Set(selected.flatMap((trait) => trait.replaces));
  const standardTraits = ancestry.traits.filter((trait) => !replacedIds.has(trait.id));
  return <section className="sheet-panel ancestry-traits">
    <h2>{ancestry.name} ancestry traits</h2>
    <dl className="feature-list">
      {standardTraits.map((trait) => <div key={trait.id} className="feature-row-copy">
        <dt><strong>{trait.name}</strong></dt>
        <dd className="feature-row-summary">{trait.summary}</dd>
      </div>)}
    </dl>
    {alternateTraits.length > 0 && <>
    <h3>Alternate racial traits</h3>
    <p>Traits that replace the same ability cannot be combined.</p>
    <div className="feature-list">
      {alternateTraits.map((trait) => {
        const checked = selectedIds.includes(trait.id);
        const conflicts = !checked && trait.replaces.some((id) => replacedIds.has(id));
        const replacedNames = trait.replaces.map((id) => ancestry.traits.find((base) => base.id === id)?.name ?? id).join(", ");
        return <label className="feature-row" key={trait.id}>
          <span className="feature-row-copy">
            <strong>{trait.name}</strong>
            <small className="feature-row-summary">{trait.summary}</small>
            <small className="feature-row-replaces"><b>Replaces:</b> {replacedNames}</small>
          </span>
          <input aria-label={trait.name} type="checkbox" checked={checked} disabled={conflicts}
            onChange={() => onChange(checked ? selectedIds.filter((id) => id !== trait.id) : [...selectedIds, trait.id])} />
        </label>;
      })}
    </div>
    </>}
  </section>;
}
