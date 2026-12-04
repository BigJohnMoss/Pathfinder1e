import { useState } from "react";
import { monkFlurryAttackOffsets } from "../../../packages/engine/src/index.js";
import { flurryWeaponDamageAdjustment, type EquipmentAttack } from "./equipment-panel";
import { maneuverFeatBonus, maneuverUnarmedDisarmPenalty, type ManeuverRollInput, type ManeuverStats } from "./combat-maneuver-controls";
import { TripTargetControls, useTripTarget } from "./trip-target-controls";

export type FlurryStrike = { number: number; attackAdjustment: number; damageAdjustment: number; pressuringStrikesDice?: number };
type StrikeDeclarations = { stunningFist: boolean; palm: boolean };
export type MonkFlurry = {
  monkLevel: number;
  baseAttackBonus: number;
  babAdjustment: number;
  maneuverBabAdjustment: number;
  strengthModifier: number;
  restriction?: string;
  pressuringStrikesDice?: number;
  ki?: { remaining: number; spend: (points: number) => void };
};

const signed = (modifier: number) => modifier < 0 ? `−${Math.abs(modifier)}` : `+${modifier}`;

const substitutions = [
  { id: "disarm", name: "Disarm" },
  { id: "sunder", name: "Sunder" },
  { id: "trip", name: "Trip" },
] as const;
const integer = (raw: string, min: number, max: number) => Math.max(min, Math.min(max, Math.trunc(Number(raw)) || 0));

