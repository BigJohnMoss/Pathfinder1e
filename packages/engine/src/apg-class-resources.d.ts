export type ApgAbilityModifiers = Partial<Record<"strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma", number>>;
type ApgResourceContext = { selectedOptionIds?: string[]; casterLevel?: number; classId?: string; classLevels?: Record<string, number>; barbarianRage?: { constitution: number; extraRounds: number } };
export function apgClassResourceMaximums(classId: string, level: number, abilityModifiers?: ApgAbilityModifiers): Record<string, number>;
export function applyArchetypeResourceAdjustments(maximums: Record<string, number>, archetypes: ArchetypeResourceInputs[] | null | undefined, level: number, abilityModifiers?: ApgAbilityModifiers, context?: ApgResourceContext): Record<string, number>;
export function normalizeClassResourceUses(uses: Record<string, number> | null | undefined, maximums: Record<string, number>): Record<string, number>;
export function normalizeClassResourcesByClass(usesByClass: Record<string, Record<string, number>> | null | undefined, classLevels: Array<{ classId: string; level: number }>, abilityModifiers?: ApgAbilityModifiers, archetypesByClass?: Record<string, ArchetypeResourceInputs[]>, contextsByClass?: Record<string, ApgResourceContext>): Record<string, Record<string, number>>;
type ArchetypeResourceAdjustment = NonNullable<import("../../types/src/index.js").CharacterArchetype["resourceAdjustments"]>[number];
type ArchetypeResourceInputs = { replacements?: Array<{ featureIds?: string[]; progressionKeys?: string[] }>; resourceAdjustments?: Array<Omit<ArchetypeResourceAdjustment, "label" | "unit">> };
