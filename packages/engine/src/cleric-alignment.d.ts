export function alignmentsWithinOneStep<T extends { alignment?: string }>(options: T[], deityAlignment: string | undefined): T[];
export function channelEnergyChoices<T extends { polarity?: string }>(options: T[], characterAlignment: string | undefined, deityAlignment: string | undefined): T[];

type Domain = { id: string; parentDomainId?: string; domainSpells?: Array<{ level: number; name: string }> };
type Deity = { domains?: string[]; alignment?: string };
export function separatistDomainOptions<T extends Domain>(options: T[], deity: Deity | undefined, alignment: string | undefined, slot: "first" | "second"): T[];
export function domainSpellOptionId(level: number, name: string): string;
export function normalizeSeparatistDomains(selected: Record<string, string>, options: Domain[], deity: Deity | undefined, alignment: string | undefined): Record<string, string>;
export function separatistDomainPowerContext(classLevel: number, wisdomModifier: number, charismaModifier: number): { level: number; wisdomModifier: number; charismaModifier: number };
export const separatistDomainFeatureId: "cleric-domain-1-off-list";
