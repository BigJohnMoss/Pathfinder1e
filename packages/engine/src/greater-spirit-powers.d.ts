import type { ShamanSpiritBonds } from "./shaman-spirit-hexes.js";
export const spiritBurstUsedPrefix: string;
export const spiritBurstCooldownPrefix: string;
export interface SpiritBurstPower {
  key: string;
  classId: "shaman" | "oracle";
  name: string;
  area: string;
  damageType: string;
  sides: number;
  dice: number;
  saveDc: number;
  damageReduction: number;
  swim?: boolean;
  pushes?: boolean;
  proneDc?: number;
}
export function greaterSpiritPowers(input: {
  shaman: ShamanSpiritBonds;
  shamanLevel: number;
  oracleSpirit?: string;
  oracleLevel: number;
  wisdomModifier: number;
  deepShaman?: boolean;
  deepSubmerged?: boolean;
  deepWaveLevelBonus?: number;
}): {
  powers: SpiritBurstPower[];
  defenses: Array<{ kind: "energyResistance" | "damageReduction"; qualifier: string; value: number; source: string }>;
  grantsSwim: boolean;
  voidAdaptation: boolean;
};
