import { useState } from "react";

export const jungleTerrainOptionId = "jungle-rager-home-terrain";
export const jungleHomeOptionId = "jungle-rager-currently-at-home";
export const junglePlaneOptionId = "jungle-rager-home-plane";

export type JungleHomeGroundControls = {
  terrain: string;
  plane: string;
  terrains: { id: string; name: string }[];
  atHome: boolean;
  supremacy: boolean;
  armorClass: { normal: number; touch: number };
  landSpeed: number;
  onTerrainChange: (terrain: string) => void;
  onPlaneChange: (plane: string) => void;
  onHomeChange: (atHome: boolean) => void;
};

const coverRules = {
  none: { name: "None", armor: 0, reflex: 0 },
  partial: { name: "Partial cover", armor: 2, reflex: 1 },
  cover: { name: "Cover", armor: 4, reflex: 2 },
  improved: { name: "Improved cover", armor: 8, reflex: 4 },
  soft: { name: "Soft cover", armor: 4, reflex: 0 },
} as const;

export function JungleHomeGround({ terrain, terrains, plane, atHome, supremacy, armorClass, landSpeed,
  onTerrainChange, onPlaneChange, onHomeChange, onRollReflex, onRollConcealment }: JungleHomeGroundControls & {
  onRollReflex: (bonus: number) => void;
  onRollConcealment: (chance: number) => void;
}) {
  const [cover, setCover] = useState<keyof typeof coverRules>("none");
  const [baseMissChance, setBaseMissChance] = useState("0");
  const [distance, setDistance] = useState("20");
  const ordinaryCover = coverRules[cover];
  const homeCoverBonus = atHome && cover !== "none" && cover !== "soft" ? 1 : 0;
  const supremacyArmor = homeCoverBonus && supremacy && (cover === "cover" || cover === "improved") ? 1 : 0;
  const coverArmor = ordinaryCover.armor + homeCoverBonus + supremacyArmor;
  const coverReflex = ordinaryCover.reflex + homeCoverBonus;
  const chance = Number(baseMissChance);
  const validChance = Number.isInteger(chance) && chance >= 0 && chance <= 100;
  const effectiveChance = Math.min(100, chance + (chance > 0 && atHome ? 5 : 0));
  const feet = Number(distance);
  const validDistance = Number.isSafeInteger(feet) && feet > 0 && feet <= 9999;
  return <fieldset>
    <legend>Home Ground Advantage</legend>
    <label>Home terrain<select value={terrain} onChange={(event) => onTerrainChange(event.currentTarget.value)}>
      <option value="">Choose a terrain</option>
      {terrains.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </select></label>
    {terrain === "ranger-terrain-planes" && <label>Home plane<input maxLength={60} value={plane}
      onChange={(event) => onPlaneChange(event.currentTarget.value)} /></label>}
    <label><input type="checkbox" checked={atHome} disabled={!terrain || (terrain === "ranger-terrain-planes" && !plane.trim())}
      onChange={(event) => onHomeChange(event.currentTarget.checked)} />
      In your home terrain
    </label>
    <label>Incoming cover<select value={cover} onChange={(event) => setCover(event.currentTarget.value as keyof typeof coverRules)}>
      {Object.entries(coverRules).map(([id, rule]) => <option key={id} value={id}>{rule.name}</option>)}
    </select></label>
    <p>AC with cover <output aria-label="AC with cover">{armorClass.normal + coverArmor}</output>
      {" · "}touch AC <output aria-label="Touch AC with cover">{armorClass.touch + coverArmor}</output></p>
    {coverReflex > 0 && <button type="button" onClick={() => onRollReflex(coverReflex)}>Roll Reflex save with cover (+{coverReflex})</button>}
    <label>Incoming concealment miss chance (%)<input type="number" min="0" max="100" value={baseMissChance}
      onChange={(event) => setBaseMissChance(event.currentTarget.value)} /></label>
    {validChance && <p>Effective miss chance <output aria-label="Incoming concealment chance">{effectiveChance}%</output></p>}
    <button type="button" disabled={!validChance || effectiveChance <= 0} onClick={() => onRollConcealment(effectiveChance)}>Roll incoming concealment</button>
    {atHome && supremacy && <>
      <label>Natural undergrowth distance in feet<input type="number" min="1" max="9999" value={distance}
        onChange={(event) => setDistance(event.currentTarget.value)} /></label>
      {validDistance && <output aria-label="Home Ground Supremacy movement check">{landSpeed > 0
        ? `${feet} ft. ${feet <= landSpeed ? "within" : "exceeds"} one move (${landSpeed} ft. available)`
        : "You cannot move through the undergrowth now."}</output>}
      <p>Home Ground Supremacy allows full speed through natural undergrowth in your home terrain. Magical impediments still apply.</p>
    </>}
  </fieldset>;
}
