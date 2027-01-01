export const deepwaterBreathId = "barbarian-deepwater-rager-held-breath";
export const marineTerrorBreathId = "barbarian-sea-reaver-held-breath";
export const oceanBreathId = "barbarian-sharptooth-held-breath";
const breathEffects = new Set([deepwaterBreathId, marineTerrorBreathId, oceanBreathId]);
export const isHeldBreathEffect = (id) => breathEffects.has(id);

export function normalizeDeepwaterBreath(value) {
  if (!value || typeof value !== "object") return undefined;
  const { phase, checked, unconsciousCheck } = value;
  return {
    ...(["unconscious", "dying", "dead"].includes(phase) ? { phase } : {}),
    ...(checked === true ? { checked: true } : {}),
    ...(unconsciousCheck === true ? { unconsciousCheck: true } : {}),
  };
}

export function prepareDeepwaterCheck(effect, constitutionModifier, unconscious = false, label = "Strong Lungs") {
  return {
    ...effect,
    roundsRemaining: 1,
    untilEnded: true,
    description: "Breath reserve spent. Roll a Constitution check each round without air.",
    d20Check: { label: `${label} Constitution check`, modifier: Math.max(-99, Math.min(99, constitutionModifier)), targetDc: 10 },
    deepwaterBreath: unconscious ? { unconsciousCheck: true } : undefined,
  };
}

export function setDeepwaterSuffocation(effect, phase) {
  const description = phase === "unconscious" ? "The character falls unconscious from suffocation."
    : phase === "dying" ? "The character is dying from suffocation."
      : "The character dies from suffocation.";
  return {
    ...effect,
    roundsRemaining: 1,
    untilEnded: true,
    description,
    d20Check: undefined,
    deepwaterBreath: { phase },
  };
}
