export const giantUnderfootId = "barbarian-giant-stalker-underfoot";

export function normalizeGiantUnderfoot(value) {
  const name = typeof value?.name === "string" ? value.name.trim().slice(0, 60) : "";
  if (!name || !Number.isInteger(value.armorClass) || value.armorClass < 1) return undefined;
  return { name, armorClass: Math.min(999, value.armorClass) };
}
