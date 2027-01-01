export const hideFromConstructsId = "numerian-hide-from-constructs";
export const hideFromConstructsActionId = "numerian-hide-from-constructs-action";

export function normalizeConstructDetection(value) {
  if (!Array.isArray(value)) return [];
  const checks = new Map();
  for (const entry of value.slice(0, 40)) {
    const name = typeof entry?.name === "string" ? entry.name.trim().slice(0, 50) : "";
    const key = name.toLowerCase();
    if (name && typeof entry.detects === "boolean" && !checks.has(key)) checks.set(key, { name, detects: entry.detects });
  }
  return [...checks.values()];
}
