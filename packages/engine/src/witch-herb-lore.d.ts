type Choices = Record<string, string>;
type RemedyInventory = { held: number; away: number };

export const herbalistSkill: "Profession (herbalist)";
export const remedyConditions: string[];
export const remedyRecipientPrefix: string;
export function remedyCapacity(intelligenceModifier: number): number;
export function remedyInventory(choices: Choices, capacity: number): RemedyInventory;
export function storeRemedyInventory(choices: Choices, inventory: RemedyInventory): Choices;
export function remedyRecipientKey(name: string, self?: boolean): string;
export function advanceRemedyDay(choices: Choices): Choices;
export function resolveRemedy(input: {
  witchLevel: number;
  kind: "poison" | "disease" | "condition";
  allowsSave: boolean;
  permanent: boolean;
  total: number;
  dc: number;
}): "ineffective" | "failed" | "removed" | "permanent" | "suppressed";
