import { useState } from "react";
import { monkFlurryAttackOffsets } from "../../../packages/engine/src/index.js";
import { flurryWeaponDamageAdjustment, type EquipmentAttack } from "./equipment-panel";

export type FlurryStrike = { number: number; attackAdjustment: number; damageAdjustment: number; pressuringStrikesDice?: number };
export type MonkFlurry = {
  monkLevel: number;
  baseAttackBonus: number;
  babAdjustment: number;
  strengthModifier: number;
  restriction?: string;
  pressuringStrikesDice?: number;
  ki?: { remaining: number; spend: (points: number) => void };
};

const signed = (modifier: number) => modifier < 0 ? `−${Math.abs(modifier)}` : `+${modifier}`;

export function FlurryControls({ flurry, attacks, turn, swiftUsed, onUseKi, onStrike }: {
  flurry: MonkFlurry;
  attacks: EquipmentAttack[];
  turn: number;
  swiftUsed: boolean;
  onUseKi: () => void;
  onStrike: (attack: EquipmentAttack, strike: FlurryStrike) => void;
}) {
  const [weaponId, setWeaponId] = useState("unarmed-strike");
  const [sequence, setSequence] = useState({ turn, rolled: 0, useKi: false });
  const [opening, setOpening] = useState<"none" | "flanked" | "denied-dexterity">("none");
  const [precisionBlocked, setPrecisionBlocked] = useState(false);
  const [distance, setDistance] = useState(5);
  const { rolled, useKi } = sequence.turn === turn ? sequence : { rolled: 0, useKi: false };
  const eligible = attacks.flatMap((attack) => {
    const damageAdjustment = flurryWeaponDamageAdjustment(attack.id, flurry.strengthModifier);
    return damageAdjustment === undefined ? [] : [{ attack, damageAdjustment }];
  });
  const weapon = eligible.find(({ attack }) => attack.id === weaponId) ?? eligible[0];
  const ranged = weapon?.attack.range !== undefined;
  const canApplyPressure = !precisionBlocked && (opening === "denied-dexterity" || (opening === "flanked" && !ranged))
    && (!ranged || distance <= 30);
  const kiAvailable = Boolean(flurry.ki?.remaining && !swiftUsed);
  const includeKi = useKi && (rolled > 0 || kiAvailable);
  const offsets = monkFlurryAttackOffsets(flurry.monkLevel, flurry.baseAttackBonus, includeKi);
  const offset = offsets[rolled];
  const attackAdjustment = flurry.babAdjustment + (offset ?? 0);
  return <details className="maneuver-controls">
    <summary>Flurry of Blows</summary>
    <p className="hint">Full-attack action. Choose a weapon for each strike.</p>
    {flurry.restriction ? <p>{flurry.restriction}</p> : <>
      {weapon && <p aria-label="Flurry attack modifiers">{offsets.map((modifier) => signed(weapon.attack.attack + flurry.babAdjustment + modifier)).join(" / ")}</p>}
      {flurry.ki && rolled === 0 && <label className="attack-damage-toggle">
        <input type="checkbox" checked={includeKi} disabled={!kiAvailable} onChange={(event) => setSequence({ turn, rolled, useKi: event.target.checked })} />
        Spend 1 ki and a swift action for an extra flurry attack
      </label>}
      {offset === undefined ? <p>Flurry complete for this round.</p> : <div className="custom-roll maneuver-fields">
        <label>Flurry weapon<select value={weapon?.attack.id ?? ""} onChange={(event) => setWeaponId(event.target.value)}>
          {eligible.map(({ attack }) => <option key={attack.id} value={attack.id}>{attack.name}</option>)}
        </select></label>
        {Boolean(flurry.pressuringStrikesDice) && <>
          <label>Pressuring Strikes +{flurry.pressuringStrikesDice}d6<select aria-label="Pressuring Strikes opening" value={opening}
            onChange={(event) => setOpening(event.target.value as typeof opening)}>
            <option value="none">No opening</option><option value="denied-dexterity">Target is denied Dexterity to AC</option>
            <option value="flanked" disabled={ranged}>You are flanking the target</option>
          </select></label>
          {ranged && <label>Pressuring Strikes target distance<input aria-label="Pressuring Strikes target distance" type="number" min="0" max="999" step="1" value={distance}
            onChange={(event) => setDistance(Math.max(0, Math.min(999, Math.trunc(Number(event.target.value)) || 0)))} /> ft.</label>}
          <label className="attack-damage-toggle"><input type="checkbox" checked={precisionBlocked} onChange={(event) => setPrecisionBlocked(event.target.checked)} />
            Target has concealment or blocks Pressuring Strikes</label>
        </>}
        <button type="button" disabled={!weapon} onClick={() => {
          if (!weapon) return;
          if (rolled === 0 && includeKi) onUseKi();
          onStrike(weapon.attack, {
            number: rolled + 1, attackAdjustment, damageAdjustment: weapon.damageAdjustment,
            pressuringStrikesDice: canApplyPressure ? flurry.pressuringStrikesDice : undefined,
          });
          setSequence({ turn, rolled: rolled + 1, useKi: includeKi });
        }}>Roll flurry attack {rolled + 1} of {offsets.length} ({signed((weapon?.attack.attack ?? 0) + attackAdjustment)})</button>
      </div>}
    </>}
  </details>;
}
