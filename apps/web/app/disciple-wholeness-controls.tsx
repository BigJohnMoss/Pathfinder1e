import { useState } from "react";

export function HealingKiControls({ monkLevel, enhanced, remaining, swiftUsed, onHeal }: {
  monkLevel: number;
  enhanced: boolean;
  remaining: number;
  swiftUsed: boolean;
  onHeal: (cost: 1 | 2, recipient?: string) => void;
}) {
  const [self, setSelf] = useState(true);
  const [name, setName] = useState("");
  const recipient = self ? undefined : name.trim();
  const blocked = swiftUsed || (!self && !recipient);
  return <fieldset className="precision-damage-controls">
    <legend>Healing Ki</legend>
    <label>Healing Ki recipient<select value={self ? "self" : "other"} onChange={(event) => setSelf(event.target.value === "self")}>
      <option value="self">Self</option><option value="other">Touched creature</option>
    </select></label>
    {!self && <label>Healing Ki recipient name<input maxLength={60} value={name} onChange={(event) => setName(event.target.value)} /></label>}
    <button type="button" disabled={blocked || remaining < 1} onClick={() => onHeal(1, recipient)}>
      Heal 1d4 + {Math.floor(monkLevel / 2)} HP (1 ki, swift)
    </button>
    {enhanced && <button type="button" disabled={blocked || remaining < 2} onClick={() => onHeal(2, recipient)}>
      Heal 1d8 + {monkLevel} HP (2 ki, swift)
    </button>}
  </fieldset>;
}
