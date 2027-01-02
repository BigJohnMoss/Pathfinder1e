import { useState } from "react";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const evadeReachEffectId = "titan-mauler-evade-reach";

export type TitanMaulerRules = {
  size: CreatureSize;
  armorClass: number;
  touchArmorClass: number;
  dodgeAllowed: boolean;
  reachReduction: number;
  enlargedReach?: number;
};

export function TitanMaulerControls({ rules, targetSize, inMelee, hunting, activeEvade, canEvade, distance,
  onSizeChange, onMeleeChange, onEvade }: {
  rules: TitanMaulerRules;
  targetSize: CreatureSize;
  inMelee: boolean;
  hunting: boolean;
  activeEvade?: ActiveEffect;
  canEvade: boolean;
  distance: number;
  onSizeChange: (size: CreatureSize) => void;
  onMeleeChange: (value: boolean) => void;
  onEvade: (target: string, reach: number) => void;
}) {
  const [name, setName] = useState("");
  const [baseReach, setBaseReach] = useState("15");
  const [visible, setVisible] = useState(false);
  const reach = activeEvade?.creatureReach ?? Number(baseReach);
  const validReach = baseReach !== "" && Number.isSafeInteger(reach) && reach >= 0 && reach <= 999;
  const reducedReach = Math.max(0, reach - (activeEvade?.bonus ?? 0));
  const dodgeBonus = Number(rules.dodgeAllowed && hunting);
  return <fieldset className="precision-damage-controls">
    <legend>Titan Mauler</legend>
    {rules.enlargedReach && <p>Titanic Rage size <output aria-label="Titanic Rage size">{rules.size}</output>
      {" · "}Natural reach {rules.enlargedReach} ft.</p>}
    <label>Big Game Hunter target size
      <select value={targetSize} onChange={(event) => onSizeChange(event.currentTarget.value as CreatureSize)}>
        {creatureSizes.map((size) => <option value={size} key={size}>{size}</option>)}
      </select>
    </label>
    <label><input type="checkbox" checked={inMelee} onChange={(event) => onMeleeChange(event.currentTarget.checked)} />
      You are in melee with this target
    </label>
    {hunting && <p>+1 on melee attacks. {dodgeBonus ? "+1 dodge against this target." : "Dodge bonus unavailable."}</p>}
    {hunting && <p>
      Armor Class against this target <output aria-label="Big Game Hunter AC">{rules.armorClass + dodgeBonus}</output>
      {" · "}Touch <output aria-label="Big Game Hunter touch AC">{rules.touchArmorClass + dodgeBonus}</output>
    </p>}
    {rules.reachReduction > 0 && <fieldset className="precision-damage-controls">
      <legend>Evade Reach</legend>
      {activeEvade ? <p>{activeEvade.name} loses {activeEvade.bonus} ft. of reach against you until the end of the turn.</p> : <>
        <label>Creature name<input maxLength={60} value={name} onChange={(event) => setName(event.currentTarget.value)} /></label>
        <label><input type="checkbox" checked={visible} onChange={(event) => setVisible(event.currentTarget.checked)} />
          Creature is in line of sight
        </label>
        <label>Creature reach in feet
          <input type="number" min={0} max={999} step={1} value={baseReach}
            onChange={(event) => setBaseReach(event.currentTarget.value)} />
        </label>
      </>}
      {activeEvade && validReach && <p>
        Reach against you <output aria-label="Evade Reach effective reach">{reducedReach}</output> ft.
        {" · "}{distance <= reducedReach ? "Within reach" : "Outside reach"}
      </p>}
      <button type="button" disabled={!canEvade || !name.trim() || !visible || !validReach}
        onClick={() => onEvade(name.trim(), reach)}>Evade Reach (swift)</button>
    </fieldset>}
  </fieldset>;
}
