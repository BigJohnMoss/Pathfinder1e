import type { CreatureSize } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type AnimalSize = Extract<CreatureSize, "diminutive" | "tiny" | "small" | "medium" | "large" | "huge">;
type FormAttack = { name: string; damage: string; kind: "bite" | "claw" | "talon"; secondary?: boolean; rider?: "grab" | "trip" };
type FelineForm = {
  id: string;
  name: string;
  source: string;
  size: AnimalSize;
  speed: number;
  reach: number;
  climb?: number;
  fly?: number;
  talons?: boolean;
  magical?: boolean;
  darkvision?: number;
  bite: string;
  claw: string;
  biteRider?: FormAttack["rider"];
  clawRider?: FormAttack["rider"];
  secondaryClaws?: boolean;
  pounce?: boolean;
  rake?: string;
  trample?: string;
};

const forms: FelineForm[] = [
  { id: "cat", name: "Cat", source: "Cat", size: "tiny", speed: 30, reach: 0, bite: "1d3", claw: "1d2" },
  { id: "margay", name: "Margay cat", source: "Margay Cat", size: "tiny", speed: 20, reach: 0, climb: 20, bite: "1d3", claw: "1d2" },
  { id: "cheetah", name: "Cheetah", source: "Cheetah", size: "medium", speed: 50, reach: 5, bite: "1d6", claw: "1d3", biteRider: "trip" },
  { id: "leopard", name: "Leopard", source: "Leopard", size: "medium", speed: 30, reach: 5, climb: 20, bite: "1d6", claw: "1d3", biteRider: "grab", pounce: true, rake: "1d3" },
  { id: "lion", name: "Lion", source: "Lion", size: "large", speed: 40, reach: 5, bite: "1d8", claw: "1d4", biteRider: "grab", pounce: true, rake: "1d4" },
  { id: "dire-lion", name: "Dire lion", source: "Dire Lion (Spotted Lion)", size: "large", speed: 40, reach: 5, bite: "1d8", claw: "1d6", biteRider: "grab", pounce: true, rake: "1d6" },
  { id: "tiger", name: "Tiger", source: "Tiger", size: "large", speed: 40, reach: 5, bite: "2d6", claw: "1d8", biteRider: "grab", clawRider: "grab", pounce: true, rake: "1d8" },
  { id: "dire-tiger", name: "Dire tiger", source: "Dire Tiger (Smilodon)", size: "large", speed: 40, reach: 5, bite: "2d6", claw: "2d4", biteRider: "grab", clawRider: "grab", pounce: true, rake: "2d4" },
  { id: "krenshar", name: "Krenshar", source: "Krenshar", size: "medium", magical: true, speed: 40, reach: 5, darkvision: 60, bite: "1d6", claw: "1d4" },
  { id: "pard", name: "Pard", source: "Pard", size: "medium", magical: true, speed: 120, reach: 5, darkvision: 60, bite: "1d6", claw: "1d4", secondaryClaws: true },
  { id: "warcat", name: "Warcat of Rull", source: "Warcat of Rull", size: "huge", speed: 50, reach: 15, climb: 20, bite: "2d6", claw: "1d8", biteRider: "grab", pounce: true, trample: "2d8" },
];

const griffonForm: FelineForm = {
  id: "griffon", name: "Griffon", source: "Griffon", size: "large", magical: true,
  speed: 30, fly: 80, reach: 5, darkvision: 60, bite: "1d6", claw: "1d6", talons: true, pounce: true, rake: "1d4",
};

const animalModifiers: Record<AnimalSize, { strength: number; dexterity: number; naturalArmor: number }> = {
  diminutive: { strength: -4, dexterity: 6, naturalArmor: 1 },
  tiny: { strength: -2, dexterity: 4, naturalArmor: 1 },
  small: { strength: 0, dexterity: 2, naturalArmor: 1 },
  medium: { strength: 2, dexterity: 0, naturalArmor: 2 },
  large: { strength: 4, dexterity: -2, naturalArmor: 4 },
  huge: { strength: 6, dexterity: -4, naturalArmor: 6 },
};

export const guardianFelineFeatureId = "monk-nimble-guardian-guardian-feline-su-7";
export const guardianFelinePrefix = "guardian-feline-";
export const guardianFelineRounds = 600;

export const felineFormsAtLevel = (level: number) => level >= 7 ? forms.filter((form) =>
  level >= 9 || (!form.magical && form.size !== "huge" && form.size !== "diminutive"),
) : [];

export const beastShapeForms = (tier: number) => [
  ...forms.filter((form) => tier >= 3 || (!form.magical &&
    (tier === 2 ? !["huge", "diminutive"].includes(form.size) : ["small", "medium"].includes(form.size)))),
  ...(tier >= 4 ? [griffonForm] : []),
];

function felineProfile(effects: ActiveEffect[], available: FelineForm[], prefix: string, tier: number, attackName: string) {
  const effect = effects.find(({ id, target }) =>
    target === "self" && available.some((form) => id === prefix + form.id),
  );
  const form = effect && available.find(({ id }) => effect.id === prefix + id);
  if (!form || !effect) return;
  const modifiers = form.magical
    ? form.size === "large" ? { strength: 6, dexterity: -2, naturalArmor: 6 }
      : form.size === "small" ? { strength: 0, dexterity: 4, naturalArmor: 2 } : { strength: 4, dexterity: 0, naturalArmor: 4 }
    : animalModifiers[form.size];
  const limb = form.talons ? "talon" : "claw";
  const attacks: FormAttack[] = [
    { name: attackName + " bite", kind: "bite", damage: form.bite, rider: tier >= 2 ? form.biteRider : undefined },
    ...[1, 2].map((number): FormAttack => ({
      name: `${attackName} ${limb} ${number}`, kind: limb, damage: form.claw,
      rider: tier >= 2 ? form.clawRider : undefined, secondary: form.secondaryClaws,
    })),
  ];
  return { ...form, ...modifiers, constitution: form.magical && form.size === "large" ? 2 : 0, attacks, roundsRemaining: effect.roundsRemaining,
    pounce: tier >= 2 && form.pounce, rake: tier >= 3 ? form.rake : undefined, trample: tier >= 3 ? form.trample : undefined };
}

export function activeGuardianFeline(effects: ActiveEffect[], level: number) {
  return felineProfile(effects, felineFormsAtLevel(level), guardianFelinePrefix, level >= 9 ? 3 : 2, "Feline");
}

export function activeBeastShapeFeline(effects: ActiveEffect[], tier: number, prefix: string) {
  return tier > 0 ? felineProfile(effects, beastShapeForms(tier), prefix, tier, "Shapeshift") : undefined;
}

export type ActiveGuardianFeline = NonNullable<ReturnType<typeof activeGuardianFeline>>;
