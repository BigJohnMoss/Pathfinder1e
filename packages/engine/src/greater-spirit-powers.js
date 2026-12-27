const powersBySpirit = {
  "shaman-spirit-bones": { name: "Shard Soul", area: "10-foot burst", damageType: "piercing", sides: 6, divisor: 2, reduction: { qualifier: "magic", base: 3 } },
  "shaman-spirit-flame": { name: "Fiery Soul", area: "15-foot cone", damageType: "fire", sides: 4, divisor: 1, resistance: "fire" },
  "shaman-spirit-stone": { name: "Body of Earth", area: "10-foot burst", damageType: "piercing", sides: 6, divisor: 2, reduction: { qualifier: "adamantine", base: 2 } },
  "shaman-spirit-waves": { name: "Fluid Mastery", area: "15-foot cone", damageType: "cold", sides: 4, divisor: 2, swim: true, pushes: true },
  "shaman-spirit-wind": { name: "Spark Soul", area: "20-foot line", damageType: "electricity", sides: 4, divisor: 1, resistance: "electricity" },
};
const manifestationEnergy = {
  "shaman-spirit-flame": "fire",
  "shaman-spirit-stone": "acid",
  "shaman-spirit-waves": "cold",
  "shaman-spirit-wind": "electricity",
};

// Keep the existing keys so saved elemental spirit uses and cooldowns still load.
export const spiritBurstUsedPrefix = "elemental-spirit-used-";
export const spiritBurstCooldownPrefix = "elemental-spirit-cooldown-";

export function greaterSpiritPowers({ shaman, shamanLevel, oracleSpirit, oracleLevel, wisdomModifier, deepShaman, deepSubmerged, deepWaveLevelBonus = 0 }) {
  const bonds = [
    { id: shaman.primary, classId: "shaman", level: shamanLevel, minimum: 8 },
    { id: shaman.wandering, classId: "shaman", level: shamanLevel, minimum: shaman.wanderingGreaterAt ?? 12 },
    { id: shaman.wanderingSecond, classId: "shaman", level: shamanLevel, minimum: shaman.wanderingSecondGreaterAt ?? Infinity },
    { id: oracleSpirit, classId: "oracle", level: oracleLevel, minimum: 15 },
  ].filter(({ id, level, minimum }) => id && level >= minimum);
  const active = new Map();
  for (const { id, classId, level } of bonds) {
    const basePower = powersBySpirit[id];
    if (!basePower) continue;
    const deepWave = deepShaman && classId === "shaman" && id === "shaman-spirit-waves";
    const effectiveLevel = level + (deepWave ? deepWaveLevelBonus : 0);
    const saveDc = 10 + Math.floor(effectiveLevel / 2) + wisdomModifier;
    const power = deepWave ? {
      ...basePower,
      swim: false,
      ...(deepSubmerged ? { area: "30-foot cone", sides: 6, divisor: 1 } : {}),
      ...(deepWaveLevelBonus ? { proneDc: saveDc } : {}),
    } : basePower;
    const key = `${classId}-${id}`;
    active.set(key, {
      ...power, key, classId,
      dice: Math.floor(effectiveLevel / power.divisor),
      saveDc,
      damageReduction: power.reduction ? power.reduction.base + Math.floor((level - 8) / 4) : 0,
    });
  }

  const powers = [...active.values()];
  const defenses = powers.flatMap((power) => [
    ...(power.resistance ? [{ kind: "energyResistance", qualifier: power.resistance, value: 10, source: power.name }] : []),
    ...(power.damageReduction ? [{ kind: "damageReduction", qualifier: power.reduction.qualifier, value: power.damageReduction, source: power.name }] : []),
  ]);
  const manifestation = manifestationEnergy[shaman.primary];
  if (shamanLevel >= 20 && manifestation)
    defenses.push({ kind: "energyResistance", qualifier: manifestation, value: 30, source: "Spirit manifestation" });
  return {
    powers,
    defenses,
    grantsSwim: powers.some(({ swim }) => swim),
    voidAdaptation: bonds.some(({ id }) => id === "shaman-spirit-heavens"),
  };
}
