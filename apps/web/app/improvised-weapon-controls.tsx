import { useState } from "react";
import { improvisedDamageDice, improvisedDamageTypes, improvisedHandling } from "../../../packages/engine/src/improvised-weapon.js";
import type { ActiveEffect, ImprovisedWeapon } from "../../../packages/types/src/index.js";

export function ImprovisedWeaponControls({ held, canPickUp, blocked, onReady, onRelease }: {
  held?: ActiveEffect;
  canPickUp: boolean;
  blocked: boolean;
  onReady: (name: string, weapon: ImprovisedWeapon, pickedUp?: boolean) => void;
  onRelease: () => void;
}) {
  const [name, setName] = useState("");
  const [damage, setDamage] = useState("1d4");
  const [handling, setHandling] = useState<ImprovisedWeapon["handling"]>("one-handed");
  const [damageType, setDamageType] = useState<ImprovisedWeapon["damageType"]>("bludgeoning");
  const weapon = { damage, handling, damageType };
  return <details className="precision-damage-controls" open={held ? true : undefined}>
    <summary>Improvised weapon</summary>
    {held ? <div className="effect-form">
      <p>Holding <strong>{held.name}</strong></p>
      <button type="button" onClick={onRelease}>Stop using improvised weapon</button>
    </div> : <div className="effect-form">
      <label>Object name<input maxLength={60} value={name}
        onChange={(event) => setName(event.currentTarget.value)} /></label>
      <label>Base damage dice
        <select value={damage} onChange={(event) => setDamage(event.currentTarget.value)}>
          {improvisedDamageDice.map((dice) => <option key={dice} value={dice}>{dice}</option>)}
        </select>
      </label>
      <label>Object handling
        <select value={handling} onChange={(event) => setHandling(event.currentTarget.value as ImprovisedWeapon["handling"])}>
          {improvisedHandling.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      <label>Object damage type
        <select value={damageType} onChange={(event) => setDamageType(event.currentTarget.value as ImprovisedWeapon["damageType"])}>
          {improvisedDamageTypes.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      <button type="button" disabled={blocked || !name.trim()} onClick={() => onReady(name.trim(), weapon)}>Ready held object</button>
      {canPickUp && <button type="button" disabled={blocked || !name.trim() || handling === "two-handed"}
        onClick={() => onReady(name.trim(), weapon, true)}>Pick up unattended object (free)</button>}
    </div>}
  </details>;
}
