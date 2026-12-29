export const herbalistSkill = "Profession (herbalist)";
export const remedyConditions = ["Blinded", "Deafened", "Fatigued", "Nauseated", "Sickened", "Staggered"];

const stockKey = "witch-herb-remedies";
const awayKey = "witch-herb-remedies-away";
export const remedyRecipientPrefix = "witch-herb-treated-";

export function remedyCapacity(intelligenceModifier) {
  return Math.max(1, 3 + intelligenceModifier);
}

export function remedyInventory(choices, capacity) {
  const count = (key) => Math.min(capacity, Math.max(0, Math.trunc(Number(choices[key]) || 0)));
  const total = count(stockKey);
  const away = Math.min(total, count(awayKey));
  return { held: total - away, away };
}

export function storeRemedyInventory(choices, { held, away }) {
  const total = held + away;
  if (choices[stockKey] === String(total) && choices[awayKey] === String(away)) return choices;
  return { ...choices, [stockKey]: String(total), [awayKey]: String(away) };
}

export function remedyRecipientKey(name, self = false) {
  return remedyRecipientPrefix + (self ? "self" : "other-" + name.trim().replace(/\s+/g, " ").toLowerCase());
}

export function advanceRemedyDay(choices) {
  return Object.fromEntries(Object.entries(choices).filter(([id]) => !id.startsWith(remedyRecipientPrefix)));
}

export function resolveRemedy({ witchLevel, kind, allowsSave, permanent, total, dc }) {
  if (kind !== "condition" && !allowsSave) return "ineffective";
  if (total < dc) return "failed";
  const exceptional = witchLevel >= 10 && total >= dc + 10;
  if (kind === "condition") return !permanent || exceptional ? "removed" : "permanent";
  return exceptional ? "removed" : "suppressed";
}
