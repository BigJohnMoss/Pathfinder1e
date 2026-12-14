// Pathfinder RPG Core Rulebook: Resist Energy, Combining Magic Effects.
export const roundsPerMinute = 10;
export const resistEnergyTypes = ["acid", "cold", "electricity", "fire", "sonic"];

export function normalizeResistEnergy(resistance) {
  if (!resistance || !resistEnergyTypes.includes(resistance.energy) || ![10, 20, 30].includes(resistance.value)) return;
  return { energy: resistance.energy, value: resistance.value };
}

export function resistEnergyAtCasterLevel(casterLevel, energy, extended = false) {
  if (!Number.isInteger(casterLevel) || casterLevel < 1 || !resistEnergyTypes.includes(energy)) return;
  return {
    resistEnergy: { energy, value: casterLevel >= 11 ? 30 : casterLevel >= 7 ? 20 : 10 },
    roundsRemaining: casterLevel * (extended ? 20 : 10) * roundsPerMinute,
  };
}

export function activeResistEnergy(effects) {
  // Different energies coexist (see the Core NPC Codex rangers). For each
  // energy only the strongest remaining cast applies; timers stay separate.
  const resistanceByType = {};
  for (const { resistEnergy, roundsRemaining } of effects) {
    if (!resistEnergy || roundsRemaining <= 0) continue;
    const { energy, value } = resistEnergy;
    resistanceByType[energy] = Math.max(resistanceByType[energy] ?? 0, value);
  }
  return resistanceByType;
}

// This is a timer adjustment, not simulation of skipped combat rounds.
export function deductResistEnergyMinutes(effects, minutes) {
  if (!Number.isSafeInteger(minutes) || minutes < 1 || minutes > 10000) return effects;
  const elapsedRounds = minutes * roundsPerMinute;
  return effects.flatMap((effect) => {
    if (!effect.resistEnergy) return [effect];
    const roundsRemaining = effect.roundsRemaining - elapsedRounds;
    return roundsRemaining > 0 ? [{ ...effect, roundsRemaining }] : [];
  });
}
