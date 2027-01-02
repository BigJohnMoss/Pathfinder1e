const prefix = "scarred-tolerance-";
const baseConditions = ["Nauseated", "Sickened", "Fatigued", "Exhausted"];
const improvedConditions = ["Dazed", "Frightened", "Shaken", "Stunned"];
const saves = ["fortitude", "reflex", "will"];

export function scarredToleranceConditions(level) {
  return level >= 5 ? [...baseConditions, ...improvedConditions] : level >= 2 ? baseConditions : [];
}

export function isScarredCondition(effect) {
  return effect.id.startsWith(prefix) && baseConditions.concat(improvedConditions).includes(effect.name);
}

export const shortenScarredDuration = (rounds) => Math.max(1, Math.floor(rounds / 2));

export function makeScarredCondition(effects, name, rounds, save) {
  const count = effects.reduce((maximum, effect) => isScarredCondition(effect)
    ? Math.max(maximum, Number(effect.id.slice(prefix.length)) || 0) : maximum, 0);
  return {
    id: prefix + (count + 1), name, target: "self", bonus: 0,
    roundsRemaining: save ? rounds : shortenScarredDuration(rounds),
    description: save ? "This condition followed a failed save." : "Tolerance halves this condition’s duration.",
    ...(save ? { scarredToleranceSave: save } : {}),
  };
}

export function normalizeScarredToleranceSave(value) {
  if (!saves.includes(value?.kind) || !Number.isInteger(value.dc) || value.dc < 1 || value.dc > 999) return undefined;
  const modifier = Number.isInteger(value.modifier) ? Math.min(99, Math.max(-99, value.modifier)) : 0;
  return { kind: value.kind, dc: value.dc, modifier, ...(value.ready === true ? { ready: true } : {}) };
}

export function advanceScarredCondition(effect) {
  if (effect.roundsRemaining <= 1) return [];
  const save = effect.scarredToleranceSave;
  return [{
    ...effect,
    roundsRemaining: effect.roundsRemaining - 1,
    scarredToleranceSave: save && !save.ready ? { ...save, ready: true } : undefined,
  }];
}
