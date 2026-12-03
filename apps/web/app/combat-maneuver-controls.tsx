import { useState } from "react";
import type { EquipmentAttack } from "./equipment-panel";

const maneuvers = [
  { id: "bull-rush", name: "Bull rush" },
  { id: "dirty-trick", name: "Dirty trick" },
  { id: "disarm", name: "Disarm", usesWeapon: true },
  { id: "drag", name: "Drag" },
  { id: "grapple", name: "Grapple" },
  { id: "overrun", name: "Overrun" },
  { id: "reposition", name: "Reposition" },
  { id: "steal", name: "Steal" },
  { id: "sunder", name: "Sunder", usesWeapon: true },
  { id: "trip", name: "Trip", usesWeapon: true },
];

export type ManeuverStats = {
  bonus: number;
  defense: number;
  attackModifier: number;
  trainingByWeapon: ReadonlyMap<string, { defense: number }>;
  featIds: ReadonlySet<string>;
};

const signed = (value: number) => value < 0 ? `−${Math.abs(value)}` : `+${value}`;
const boundedInteger = (value: string, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, Math.trunc(Number(value)) || 0));

export function CombatManeuverControls({ stats, attacks, onRoll }: {
  stats: ManeuverStats;
  attacks: EquipmentAttack[];
  onRoll: (id: string, name: string, modifier: number, targetDefense: number, weapon?: EquipmentAttack) => void;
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
  const defenseFeatBonus = (id: string) => stats.featIds.has("improved-" + id) ? 2 : 0;
  const improvedBonus = defenseFeatBonus(maneuver.id);
  const greaterBonus = stats.featIds.has("greater-" + maneuver.id) ? 2 : 0;
  const modifier = stats.bonus + (weapon?.maneuverModifier ?? stats.attackModifier)
    + situational + improvedBonus + greaterBonus - unarmedDisarmPenalty;
  const weaponDefenses = attacks.flatMap((attack) => {
    if (attack.id === "unarmed-strike") return [];
    const training = stats.trainingByWeapon.get(attack.id)?.defense ?? 0;
    return training || attack.cannotBeDisarmed ? [{
      id: attack.id,
      name: attack.name,
      disarmDefense: stats.defense + training + defenseFeatBonus("disarm"),
      sunderDefense: stats.defense + training + defenseFeatBonus("sunder"),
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
        <button type="button" onClick={() => onRoll(maneuver.id, maneuver.name, modifier, targetDefense, weapon)}>Roll {maneuver.name.toLowerCase()} ({signed(modifier)})</button>
      </div>
      <p className="hint">Your CMD against {maneuver.name.toLowerCase()} is {stats.defense + improvedBonus}.
        {improvedBonus > 0 && " Your Improved feat prevents the usual attack of opportunity."}
        {unarmedDisarmPenalty > 0 && " Unarmed disarm takes a −4 penalty."}
      </p>
      {weaponDefenses.length > 0 && <ul className="maneuver-weapon-defenses" aria-label="Equipped weapon defenses">
        {weaponDefenses.map((weapon) => <li key={weapon.id}>
          <strong>{weapon.name}</strong> · {weapon.cannotBeDisarmed ? "Immune to disarm" : `Disarm CMD ${weapon.disarmDefense}`} · Sunder CMD {weapon.sunderDefense}
        </li>)}
      </ul>}
    </>}
  </details>;
}
