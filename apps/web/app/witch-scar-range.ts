import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const scarPrefix = "witch-scar-active-";
export const ashiftahFogPrefix = "ashiftah-fog-";
export const ashiftahFogRadius = 20;

const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

export function witchHexRange(effects: readonly ActiveEffect[], target: string, defaultFeet: number) {
  const targetKey = normalizeName(target);
  if (!targetKey) return defaultFeet;
  if (effects.some(({ id, target }) => target === "enemy" && id === scarPrefix + targetKey)) return Math.max(defaultFeet, 5280);
  if (defaultFeet !== 30) return defaultFeet;
  const reachableFog = effects.flatMap(({ id, ashiftahFog }) => id.startsWith(ashiftahFogPrefix) && ashiftahFog && ashiftahFog.nearEdge <= 30
    && ashiftahFog.targets.split(/\r?\n/).some((name) => normalizeName(name) === targetKey) ? [ashiftahFog.nearEdge + 2 * ashiftahFogRadius] : []);
  return Math.max(defaultFeet, ...reachableFog);
}
