import { parseCriticalThreatRange } from "./dice.js";

export const drunkenRageStateId = "drunken-rage-timers";
export const drunkenDrinkId = "drunken-rage-drank";
export const drunkenSpeedId = "drunken-rage-speed";
export const drunkenSwingId = "drunken-rage-swing";
export const drunkenRageDuration = 600;

export function normalizeDrunkenRage(value) {
  const timers = (entries, maximum) => Array.isArray(entries)
    ? entries.filter((rounds) => Number.isSafeInteger(rounds) && rounds > 0 && rounds <= drunkenRageDuration)
      .sort((left, right) => left - right).slice(0, maximum)
    : [];
  return { points: timers(value?.points, 10), reserve: timers(value?.reserve, drunkenRageDuration) };
}

export function tickDrunkenRage(state, elapsed) {
  return {
    points: state.points.flatMap((rounds) => rounds > elapsed ? [rounds - elapsed] : []),
    reserve: state.reserve.flatMap((rounds) => rounds > elapsed ? [rounds - elapsed] : []),
  };
}

export function drunkenSwingCritical(critical, points, baseMinimum, doubled) {
  const { minimum, multiplier } = parseCriticalThreatRange(critical);
  const original = baseMinimum ?? minimum;
  const doubledMinimum = doubled ? 2 * original - 21 : minimum;
  const threat = Math.max(2, Math.min(minimum, original - points, doubledMinimum));
  return `${threat}–20/×${multiplier}`;
}

export function changeDrunkenRage(effects, update) {
  const current = effects.find(({ id }) => id === drunkenRageStateId)?.drunkenRage ?? { points: [], reserve: [] };
  const drunkenRage = update(current);
  const remaining = effects.filter(({ id }) => id !== drunkenRageStateId);
  if (!drunkenRage.points.length && !drunkenRage.reserve.length) return remaining;
  return [{
    id: drunkenRageStateId, name: "Drunken Rage timers", target: "self", bonus: 0, roundsRemaining: 1, untilEnded: true,
    description: "Drunken Rage points and extra rounds each expire one hour after being earned.",
    drunkenRage,
  }, ...remaining];
}
