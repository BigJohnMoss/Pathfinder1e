import { channelEnergyProgression } from "./channel-energy.js";

export const lifeSpiritId = "shaman-spirit-life";
export const lifeChannelUsedId = "shaman-life-spirit-channel-used";
export const quickHealingUsedId = "shaman-life-spirit-quick-healing-used";

export function shamanLifeSpirit(spirits, shamanLevel, charismaModifier) {
  const primary = spirits.primary === lifeSpiritId;
  const wandering = spirits.wandering === lifeSpiritId;
  if ((!primary && !wandering) || shamanLevel < (primary ? 1 : 4)) return undefined;
  return {
    ...channelEnergyProgression(shamanLevel, charismaModifier),
    usesPerDay: Math.max(0, 1 + charismaModifier),
    healBonus: shamanLevel >= (primary ? 8 : 12) ? 4 : 0,
    quickHealingUses: shamanLevel >= (primary ? 16 : 20) ? Math.max(0, charismaModifier) : 0,
  };
}
