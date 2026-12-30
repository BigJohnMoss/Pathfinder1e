import type { Alignment, CharacterArchetype } from "../../../packages/types/src/index.js";

export const floodWalkerId = "witch-flood-walker";
export const riverStrideFeatureId = "witch-flood-walker-river-stride-su-6";
const alignmentFeatureId = "witch-flood-walker-alignment-1";
const skillsFeatureId = "witch-flood-walker-class-skills-1";
const riverStrideKey = "witch-flood-walker-river-stride";

export function floodWalkerArchetype(archetype: CharacterArchetype, alignment: Alignment): CharacterArchetype {
  if (archetype.id !== floodWalkerId || alignment.endsWith("-evil")) return archetype;
  return {
    ...archetype,
    spellGrants: [],
    replacements: archetype.replacements?.map((replacement) => ({
      ...replacement,
      features: replacement.features.filter(({ id }) => id === alignmentFeatureId || id === skillsFeatureId),
    })),
  };
}

export function startRiverStrideTurn(options: Record<string, string>, hasFamiliar: boolean) {
  const next = options[`${riverStrideKey}-next`] ?? "";
  const choice = (next.includes("w") ? "w" : "") + (hasFamiliar && next.includes("f") ? "f" : "");
  return options[riverStrideKey] === choice ? options : { ...options, [riverStrideKey]: choice };
}

export function RiverStride({ options, hasFamiliar, onChoice }: {
  options: Record<string, string>;
  hasFamiliar: boolean;
  onChoice: (key: string, value: string) => void;
}) {
  const next = options[`${riverStrideKey}-next`] ?? "";
  const current = options[riverStrideKey] ?? "";
  const pick = (walker: "w" | "f", enabled: boolean) =>
    onChoice(`${riverStrideKey}-next`, enabled ? next + walker : next.replaceAll(walker, ""));
  return <section className="class-options" aria-label="River Stride">
    <article>
      <h3>River Stride</h3>
      <p>Choose who walks on liquids next turn. Use Next round to apply the choices.</p>
      <label><input type="checkbox" checked={next.includes("w")} onChange={(event) => pick("w", event.target.checked)} /> Witch walks on liquids next turn</label>
      {hasFamiliar && <label><input type="checkbox" checked={next.includes("f")} onChange={(event) => pick("f", event.target.checked)} /> Familiar walks on liquids next turn</label>}
      <output aria-label="Witch River Stride">{current.includes("w") ? "Witch walks on liquids" : "Witch can swim"}</output>
      {hasFamiliar && <output aria-label="Familiar River Stride">{current.includes("f") ? "Familiar walks on liquids" : "Familiar can swim"}</output>}
    </article>
  </section>;
}
