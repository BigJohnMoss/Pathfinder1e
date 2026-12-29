import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const scarPrefix = "witch-scar-active-";

export function scarredHexRange(effects: readonly ActiveEffect[], target: string, defaultFeet: number) {
  const targetKey = target.trim().replace(/\s+/g, " ").toLowerCase();
  return targetKey && effects.some(({ id, target }) => target === "enemy" && id === scarPrefix + targetKey)
    ? Math.max(defaultFeet, 5280) : defaultFeet;
}
