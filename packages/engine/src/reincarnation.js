import { rollDice } from "./dice.js";

/** @type {Array<[number, string, number, number, number]>} */
const coreForms = [
  [1, "Bugbear", 4, 2, 2],
  [13, "Dwarf", 0, 0, 2],
  [25, "Elf", 0, 2, -2],
  [26, "Gnoll", 4, 0, 2],
  [38, "Gnome", -2, 0, 2],
  [42, "Goblin", -2, 2, 0],
  [52, "Half-elf", 0, 2, 0],
  [62, "Half-orc", 2, 0, 0],
  [74, "Halfling", -2, 2, 0],
  [89, "Human", 0, 0, 2],
  [93, "Kobold", -4, 0, -2],
  [94, "Lizardfolk", 2, 2, 2],
  [98, "Orc", 4, 0, 0],
  [99, "Troglodyte", 0, -2, 4],
];

/** @type {typeof coreForms} */
const innerSeaCommonForms = [
  [12, "Dwarf", 0, 0, 2],
  [24, "Elf", 0, 2, -2],
  [36, "Gnome", -2, 0, 2],
  [48, "Half-elf", 0, 2, 0],
  [60, "Half-orc", 2, 0, 0],
  [72, "Halfling", -2, 2, 0],
  [89, "Human", 0, 0, 2],
];

/** @type {typeof coreForms} */
const innerSeaOtherForms = [
  [5, "Aasimar", 0, 0, 0], [7, "Aquatic elf", 0, 2, -2], [9, "Catfolk", 0, 2, 0],
  [11, "Changeling", 0, 0, -2], [13, "Dhampir", 0, 2, -2], [14, "Drow", 0, 2, -2],
  [16, "Duergar", 0, 0, 2], [18, "Fetchling", 0, 2, 0], [20, "Ghoran", 0, 0, 2],
  [22, "Gillman", 0, 0, 2], [27, "Goblin", -2, 4, 0], [29, "Grippli", -2, 2, 0],
  [33, "Hobgoblin", 0, 2, 2], [37, "Ifrit", 0, 2, 0], [39, "Kitsune", -2, 0, 0],
  [44, "Kobold", -4, 2, -2], [46, "Merfolk", 0, 2, 2], [48, "Nagaji", 2, 0, 0],
  [53, "Orc", 4, 0, 0], [57, "Oread", 2, 0, 0], [59, "Ratfolk", -2, 2, 0],
  [67, "Samsaran", 0, 0, -2], [69, "Skinwalker", 0, 0, 0], [71, "Strix", 0, 2, 0],
  [74, "Suli", 2, 0, 0], [75, "Svirfneblin", -2, 2, 0], [79, "Sylph", 0, 2, -2],
  [82, "Tengu", 0, 2, -2], [87, "Tiefling", 0, 2, 0], [91, "Undine", -2, 2, 0],
  [93, "Vanara", 0, 2, 0], [95, "Vishkanya", 0, 2, 0], [97, "Wayang", 0, 2, 0],
  [99, "Wyvaran", 0, 2, 0],
];

export function rollReincarnationForm(table, random = Math.random) {
  const first = rollDice(1, 100, 0, random).total;
  const rolls = [first];
  let forms = coreForms;
  if (table === "inner-sea") {
    forms = innerSeaCommonForms;
    if (first >= 90 && first <= 99) {
      forms = innerSeaOtherForms;
      rolls.push(rollDice(1, 100, 0, random).total);
    }
  }
  const row = forms.find(([upper]) => rolls.at(-1) <= upper);
  if (!row) return { rolls };
  const [, name, strength, dexterity, constitution] = row;
  return { rolls, name, strength, dexterity, constitution };
}