export function FlurryControls({ flurry, attacks, maneuvers, turn, swiftUsed, hasted, stunningFist, palm, onUseKi, onStrike, onManeuver }: {
  flurry: MonkFlurry;
  attacks: EquipmentAttack[];
  maneuvers?: Pick<ManeuverStats, "bonus" | "attackModifier" | "maneuverTraining" | "featIds" | "trip">;
  turn: number;
  swiftUsed: boolean;
  hasted: boolean;
  stunningFist?: { available: boolean; usesKi: boolean; withNonlethalWeapon: boolean };
  palm?: { name: string; available: boolean };
  onUseKi: () => void;
  onStrike: (attack: EquipmentAttack, strike: FlurryStrike, declarations: StrikeDeclarations) => void;
  onManeuver: (input: ManeuverRollInput) => void;
}) {
  const [weaponId, setWeaponId] = useState("unarmed-strike");
  const [sequence, setSequence] = useState({ turn, rolled: 0, useKi: false });
  const [opening, setOpening] = useState<"none" | "flanked" | "denied-dexterity">("none");
  const [precisionBlocked, setPrecisionBlocked] = useState(false);
  const [distance, setDistance] = useState(5);
  const [substitutionId, setSubstitutionId] = useState("");
  const [opponentCmd, setOpponentCmd] = useState(10);
  const [situational, setSituational] = useState(0);
  const [hardness, setHardness] = useState(0);
  const [declareStunningFist, setDeclareStunningFist] = useState(false);
  const [declarePalm, setDeclarePalm] = useState(false);
  const { rolled, useKi } = sequence.turn === turn ? sequence : { rolled: 0, useKi: false };
  const eligible = attacks.flatMap((attack) => {
    const damageAdjustment = flurryWeaponDamageAdjustment(attack.id, flurry.strengthModifier);
    return damageAdjustment === undefined ? [] : [{ attack, damageAdjustment }];
  });
  const weapon = eligible.find(({ attack }) => attack.id === weaponId) ?? eligible[0];
  const ranged = weapon?.attack.range !== undefined;
  const canSubstitute = Boolean(maneuvers && weapon?.attack.id === "unarmed-strike");
  const substitution = canSubstitute ? substitutions.find(({ id }) => id === substitutionId) : undefined;
  const trip = substitution?.id === "trip" ? maneuvers?.trip : undefined;
  const tripTarget = useTripTarget(trip?.largestTarget);
  const unarmedStrike = !substitution && weapon?.attack.id === "unarmed-strike";
  const canDeclareStunningFist = unarmedStrike || (!substitution && stunningFist?.withNonlethalWeapon && weapon?.attack.nonlethal);
  const useStunningFist = Boolean(canDeclareStunningFist && declareStunningFist && stunningFist?.available);
  const usePalm = Boolean(unarmedStrike && declarePalm && palm?.available);
  const canApplyPressure = !precisionBlocked && (opening === "denied-dexterity" || (opening === "flanked" && !ranged))
    && (!ranged || distance <= 30);
  const kiAvailable = Boolean(flurry.ki?.remaining && !swiftUsed);
  const includeKi = useKi && (rolled > 0 || kiAvailable);
  const spendsKiNow = rolled === 0 && includeKi;
  const enoughKi = !(spendsKiNow && useStunningFist && stunningFist?.usesKi && (flurry.ki?.remaining ?? 0) < 2);
  const offsets = monkFlurryAttackOffsets(flurry.monkLevel, flurry.baseAttackBonus, includeKi, hasted);
  const offset = offsets[rolled];
  const attackAdjustment = flurry.babAdjustment + (offset ?? 0);
  const maneuverModifier = maneuvers && substitution ? maneuvers.bonus + (weapon?.attack.maneuverModifier ?? maneuvers.attackModifier)
    + flurry.maneuverBabAdjustment + (offset ?? 0) + situational
    + maneuverFeatBonus(maneuvers.featIds, substitution.id, "improved") + maneuverFeatBonus(maneuvers.featIds, substitution.id, "greater")
    + (maneuvers.maneuverTraining.get(substitution.id) ?? 0) - maneuverUnarmedDisarmPenalty(substitution.id) + (trip?.sizeBonus ?? 0)
    : undefined;
  return <details className="maneuver-controls">
    <summary>Flurry of Blows</summary>
    <p className="hint">Full-attack action. Choose a weapon for each strike.</p>
    {flurry.restriction ? <p>{flurry.restriction}</p> : <>
      {weapon && <p aria-label="Flurry attack modifiers">{offsets.map((modifier) => signed(weapon.attack.attack + flurry.babAdjustment + modifier)).join(" / ")}</p>}
      {hasted && <p className="hint">Haste adds one attack at your highest flurry bonus without spending ki.</p>}
      {flurry.ki && rolled === 0 && <label className="attack-damage-toggle">
        <input type="checkbox" checked={includeKi} disabled={!kiAvailable} onChange={(event) => setSequence({ turn, rolled, useKi: event.target.checked })} />
        Spend 1 ki and a swift action for an extra flurry attack
      </label>}
      {offset === undefined ? <p>Flurry complete for this round.</p> : <div className="custom-roll maneuver-fields">
        <label>Flurry weapon<select value={weapon?.attack.id ?? ""} onChange={(event) => setWeaponId(event.target.value)}>
          {eligible.map(({ attack }) => <option key={attack.id} value={attack.id}>{attack.name}</option>)}
        </select></label>
        {canSubstitute && <label>Flurry unarmed substitution<select value={substitutionId} onChange={(event) => setSubstitutionId(event.target.value)}>
          <option value="">Unarmed strike</option>{substitutions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>}
        {substitution && <>
          <label>Flurry opponent CMD<input type="number" min="1" max="999" value={opponentCmd} onChange={(event) => setOpponentCmd(integer(event.target.value, 1, 999))} /></label>
          {trip && <TripTargetControls prefix="Flurry trip" trip={trip} target={tripTarget} />}
          <label>Flurry situational CMB modifier<input type="number" min="-99" max="99" value={situational} onChange={(event) => setSituational(integer(event.target.value, -99, 99))} /></label>
          {substitution.id === "sunder" && <label>Flurry target item hardness<input type="number" min="0" max="999" value={hardness} onChange={(event) => setHardness(integer(event.target.value, 0, 999))} /></label>}
        </>}
        {Boolean(flurry.pressuringStrikesDice) && !substitution && <>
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
        {canDeclareStunningFist && stunningFist && <label className="attack-damage-toggle">
          <input type="checkbox" checked={useStunningFist} disabled={!stunningFist.available} onChange={(event) => setDeclareStunningFist(event.target.checked)} />
          Declare Stunning Fist on this strike
        </label>}
        {unarmedStrike && palm && <label className="attack-damage-toggle">
          <input type="checkbox" checked={usePalm} disabled={!palm.available} onChange={(event) => setDeclarePalm(event.target.checked)} />
          Declare {palm.name} on this strike
        </label>}
        {!enoughKi && <p className="hint">The extra flurry attack and extended Debilitating Blows require 2 ki together.</p>}
        <button type="button" disabled={!weapon || !enoughKi || Boolean(trip && !tripTarget.legal)} onClick={() => {
          if (!weapon || !enoughKi || (trip && !tripTarget.legal)) return;
          if (spendsKiNow) onUseKi();
          if (substitution && maneuverModifier !== undefined) {
            onManeuver({ id: substitution.id, name: `Flurry ${substitution.name.toLowerCase()}`, modifier: maneuverModifier,
              targetDefense: opponentCmd + (trip ? tripTarget.legAdjustment : 0), weapon: weapon.attack, flurryManeuver: { strike: rolled + 1, hardness } });
          } else onStrike(weapon.attack, {
              number: rolled + 1, attackAdjustment, damageAdjustment: weapon.damageAdjustment,
              pressuringStrikesDice: canApplyPressure ? flurry.pressuringStrikesDice : undefined,
            }, { stunningFist: useStunningFist, palm: usePalm });
          setDeclareStunningFist(false);
          setDeclarePalm(false);
          setSequence({ turn, rolled: rolled + 1, useKi: includeKi });
        }}>Roll flurry {substitution?.name.toLowerCase() ?? "attack"} {rolled + 1} of {offsets.length} ({signed(maneuverModifier ?? ((weapon?.attack.attack ?? 0) + attackAdjustment))})</button>
      </div>}
    </>}
  </details>;
}
