import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const lifeGiverUseId = "witch-life-giver-used";

const subjectKind = {
  mortal: "Eligible living type before death",
  "native-outsider": "Native outsider",
  "destroyed-undead": "Former living creature turned undead and destroyed",
  "old-age": "Died of old age",
  construct: "Construct",
  elemental: "Elemental",
  outsider: "Non-native outsider",
  undead: "Still undead",
} as const;

export function LifeGiverHex({ casterLevel, use, restriction, onUse }: {
  casterLevel: number;
  use?: ActiveEffect;
  restriction?: string;
  onUse: (effect: ActiveEffect) => void;
}) {
  const [target, setTarget] = useState("");
  const [yearsInput, setYearsInput] = useState("0");
  const [kind, setKind] = useState<keyof typeof subjectKind>("mortal");
  const [firstLevel, setFirstLevel] = useState(false);
  const [constitutionInput, setConstitutionInput] = useState("10");
  const [remains, setRemains] = useState(false);
  const [soul, setSoul] = useState(false);
  const name = target.trim().replace(/\s+/g, " ");
  const years = Number(yearsInput);
  const constitution = Number(constitutionInput);
  const maxYears = casterLevel * 10;
  const eligibleKind = kind === "mortal" || kind === "native-outsider" || kind === "destroyed-undead";
  const eligibleTime = Boolean(yearsInput.trim()) && Number.isFinite(years) && years >= 0 && years <= maxYears;
  const validConstitution = !firstLevel || Number.isInteger(constitution) && constitution >= 3 && constitution <= 999;
  const canUse = !use && !restriction && Boolean(name) && eligibleKind && eligibleTime && validConstitution && remains && soul;

  return <section className="class-options" aria-label="Witch Life Giver">
    <article>
      <h3>Life Giver</h3>
      <p>Full-round action · touch · once per day · no material component</p>
      <p>Resurrection restores full hit points and preserves prepared spells. At caster level {casterLevel}, the creature may have been dead up to {maxYears} years.</p>
      {use ? <output aria-label="Life Giver result">{use.name}. {use.description}</output> : <>
        <label>Deceased creature<input maxLength={54} value={target} onChange={(event) => {
          setTarget(event.target.value);
          setRemains(false);
          setSoul(false);
        }} /></label>
        <label>Deceased creature’s eligibility<select value={kind} onChange={(event) => setKind(event.target.value as keyof typeof subjectKind)}>
          {Object.entries(subjectKind).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        {!eligibleKind && <p>This creature is ineligible for resurrection.</p>}
        <label>Years since death<input type="number" step="any" min="0" max={maxYears} value={yearsInput}
          onChange={(event) => setYearsInput(event.target.value)} /></label>
        {years > maxYears && <p>This creature has been dead more than {maxYears} years.</p>}
        <label><input type="checkbox" checked={firstLevel} onChange={(event) => setFirstLevel(event.target.checked)} />
          The creature is 1st level</label>
        {firstLevel && <>
          <label>Constitution before resurrection<input type="number" min="1" max="999" value={constitutionInput}
            onChange={(event) => setConstitutionInput(event.target.value)} /></label>
          {!validConstitution && <p>The 2 points of Constitution drain must leave the creature with at least 1 Constitution.</p>}
        </>}
        <label><input type="checkbox" checked={remains} onChange={(event) => setRemains(event.target.checked)} />
          Touching remains that were part of the creature at death</label>
        <label><input type="checkbox" checked={soul} onChange={(event) => setSoul(event.target.checked)} />
          The soul is free and willing to return</label>
        <button type="button" disabled={!canUse} title={restriction} onClick={() => {
          if (!canUse) return;
          onUse({
            id: lifeGiverUseId, name: `Life Giver · ${name} restored to life`, target: "allies", bonus: 0,
            roundsRemaining: 1, daysRemaining: 1,
            description: firstLevel ? "Full hit points and prepared spells retained. Apply 2 points of Constitution drain."
              : "Full hit points and prepared spells retained. Apply one permanent negative level.",
          });
        }}>Use Life Giver</button>
      </>}
    </article>
  </section>;
}
