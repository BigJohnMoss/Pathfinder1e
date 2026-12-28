import { useState } from "react";
import { reciprocalResonanceFeatureId } from "../../../packages/engine/src/shaman-spirit-hexes.js";
import { companionIounStoneDefinition, coreIounStones, iounStonePositions, moveCompanionIounStone, type CompanionIounStone } from "./ioun-stones";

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

export function InvokeLatentFacets({ stones, embeddedLimit, animalUnavailable, sharing, sharedBenefits, onChange }: {
  stones: CompanionIounStone[];
  embeddedLimit: number;
  animalUnavailable: boolean;
  sharing: boolean;
  sharedBenefits: string[];
  onChange: (stones: CompanionIounStone[], animalUnavailable: boolean) => void;
}) {
  const [stoneId, setStoneId] = useState(coreIounStones[0]?.id ?? "");
  const embedded = stones.filter(({ position }) => position === "embedded").length;
  const onPosition = (key: string, position: CompanionIounStone["position"]) => {
    const entry = stones.find((item) => item.key === key);
    if (!entry || (position === "embedded" && (animalUnavailable || (embedded >= embeddedLimit && entry.position !== "embedded")))) return;
    onChange(stones.map((item) => item.key === key ? moveCompanionIounStone(item, position) : item), animalUnavailable);
  };
  const setAnimalUnavailable = (unavailable: boolean) => {
    const next = unavailable ? stones.map((stone) => stone.position === "embedded" ? moveCompanionIounStone(stone, "dropped") : stone) : stones;
    onChange(next, unavailable);
  };

  return <section className="class-options" aria-label="Invoke Latent Facets">
    <article>
      <h3>Invoke Latent Facets</h3>
      <p>{sharing ? "Sharing worn stones with your spirit animal." : "Move within 100 feet of your spirit animal to share worn stones."}</p>
      {sharing && sharedBenefits.length > 0 && <ul aria-label="Shared ioun stone benefits">
        {sharedBenefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
      </ul>}
      <p>{embedded} of {embeddedLimit} stones embedded. Embedded stones cannot be targeted separately.</p>
      <label><input type="checkbox" checked={animalUnavailable}
        onChange={(event) => setAnimalUnavailable(event.target.checked)} /> Spirit animal is unconscious or slain</label>
      <label>Spirit animal’s new ioun stone<select value={stoneId} onChange={(event) => setStoneId(event.target.value)}>
        {coreIounStones.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <button type="button" disabled={!stoneId} onClick={() =>
        onChange([...stones, { key: globalThis.crypto.randomUUID(), itemId: stoneId, position: "orbiting" }], animalUnavailable)}>
        Add orbiting stone to spirit animal
      </button>
      {stones.map((stone) => {
        const definition = companionIounStoneDefinition(stone.itemId);
        if (!definition) return null;
        const canEmbed = !animalUnavailable && (stone.position === "embedded" || embedded < embeddedLimit);
        return <div key={stone.key}>
          <label>{definition.name} position<select value={stone.position} onChange={(event) => onPosition(stone.key, event.target.value as CompanionIounStone["position"])}>
            {Object.entries(iounStonePositions).map(([id, label]) => <option key={id} value={id} disabled={id === "embedded" && !canEmbed}>{label}</option>)}
          </select></label>
          <p>{definition.iounStone.effect}</p>
          <button type="button" className="secondary-button" onClick={() =>
            onChange(stones.filter(({ key }) => key !== stone.key), animalUnavailable)}>Remove {definition.name}</button>
        </div>;
      })}
    </article>
  </section>;
}
