export const lifeSpiritId: string;
export const lifeChannelUsedId: string;
export const quickHealingUsedId: string;
export function shamanLifeSpirit(
  spirits: { primary?: string; wandering?: string },
  shamanLevel: number,
  charismaModifier: number,
): { dice: number; saveDC: number; usesPerDay: number; healBonus: number; quickHealingUses: number } | undefined;
