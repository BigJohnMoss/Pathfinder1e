import { useState, type Dispatch, type SetStateAction } from "react";
import { abilityModifier, rollD20Check } from "../../../packages/engine/src/index.js";

export const gaspingBreathFeatureId = "witch-flood-walker-gasping-breath-aura-su-5";
const breathOption = "witch-flood-walker-breath-tracker";
const exemptionPrefix = "witch-flood-walker-aura-exempt-";
type Breath = { key: string; remaining: number; successes: number; failed: boolean };

function readBreath(raw?: string): Breath[] {
  try {
    const rows = JSON.parse(raw ?? "[]");
    if (Array.isArray(rows)) return rows.filter((row): row is Breath => row && typeof row.key === "string"
      && Number.isInteger(row.remaining) && row.remaining >= 0 && Number.isInteger(row.successes)
      && row.successes >= 0 && typeof row.failed === "boolean");
  } catch { return []; }
  return [];
}

export function GaspingBreathAura({ level, options, onOptions }: {
  level: number;
  options: Record<string, string>;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [creature, setCreature] = useState("");
  const [feet, setFeet] = useState("30");
  const [con, setCon] = useState("10");
  const [swim, setSwim] = useState("10");
  const [standardAction, setStandardAction] = useState(false);
  const [strenuous, setStrenuous] = useState(false);
  const [result, setResult] = useState("");
  const name = creature.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const exemptionKey = exemptionPrefix + key;
  const exempt = options[exemptionKey] === "yes";
  const validDistance = Boolean(feet.trim()) && Number.isFinite(Number(feet)) && Number(feet) >= 0;
  const validCon = Number.isInteger(Number(con)) && Number(con) > 0;
  const affected = validDistance && Number(feet) <= 30 && !exempt;
  const cost = (affected || standardAction ? 2 : 1) * (affected && level >= 5 && strenuous ? 2 : 1);
  const breath = readBreath(options[breathOption]).find((entry) => entry.key === key);
  const remaining = breath?.remaining ?? 2 * Number(con);
  const dc = 10 + (breath?.successes ?? 0);
  const swimDc = Number(swim) + (affected && level >= 5 ? 5 : 0);
  const replace = (next?: Breath) => onOptions((choices) => ({
    ...choices, [breathOption]: JSON.stringify([...readBreath(choices[breathOption]).filter((entry) => entry.key !== key), ...(next ? [next] : [])]),
  }));
  const advance = () => {
    if (!name || !validDistance || !validCon || breath?.failed) return;
    if (remaining > 0) {
      const after = Math.max(0, remaining - cost);
      replace({ key, remaining: after, successes: 0, failed: false });
      setResult(`${name} used ${cost} rounds of air. ${after ? `${after} remaining.` : "Make a Constitution check on the next round."}`);
      return;
    }
    const roll = rollD20Check(abilityModifier(Number(con)));
    const passed = roll.total >= dc;
    replace({ key, remaining: 0, successes: (breath?.successes ?? 0) + Number(passed), failed: !passed });
    setResult(`${name} rolled ${roll.total} against Constitution DC ${dc}. ${passed ? "Still holding their breath." : "Begins suffocating."}`);
  };

  return <section className="class-options" aria-label="Gasping Breath Aura">
    <article>
      <h3>Gasping Breath Aura</h3>
      <label>Creature holding its breath <input value={creature} maxLength={70} onChange={(event) => {
        setCreature(event.target.value);
        setResult("");
      }} /></label>
      <label>Distance from Flood Walker (feet) <input type="number" min={0} value={feet} onChange={(event) => setFeet(event.target.value)} /></label>
      <label>Creature Constitution <input type="number" min={1} value={con} onChange={(event) => setCon(event.target.value)} /></label>
      <label><input type="checkbox" checked={exempt} disabled={!name} onChange={(event) => {
        const active = event.target.checked;
        onOptions((choices) => ({ ...choices, [exemptionKey]: active ? "yes" : "" }));
      }} /> Exempt this creature from the aura</label>
      <label><input type="checkbox" checked={standardAction} onChange={(event) => setStandardAction(event.target.checked)} /> Creature took a standard or full-round action</label>
      {level >= 5 && <label><input type="checkbox" checked={strenuous} onChange={(event) => setStrenuous(event.target.checked)} /> Creature fought or performed strenuous activity</label>}
      <label>Water’s base Swim DC <input type="number" min={0} value={swim} onChange={(event) => setSwim(event.target.value)} /></label>
      {validDistance && swim.trim() && Number.isInteger(Number(swim)) && Number(swim) >= 0 && <output aria-label="Gasping Breath Swim DC">Swim DC {swimDc}</output>}
      {validCon && <output aria-label="Gasping Breath rounds remaining">{breath?.failed ? "Suffocating" : remaining > 0 ? `${remaining} ${remaining === 1 ? "round" : "rounds"} of air remaining` : `Constitution DC ${dc}`}</output>}
      <button type="button" disabled={!name || !validDistance || !validCon || breath?.failed} onClick={advance}>Resolve one held-breath round</button>
      {breath && <button type="button" onClick={() => { replace(); setResult(""); }}>Creature can breathe again</button>}
      {result && <output aria-label="Gasping Breath result" aria-live="polite">{result}</output>}
    </article>
  </section>;
}
