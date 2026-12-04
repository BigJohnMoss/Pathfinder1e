import { useState } from "react";

export const honeBodyWardIds = { disease: "hone-body-disease", poison: "hone-body-poison" } as const;
export type HoneBodyWard = keyof typeof honeBodyWardIds;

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

export function HoneBodyControls({ hasAbilityDamage, wounded, greater, remaining, swiftUsed, onAbilityDamageChange, onWard }: {
  hasAbilityDamage: boolean;
  wounded: boolean;
  greater: boolean;
  remaining: number;
  swiftUsed: boolean;
  onAbilityDamageChange: (value: boolean) => void;
  onWard: (kind: HoneBodyWard, recipient?: string) => void;
}) {
  const [self, setSelf] = useState(true);
  const [name, setName] = useState("");
  const [diseased, setDiseased] = useState(false);
  const [poisoned, setPoisoned] = useState(false);
  const recipient = self ? undefined : name.trim();
  const blocked = swiftUsed || remaining < 1 || (!self && !recipient);
  const resetAfflictions = () => { setDiseased(false); setPoisoned(false); };
  return <fieldset className="precision-damage-controls">
    <legend>Hone Body</legend>
    <label className="attack-damage-toggle"><input type="checkbox" checked={hasAbilityDamage}
      onChange={(event) => onAbilityDamageChange(event.target.checked)} /> You have ability score damage</label>
    {(hasAbilityDamage || wounded) && <p>Damage suspends your passive Hone Body immunities.</p>}
    <label>Hone Body recipient<select value={self ? "self" : "other"} onChange={(event) => {
      setSelf(event.target.value === "self");
      resetAfflictions();
    }}>
      <option value="self">Self</option><option value="other">Touched creature</option>
    </select></label>
    {!self && <label>Hone Body recipient name<input maxLength={60} value={name} onChange={(event) => {
      setName(event.target.value);
      resetAfflictions();
    }} /></label>}
    <label className="attack-damage-toggle"><input type="checkbox" checked={diseased}
      onChange={(event) => setDiseased(event.target.checked)} /> Recipient already has a disease</label>
    <button type="button" disabled={blocked || diseased} onClick={() => onWard("disease", recipient)}>
      Grant disease immunity for 1 day (1 ki, swift)
    </button>
    {greater && <>
      <label className="attack-damage-toggle"><input type="checkbox" checked={poisoned}
        onChange={(event) => setPoisoned(event.target.checked)} /> Recipient is already poisoned</label>
      <button type="button" disabled={blocked || poisoned} onClick={() => onWard("poison", recipient)}>
        Grant poison immunity for 1 day (1 ki, swift)
      </button>
    </>}
  </fieldset>;
}
