import { createContext, useContext } from "react";

export const WitchHexDcBonus = createContext(0);

export function hexSaveDc(level: number, abilityModifier: number, dcBonus = 0) {
  return 10 + Math.floor(level / 2) + abilityModifier + dcBonus;
}

export function useHexSaveDc(caster: "Witch" | "Shaman" | "Oracle", level: number, abilityModifier: number) {
  const witchBonus = useContext(WitchHexDcBonus);
  return hexSaveDc(level, abilityModifier, caster === "Witch" ? witchBonus : 0);
}
