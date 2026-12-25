const powersBySpirit = {
  "shaman-spirit-flame": { name: "Fiery Soul", area: "15-foot cone", damageType: "fire", sides: 4, divisor: 1, resistance: "fire" },
  "shaman-spirit-stone": { name: "Body of Earth", area: "10-foot burst", damageType: "piercing", sides: 6, divisor: 2, reduction: true },
  "shaman-spirit-waves": { name: "Fluid Mastery", area: "15-foot cone", damageType: "cold", sides: 4, divisor: 2, swim: true },
  "shaman-spirit-wind": { name: "Spark Soul", area: "20-foot line", damageType: "electricity", sides: 4, divisor: 1, resistance: "electricity" },
};
const manifestationEnergy = {
  "shaman-spirit-flame": "fire",
  "shaman-spirit-stone": "acid",
  "shaman-spirit-waves": "cold",
  "shaman-spirit-wind": "electricity",
};

export const elementalSpiritUsedPrefix = "elemental-spirit-used-";
export const elementalSpiritCooldownPrefix = "elemental-spirit-cooldown-";

export function elementalSpiritPowers({ shaman, shamanLevel, oracleSpirit, oracleLevel, wisdomModifier }) {
  const bonds = [
    { id: shaman.primary, classId: "shaman", level: shamanLevel, minimum: 8 },
    { id: shaman.wandering, classId: "shaman", level: shamanLevel, minimum: 12 },
    { id: oracleSpirit, classId: "oracle", level: oracleLevel, minimum: 15 },
  ];
  const active = new Map();
  for (const { id, classId, level, minimum } of bonds) {
    const power = powersBySpirit[id];
    if (!power || level < minimum) continue;
    const key = `${classId}-${id}`;
    active.set(key, {
      ...power, key, classId,
      dice: Math.floor(level / power.divisor),
      saveDc: 10 + Math.floor(level / 2) + wisdomModifier,
      damageReduction: power.reduction ? 2 + Math.floor((level - 8) / 4) : 0,
    });
  }

  const powers = [...active.values()];
  const defenses = powers.flatMap((power) => [
    ...(power.resistance ? [{ kind: "energyResistance", qualifier: power.resistance, value: 10, source: power.name }] : []),
    ...(power.damageReduction ? [{ kind: "damageReduction", qualifier: "adamantine", value: power.damageReduction, source: power.name }] : []),
  ]);
  const manifestation = manifestationEnergy[shaman.primary];
  if (shamanLevel >= 20 && manifestation)
    defenses.push({ kind: "energyResistance", qualifier: manifestation, value: 30, source: "Spirit manifestation" });
  return { powers, defenses, grantsSwim: powers.some(({ swim }) => swim) };
}
