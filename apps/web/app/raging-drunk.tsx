import { useState } from "react";

export type RagingDrunkControls = {
  drinks: number;
  onDrink: (kind: "alcohol" | "potion") => void;
};

export function RagingDrunk({ drinks, disabled, onDrink }: RagingDrunkControls & { disabled: boolean }) {
  const [kind, setKind] = useState<"alcohol" | "potion">("alcohol");
  const [available, setAvailable] = useState(false);
  return <fieldset>
    <legend>Raging Drunk</legend>
    <p>Alcoholic drinks this Rage <output aria-label="Alcoholic drinks this Rage">{drinks}</output></p>
    <label>Drink<select value={kind} onChange={(event) => {
      setKind(event.currentTarget.value === "potion" ? "potion" : "alcohol");
      setAvailable(false);
    }}>
      <option value="alcohol">Ale or strong alcohol</option>
      <option value="potion">Potion</option>
    </select></label>
    <label><input type="checkbox" checked={available} onChange={(event) => setAvailable(event.currentTarget.checked)} />
      I have the selected drink available
    </label>
    <button type="button" disabled={disabled || !available} onClick={() => {
      onDrink(kind);
      setAvailable(false);
    }}>{kind === "alcohol" ? "Drink alcohol to sustain Rage" : "Drink potion as a move action"}</button>
  </fieldset>;
}
