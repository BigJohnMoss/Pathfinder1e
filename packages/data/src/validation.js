const abilityNames = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"];
const prerequisiteTypes = ["level", "class-level", "caster-level", "spell-level", "ability", "bab", "skill", "save", "feat", "feature", "spell-access", "no-prior-feat", "racial-trait", "racial-trait-name", "racial-spell-like-ability", "creature-type", "deity", "worship", "alignment", "rule", "ancestry", "size", "matching-choice", "choice-value", "any"];
const alignments = ["lawful-good", "neutral-good", "chaotic-good", "lawful-neutral", "neutral", "chaotic-neutral", "lawful-evil", "neutral-evil", "chaotic-evil"];
const sizes = ["fine", "diminutive", "tiny", "small", "medium", "large", "huge", "gargantuan", "colossal"];
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validatePrerequisites(prerequisites, { nested = false } = {}) {
  if (!Array.isArray(prerequisites)) return ["prerequisites must be an array"];
  const errors = [];
  for (const prerequisite of prerequisites) {
    if (!prerequisite || typeof prerequisite !== "object" || Array.isArray(prerequisite)) { errors.push("prerequisite must be an object"); continue; }
    if (!prerequisiteTypes.includes(prerequisite.type)) { errors.push("prerequisite has an unknown type"); continue; }
    if (["class-level", "caster-level", "spell-level", "bab", "ability", "skill", "save"].includes(prerequisite.type) && (!Number.isInteger(prerequisite.minimum) || prerequisite.minimum < 1)) errors.push(`${prerequisite.type} prerequisite needs a positive integer minimum`);
    if (prerequisite.type === "spell-level" && prerequisite.castingType !== undefined && !["prepared", "spontaneous"].includes(prerequisite.castingType)) errors.push("spell-level prerequisite has an invalid casting type");
    if (prerequisite.type === "level") {
      if (prerequisite.minimum === undefined && prerequisite.maximum === undefined) errors.push("level prerequisite needs a minimum or maximum");
      if (prerequisite.minimum !== undefined && (!Number.isInteger(prerequisite.minimum) || prerequisite.minimum < 1)) errors.push("level prerequisite has an invalid minimum");
      if (prerequisite.maximum !== undefined && (!Number.isInteger(prerequisite.maximum) || prerequisite.maximum < 1)) errors.push("level prerequisite has an invalid maximum");
      if (prerequisite.minimum !== undefined && prerequisite.maximum !== undefined && prerequisite.minimum > prerequisite.maximum) errors.push("level prerequisite minimum exceeds maximum");
    }
    if (prerequisite.type === "ability" && !abilityNames.includes(prerequisite.key)) errors.push("ability prerequisite has an invalid ability key");
    if (prerequisite.type === "class-level" && (!prerequisite.classId || !idPattern.test(prerequisite.classId))) errors.push("class-level prerequisite needs a valid class id");
    if (prerequisite.type === "skill" && (typeof prerequisite.key !== "string" || !prerequisite.key.trim())) errors.push("skill prerequisite needs a skill name");
    if (prerequisite.type === "save" && !["fortitude", "reflex", "will"].includes(prerequisite.key)) errors.push("save prerequisite has an invalid save key");
    if (prerequisite.type === "racial-spell-like-ability" && prerequisite.name !== undefined && (typeof prerequisite.name !== "string" || !prerequisite.name.trim())) errors.push("racial-spell-like-ability prerequisite needs a valid ability name");
    if (prerequisite.type === "racial-trait-name" && (typeof prerequisite.contains !== "string" || !prerequisite.contains.trim())) errors.push("racial-trait-name prerequisite needs a name fragment");
    if (["feat", "feature", "spell-access", "no-prior-feat", "racial-trait", "creature-type"].includes(prerequisite.type) && (!prerequisite.id || !idPattern.test(prerequisite.id))) errors.push(`${prerequisite.type} prerequisite needs a valid id`);
    if (prerequisite.type === "deity" && (typeof prerequisite.id !== "string" || !/^deity-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(prerequisite.id))) errors.push("deity prerequisite needs a valid deity id");
    if (prerequisite.type === "worship" && !["any", "good-deity", "matching-alignment", "within-one-step"].includes(prerequisite.requirement)) errors.push("worship prerequisite needs a valid requirement");
    if (prerequisite.type === "alignment" && (
      !Array.isArray(prerequisite.allowed) || !prerequisite.allowed.length
      || new Set(prerequisite.allowed).size !== prerequisite.allowed.length
      || prerequisite.allowed.some((alignment) => !alignments.includes(alignment))
    )) errors.push("alignment prerequisite needs unique valid alignments");
    if (prerequisite.type === "rule" && (typeof prerequisite.description !== "string" || !prerequisite.description.trim())) errors.push("rule prerequisite needs a description");
    if (prerequisite.type === "ancestry" && (!prerequisite.id || !idPattern.test(prerequisite.id))) errors.push("ancestry prerequisite needs a valid id");
    if (prerequisite.type === "size") {
      if (!prerequisite.minimum && !prerequisite.maximum) errors.push("size prerequisite needs a minimum or maximum size");
      if (prerequisite.minimum && !sizes.includes(prerequisite.minimum)) errors.push("size prerequisite has an invalid minimum size");
      if (prerequisite.maximum && !sizes.includes(prerequisite.maximum)) errors.push("size prerequisite has an invalid maximum size");
    }
    if (prerequisite.type === "matching-choice" && (!prerequisite.featId || !idPattern.test(prerequisite.featId) || typeof prerequisite.key !== "string" || !prerequisite.key.trim())) errors.push("matching-choice prerequisite needs a feat id and choice key");
    if (prerequisite.type === "choice-value" && (!prerequisite.featId || !idPattern.test(prerequisite.featId) || typeof prerequisite.key !== "string" || !prerequisite.key.trim() || typeof prerequisite.value !== "string" || !prerequisite.value.trim())) errors.push("choice-value prerequisite needs a feat id, choice key, and value");
    if (prerequisite.type === "any") {
      if (!Array.isArray(prerequisite.prerequisites) || prerequisite.prerequisites.length === 0) errors.push("any prerequisite needs at least one alternative");
      else errors.push(...validatePrerequisites(prerequisite.prerequisites, { nested: true }).map(error => `any prerequisite: ${error}`));
    }
  }
  if (nested && prerequisites.some(prerequisite => prerequisite?.type === "any")) errors.push("any prerequisites cannot be nested");
  return errors;
}
