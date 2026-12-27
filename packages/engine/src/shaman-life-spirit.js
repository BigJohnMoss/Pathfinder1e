import { channelEnergyProgression } from "./channel-energy.js";

export const lifeSpiritId = "shaman-spirit-life";
export const lifeChannelUsedId = "shaman-life-spirit-channel-used";
export const quickHealingUsedId = "shaman-life-spirit-quick-healing-used";

export function shamanLifeSpirit(spirits, shamanLevel, charismaModifier) {
  const primary = spirits.primary === lifeSpiritId;
  const wandering = spirits.wandering === lifeSpiritId;
  const second = spirits.wanderingSecond === lifeSpiritId;
  if ((!primary && !wandering && !second) || shamanLevel < (primary ? 1 : second ? 6 : spirits.wanderingStartAt ?? 4)) return undefined;
  const greater = shamanLevel >= (primary ? 8 : second ? spirits.wanderingSecondGreaterAt ?? Infinity : spirits.wanderingGreaterAt ?? 12);
  const trueSpirit = shamanLevel >= (primary ? 16 : second ? spirits.wanderingSecondTrueAt ?? Infinity : spirits.wanderingTrueAt ?? 20);
  const suppressChannel = !primary && wandering && spirits.suppressWanderingAbility;
  if (suppressChannel && !greater && !trueSpirit) return undefined;
  const progression = lifeSpiritProgression(shamanLevel, charismaModifier, { greater, trueSpirit });
  return suppressChannel ? { ...progression, usesPerDay: 0, suppressChannel: true } : progression;
}

export function lifeSpiritProgression(level, charismaModifier, { greater = false, trueSpirit = false } = {}) {
  return {
    ...channelEnergyProgression(level, charismaModifier),
    usesPerDay: Math.max(0, 1 + charismaModifier),
    healBonus: greater ? 4 : 0,
    quickHealingUses: trueSpirit ? Math.max(0, charismaModifier) : 0,
  };
}
