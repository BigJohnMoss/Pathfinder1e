import { useState } from "react";

export const bonesOfStoneMagicId = "student-of-stone-bones-magic";
export const bonesOfStoneChaoticId = "student-of-stone-bones-chaotic";
export const soulOfStoneId = "student-of-stone-tremorsense";
export const shaitanStyleId = "student-of-stone-shaitan-style";
export type StoneBypass = "magic" | "chaotic";
export type ArmorClassVariant = "normal" | "touch" | "flatFooted";
export type FistEnergy = "acid" | "cold" | "electricity" | "fire";
export type ShaitanTarget = { name: string; reflex: number; resistance: number };
export type PreparedElementalFist = { energy: FistEnergy; target?: ShaitanTarget };

export function StoneConfirmationControls({ armorClass, onConfirm }: {
  armorClass: Record<ArmorClassVariant, number>;
  onConfirm: (modifier: number, dc: number) => void;
}) {
  const [modifier, setModifier] = useState(0);
  const [variant, setVariant] = useState<ArmorClassVariant>("normal");
  const dc = armorClass[variant] + 4;
  return <fieldset className="precision-damage-controls">
    <legend>Hard as Stone</legend>
    <label>Confirmation AC type<select value={variant} onChange={(event) => setVariant(event.target.value as ArmorClassVariant)}>
      <option value="normal">Normal</option><option value="touch">Touch</option><option value="flatFooted">Flat-footed</option>
    </select></label>
    <label>Opponent critical confirmation modifier<input type="number" min={-99} max={99} value={Number.isNaN(modifier) ? "" : modifier}
      onChange={(event) => setModifier(event.target.valueAsNumber)} /></label>
    <button type="button" disabled={!Number.isInteger(modifier) || Math.abs(modifier) > 99} onClick={() => onConfirm(modifier, dc)}>
      Roll incoming critical confirmation (AC {dc})
    </button>
  </fieldset>;
}

export function ElementalFistControls({ acidOnly, canStagger, prepared, remaining, spentThisRound, onPrepare, onCancel }: {
  acidOnly: boolean;
  canStagger: boolean;
  prepared: PreparedElementalFist | undefined;
  remaining: number;
  spentThisRound: boolean;
  onPrepare: (attempt: PreparedElementalFist) => void;
  onCancel: () => void;
}) {
  const [energy, setEnergy] = useState<FistEnergy>("acid");
  const [name, setName] = useState("");
  const [reflex, setReflex] = useState(0);
  const [resistance, setResistance] = useState(0);
  const chosenEnergy = acidOnly ? "acid" : energy;
  const needsTarget = canStagger && chosenEnergy === "acid";
  const target = { name: name.trim(), reflex, resistance };
  const validTarget = target.name && Number.isInteger(reflex) && Math.abs(reflex) <= 99
    && Number.isInteger(resistance) && resistance >= 0 && resistance <= 999;
  return <fieldset className="precision-damage-controls">
    <legend>Elemental Fist</legend>
    <p>{remaining} daily attempts remaining</p>
    {acidOnly ? <p>Energy type Acid</p> : <label>Elemental Fist attack energy<select value={energy}
      onChange={(event) => setEnergy(event.target.value as FistEnergy)}>
      <option value="acid">Acid</option><option value="cold">Cold</option><option value="electricity">Electricity</option><option value="fire">Fire</option>
    </select></label>}
    {!prepared && needsTarget && <>
      <label>Elemental Fist target name<input maxLength={54} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>Elemental Fist target Reflex modifier<input type="number" min={-99} max={99} value={Number.isNaN(reflex) ? "" : reflex}
        onChange={(event) => setReflex(event.target.valueAsNumber)} /></label>
      <label>Elemental Fist target acid resistance<input type="number" min={0} max={999} value={Number.isNaN(resistance) ? "" : resistance}
        onChange={(event) => setResistance(event.target.valueAsNumber)} /></label>
    </>}
    {prepared ? <>
      <p>Prepared {prepared.energy} for your next unarmed attack.</p>
      <button type="button" className="secondary-button" onClick={onCancel}>Cancel Elemental Fist declaration</button>
    </> : <button type="button" disabled={remaining < 1 || spentThisRound || (needsTarget && !validTarget)}
      onClick={() => onPrepare({ energy: chosenEnergy, target: needsTarget ? target : undefined })}>
      Declare Elemental Fist for next unarmed attack
    </button>}
  </fieldset>;
}

export function EarthblastControls({ dc, remaining, blocked, onBlast }: {
  dc: number;
  remaining: number;
  blocked: boolean;
  onBlast: (targets: ShaitanTarget[]) => void;
}) {
  const [distance, setDistance] = useState(0);
  const [targets, setTargets] = useState<ShaitanTarget[]>([{ name: "", reflex: 0, resistance: 0 }]);
  const update = (index: number, patch: Partial<ShaitanTarget>) =>
    setTargets((current) => current.map((target, targetIndex) => targetIndex === index ? { ...target, ...patch } : target));
  const named = targets.map((target) => ({ ...target, name: target.name.trim() }));
  const uniqueNames = new Set(named.map(({ name }) => name.toLowerCase()));
  const valid = Number.isFinite(distance) && distance >= 0 && distance <= 30 && uniqueNames.size === named.length
    && named.every(({ name, reflex, resistance }) => name && Number.isInteger(reflex) && Math.abs(reflex) <= 99
      && Number.isInteger(resistance) && resistance >= 0 && resistance <= 999);
  return <fieldset className="precision-damage-controls">
    <legend>Shaitan Earthblast</legend>
    <p>List creatures in the 5-ft.-radius, 20-ft.-high column. Reflex DC {dc} halves damage and prevents staggering.</p>
    <label>Earthblast origin distance in feet<input type="number" min={0} max={30} value={Number.isNaN(distance) ? "" : distance}
      onChange={(event) => setDistance(event.target.valueAsNumber)} /></label>
    {targets.map(({ name, reflex, resistance }, index) => <fieldset key={index} className="precision-damage-controls">
      <legend>Earthblast target {index + 1}</legend>
      <label>Earthblast target {index + 1} name<input maxLength={54} value={name} onChange={(event) => update(index, { name: event.target.value })} /></label>
      <label>Earthblast target {index + 1} Reflex modifier<input type="number" min={-99} max={99} value={Number.isNaN(reflex) ? "" : reflex}
        onChange={(event) => update(index, { reflex: event.target.valueAsNumber })} /></label>
      <label>Earthblast target {index + 1} acid resistance<input type="number" min={0} max={999} value={Number.isNaN(resistance) ? "" : resistance}
        onChange={(event) => update(index, { resistance: event.target.valueAsNumber })} /></label>
    </fieldset>)}
    <button type="button" className="secondary-button" disabled={targets.length >= 20}
      onClick={() => setTargets((current) => [...current, { name: "", reflex: 0, resistance: 0 }])}>Add Earthblast target</button>
    {targets.length > 1 && <button type="button" className="secondary-button" onClick={() => setTargets((current) => current.slice(0, -1))}>Remove last Earthblast target</button>}
    <button type="button" disabled={blocked || remaining < 2 || !valid} onClick={() => onBlast(named)}>Use Shaitan Earthblast (2 attempts, standard)</button>
  </fieldset>;
}
