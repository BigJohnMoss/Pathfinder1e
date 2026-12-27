import { rollDice } from "../../../packages/engine/src/index.js";
import type { EnergyType } from "../../../packages/types/src/index.js";

export const primalSpiritAnimalFeatureId = "shaman-primal-warden-spirit-animal-1";
export const primalSpiritResistanceId = "shaman-primal-warden-spirit-resistance";
const primalResistanceTypes = ["acid", "cold", "electricity", "fire"] as const;
type PrimalResistance = typeof primalResistanceTypes[number];

export function primalSpiritResistance(value?: string) {
  return primalResistanceTypes.find((element) => element === value);
}

export function PrimalSpiritAnimal({ animalSelected, resistance, onRoll }: {
  animalSelected: boolean;
  resistance?: PrimalResistance;
  onRoll: (resistance: EnergyType) => void;
}) {
  return <section className="class-options" aria-label="Primal spirit animal">
    <article>
      <h3>Primal spirit animal</h3>
      <p>{!animalSelected ? "Choose your spirit animal before rolling its resistance."
        : resistance ? `Spirit animal resistance 10 to ${resistance} until your next daily refresh.`
        : "Roll to determine the spirit animal’s energy resistance for the day."}</p>
      <button type="button" disabled={!animalSelected || Boolean(resistance)} onClick={() =>
        onRoll(primalResistanceTypes[rollDice(1, 4).total - 1])}>Roll spirit animal resistance (1d4)</button>
    </article>
  </section>;
}
