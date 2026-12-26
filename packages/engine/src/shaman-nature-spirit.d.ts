import type { ShamanSpiritBonds } from "./shaman-spirit-hexes.js";
import type { ActiveEffect } from "../../types/src/index.js";
export const spiritOfNatureEffectId: string;
export function spiritOfNatureFastHealing(spirits: ShamanSpiritBonds, shamanLevel: number): number;
export function spiritOfNatureEffect(fastHealing: number, random?: () => number): ActiveEffect;
