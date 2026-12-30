import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";

export const symbiosisAttackPrefix = "witch-symbiosis-natural-";
export const symbiosisAttackChoice = "witch-symbiosis-natural-choice";
type NaturalKind = "bite" | "claw" | "talon" | "sting" | "tentacle";
type NaturalAttack = { kind: NaturalKind; count: number; secondary?: boolean; grab?: boolean };
const bite: NaturalAttack = { kind: "bite", count: 1 };
const birdTalons: NaturalAttack = { kind: "talon", count: 2 };
const familiarAttacks: Record<string, NaturalAttack[]> = {
  "wizard-familiar-bat": [bite],
  "wizard-familiar-cat": [{ kind: "claw", count: 2 }, bite],
  "wizard-familiar-hawk": [birdTalons],
  "wizard-familiar-lizard": [bite],
  "wizard-familiar-monkey": [bite],
  "wizard-familiar-owl": [birdTalons],
  "wizard-familiar-rat": [bite],
  "wizard-familiar-raven": [bite],
  "wizard-familiar-viper": [bite],
  "wizard-familiar-weasel": [bite],
  "witch-familiar-centipede": [bite],
  "witch-familiar-crab": [{ kind: "claw", count: 2, grab: true }],
  "witch-familiar-fox": [bite],
  "witch-familiar-octopus": [bite, { kind: "tentacle", count: 1, secondary: true, grab: true }],
  "witch-familiar-scorpion": [{ kind: "sting", count: 1 }],
  "witch-familiar-spider": [bite],
};

const primaryDice = ["1", "1d2", "1d4", "1d6", "1d6", "1d8", "2d6", "3d6", "4d6"];
const secondaryDice = ["1", "1", "1d2", "1d3", "1d4", "1d6", "1d8", "2d6", "3d6"];
const damageTypes: Record<NaturalKind, string> = {
  bite: "bludgeoning, piercing, and slashing", claw: "bludgeoning and slashing", talon: "slashing", sting: "piercing", tentacle: "bludgeoning",
};

export const symbiosisAttackKinds = (familiar: string) => familiarAttacks[familiar]?.map(({ kind }) => kind) ?? [];
export function symbiosisNaturalAttacks(familiar: string, level: number, kind: string | undefined, size: CreatureSize) {
  const available = familiarAttacks[familiar] ?? [];
  if (level < 8 || !available.length) return [];
  const all = level >= 14;
  const attacks = all ? available : [available.find((attack) => attack.kind === kind) ?? available[0]];
  const sizeIndex = Math.max(0, creatureSizes.indexOf(size));
  return attacks.flatMap((attack) => Array.from({ length: all ? attack.count : 1 }, (_, index) => ({
    ...attack,
    id: symbiosisAttackPrefix + attack.kind + "-" + index,
    name: `Symbiosis ${attack.kind}${all && attack.count > 1 ? ` ${index + 1}` : ""}`,
    damage: (attack.secondary ? secondaryDice : primaryDice)[sizeIndex],
    damageType: damageTypes[attack.kind],
    reach: Math.max(0, (sizeIndex - 3) * 5, sizeIndex >= 3 ? 5 : 0),
  })));
}
