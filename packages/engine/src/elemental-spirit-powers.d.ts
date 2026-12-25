export const elementalSpiritUsedPrefix: string;
export const elementalSpiritCooldownPrefix: string;
export interface ElementalSpiritPower {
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
}
export function elementalSpiritPowers(input: {
  shaman: { primary?: string; wandering?: string };
  shamanLevel: number;
  oracleSpirit?: string;
  oracleLevel: number;
  wisdomModifier: number;
}): {
  powers: ElementalSpiritPower[];
  defenses: Array<{ kind: "energyResistance" | "damageReduction"; qualifier: string; value: number; source: string }>;
  grantsSwim: boolean;
};
