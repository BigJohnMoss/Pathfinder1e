import { useState } from "react";
import type { EquipmentAttack } from "./equipment-panel";

export function CounterGrappleControls({ level, remaining, combatReflexes, attacks, pinned, selfFlatFooted = false, targetArmorClass, onAttack }: {
  level: number;
  remaining: number;
  combatReflexes: boolean;
  attacks: EquipmentAttack[];
  pinned: boolean;
  selfFlatFooted?: boolean;
  targetArmorClass: number;
  onAttack: (attack: EquipmentAttack, missChance: number) => void;
}) {
  const [weaponId, setWeaponId] = useState("unarmed-strike");
  const [concealment, setConcealment] = useState("0");
  const [greaterGrapple, setGreaterGrapple] = useState(false);
  const [flatFooted, setFlatFooted] = useState(false);
  const [beyondReach, setBeyondReach] = useState(false);
  const attack = attacks.find(({ id }) => id === weaponId) ?? attacks[0];
  const missChance = Number(concealment);
  const blocker = pinned ? "Pinned creatures cannot attack."
    : greaterGrapple ? "An attacker with Greater Grapple prevents Counter-Grapple."
    : missChance > 0 && level < 6 ? "Counter-Grapple works against concealed attackers starting at Monk level 6."
    : (flatFooted || selfFlatFooted) && level < 8 && !combatReflexes ? "Counter-Grapple works while flat-footed starting at Monk level 8."
    : beyondReach && level < 10 ? "Counter-Grapple works against exceptional reach starting at Monk level 10."
    : remaining <= 0 ? "You have spent your attacks of opportunity for this round." : "";
  return <details className="maneuver-controls">
    <summary>Counter-Grapple</summary>
    <p className="hint">Use when an opponent attempts to grapple you. Resolve the attack before its maneuver. Apply damage the opponent takes as a penalty to its grapple check.</p>
    <div className="custom-roll maneuver-fields">
      <label>Counter-Grapple weapon<select value={attack?.id ?? ""} onChange={(event) => setWeaponId(event.target.value)}>
        {attacks.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Attacker concealment<select value={concealment} onChange={(event) => setConcealment(event.target.value)}>
        <option value="0">None</option><option value="20">Concealment (20%)</option><option value="50">Total concealment (50%)</option>
      </select></label>
      <button type="button" disabled={!attack || Boolean(blocker)} onClick={() => attack && onAttack(attack, missChance)}>Roll Counter-Grapple</button>
    </div>
    <label className="attack-damage-toggle"><input type="checkbox" checked={greaterGrapple} onChange={(event) => setGreaterGrapple(event.target.checked)} />Attacker has Greater Grapple</label>
    <label className="attack-damage-toggle"><input type="checkbox" checked={flatFooted || selfFlatFooted} disabled={selfFlatFooted} onChange={(event) => setFlatFooted(event.target.checked)} />You are flat-footed</label>
    <label className="attack-damage-toggle"><input type="checkbox" checked={beyondReach} onChange={(event) => setBeyondReach(event.target.checked)} />Attacker is beyond your reach</label>
    <p className="hint" role="status">{remaining} {remaining === 1 ? "attack" : "attacks"} of opportunity remaining · Target AC {targetArmorClass}. {blocker}</p>
  </details>;
}
