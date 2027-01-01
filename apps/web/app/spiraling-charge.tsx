import { useState } from "react";

export type ChargeMovement = { id: string; label: string; speed: number };
type ChargeWeapon = { id: string; name: string; minimumReach: number; maximumReach: number };
export type SpiralingChargeAttack = { distance: number } & (
  { kind: "weapon"; weaponId: string } | { kind: "bull-rush"; targetDefense: number; situational: number; grounded: boolean }
);

export function SpiralingCharge({ movements, weapons, standardOnly, restriction, onCharge }: {
  movements: ChargeMovement[];
  weapons: ChargeWeapon[];
  standardOnly: boolean;
  restriction?: string;
  onCharge: (attack: SpiralingChargeAttack) => void;
}) {
  const [movementId, setMovementId] = useState("land");
  const [weaponId, setWeaponId] = useState("");
  const [route, setRoute] = useState("");
  const [travel, setTravel] = useState("");
  const [targetVisible, setTargetVisible] = useState(false);
  const [clearRoute, setClearRoute] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [cmd, setCmd] = useState("10");
  const [situational, setSituational] = useState("0");
  const movement = movements.find(({ id }) => id === movementId) ?? movements[0];
  const weapon = weapons.find(({ id }) => id === weaponId) ?? weapons[0];
  const bullRush = weaponId === "bull-rush";
  const maximumTravel = (movement?.speed ?? 0) * (standardOnly ? 1 : 2);
  const distances = route.trim().split(/[\s,]+/).filter(Boolean).map(Number);
  const distance = distances.at(-1) ?? 0;
  const travelFeet = Number(travel);
  const targetDefense = Number(cmd);
  const situationalModifier = Number(situational);
  const minimumReach = bullRush ? 5 : weapon?.minimumReach ?? 5;
  const maximumReach = bullRush ? 5 : weapon?.maximumReach ?? 5;
  const inReach = (feet: number) => feet >= minimumReach && feet <= maximumReach;
  const routeRestriction = restriction
    ?? (mounted ? "Dismount before using Spiraling Charge." : undefined)
    ?? (distances.length < 3 || distances.some((feet) => !Number.isSafeInteger(feet) || feet < 5)
      ? "Enter the starting distance and the distance after each step." : undefined)
    ?? (distances.some((feet, index) => index > 0 && feet > distances[index - 1])
      ? "A step cannot take you farther from the target." : undefined)
    ?? (!Number.isSafeInteger(travelFeet) || travelFeet < Math.max(10, (distances.length - 1) * 5) || travelFeet > maximumTravel
      ? `The route must travel at least 10 ft. and fit within ${maximumTravel} ft. of movement.` : undefined)
    ?? (!inReach(distance) || distances.slice(0, -1).some(inReach)
      ? "End at the first square on the route that puts the target in reach." : undefined)
    ?? (!targetVisible || !clearRoute ? "Confirm line of sight at the start and a clear route to the closest legal attack square." : undefined);
  const validBullRush = Number.isSafeInteger(targetDefense) && targetDefense >= 1 && targetDefense <= 999
    && Number.isSafeInteger(situationalModifier) && Math.abs(situationalModifier) <= 99;
  const canCharge = !routeRestriction && (bullRush ? validBullRush : Boolean(weapon));
  const charge = () => {
    if (!canCharge) return;
    if (bullRush) onCharge({ kind: "bull-rush", distance, targetDefense, situational: situationalModifier, grounded: movement?.id === "land" });
    else if (weapon) onCharge({ kind: "weapon", distance, weaponId: weapon.id });
  };
  return <details>
    <summary>Spiraling Charge</summary>
    <div className="effect-form">
      <label>Charge movement<select value={movement?.id ?? ""} onChange={(event) => setMovementId(event.currentTarget.value)}>
        {movements.map(({ id, label, speed }) => <option key={id} value={id}>{label} ({speed} ft.)</option>)}
      </select></label>
      <label>Charge attack<select value={bullRush ? "bull-rush" : weapon?.id ?? ""} onChange={(event) => setWeaponId(event.currentTarget.value)}>
        {weapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        <option value="bull-rush">Bull rush</option>
      </select></label>
      <label>Distances to target along route<input value={route} maxLength={400} placeholder="25, 20, 20, 15, 10, 5"
        onChange={(event) => setRoute(event.currentTarget.value)} /></label>
      <label>Total charge movement in feet<input type="number" min="10" max={maximumTravel} step="1" value={travel}
        onChange={(event) => setTravel(event.currentTarget.value)} /></label>
      {bullRush && <>
        <label>Charge target CMD<input type="number" min="1" max="999" step="1" value={cmd}
          onChange={(event) => setCmd(event.currentTarget.value)} /></label>
        <label>Situational charge CMB modifier<input type="number" min="-99" max="99" step="1" value={situational}
          onChange={(event) => setSituational(event.currentTarget.value)} /></label>
      </>}
    </div>
    <label className="attack-damage-toggle"><input type="checkbox" checked={targetVisible}
      onChange={(event) => setTargetVisible(event.currentTarget.checked)} /> Target visible at the start</label>
    <label className="attack-damage-toggle"><input type="checkbox" checked={clearRoute}
      onChange={(event) => setClearRoute(event.currentTarget.checked)} /> Clear route to the closest legal attack square</label>
    <label className="attack-damage-toggle"><input type="checkbox" checked={mounted}
      onChange={(event) => setMounted(event.currentTarget.checked)} /> Mounted</label>
    <p className="hint">{routeRestriction ?? `${standardOnly ? "Standard-action" : "Full-round"} charge · +2 on the attack · −2 AC until your next turn.`}</p>
    <button type="button" disabled={!canCharge} onClick={charge}>Roll Spiraling Charge</button>
  </details>;
}
