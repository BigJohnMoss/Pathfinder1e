import type { SelectableOption } from "../../../packages/types/src/index.js";

type RagePowerSelection = { option: SelectableOption; choice?: string };

export function animalRagePowers(level: number, selections: RagePowerSelection[]) {
  const ranks = (id: string) => selections.filter(({ option }) => option.id === id).length;
  return {
    extraSpeed: 5 * Math.min(3, ranks("swift-foot")),
    extraNaturalArmor: ranks("beast-totem") ? 1 + Math.floor(level / 4) : 0,
    extraDamageReduction: Math.min(3, ranks("increased-damage-reduction")),
    powers: selections.map(({ option, choice }) => ({
      name: option.name,
      benefit: companionBenefit(level, option, choice),
    })),
  };
}

function companionBenefit(level: number, option: SelectableOption, choice?: string) {
  switch (option.id) {
    case "swift-foot": return "+5 feet enhancement to land speed per selection.";
    case "increased-damage-reduction": return "+1 per selection to damage reduction granted by the barbarian class feature.";
    case "beast-totem": return `+${1 + Math.floor(level / 4)} natural armor.`;
    case "energy-resistance": {
      const energy = option.choice?.options?.find(({ id }) => id === choice)?.name;
      return energy ? `Resistance ${Math.max(1, Math.floor(level / 2))} to ${energy.toLowerCase()} damage.` : "Choose the resistance type in the Rage Power selection.";
    }
    case "chaos-totem-greater": return `DR ${Math.floor(level / 2)}/lawful. Natural weapons count as chaotic against damage reduction.`;
    case "guarded-life": return `On dropping below 0 HP, convert ${level} lethal damage to nonlethal damage. Stabilize if lethal damage reduced the companion below 0 HP.`;
    case "raging-climber": return `+${level} enhancement bonus on Climb checks.`;
    case "raging-leaper": return `+${level} enhancement bonus on Acrobatics checks to jump. Treat jumps as having a running start.`;
    case "raging-swimmer": return `+${level} enhancement bonus on Swim checks.`;
    case "reckless-abandon": {
      const modifier = 1 + Math.floor(level / 4);
      return `The companion may trade ${modifier} AC for a +${modifier} attack bonus.`;
    }
    case "superstition": return `+${2 + Math.floor(level / 4)} morale bonus on saves against spells, spell-like abilities, and supernatural abilities. The companion must save even against allied spells.`;
    case "witch-hunter": return `+${1 + Math.floor(level / 4)} damage against creatures with spells or spell-like abilities.`;
    default: return option.benefit;
  }
}
