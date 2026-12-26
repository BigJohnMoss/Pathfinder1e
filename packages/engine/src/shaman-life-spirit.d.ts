import type { ShamanSpiritBonds } from "./shaman-spirit-hexes.js";
export const lifeSpiritId: string;
export const lifeChannelUsedId: string;
export const quickHealingUsedId: string;
export function shamanLifeSpirit(
  spirits: ShamanSpiritBonds,
  shamanLevel: number,
  charismaModifier: number,
): (ReturnType<typeof lifeSpiritProgression> & { suppressChannel?: boolean }) | undefined;
export function lifeSpiritProgression(
  level: number, charismaModifier: number, features?: { greater?: boolean; trueSpirit?: boolean },
): { dice: number; saveDC: number; usesPerDay: number; healBonus: number; quickHealingUses: number };
