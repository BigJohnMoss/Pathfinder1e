import { useState } from "react";

export const honeBodyWardIds = { disease: "hone-body-disease", poison: "hone-body-poison" } as const;
export type HoneBodyWard = keyof typeof honeBodyWardIds;

export type HoneSoulEffect = {
  id: number;
  name: string;
  spellLevel: number;
  casterLevel: number;
  curseDc?: number;
  automatic: boolean;
};

export function HealingKiControls({ monkLevel, enhanced, remaining, swiftUsed, unconsciousFromNonlethal, onHeal }: {
  monkLevel: number;
  enhanced: boolean;
  remaining: number;
  swiftUsed: boolean;
  unconsciousFromNonlethal: boolean;
  onHeal: (cost: 1 | 2, recipient?: string) => void;
}) {
  const [self, setSelf] = useState(true);
  const [name, setName] = useState("");
  const recipient = self ? undefined : name.trim();
  const blocked = unconsciousFromNonlethal || swiftUsed || (!self && !recipient);
  return <fieldset className="precision-damage-controls">
    <legend>Healing Ki</legend>
    {unconsciousFromNonlethal && <p className="hint">You are unconscious from nonlethal damage and cannot use Healing Ki.</p>}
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

export function HoneSoulControls({ monkLevel, remaining, used, onDispel }: {
  monkLevel: number;
  remaining: number;
  used: boolean;
  onDispel: (recipient: string, effects: HoneSoulEffect[], limit: number) => number[];
}) {
  const [recipient, setRecipient] = useState("");
  const [effects, setEffects] = useState<HoneSoulEffect[]>([]);
  const [nextId, setNextId] = useState(1);
  const [name, setName] = useState("");
  const [spellLevel, setSpellLevel] = useState(1);
  const [casterLevel, setCasterLevel] = useState(1);
  const [curseDc, setCurseDc] = useState<number>();
  const [automatic, setAutomatic] = useState(false);
  const [specificId, setSpecificId] = useState<number>();
  const maximum = Math.floor(monkLevel / 4);
  const validEffect = name.trim() && Number.isInteger(spellLevel) && spellLevel >= 0 && spellLevel <= 9
    && Number.isInteger(casterLevel) && casterLevel >= 1 && casterLevel <= 999;
  const validCurseDc = curseDc === undefined || (Number.isInteger(curseDc) && curseDc >= 1 && curseDc <= 999);
  const selectedEffects = specificId === undefined ? effects : effects.filter(({ id }) => id === specificId);
  const addEffect = () => {
    if (!validEffect || !validCurseDc) return;
    setEffects((current) => [...current, { id: nextId, name: name.trim(), spellLevel, casterLevel, curseDc, automatic }]);
    setNextId(nextId + 1);
    setName("");
    setCurseDc(undefined);
    setAutomatic(false);
  };
  const removeEffects = (ids: number[]) => {
    setEffects((current) => current.filter(({ id }) => !ids.includes(id)));
    if (specificId !== undefined && ids.includes(specificId)) setSpecificId(undefined);
  };
  return <fieldset className="precision-damage-controls">
    <legend>Hone Soul</legend>
    <label>Touched living creature<input maxLength={60} value={recipient} onChange={(event) => {
      setRecipient(event.target.value);
      setEffects([]);
      setSpecificId(undefined);
    }} /></label>
    <p>Enter the ongoing spells, spell-like effects, or removable curses on the creature. One caster-level check can dispel up to {maximum} effects.</p>
    <label>Dispel effect name<input maxLength={60} value={name} onChange={(event) => setName(event.target.value)} /></label>
    <label>Dispel effect spell level<input type="number" min={0} max={9} value={Number.isNaN(spellLevel) ? "" : spellLevel}
      onChange={(event) => setSpellLevel(event.target.valueAsNumber)} /></label>
    <label>Dispel effect caster level<input type="number" min={1} max={999} value={Number.isNaN(casterLevel) ? "" : casterLevel}
      onChange={(event) => setCasterLevel(event.target.valueAsNumber)} /></label>
    <label>Removable curse DC (optional)<input type="number" min={1} max={999} value={curseDc ?? ""}
      onChange={(event) => setCurseDc(event.target.value === "" ? undefined : event.target.valueAsNumber)} /></label>
    <label className="attack-damage-toggle"><input type="checkbox" checked={automatic}
      onChange={(event) => setAutomatic(event.target.checked)} /> You cast this effect and choose automatic success</label>
    <button type="button" className="secondary-button" disabled={!validEffect || !validCurseDc} onClick={addEffect}>Add dispel effect</button>
    {effects.length > 0 && <ul aria-label="Hone Soul effects">{effects.map((effect) => <li key={effect.id}>
      {effect.name} · DC {effect.curseDc ?? 11 + effect.casterLevel} {effect.automatic ? "· automatic success" : ""}
      <button type="button" className="secondary-button" onClick={() => removeEffects([effect.id])}>Remove {effect.name}</button>
    </li>)}</ul>}
    <label>Hone Soul target effect<select value={specificId ?? ""} onChange={(event) =>
      setSpecificId(event.target.value ? Number(event.target.value) : undefined)}>
      <option value="">All listed effects</option>
      {effects.map((effect) => <option key={effect.id} value={effect.id}>{effect.name} · level {effect.spellLevel} · caster level {effect.casterLevel}</option>)}
    </select></label>
    <button type="button" disabled={used || remaining < 1 || !recipient.trim() || !selectedEffects.length}
      onClick={() => removeEffects(onDispel(recipient.trim(), selectedEffects, specificId === undefined ? maximum : 1))}>
      Roll Hone Soul dispel (1 ki, standard)
    </button>
  </fieldset>;
}
