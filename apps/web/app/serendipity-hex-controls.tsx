import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type DailyUses = { used: number; maximum: number | null; onUsedChange: (used: number) => void };

function boundedInteger(value: string, minimum: number, maximum: number) {
  const number = Number(value);
  return value.trim() && Number.isInteger(number) && number >= minimum && number <= maximum ? number : undefined;
}

export function LuckFortune({ resource }: { resource: DailyUses }) {
  const [modifierInput, setModifierInput] = useState("0");
  const [result, setResult] = useState("");
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const modifier = boundedInteger(modifierInput, -999, 999);
  const reroll = () => {
    if (!remaining || modifier === undefined) return;
    resource.onUsedChange(resource.used + 1);
    const roll = rollD20Check(modifier);
    setResult(`Rolled ${roll.natural}. Keep the new total of ${roll.total}.`);
  };
  return <section className="class-options" aria-label="Serendipity Fortune">
    <article>
      <h3>Fortune</h3>
      <p>Reroll your own d20 as an immediate action, before its outcome is known.</p>
      <label>Fortune roll modifier<input type="number" min={-999} max={999} value={modifierInput}
        onChange={(event) => setModifierInput(event.target.value)} /></label>
      <output aria-label="Fortune uses">{remaining}/{resource.maximum} uses remaining</output>
      <button type="button" disabled={!remaining || modifier === undefined} onClick={reroll}>Reroll with Fortune</button>
      {result && <output aria-label="Fortune result">{result}</output>}
    </article>
  </section>;
}

const misfortunePrefix = "shaman-serendipity-misfortune-";

