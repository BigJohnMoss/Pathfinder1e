export const archetypeAutomationArrayFields = [
  "conditionalModifiers",
  "abilityScoreAdjustments",
  "skillBonusAdjustments",
  "skillCheckRules",
  "landSpeedAdjustments",
  "resourceAdjustments",
  "companionGrants",
  "companionProgressionAdjustments",
  "optionGroupAugmentations",
  "proficiencyAdjustments",
  "classSkillAdditions",
  "classSkillRemovals",
  "spellListExclusions",
  "spellModifierAdjustments",
  "wildEmpathyAdjustments",
];

export const archetypeAutomationObjectFields = ["arcaneSpellFailure"];

function automationEntryKey(field, entry) {
  if (typeof entry === "string") return entry;
  if (field === "skillBonusAdjustments" && entry?.sourceFeatureId && entry?.skill)
    return `${entry.sourceFeatureId}:${entry.skill}`;
  if (field === "proficiencyAdjustments" && entry?.category && entry?.operation && Array.isArray(entry?.proficiencies))
    return `${entry.category}:${entry.operation}:${entry.minimumLevel ?? 1}:${[...entry.proficiencies].sort().join("|")}`;
  if (field === "spellModifierAdjustments" && entry?.sourceFeatureId && entry?.target && Array.isArray(entry?.spellIds))
    return `${entry.sourceFeatureId}:${entry.target}:${[...entry.spellIds].sort().join("|")}`;
  return JSON.stringify(entry);
}

export function mergeArchetypeAutomation(archetypes, overlayFiles = []) {
  const overlays = overlayFiles.flatMap((file) => file.overlays ?? []);
  const byArchetypeId = new Map();
  for (const overlay of overlays) byArchetypeId.set(overlay.archetypeId, [...(byArchetypeId.get(overlay.archetypeId) ?? []), overlay]);
  return archetypes.map((archetype) => {
    const matching = byArchetypeId.get(archetype.id) ?? [];
    if (!matching.length) return archetype;
    const merged = { ...archetype };
    for (const field of archetypeAutomationArrayFields) {
      const additions = matching.flatMap((overlay) => overlay[field] ?? []);
      if (additions.length) {
        const combined = [...(merged[field] ?? []), ...additions];
        const seen = new Set();
        merged[field] = combined.filter((entry) => {
          const key = automationEntryKey(field, entry);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      }
    }
    for (const field of archetypeAutomationObjectFields) {
      const replacement = matching.map((overlay) => overlay[field]).filter(Boolean).at(-1);
      if (replacement) merged[field] = replacement;
    }
    const featurePatches = matching.flatMap((overlay) => overlay.featurePatches ?? []);
    if (featurePatches.length) {
      const patchesById = new Map(featurePatches.map((patch) => [patch.featureId, patch]));
      merged.replacements = (merged.replacements ?? []).map((replacement) => ({
        ...replacement,
        features: (replacement.features ?? []).map((feature) => {
          const patch = patchesById.get(feature.id);
          if (!patch) return feature;
          const { featureId, ...changes } = patch;
          return { ...feature, ...changes };
        }),
      }));
    }
    const coverage = matching.map((overlay) => overlay.mechanicalCoverage).filter(Boolean).at(-1);
    if (coverage) merged.mechanicalCoverage = coverage;
    const notes = matching.flatMap((overlay) => overlay.mechanicalNotes ?? []);
    if (notes.length) merged.mechanicalNotes = notes;
    return merged;
  });
}
