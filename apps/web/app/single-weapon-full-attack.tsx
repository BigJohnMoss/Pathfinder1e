import type { EquipmentAttack } from "./equipment-panel";
import type { SingleWeaponStrike } from "../../../packages/engine/src/full-attack.js";

type FullAttackProps = {
  weapon: EquipmentAttack;
  weapons: EquipmentAttack[];
  strikes: SingleWeaponStrike[];
  rolled: string[];
  speedWeapon: boolean;
  canUse: boolean;
  locked: boolean;
  ended: boolean;
  onWeapon: (id: string) => void;
  onSpeedWeapon: (enabled: boolean) => void;
  onStrike: (strike: SingleWeaponStrike, number: number) => void;
  onEnd: () => void;
};

const signed = (number: number) => number < 0 ? `−${-number}` : `+${number}`;

export function SingleWeaponFullAttack({
  weapon, weapons, strikes, rolled, speedWeapon, canUse, locked, ended,
  onWeapon, onSpeedWeapon, onStrike, onEnd,
}: FullAttackProps) {
  const next = strikes.find((strike) => !rolled.includes(strike.id));
  const nextNumber = rolled.length + 1;
  return <details className="single-weapon-attack">
    <summary>Single-weapon full attack</summary>
    <p className="hint">Use one type of melee attack. You can change Target AC between strikes. Only continue past the first strike if you have a full-round action available.</p>
    <div>
      <label>Full attack weapon<select value={weapon.id} disabled={locked} onChange={(event) => onWeapon(event.target.value)}>
        {weapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      {weapon.id !== "unarmed-strike" && <label className="attack-damage-toggle"><input type="checkbox" checked={speedWeapon} disabled={ended || rolled.length > 1}
        onChange={(event) => onSpeedWeapon(event.target.checked)} /> Weapon has the Speed ability</label>}
      <p className="hint">Attack modifiers: <strong aria-label="Full attack modifiers">{strikes.map(({ offset }) => signed(weapon.attack + offset)).join(" / ")}</strong></p>
      {ended || !next ? <p className="hint">Sequence ended for this round.</p> : strikes.length < 2
        ? <p className="hint">No additional strike available. Use the single-attack button.</p>
        : <div className="attack-roll-actions">
          <button type="button" disabled={!canUse} onClick={() => onStrike(next, nextNumber)}>
            Roll full attack strike {nextNumber} of {strikes.length}
          </button>
          {rolled.length > 0 && <button type="button" className="secondary-button" onClick={onEnd}>End full attack</button>}
        </div>}
    </div>
  </details>;
}