export function LuckMisfortune({ effects, onEffectsChange }: {
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [targetInput, setTargetInput] = useState("");
  const [savingTarget, setSavingTarget] = useState("");
  const [saveModifierInput, setSaveModifierInput] = useState("0");
  const [saveDcInput, setSaveDcInput] = useState("15");
  const [result, setResult] = useState("");
  const target = targetInput.trim();
  const targets = effects.filter(({ id }) => id.startsWith(misfortunePrefix));
  const active = targets.find(({ id }) => id === savingTarget);
  const modifier = boundedInteger(saveModifierInput, -999, 999);
  const dc = boundedInteger(saveDcInput, 1, 999);

  const afflict = () => {
    if (!target) return;
    const id = misfortunePrefix + target.toLowerCase();
    onEffectsChange((current) => [...current.filter((effect) => effect.id !== id), {
      id, name: `Misfortune (${target})`, target: "enemy", roundsRemaining: 10, bonus: 0,
      description: "−2 on saves against your spells. Ends when the target hits you.",
    }]);
    setSavingTarget(id);
    setResult("");
  };
  const save = () => {
    if (!active || modifier === undefined || dc === undefined) return;
    const roll = rollD20Check(modifier - 2);
    const success = resolveAttackRoll(roll, dc).hit;
    setResult(`${active.name}: rolled ${roll.natural}, total ${roll.total} vs. DC ${dc} with the −2 penalty. ${success ? "Saved." : "Failed."}`);
  };
  return <section className="class-options" aria-label="Serendipity Misfortune">
    <article>
      <h3>Misfortune</h3>
      <p>Standard action against one target within 30 feet.</p>
      <label>Misfortune target<input value={targetInput} maxLength={80 - misfortunePrefix.length}
        onChange={(event) => setTargetInput(event.target.value)} /></label>
      <button type="button" disabled={!target} onClick={afflict}>Apply Misfortune</button>
      {targets.length > 0 && <>
        <label>Afflicted creature<select value={active?.id ?? ""} onChange={(event) => {
          setSavingTarget(event.target.value);
          setResult("");
        }}>
          <option value="">Choose a target</option>
          {targets.map(({ id, name, roundsRemaining }) => <option key={id} value={id}>{name} · {roundsRemaining} rounds</option>)}
        </select></label>
        {active && <>
          <label>Misfortune save modifier<input type="number" min={-999} max={999} value={saveModifierInput}
            onChange={(event) => setSaveModifierInput(event.target.value)} /></label>
          <label>Misfortune spell DC<input type="number" min={1} max={999} value={saveDcInput}
            onChange={(event) => setSaveDcInput(event.target.value)} /></label>
          <button type="button" disabled={modifier === undefined || dc === undefined} onClick={save}>Roll afflicted spell save</button>
          <button type="button" className="secondary-button" onClick={() => {
            onEffectsChange((current) => current.filter(({ id }) => id !== active.id));
            setResult("");
          }}>Afflicted target hit you</button>
        </>}
      </>}
      {result && active && <output aria-label="Misfortune result">{result}</output>}
    </article>
  </section>;
}

export function TweakTheOdds({ level, resource }: { level: number; resource: DailyUses }) {
  const [spendInput, setSpendInput] = useState("1");
  const [naturalInput, setNaturalInput] = useState("10");
  const [totalInput, setTotalInput] = useState("10");
  const [acInput, setAcInput] = useState("10");
  const [isAttack, setIsAttack] = useState(false);
  const [threatMinimum, setThreatMinimum] = useState(20);
  const [expandedThreat, setExpandedThreat] = useState(false);
  const [result, setResult] = useState("");
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const maximumSpend = Math.min(remaining, Math.max(1, Math.floor(level / 4)));
  const spend = boundedInteger(spendInput, 1, maximumSpend);
  const natural = boundedInteger(naturalInput, 1, 20);
  const total = boundedInteger(totalInput, -999, 999);
  const ac = boundedInteger(acInput, 1, 999);
  const valid = spend !== undefined && total !== undefined && (!isAttack || (natural !== undefined && ac !== undefined));

  const tweak = () => {
    if (spend === undefined || total === undefined) return;
    if (isAttack && (natural === undefined || ac === undefined)) return;
    resource.onUsedChange(resource.used + spend);
    const adjusted = total + spend;
    let outcome = "";
    if (isAttack && natural !== undefined && ac !== undefined) {
      const currentMinimum = expandedThreat ? 21 - 2 * (21 - threatMinimum) : threatMinimum;
      const attack = resolveAttackRoll({ natural, total: adjusted }, ac, `${currentMinimum}-20/x2`);
      const threat = attack.criticalThreat || (!expandedThreat && attack.hit && natural + spend >= threatMinimum);
      outcome = !attack.hit ? " Miss." : threat ? " Critical threat. Roll to confirm." : " Hit.";
    }
    setResult(`Adjusted total ${adjusted} (+${spend}).${outcome}`);
  };
  return <section className="class-options" aria-label="Tweak the Odds">
    <article>
      <h3>Tweak the Odds</h3>
      <p>Immediate action for your roll or an ally within 30 feet. Applies to an ability check, attack, save, or skill check.</p>
      <label>Uses to spend<input type="number" min={1} max={Math.max(1, maximumSpend)} value={spendInput}
        onChange={(event) => setSpendInput(event.target.value)} /></label>
      <label>Original roll total<input type="number" min={-999} max={999} value={totalInput}
        onChange={(event) => setTotalInput(event.target.value)} /></label>
      <label><input type="checkbox" checked={isAttack} onChange={(event) => setIsAttack(event.target.checked)} /> Resolve an attack</label>
      {isAttack && <>
        <label>Natural attack roll<input type="number" min={1} max={20} value={naturalInput}
          onChange={(event) => setNaturalInput(event.target.value)} /></label>
        <label>Target AC<input type="number" min={1} max={999} value={acInput}
          onChange={(event) => setAcInput(event.target.value)} /></label>
        <label>Base threat range<select value={threatMinimum} onChange={(event) => setThreatMinimum(Number(event.target.value))}>
          <option value={20}>20</option><option value={19}>19–20</option><option value={18}>18–20</option>
        </select></label>
        <label><input type="checkbox" checked={expandedThreat} onChange={(event) => setExpandedThreat(event.target.checked)} /> Keen or Improved Critical</label>
      </>}
      <output aria-label="Tweak the Odds uses">{remaining}/{resource.maximum} uses remaining</output>
      <button type="button" disabled={!valid} onClick={tweak}>Adjust roll with Tweak the Odds</button>
      {result && <output aria-label="Tweak the Odds result">{result}</output>}
    </article>
  </section>;
}
