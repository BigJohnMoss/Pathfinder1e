import { useState } from "react";

type CinderDanceInput = {
  mounted: boolean;
  onOwnTurn: boolean;
  distance: number;
  fireDamage: number;
  escaped: boolean;
};

export type BurnRiderMovement = {
  landSpeed: number;
  mountSpeed?: number;
  flameRunner: { bonus: number; activeBonus: number; spent: boolean; available: boolean; use: () => void };
  canDance: boolean;
};

export function BurnRiderMovementControls({ landSpeed, mountSpeed, flameRunner, canDance,
  swiftUsed, nextSwiftReserved, canAct, onDance
}: BurnRiderMovement & {
  swiftUsed: boolean;
  nextSwiftReserved: boolean;
  canAct: boolean;
  onDance: (input: CinderDanceInput) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [chosenMountSpeed, setChosenMountSpeed] = useState<string>();
  const [successfulSave, setSuccessfulSave] = useState(false);
  const [onOwnTurn, setOnOwnTurn] = useState(false);
  const [distance, setDistance] = useState("");
  const [escaped, setEscaped] = useState(false);
  const [damage, setDamage] = useState("0");
  const baseMountSpeed = Number(chosenMountSpeed ?? mountSpeed ?? 0);
  const validMount = Number.isSafeInteger(baseMountSpeed) && baseMountSpeed >= 1 && baseMountSpeed <= 999;
  const boostedMountSpeed = validMount ? baseMountSpeed + flameRunner.activeBonus : 0;
  const maximumDistance = Math.floor((mounted ? boostedMountSpeed : landSpeed) / 2);
  const movement = Number(distance);
  const fireDamage = Number(damage);
  const validDamage = escaped || (damage !== "" && Number.isSafeInteger(fireDamage) && fireDamage >= 0 && fireDamage <= 9999);
  return <fieldset className="precision-damage-controls">
    <legend>Shoanti Burn Rider</legend>
    <label><input type="checkbox" checked={mounted} onChange={(event) => setMounted(event.currentTarget.checked)} />
      You are mounted
    </label>
    {mounted && <>
      <label>Mount land speed
        <input type="number" min={1} max={999} step={1} value={chosenMountSpeed ?? mountSpeed ?? ""}
          onChange={(event) => setChosenMountSpeed(event.currentTarget.value)} />
      </label>
      {validMount && <p>Current mount land speed <output aria-label="Current mount land speed">{boostedMountSpeed}</output> ft.</p>}
      <button type="button" disabled={!canAct || !validMount || !flameRunner.available || flameRunner.spent} onClick={flameRunner.use}>
        Flame Runner (+{flameRunner.bonus} ft.)
      </button>
      {flameRunner.activeBonus > 0 && <p>Flame Runner applies through the end of this turn.</p>}
    </>}
    {canDance && <fieldset className="precision-damage-controls">
      <legend>Cinder Dance</legend>
      <label><input type="checkbox" checked={successfulSave} onChange={(event) => setSuccessfulSave(event.currentTarget.checked)} />
        You succeeded at a Reflex save against fire damage
      </label>
      <label><input type="checkbox" checked={onOwnTurn} onChange={(event) => setOnOwnTurn(event.currentTarget.checked)} />
        It is your turn
      </label>
      <p>Maximum movement <output aria-label="Maximum Cinder Dance movement">{maximumDistance}</output> ft.</p>
      <label>Cinder Dance movement in feet
        <input type="number" min={1} max={maximumDistance} step={1} value={distance}
          onChange={(event) => setDistance(event.currentTarget.value)} />
      </label>
      <label><input type="checkbox" checked={escaped} onChange={(event) => setEscaped(event.currentTarget.checked)} />
        This movement ends outside the area of fire
      </label>
      {!escaped && <label>Fire damage after the successful save
        <input type="number" min={0} max={9999} step={1} value={damage} onChange={(event) => setDamage(event.currentTarget.value)} />
      </label>}
      <button type="button" disabled={!canAct || !successfulSave || nextSwiftReserved || (onOwnTurn && swiftUsed)
        || !validDamage || !Number.isSafeInteger(movement) || movement < 1 || movement > maximumDistance}
        onClick={() => {
          onDance({ mounted, onOwnTurn, distance: movement, fireDamage: escaped ? 0 : fireDamage, escaped });
          setSuccessfulSave(false);
          setEscaped(false);
          setDamage("0");
        }}>Use Cinder Dance (immediate)</button>
    </fieldset>}
  </fieldset>;
}
