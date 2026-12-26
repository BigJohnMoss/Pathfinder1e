import { reciprocalResonanceFeatureId } from "../../../packages/engine/src/shaman-spirit-hexes.js";

export const crystalAnimalDistanceId = "crystal-tender-spirit-animal-distance";
export const scionOfTheStonesFeatureId = "shaman-crystal-tender-scion-of-the-stones-ex-1";

export function spiritAnimalWithin(distance: string | undefined, feet: number) {
  const value = Number(distance);
  return Boolean(distance?.trim()) && Number.isFinite(value) && value >= 0 && value <= feet;
}

export function ReciprocalResonance({ level, distance, hasWanderingSpirit, hasSpiritAnimal, isChosen, reduction, onChange }: {
  level: number;
  distance: string;
  hasWanderingSpirit: boolean;
  hasSpiritAnimal: boolean;
  isChosen: boolean;
  reduction: number;
  onChange: (id: string, value: string) => void;
}) {
  return <section className="class-options" aria-label="Reciprocal Resonance">
    <article>
      <h3>Reciprocal Resonance</h3>
      <p>Trade your wandering spirit’s basic power for DR {Math.floor(level / 4)}/adamantine while within 10 feet of your spirit animal.</p>
      <label><input type="checkbox" checked={isChosen} disabled={!hasWanderingSpirit}
        onChange={(event) => onChange(reciprocalResonanceFeatureId, event.target.checked ? "resonance" : "")} /> Choose Reciprocal Resonance</label>
      {!hasWanderingSpirit && <p>Choose a wandering spirit first.</p>}
      {hasSpiritAnimal && <label>Spirit animal distance in feet<input type="number" min={0} step="any" value={distance}
        onChange={(event) => onChange(crystalAnimalDistanceId, event.target.value)} /></label>}
      {isChosen && <output aria-label="Reciprocal Resonance damage reduction">{reduction
        ? `You and your spirit animal have DR ${reduction}/adamantine.`
        : "Move within 10 feet of your spirit animal to gain damage reduction."}</output>}
    </article>
  </section>;
}
