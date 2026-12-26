import { channelEnergyProgression } from "./channel-energy.js";

export const lifeSpiritId = "shaman-spirit-life";
export const lifeChannelUsedId = "shaman-life-spirit-channel-used";
export const quickHealingUsedId = "shaman-life-spirit-quick-healing-used";

export function shamanLifeSpirit(spirits, shamanLevel, charismaModifier) {
  const primary = spirits.primary === lifeSpiritId;
  const wandering = spirits.wandering === lifeSpiritId;
  if ((!primary && !wandering) || shamanLevel < (primary ? 1 : 4)) return undefined;
  return lifeSpiritProgression(shamanLevel, charismaModifier, {
    greater: shamanLevel >= (primary ? 8 : spirits.wanderingGreaterAt ?? 12),
    trueSpirit: shamanLevel >= (primary ? 16 : spirits.wanderingTrueAt ?? 20),
  });
}

export function lifeSpiritProgression(level, charismaModifier, { greater = false, trueSpirit = false } = {}) {
  return {
    ...channelEnergyProgression(level, charismaModifier),
    usesPerDay: Math.max(0, 1 + charismaModifier),
    healBonus: greater ? 4 : 0,
    quickHealingUses: trueSpirit ? Math.max(0, charismaModifier) : 0,
  };
}
