import { useState } from "react";
import type { EquipmentAttack } from "./equipment-panel";

const maneuvers = [
  { id: "bull-rush", name: "Bull rush" },
  { id: "disarm", name: "Disarm", usesWeapon: true },
  { id: "grapple", name: "Grapple" },
  { id: "overrun", name: "Overrun" },
  { id: "sunder", name: "Sunder", usesWeapon: true },
  { id: "trip", name: "Trip", usesWeapon: true },
];

export type ManeuverStats = {
  bonus: number;
  defense: number;
  attackModifier: number;
  trainingByWeapon: ReadonlyMap<string, { defense: number }>;
};

const signed = (value: number) => value < 0 ? `−${Math.abs(value)}` : `+${value}`;
const boundedInteger = (value: string, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, Math.trunc(Number(value)) || 0));

export function CombatManeuverControls({ stats, attacks, onRoll }: {
  stats: ManeuverStats;
  attacks: EquipmentAttack[];
  onRoll: (name: string, modifier: number, targetDefense: number, weaponName?: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [maneuverId, setManeuverId] = useState("trip");
  const [weaponId, setWeaponId] = useState("unarmed-strike");
  const [targetDefense, setTargetDefense] = useState(10);
  const [situational, setSituational] = useState(0);
  const maneuver = maneuvers.find(({ id }) => id === maneuverId) ?? maneuvers[0];
  const meleeWeapons = attacks.filter(({ range }) => range === undefined);
  const weapon = maneuver.usesWeapon
    ? meleeWeapons.find(({ id }) => id === weaponId) ?? meleeWeapons.find(({ id }) => id === "unarmed-strike")
    : undefined;
  const unarmedDisarmPenalty = maneuver.id === "disarm" && (!weapon || weapon.id === "unarmed-strike") ? 4 : 0;
  const modifier = stats.bonus + (weapon?.maneuverModifier ?? stats.attackModifier) + situational - unarmedDisarmPenalty;
  const weaponDefenses = attacks.flatMap((attack) => {
    if (attack.id === "unarmed-strike") return [];
    const training = stats.trainingByWeapon.get(attack.id)?.defense ?? 0;
    return training || attack.cannotBeDisarmed ? [{
      id: attack.id,
      name: attack.name,
      defense: stats.defense + training,
      cannotBeDisarmed: attack.cannotBeDisarmed,
    }] : [];
  });

  return <details className="maneuver-controls" onToggle={(event) => setExpanded(event.currentTarget.open)}>
    <summary>Combat maneuvers</summary>
    {expanded && <>
      <div className="custom-roll maneuver-fields">
        <label>Maneuver<select value={maneuver.id} onChange={(event) => setManeuverId(event.target.value)}>
          {maneuvers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        {maneuver.usesWeapon && <label>Maneuver weapon<select value={weapon?.id ?? ""} onChange={(event) => setWeaponId(event.target.value)}>
          {meleeWeapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>}
        <label>Opponent CMD<input type="number" min="1" max="999" value={targetDefense}
          onChange={(event) => setTargetDefense(boundedInteger(event.target.value, 1, 999))} /></label>
        <label>Situational CMB modifier<input type="number" min="-99" max="99" value={situational}
          onChange={(event) => setSituational(boundedInteger(event.target.value, -99, 99))} /></label>
        <button type="button" onClick={() => onRoll(maneuver.name, modifier, targetDefense, weapon?.name)}>Roll {maneuver.name.toLowerCase()} ({signed(modifier)})</button>
      </div>
      {unarmedDisarmPenalty > 0 && <p className="hint">Unarmed disarm takes a −4 penalty.</p>}
      {weaponDefenses.length > 0 && <ul className="maneuver-weapon-defenses" aria-label="Equipped weapon defenses">
        {weaponDefenses.map((weapon) => <li key={weapon.id}>
          <strong>{weapon.name}</strong> · {weapon.cannotBeDisarmed ? "Immune to disarm" : `Disarm CMD ${weapon.defense}`} · Sunder CMD {weapon.defense}
        </li>)}
      </ul>}
    </>}
  </details>;
}
