export function resolveAttackConcealment(concealment, { melee, feats = [], bypass = false, precisionThroughTotal = false }) {
  if (concealment === "none" || bypass) return { missChance: 0, reroll: false, allowsPrecision: true };
  const total = concealment === "total";
  const greaterBlindFight = melee && feats.includes("greater-blind-fight");
  const improvedBlindFight = greaterBlindFight || (melee && feats.includes("improved-blind-fight"));
  const missChance = total ? (greaterBlindFight ? 20 : 50) : (improvedBlindFight ? 0 : 20);
  return {
    missChance,
    reroll: missChance > 0 && (improvedBlindFight || (melee && feats.includes("blind-fight"))),
    allowsPrecision: precisionThroughTotal || (!total && feats.includes("shadow-strike")),
  };
}
