export type DiceRoll = { count: number; sides: number; modifier: number; rolls: number[]; subtotal: number; total: number };
export type D20Roll = DiceRoll & { natural: number; outcome: "natural-20" | "natural-1" | "normal" };
export function rollDice(count: number, sides: number, modifier?: number, random?: () => number): DiceRoll;
export function parseDiceExpression(expression: string): { count: number; sides: number; modifier: number };
export function rollDiceExpression(expression: string, extraModifier?: number, random?: () => number): DiceRoll;
export function rollD20Check(modifier?: number, random?: () => number): D20Roll;
export function parseCriticalThreatRange(critical: string): { minimum: number; multiplier: number };
export function resolveAttackRoll(roll: Pick<D20Roll, "natural" | "total">, armorClass: number, critical?: string): { hit: boolean; criticalThreat: boolean; armorClass: number; threatMinimum: number; criticalMultiplier: number };
export function confirmCriticalThreat(attackResolution: ReturnType<typeof resolveAttackRoll>, confirmationRoll: D20Roll): { attempted: boolean; confirmed: boolean; confirmation: ReturnType<typeof resolveAttackRoll> | null };
export function resolveCombatManeuver(roll: Pick<D20Roll, "natural" | "total">, targetDefense: number, maneuver: string, context?: { armed?: boolean; grappleAction?: "start" | "maintain" | "move" | "damage" | "pin" | "escape"; escapeArtist?: boolean; takeControl?: boolean; greaterDirtyTrick?: boolean; hurricanePunch?: { extraDistance: number; followLimit: number }; random?: () => number }): {
  success: boolean;
  consequence?: string;
  dirtyTrick?: { rounds: number; removal: "move" | "standard" };
};
